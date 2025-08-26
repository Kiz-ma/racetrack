// This file is meant to save future races to a JSON file and remove them once they are finished.

const fs = require('fs');
const path = require('path');

const dataFile = path.join(__dirname, '/data/races.json');

// Load races from file (or empty array)
let races = [];
let nextId = 1;

if (fs.existsSync(dataFile)) {
    const fileData = JSON.parse(fs.readFileSync(dataFile));
    races = fileData.races || [];
    nextId = fileData.nextId || 1;
}

function saveToFile() {
    fs.writeFileSync(dataFile, JSON.stringify({ races, nextId }, null, 2));
}

module.exports = {
    getAll() {
        return races;
    },

    getNextRace() {
        return races.find(r => r.status === 'scheduled');
    },

    scheduleRace(raceData) {
        const race = {
            id: nextId++,
            status: 'scheduled',
            ...raceData
        };
        races.push(race);
        saveToFile();
        return race;
    },

    startRace(id) {
        const race = races.find(r => r.id == id);
        if (!race) return null;
        race.status = 'running';
        saveToFile();
        return race;
    },

    finishRace(id) {
        const race = races.find(r => r.id == id);
        if (!race) return null;
        race.status = 'finished';
        saveToFile();
        return race;
    },

    deleteRace(id) {
        const index = races.findIndex(r => r.id == id);
        if (index === -1) return null;
        const deleted = races.splice(index, 1)[0];
        saveToFile();
        return deleted;
    }
};