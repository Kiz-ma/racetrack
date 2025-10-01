/* 
THIS SHIT
DOES NOT 
NEED TO
EXIST 
*/

const fs = require("fs").promises; // Use promise version for async
const path = require("path");

class FileStorageService {
  constructor() {
    this.dataDir = "./data";
    this.timerFile = path.join(this.dataDir, "timers.json");
    this.lapFile = path.join(this.dataDir, "laps.json");
  }

  // Ensure data directory exists
  async ensureDataDir() {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, that's okay
    }
  }

  // Save timer data
  async saveTimerData(raceId, timerData) {
    await this.ensureDataDir();

    let allTimers = {};
    try {
      const data = await fs.readFile(this.timerFile, "utf8");
      allTimers = JSON.parse(data);
    } catch (error) {
      // File doesn't exist yet, start with empty object
    }

    allTimers[raceId] = timerData;
    await fs.writeFile(this.timerFile, JSON.stringify(allTimers, null, 2));
  }

  // Load timer data
  async loadTimerData(raceId) {
    try {
      const data = await fs.readFile(this.timerFile, "utf8");
      const allTimers = JSON.parse(data);
      return allTimers[raceId] || null;
    } catch (error) {
      return null; // File doesn't exist or can't read
    }
  }

  // Save lap data
  async saveLapData(raceId, lapData) {
    await this.ensureDataDir();

    let allLaps = {};
    try {
      const data = await fs.readFile(this.lapFile, "utf8");
      allLaps = JSON.parse(data);
    } catch (error) {
      // File doesn't exist yet
    }

    allLaps[raceId] = lapData;
    await fs.writeFile(this.lapFile, JSON.stringify(allLaps, null, 2));
  }

  // Load lap data
  async loadLapData(raceId) {
    try {
      const data = await fs.readFile(this.lapFile, "utf8");
      const allLaps = JSON.parse(data);
      return allLaps[raceId] || {};
    } catch (error) {
      return {};
    }
  }

  // Clear data for a race
  async clearRaceData(raceId) {
    // Remove from timers
    try {
      const data = await fs.readFile(this.timerFile, "utf8");
      const allTimers = JSON.parse(data);
      delete allTimers[raceId];
      await fs.writeFile(this.timerFile, JSON.stringify(allTimers, null, 2));
    } catch (error) {
      // File might not exist
    }

    // Remove from laps
    try {
      const data = await fs.readFile(this.lapFile, "utf8");
      const allLaps = JSON.parse(data);
      delete allLaps[raceId];
      await fs.writeFile(this.lapFile, JSON.stringify(allLaps, null, 2));
    } catch (error) {
      // File might not exist
    }
  }
}

module.exports = FileStorageService;
