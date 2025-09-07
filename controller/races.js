const express = require('express');
const router = express.Router();
const raceStore = require('../services/raceStore');

// GET all races
router.get('/', (req, res) => {
    res.json(raceStore.getAll());
});

// GET next race
router.get('/next', (req, res) => {
    const race = raceStore.getNextRace();
    if (race) {
        res.json(race);
    } else {
        res.status(404).json({ error: "No upcoming race" });
    }
});

// Schedule new race
router.post('/', (req, res) => {
    const newRace = raceStore.scheduleRace(req.body);
    res.status(201).json(newRace);
});

// Start a race
router.post('/:id/start', (req, res) => {
    const race = raceStore.startRace(req.params.id);
    if (race) {
        res.json(race);
    } else {
        res.status(404).json({ error: "Race not found" });
    }
});

// Finish a race
router.post('/:id/finish', (req, res) => {
    const race = raceStore.finishRace(req.params.id);
    if (race) {
        res.json(race);
    } else {
        res.status(404).json({ error: "Race not found" });
    }
});

// Delete a race
router.delete('/:id', (req, res) => {
    const deleted = raceStore.deleteRace(req.params.id);
    if (deleted) {
        res.json({ message: "Race deleted", deleted });
    } else {
        res.status(404).json({ error: "Race not found" });
    }
});

module.exports = router;