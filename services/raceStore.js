

const fs = require("fs");
const path = require("path");
//const { finished } = require("stream");
// const raceSchema = require("../model/raceSchema"); // Joi schema

const dataDir = path.join(__dirname, `../data`);
const dataFile = path.join(dataDir, `races.json`);

//checks if the data in the directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, {recursive: true});
}

// Load races from file
let races = [];
let nextId = 1;


if (fs.existsSync(dataFile)) {

  try{
  const fileData = JSON.parse(fs.readFileSync(dataFile, `utf-8`));
  races = fileData.races || [];
  nextId = fileData.nextId || 1;
 } catch (error) {
  console.error(`Error loading races:`, error);
 }
}


function saveToFile() {
  fs.writeFileSync(dataFile, JSON.stringify({ races, nextId }, null, 2));
}

function validateRaceData(raceData) {

  if (!raceData.raceName || typeof raceData.raceName != `string`) {
    throw new Error(`Race name is REQUIRED!`);
  }

  if(raceData.participants) {
  if (!Array.isArray(raceData.participants)) {
    throw new Error(`Participants MUST be an array!`);
  }

  if (raceData.participants.length > 8) {
    throw new Error(`Maximum of 8 participants is allowed`);
  }

  const names = raceData.participants.map(p => p.name);
  const uniqueNames = new Set(names);
  if (names.length != uniqueNames.size) {
    throw new Error(`Each drivers name MUST be different`);
  }
}
return true;
}

module.exports = {

//========================\\ LE CRUD //=======================\\
  
scheduleRace(raceData) {
  validateRaceData(raceData);

  // Take participants from raceData directly, keeping carNumber
  const participants = (raceData.participants || []).map(p => ({
    name: p.name,
    carNumber: p.carNumber
  }));

  // Ensure car numbers are unique
  const carNumbers = participants.map(p => p.carNumber);
  const uniqueCarNumbers = new Set(carNumbers);
  if (carNumbers.length !== uniqueCarNumbers.size) {
    throw new Error(`Each car number MUST be unique`);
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

//gets non-finished races
getAll() {
  return races.filter(r => r.raceStatus != `finished`);
},

getRaceById(id) {
  return races.find(r => r.id == parseInt(id));
},

createRace(raceData) {
    return this.scheduleRace(raceData);
},

getNextRace() {
  const upcoming = races.filter(r => r.raceStatus == `scheduled`);
  if (upcoming.length === 0) return null;

  upcoming.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  return upcoming[0];
},

getUpcomingRaces() {
  return races.filter(r => r.raceStatus == `scheduled`)
                     .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

},

updateRace(id, updates) {
  const race = this.getRaceById(id);
  if (!race) throw new Error(`Race not found!`);

  if (race.raceStatus !== `scheduled`) {
    throw new Error(`CANNOT MODIFY RACE AFTER IT HAS STARTEEEEEED!!`);
  }

  queryObjects.assign(race, updates);
  saveToFile();
  return race;
},

saveToFile,
 
addParticipant(raceId, participantName) {
  const race = this.getRaceById(raceId);
  if (!race) throw new Error(`Race not found`);

  if (race.raceStatus != `scheduled`) {
    throw new Error(`Cannot modify race after it has started`);
  }

  if (race.participants.length >= 8) {
    throw new Error(`No more participants can be added to the race!`);
  }

  const usedCars = race.participants.map(p => p.carNumber);
  let carNumber = 1;
  while (usedCars.includes(carNumber)) {
    carNumber++;
  }

  race.participants.push({
    name: participantName,
    carNumber: carNumber
  });

  saveToFile();
  return race;
},

editParticipant(raceId, oldName, newName) {
  const race = this.getRaceById(raceId);
  if (!race) throw new Error(`Race NOT found!`);

  if (race.raceStatus != `scheduled`) {
    throw new Error(`Cannot modify during race!`)
  }

  const participant = race.participants.find(p => p.name == oldName);
  if (!participant) 
    throw new Error(`Participant not found!`);

  if (race.participants.some(p => p.name == newName && p.name != oldName)) {
    throw new Error(`Driver name must be different from the others`);
  }

  participant.name = newName;
  saveToFile();
  return race;

},

removeParticipant(raceId, participantName) {
  const race = this.getRaceById(raceId);
  if (!race) throw new Error (`Race NOT found!`);

  if (race.raceStatus != `scheduled`){
    throw new Error(`Cannot modify during race!`)
  }

  const index = race.participants.findIndex(p => p.name == participantName);
  if (index == -1) throw new Error(`Participant not found`);

  race.participants.splice(index, 1);

  race.participants = race.participants.map((p,i) => ({
    ...p,
    carNumber: i + 1
  }));

  saveToFile();
  return race;
},

deleteRace(id) {
  const index = races.findIndex(r => r.id == parseInt(id));
  if (index == -1) throw new Error(`Race NOT found!`);

  const race = races[index];
  if (race.raceStatus !== "scheduled" && race.raceStatus !== "finished") {
    throw new Error(`CANNOT delete a race that is currently running`);
  }

  const deleted = races.splice(index, 1)[0];
  saveToFile();
  return deleted;
},

startRace(id) {
  const race = this.getRaceById(id);
  if (!race) return null;

  // Allow only READY races to start
  if (race.raceStatus !== "ready") {
    throw new Error(`Only READY races can be started!`);
  }

  race.raceStatus = "safe"; // starts as safe
  race.startedAt = new Date().toISOString();
  saveToFile();
  return race;
},

  finishRace(id) {
    const race = this.getRaceById(id);
    if (!race) return null;

    // Allow finishing for all active states (safe/hazard/danger)
    const inactiveStatuses = ["scheduled", "ready"];
    if (inactiveStatuses.includes(race.raceStatus)) {
      throw new Error(`Race must be active (safe/hazard/danger) to finish!`);
    }

    race.raceStatus = "finished";
    race.finishedAt = new Date().toISOString();
    saveToFile();
    return race;
  },

clearFinishedRace() {
  const before = races.length;
  races = races.filter(r => r.raceStatus != `finished`);
  const removed = before - races.length;
  if(removed > 0) {
    saveToFile();
  }
  return removed;
}
};
//   // Get all races
//   getAll() {
//     return races;
//   },

//   // Get next scheduled race
//   getNextRace() {
//     // Filter out only races that are not finished
//     const upcoming = races.filter((r) => r.raceStatus !== "finished");
//     if (upcoming.length === 0) return null;

//     // Sort by startTime (earliest first)
//     upcoming.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

//     // Return the earliest one
//     return upcoming[0];
//   },

//   // Schedule a new race
//   scheduleRace(raceData) {
//     const { error, value } = raceSchema.validate(raceData);
//     if (error) throw new Error(error.details[0].message);

//     const race = {
//       id: nextId++,
//       raceStatus: "scheduled",
//       ...value,
//     };

//     races.push(race);
//     saveToFile();
//     return race;
//   },

//   // Start a race
//   startRace(id) {
//     const race = races.find((r) => r.id == id);
//     if (!race) return null;
//     race.raceStatus = "running";
//     saveToFile();
//     return race;
//   },

//   // Finish a race
//   finishRace(id) {
//     const race = races.find((r) => r.id == id);
//     if (!race) return null;
//     race.raceStatus = "finished";
//     saveToFile();
//     return race;
//   },

//   // Delete a race
//   deleteRace(id) {
//     const index = races.findIndex((r) => r.id == id);
//     if (index === -1) return null;
//     const deleted = races.splice(index, 1)[0];
//     saveToFile();
//     return deleted;
//   },

