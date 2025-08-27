const fs = require('fs');
const path = require('path');
const racerSchema = require('../model/racerSchema'); // Joi schema

const dataFile = path.join(__dirname, '/data/racers.json');

// variables to store racers loaded from file
let racers = [];
let nextId = 1;

// if the file already exists, save racers and the next available ID to the variables
if (fs.existsSync(dataFile)) {
    // try parsing the file as JSON, if it fails then reset the list
    try {
        const fileData = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        racers = fileData.racers || [];
        nextId = fileData.nextId || 1;
    } catch (err) {
        console.error("Failed to parse racers.json, starting fresh:", err);
        racers = [];
        nextId = 1;
    }
}


// function to save all current racers to dataFile
function saveToFile() {
    fs.writeFileSync(dataFile, JSON.stringify({ racers, nextId }, null, 2));
}

// modules to export (make usable to any js file that imports this)
module.exports = {
    getAll() {
        return racers;
    },

    addRacer(racerData) {
        // validate the racerData with racerSchema, if it gives an error, return the message details
        const { error, value } = racerSchema.validate(racerData);
        if (error) throw new Error(error.details[0].message);

        // check every racer in our list.
        // if we find a racer where the first and last name matches the racer we're trying to add, throw an error
        const exists = racers.some(r =>
            r.firstName.toLowerCase() === value.firstName.toLowerCase() &&
            r.lastName.toLowerCase() === value.lastName.toLowerCase()
        );
        if (exists) {
            throw new Error('Racer already exists');
        }

        // create a racer object with the nextId value, increment it, then add every other value given in racerData.
        const racer = {
            id: nextId++,
            ...value
        };

        // add the racer to the end of our racer list, save the list to our file and then return the racer object.
        racers.push(racer);
        saveToFile();
        return racer;
    },

    deleteRacer(id) {
        // find racer with given id in our array
        const index = racers.findIndex(r => r.id == id);
        // if we don't find a racer, return null
        if (index === -1) return null;
        // delete the racer from our racers list, then save it to "deleted"
        const deleted = racers.splice(index, 1)[0];
        saveToFile();
        return deleted;
    }
};