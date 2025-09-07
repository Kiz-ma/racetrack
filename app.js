const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const app = express();
const raceRoutes = require('./controller/races');
const racerRoutes = require('./controller/racers');
const raceStore = require('./services/raceStore');

// Serve static files from public directory
app.use(express.static('public'));
// Parse incoming JSON requests
app.use(express.json());

// Set templating engine to use EJS
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Import API controller
app.post('/api/races', (req, res) => {
    try {
        const newRace = raceStore.scheduleRace(req.body);
        res.status(201).json(newRace);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.use('/api/racers', racerRoutes);
app.use('/api/races', raceRoutes);

// Default landing page
app.get('/', (req, res) => {
    res.render('index', { title: 'Home Page' });
});

// Employee interfaces
app.get('/front-desk', (req, res) => {
    res.render('employee/front-desk', { title: 'Front Desk' });
});
app.get('/race-control', (req, res) => {
    res.render('employee/race-control', { title: 'Race Control' });
});
app.get('/lap-line-tracker', (req, res) => {
    res.render('employee/lap-line-tracker', { title: 'Lap-line Tracker' });
});

// Public displays
app.get('/leader-board', (req, res) => {
    res.render('public/leader-board', { title: 'Leader Board' });
});
app.get('/next-race', (req, res) => {
    res.render('public/next-race', { title: 'Next Race' });
});
app.get('/race-countdown', (req, res) => {
    res.render('public/race-countdown', { title: 'Race Countdown' });
});
app.get('/race-flags', (req, res) => {
    res.render('public/race-flags', { title: 'Race Flags' });
});

// dev testing links
app.get('/dev/submit-racer', (req, res) => {
    res.render('devTest/racer-submission', { title: 'Dev racer submission' });
});

app.get('/dev/submit-race', (req, res) => {
    res.render('devTest/race-submission', { title: 'Dev race submission' });
});

module.exports = app;