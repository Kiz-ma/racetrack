const express = require("express");
const router = express.Router();
require("dotenv").config();

const PAGE_KEYS = {
    "front-desk": process.env.receptionist_key,
    "race-control": process.env.safety_key,
    "lap-line-tracker": process.env.observer_key
};

// Middleware to protect routes
function requireAuth(pageName) {
    return (req, res, next) => {
        if (req.session && req.session.authenticatedPages && req.session.authenticatedPages.includes(pageName)) {
            return next();
        }
        res.redirect(`/auth/${pageName}`);
    };
}

// Login page
router.get("/auth/:page", (req, res) => {
    const page = req.params.page;
    res.render("auth", { page, error: null, title: "Log in" });
});

// Handle key submission
router.post("/auth/:page", express.urlencoded({ extended: true }), async (req, res) => {
    const { page } = req.params;
    const key = req.body.key?.trim();

    if (!PAGE_KEYS[page]) return res.status(404).send("Invalid page");

    // Wait 500ms for wrong keys
    const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    if (key !== PAGE_KEYS[page]) {
        await wait(500);
        return res.render("auth", { page, title: "Enter Access Key", error: "Incorrect key, try again." });
    }

    // Success: store in session
    if (!req.session.authenticatedPages) req.session.authenticatedPages = [];
    if (!req.session.authenticatedPages.includes(page)) {
        req.session.authenticatedPages.push(page);
    }

    res.redirect(`/${page}`);
});

module.exports = { router, requireAuth };
