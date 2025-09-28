const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "../data");
const dataFile = path.join(dataDir, "drivers.json");


if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let drivers = [];
let nextId = 1;


if (fs.existsSync(dataFile)) {
  try {
    const fileData = JSON.parse(fs.readFileSync(dataFile, "utf-8"));
    drivers = fileData.drivers || [];
    nextId = fileData.nextId || 1;
  } catch (error) {
    console.error("Error loading drivers:", error);
  }
}

function saveToFile() {
  fs.writeFileSync(dataFile, JSON.stringify({ drivers, nextId }, null, 2));
}

module.exports = {

  createDriver(name, additionalInfo = {}) {
    const existing = drivers.find(
        (d) => d.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      return { ...existing, alreadyExists: true };
    }

    const driver = {
      id: nextId++,
      name,
      totalRaces: 0,
      bestLapTime: null,
      createdAt: new Date().toISOString(),
      ...additionalInfo,
    };

    drivers.push(driver);
    saveToFile();
    return driver;
  }
  ,


  getAllDrivers() {
    return drivers;
  },

  getDriverByName(name) {
    return drivers.find((d) => d.name.toLowerCase() === name.toLowerCase());
  },


  updateDriverStats(name, raceData) {
    let driver = this.getDriverByName(name);
    if (!driver) {
      driver = this.createDriver(name);
    }

    driver.totalRaces++;

    if (raceData.fastestLap) {
      if (!driver.bestLapTime || raceData.fastestLap < driver.bestLapTime) {
        driver.bestLapTime = raceData.fastestLap;
        driver.bestLapRace = raceData.raceId;
      }
    }

    driver.lastRaceAt = new Date().toISOString();
    saveToFile();
    return driver;
  },


  deleteDriver(id) {
    const index = drivers.findIndex((d) => d.id === id);
    if (index === -1) return null;

    const deleted = drivers.splice(index, 1)[0];
    saveToFile();
    return deleted;
  },

  searchDrivers(query) {
    return drivers.filter((d) =>
      d.name.toLowerCase().includes(query.toLowerCase())
    );
  },
};
