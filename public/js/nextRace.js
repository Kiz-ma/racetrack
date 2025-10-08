document.addEventListener("DOMContentLoaded", () => {
    const socket = io();
    let currentRace = window.nextRace || null;

    const timerDisplay = document.getElementById("race-timer");
    const paddockMsg = document.getElementById("paddock-message");
    const raceBody = document.getElementById("race-info-body");
    const driverList = document.getElementById("driver-list");

    function renderRace(race) {
        raceBody.innerHTML = `
            <tr>
                <td>${race.raceName}</td>
                <td>${new Date(race.startTime).toLocaleString()}</td>
                <td>${race.status || "scheduled"}</td>
            </tr>
        `;

        driverList.innerHTML = race.participants.length
            ? race.participants.map(p => `<li>${p.name}: Car #${p.carNumber}</li>`).join("")
            : `<li>No drivers assigned yet</li>`;

        paddockMsg.style.display = "none";
    }

    // Countdown Timer
    let countdownInterval = null; // store the interval globally

    function startCountdown(targetTime) {
        // Clear any previous interval
        if (countdownInterval) {
            clearInterval(countdownInterval);
        }

        const target = new Date(targetTime).getTime();

        countdownInterval = setInterval(() => {
            const now = Date.now();
            let diff = Math.max(0, target - now);

            if (diff === 0) {
                clearInterval(countdownInterval);
                timerDisplay.textContent = "0 seconds";
                countdownInterval = null;
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            diff -= days * 1000 * 60 * 60 * 24;

            const hours = Math.floor(diff / (1000 * 60 * 60));
            diff -= hours * 1000 * 60 * 60;

            const minutes = Math.floor(diff / (1000 * 60));
            diff -= minutes * 1000 * 60;

            const seconds = Math.floor(diff / 1000);

            const parts = [];
            if (days > 0) parts.push(`${days} day${days !== 1 ? "s" : ""}`);
            if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
            if (minutes > 0) parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
            if (seconds > 0) parts.push(`${seconds} second${seconds !== 1 ? "s" : ""}`);

            timerDisplay.textContent = parts.join(" ");
        }, 1000);
    }

    if (currentRace && currentRace.startTime) {
        startCountdown(currentRace.startTime);
    }

    // Socket Event Handlers
    socket.on("race-started", (race) => {
        if (currentRace && race.id === currentRace.id) {
            raceBody.querySelector("td:nth-child(3)").textContent = "in progress";
        }
    });

    socket.on("race-ended", (race) => {
        if (currentRace && race.id === currentRace.id) {
            raceBody.querySelector("td:nth-child(3)").textContent = "finished";
            paddockMsg.style.display = "block";
        }
    });

    socket.on("next-race", (race) => {
        if (!race) {
            raceBody.innerHTML = `<tr><td colspan="3">No upcoming race</td></tr>`;
            driverList.innerHTML = `<li>No drivers assigned yet</li>`;
            timerDisplay.textContent = "00:00";
            return;
        }
        currentRace = race;
        renderRace(race);
        startCountdown(race.startTime);
    });
});