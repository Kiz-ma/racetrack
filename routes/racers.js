const express = require('express');
const router = express.Router();
const Racer = require('../model/Racer');

// GET all racers
router.get('/', async (req, res) => {
    const racers = await Racer.find();
    res.json(racers);
});

// POST create new racer
router.post('/', async (req, res) => {
    try {
        const racer = new Racer({
            firstName: req.body.firstName,
            lastName: req.body.lastName
        });
        await racer.save();
        res.status(201).json(racer);
    } catch (err) {
        if (err.code === 11000) { // duplicate key error
            res.status(400).json({ error: "Racer already exists" });
        } else {
            res.status(500).json({ error: "Failed to create racer" });
        }
    }
});

module.exports = router;