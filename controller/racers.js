const express = require('express');
const router = express.Router();
const racerStore = require('../services/racerStore');

// GET all racers
router.get('/', (req, res) => {
    res.json(racerStore.getAll());
});

// POST new racer
router.post('/', (req, res) => {
    try {
        const newRacer = racerStore.addRacer(req.body);
        res.status(201).json(newRacer);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE racer by ID
router.delete('/:id', (req, res) => {
    const deleted = racerStore.deleteRacer(req.params.id);
    if (!deleted) {
        return res.status(404).json({ error: 'Racer not found' });
    }
    res.json(deleted);
});

module.exports = router;