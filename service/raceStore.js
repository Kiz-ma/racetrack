const fs = require('fs');
const path = require('path');
const raceSchema = require('../model/raceSchema'); // Joi schema

const dataFile = path.join(__dirname, '/data/races.json');

// Load races from file
let races = [];
let nextId = 1;

if (fs.existsSync(dataFile)) {
    const fileData = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
    races = fileData.races || [];
    nextId = fileData.nextId || 1;
}

function saveToFile() {
    fs.writeFileSync(dataFile, JSON.stringify({ races, nextId }, null, 2));
}

module.exports = {
    // Get all races
    getAll() {
        return races;
    },

    // Get next scheduled race
    getNextRace() {
        // Filter out only races that are not finished
        const upcoming = races.filter(r => r.raceStatus !== 'finished');
        if (upcoming.length === 0) return null;

        // Sort by startTime (earliest first)
        upcoming.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

        // Return the earliest one
        return upcoming[0];
    },

    // Schedule a new race
    scheduleRace(raceData) {
        const { error, value } = raceSchema.validate(raceData);
        if (error) throw new Error(error.details[0].message);

        const race = {
            id: nextId++,
            raceStatus: 'scheduled',
            ...value
        };

        races.push(race);
        saveToFile();
        return race;
    },

    // Start a race
    startRace(id) {
        const race = races.find(r => r.id == id);
        if (!race) return null;
        race.raceStatus = 'running';
        saveToFile();
        return race;
    },

    // Finish a race
    finishRace(id) {
        const race = races.find(r => r.id == id);
        if (!race) return null;
        race.raceStatus = 'finished';
        saveToFile();
        return race;
    },

    // Delete a race
    deleteRace(id) {
        const index = races.findIndex(r => r.id == id);
        if (index === -1) return null;
        const deleted = races.splice(index, 1)[0];
        saveToFile();
        return deleted;
    }
};