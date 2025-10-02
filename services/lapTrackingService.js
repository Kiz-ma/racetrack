class lapTrackingService {
  constructor(socketService, dataService) {
    this.socketService = socketService;
    this.dataService = dataService;
    this.raceLapData = new Map();
  }

  initializeRaceLapData(raceId, participants) {
    const lapData = {};

    participants.forEach((participant) => {
      lapData[participant.carNumber] = {
        name: participant.name,
        carNumber: participant.carNumber,
        currentLap: 0,
        lapTimes: [],
        fastestLap: null,
        lastCrossTime: null
      };
    });

    this.raceLapData.set(raceId, lapData);
    return lapData;
  }

  async recordLap(raceId, carNumber, timestamp) {
    const lapData = this.raceLapData.get(raceId);
    if (!lapData || !lapData[carNumber]) throw new Error("Car not found");

    const carData = lapData[carNumber];

    let lapTime = null;

    if (carData.lastCrossTime === null) {
      carData.lastCrossTime = timestamp;
      carData.currentLap = 1;
    } else {
      lapTime = timestamp - carData.lastCrossTime;
      carData.lapTimes.push(lapTime);
      carData.currentLap++;
      carData.lastCrossTime = timestamp;

      if (carData.fastestLap === null || lapTime < carData.fastestLap) {
        carData.fastestLap = lapTime;
      }
    }

    if (this.fileStorage) await this.fileStorage.saveLapData(raceId, lapData);

    this.broadcastLapRecorded(raceId, {
      carNumber: carData.carNumber,
      currentLap: carData.currentLap,
      lapTime: lapTime,
      fastestLap: carData.fastestLap,
    });

    const leaderboard = this.generateLeaderboard(raceId);
    this.broadcastLeaderboardUpdate(raceId, leaderboard);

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
    const raceData = this.raceLapData.get(raceId);
    if (!raceData) return [];

    return Object.values(raceData).map(driver => ({
      name: driver.name,
      carNumber: driver.carNumber,
      currentLap: driver.currentLap || 0,
      lastLap: driver.lapTimes.length > 0 ? driver.lapTimes[driver.lapTimes.length - 1] : null,
      bestLap: driver.fastestLap || null
    }));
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
    this.socketService.broadcast(`leaderboard-update`, leaderboard); // emit array directly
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