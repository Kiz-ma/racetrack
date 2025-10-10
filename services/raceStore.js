const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "../data");
const dataFile = path.join(dataDir, "races.json");

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let races = [];
let nextId = 1;

// --- Private: load and save ---
function safeLoad() {
  if (!fs.existsSync(dataFile)) {
    saveToFile();
    return;
  }

  try {
    const content = fs.readFileSync(dataFile, "utf-8");
    if (!content.trim()) {
      saveToFile();
      return;
    }

    const data = JSON.parse(content);
    races = Array.isArray(data.races) ? data.races : [];
    nextId = data.nextId || 1;
  } catch (error) {
    console.error("Error loading races.json — resetting file:", error);
    races = [];
    nextId = 1;
    saveToFile();
  }
}

function saveToFile() {
  try {
    fs.writeFileSync(dataFile, JSON.stringify({ races, nextId }, null, 2));
  } catch (err) {
    console.error("Failed to save races.json:", err);
  }
}

// --- Private: validation ---
function validateRaceData(raceData) {
  if (!raceData.raceName || typeof raceData.raceName !== "string") {
    throw new Error("Race name is REQUIRED!");
  }

  if (raceData.participants) {
    if (!Array.isArray(raceData.participants)) {
      throw new Error("Participants MUST be an array!");
    }
    if (raceData.participants.length > 8) {
      throw new Error("Maximum of 8 participants is allowed");
    }
    const names = raceData.participants.map(p => p.name);
    const uniqueNames = new Set(names);
    if (names.length !== uniqueNames.size) {
      throw new Error("Each driver's name MUST be different");
    }
  }
  return true;
}

// --- Load races on startup ---
safeLoad();

module.exports = {
  // --- CRUD / Race Management ---
  scheduleRace(raceData) {
    validateRaceData(raceData);

    const participants = (raceData.participants || []).map(p => ({
      name: p.name,
      carNumber: p.carNumber
    }));

    const carNumbers = participants.map(p => p.carNumber);
    if (new Set(carNumbers).size !== carNumbers.length) {
      throw new Error("Each car number MUST be unique");
    }

    const race = {
      id: nextId++,
      raceName: raceData.raceName,
      participants,
      raceStatus: "scheduled",
      startTime: raceData.startTime || new Date().toISOString()
    };

    races.push(race);
    saveToFile();
    return race;
  },

  getAll() {
    return races.filter(r => r.raceStatus !== "finished");
  },

  getRaceById(id) {
    return races.find(r => r.id === parseInt(id));
  },

  createRace(raceData) {
    return this.scheduleRace(raceData);
  },

  getNextRace() {
    const upcoming = races.filter(r => r.raceStatus === "scheduled");
    if (upcoming.length === 0) return null;

    upcoming.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    return upcoming[0];
  },

  getUpcomingRaces() {
    return races
        .filter(r => r.raceStatus === "scheduled")
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  },

  updateRace(id, updates) {
    const race = this.getRaceById(id);
    if (!race) throw new Error("Race not found!");
    if (race.raceStatus !== "scheduled") {
      throw new Error("CANNOT MODIFY RACE AFTER IT HAS STARTED!!");
    }
    Object.assign(race, updates);
    saveToFile();
    return race;
  },

  addParticipant(raceId, participantName) {
    const race = this.getRaceById(raceId);
    if (!race) throw new Error("Race not found");
    if (race.raceStatus !== "scheduled") throw new Error("Cannot modify race after it has started");

    if (race.participants.length >= 8) throw new Error("No more participants can be added to the race!");

    const usedCars = race.participants.map(p => p.carNumber);
    let carNumber = 1;
    while (usedCars.includes(carNumber)) carNumber++;

    race.participants.push({ name: participantName, carNumber });
    saveToFile();
    return race;
  },

  editParticipant(raceId, oldName, newName) {
    const race = this.getRaceById(raceId);
    if (!race) throw new Error("Race NOT found!");
    if (race.raceStatus !== "scheduled") throw new Error("Cannot modify during race!");

    const participant = race.participants.find(p => p.name === oldName);
    if (!participant) throw new Error("Participant not found!");

    if (race.participants.some(p => p.name === newName && p.name !== oldName)) {
      throw new Error("Driver name must be different from the others");
    }

    participant.name = newName;
    saveToFile();
    return race;
  },

  removeParticipant(raceId, participantName) {
    const race = this.getRaceById(raceId);
    if (!race) throw new Error("Race NOT found!");
    if (race.raceStatus !== "scheduled") throw new Error("Cannot modify during race!");

    const index = race.participants.findIndex(p => p.name === participantName);
    if (index === -1) throw new Error("Participant not found");

    race.participants.splice(index, 1);
    race.participants = race.participants.map((p, i) => ({ ...p, carNumber: i + 1 }));
    saveToFile();
    return race;
  },

  deleteRace(id) {
    const index = races.findIndex(r => r.id === parseInt(id));
    if (index === -1) throw new Error("Race NOT found!");
    const race = races[index];
    if (race.raceStatus !== "scheduled" && race.raceStatus !== "finished") {
      throw new Error("CANNOT delete a race that is currently running");
    }
    const deleted = races.splice(index, 1)[0];
    saveToFile();
    return deleted;
  },

  startRace(id) {
    const race = this.getRaceById(id);
    if (!race) return null;
    if (race.raceStatus !== "ready") throw new Error("Only READY races can be started!");

    race.raceStatus = "safe";
    race.startedAt = new Date().toISOString();
    saveToFile();
    return race;
  },

  finishRace(id) {
    const race = this.getRaceById(id);
    if (!race) return null;

    const inactiveStatuses = ["scheduled", "ready"];
    if (inactiveStatuses.includes(race.raceStatus)) {
      throw new Error("Race must be active (safe/hazard/danger) to finish!");
    }

    race.raceStatus = "finished";
    race.finishedAt = new Date().toISOString();
    saveToFile();
    return race;
  },

  clearFinishedRace() {
    const before = races.length;
    races = races.filter(r => r.raceStatus !== "finished");
    const removed = before - races.length;
    if (removed > 0) saveToFile();
    return removed;
  },

  saveToFile
};
