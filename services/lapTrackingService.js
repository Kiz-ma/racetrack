class lapTrackingService {
  constructor(socketService, dataService) {
    this.socketService = socketService;
    this.dataService = dataService;
    this.raceLapData = new Map();
  }

  initializeRaceLapData(raceId, participants, startTime) {
    const lapData = { _startTime: startTime };

    participants.forEach((p) => {
      lapData[p.carNumber] = {
        racerId: p.name,
        carNumber: p.carNumber,
        currentLap: 0,
        lapTimes: [],
        fastestLap: null,
        lastCrossTime: null,
      };
    });

    this.raceLapData.set(raceId, lapData);
    return lapData;
  }

  async recordLap(raceId, carNumber, timestamp) {
    const lapData = this.raceLapData.get(raceId);
    if (!lapData || !lapData[carNumber]) {
      throw new Error("Car not found in the race!");
    }

    const carData = lapData[carNumber];

    if (carData.lastCrossTime === null) {
      // First lap: calculate time from race start
      const raceStart = carData.raceStartTime || timestamp; // raceStartTime should be set when race begins
      const firstLapTime = timestamp - raceStart;

      carData.lastCrossTime = timestamp;
      carData.currentLap = 1;
      carData.lapTimes.push(firstLapTime);
      carData.fastestLap = firstLapTime;
    } else {
      const lapTime = timestamp - carData.lastCrossTime;
      carData.lapTimes.push(lapTime);
      carData.currentLap++;
      carData.lastCrossTime = timestamp;

      if (carData.fastestLap === null || lapTime < carData.fastestLap) {
        carData.fastestLap = lapTime;
      }
    }

    this.broadcastLapRecorded(raceId, {
      carNumber: carNumber,
      currentLap: carData.currentLap,
      lapTime: carData.lapTimes[carData.lapTimes.length - 1] || null,
      fastestLap: carData.fastestLap,
    });

    return carData;
  }

  calculateLapTime(raceId, carNumber, currentTime) {
    const lapData = this.raceLapData.get(raceId);
    if (!lapData || !lapData[carNumber]) return null;

    const carData = lapData[carNumber];
    if (carData.lastCrossTime === null) return null;

    return currentTime - carData.lastCrossTime;
  }

  updateFastestLap(raceId, carNumber, lapTime) {

    const lapData = this.raceLapData.get(raceId);
    if (!lapData || !lapData[carNumber]) {
      throw new Error("Car not found in race");
    }

    const carData = lapData[carNumber];

    // Check if this is a new personal best
    if (carData.fastestLap === null || lapTime < carData.fastestLap) {
      carData.fastestLap = lapTime;

      // Broadcast the new fastest lap
      this.socketService.broadcast("fastest-lap-update", {
        raceId: raceId,
        carNumber: carNumber,
        newFastestLap: lapTime,
        timestamp: Date.now(),
      });

      return true; // New record set
    }

    return false; // No new record
  }

  // Leaderboard generation
  generateLeaderboard(raceId) {
    const lapData = this.raceLapData.get(raceId);
    if (!lapData) return [];

    const leaderboard = [];

    Object.values(lapData).forEach((carData) => {
      if (carData.fastestLap !== null) {
        leaderboard.push({
          carNumber: carData.carNumber,
          raceId: carData.racerId,
          fastestLap: carData.fastestLap,
          currentLap: carData.currentLap,
          position: 0,
        });
      }
    });

    leaderboard.sort((a, b) => a.fastestLap - b.fastestLap);

    leaderboard.forEach((entry, index) => {
      entry.position = index + 1;
    });

    return leaderboard;
  }

  getCurrentStandings(raceId) {
    // Real-time race positions that includes lap counts and times
    return this.generateLeaderboard(raceId);
  }

  getDriverLapData(raceId, carNumber) {
    // Get all lap times for specific driver
    const lapData = this.raceLapData.get(raceId);
    return lapData ? lapData[carNumber] || null : null;
  }

  getFastestLapOverall(raceId) {
    const lapData = this.raceLapData.get(raceId);
    if (!lapData) return null;

    let fastestOverall = null;
    let fastestCar = null;

    Object.values(lapData).forEach((carData) => {
      if (carData.fastestLap !== null) {
        if (fastestOverall == null || carData.fastestLap < fastestOverall) {
          fastestOverall = carData.fastestLap;
          fastestCar = carData.carNumber;
        }
      }
    });

    return fastestOverall
      ? { carNumber: fastestCar, lapTime: fastestOverall }
      : null;
  }

  getCurrentLap(raceId, carNumber) {
    // Get current lap number for driver
    const carData = this.getDriverLapData(raceId, carNumber);
    return carData ? carData.currentLap || null : 0;
  }

  broadcastLapRecorded(raceId, lapData) {
    this.socketService.broadcast(`lap-recorded`, {
      raceId: raceId,
      ...lapData,
      timestamp: Date.now(),
    });
  }

  broadcastLeaderboardUpdate(raceId, leaderboard) {
    this.socketService.broadcast(`leaderboard-update`, {
      raceId: raceId,
      leaderboard: leaderboard,
      timestamp: Date.now(),
    });
  }


  async clearRaceLapData(raceId) {
    this.raceLapData.delete(raceId);
    await this.fileStorage.clearRaceData(raceId);
  }

  async loadRaceLapData(raceId) {
    const lapData = await this.fileStorage.loadLapData(raceId);
    if (lapData && Object.keys(lapData).length > 0) {
      this.raceLapData.set(raceId, lapData);
    }
    return lapData;
  }
}

module.exports = lapTrackingService;