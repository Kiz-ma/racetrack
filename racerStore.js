const fs = require('fs');
const path = require('path');
const racerSchema = require('./model/racerSchema'); // Joi schema

const dataFile = path.join(__dirname, '/data/racers.json');

// Load racers from file
let racers = [];
let nextId = 1;

if (fs.existsSync(dataFile)) {
    const fileData = JSON.parse(fs.readFileSync(dataFile));
    racers = fileData.racers || [];
    nextId = fileData.nextId || 1;
}

function saveToFile() {
    fs.writeFileSync(dataFile, JSON.stringify({ racers, nextId }, null, 2));
}

module.exports = {
    getAll() {
        return racers;
    },

    addRacer(racerData) {
        const { error, value } = racerSchema.validate(racerData);
        if (error) throw new Error(error.details[0].message);

        // prevent duplicates (same first+last name)
        const exists = racers.some(r =>
            r.firstName.toLowerCase() === value.firstName.toLowerCase() &&
            r.lastName.toLowerCase() === value.lastName.toLowerCase()
        );
        if (exists) {
            throw new Error('Racer already exists');
        }

        const racer = {
            id: nextId++,
            ...value
        };

        racers.push(racer);
        saveToFile();
        return racer;
    },

    deleteRacer(id) {
        const index = racers.findIndex(r => r.id == id);
        if (index === -1) return null;
        const deleted = racers.splice(index, 1)[0];
        saveToFile();
        return deleted;
    }
};