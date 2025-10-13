const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const expressLayouts = require("express-ejs-layouts");
const { router: authRouter, requireAuth } = require("./authRoutes");

const app = express();

// Sessions
app.use(session({
    secret: "your_secret_here",
    resave: false,
    saveUninitialized: true
}));

// EJS setup
app.set("view engine", "ejs");
app.use(expressLayouts);
app.set("layout", "layouts/main");

// Include auth routes
app.use(authRouter);

// Serve static + JSON parsing
app.use(express.static('public'));
app.use(express.json());

// Helper to safely read JSON files (handles missing or empty)
function safeReadJSON(filePath, fallback = { races: [] }) {
    try {
        if (!fs.existsSync(filePath)) return fallback;
        const content = fs.readFileSync(filePath, "utf8");
        if (!content.trim()) return fallback;
        return JSON.parse(content);
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err);
        return fallback;
    }
}

// Default landing
app.get('/', (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });

    const upcomingRaces = raceData.races
        .filter(r => r.raceStatus === "scheduled")
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const nextRace = upcomingRaces[0] || null;

    res.render('index', {
        title: 'Home Page',
        nextRace,
        upcomingRaces
    });
});

// Employee interfaces
app.get('/front-desk', requireAuth("front-desk"), async (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });
    const driverData = safeReadJSON(path.join(__dirname, "/data/drivers.json"), { drivers: [] });

    const hiddenStatuses = ["finished", "running", "safe", "danger", "hazard", "ready"];

    const visibleRaces = raceData.races.filter(r => !hiddenStatuses.includes(r.raceStatus));

    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const offset = (page - 1) * limit;
    const total = visibleRaces.length;
    const totalPages = Math.ceil(total / limit);

    const paginatedRaces = visibleRaces.slice(offset, offset + limit);

    res.render('employee/front-desk', {
        title: 'Front Desk',
        races: paginatedRaces,
        currentPage: page,
        totalPages,
        drivers: driverData.drivers
    });
});

app.get('/race-control', requireAuth("race-control"), (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });
    res.render('employee/race-control', {
        title: 'Race Control',
        races: raceData.races
    });
});

app.get('/lap-line-tracker', requireAuth("lap-line-tracker"), (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });
    res.render('employee/lap-line-tracker', {
        title: 'Lap-line Tracker',
        races: raceData.races
    });
});

// Public displays
app.get('/leader-board', (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });
    res.render('public/leader-board', {
        title: 'Leaderboard',
        races: raceData.races
    });
});

app.get("/next-race", async (req, res) => {
    const raceData = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] });

    const scheduledRaces = raceData.races
        .filter(r => r.raceStatus === "scheduled")
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const nextRace = scheduledRaces[0] || null;

    res.render("public/next-race", {
        title: "Next Race",
        nextRace,
        races: raceData.races
    });
});

app.get('/race-countdown', (req, res) => {
    res.render('public/race-countdown', { title: 'Race Countdown' });
});

app.get('/race-flags', (req, res) => {
    const ACTIVE_STATUSES = ["ready", "safe", "hazard", "danger"];
    const races = safeReadJSON(path.join(__dirname, "/data/races.json"), { races: [] }).races;
    const currentRace = races.find(r => ACTIVE_STATUSES.includes(r.raceStatus)) || null;

    res.render('public/race-flags', {
        currentRace,
        title: 'Race Flags',
        layout: false
    });
});

module.exports = app;
