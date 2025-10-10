document.addEventListener("DOMContentLoaded", () => {
    const socket = io();
    let currentRace = window.nextRace || null;
    let previousRaceEnded = false; // Track if last race just ended

    const timerDisplay = document.getElementById("race-timer");
    const paddockMsg = document.getElementById("paddock-message");
    const raceBody = document.getElementById("race-info-body");
    const driverList = document.getElementById("driver-list");

    function renderRace(race, showPaddockMessage = false) {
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

        paddockMsg.style.display = showPaddockMessage ? "block" : "none";
    }

    // Countdown Timer
    let countdownInterval = null;

    function startCountdown(targetTime) {
        if (countdownInterval) clearInterval(countdownInterval);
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
            if (days) parts.push(`${days} day${days !== 1 ? "s" : ""}`);
            if (hours) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
            if (minutes) parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
            if (seconds) parts.push(`${seconds} second${seconds !== 1 ? "s" : ""}`);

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

    socket.on("session-ended", (data) => {
        console.log("lol")
        // data.endedRace is the race that just finished
        if (data.endedRace) {
            raceBody.querySelector("td:nth-child(3)").textContent = "finished";
        }

        // Show paddock message if there's a next race
        if (data.proceedToPaddock) {
            paddockMsg.style.display = "block";
            paddockMsg.textContent = `Next race: ${data.nextRace.raceName} — proceed to paddock`;
        } else {
            paddockMsg.style.display = "none";
        }

        // Update next race display
        if (data.nextRace) {
            currentRace = data.nextRace;
            renderRace(currentRace, true); // <-- pass true here!
            paddockMsg.textContent = `Next race: ${data.nextRace.raceName} — proceed to paddock`;
            startCountdown(currentRace.startTime);
        } else {
            raceBody.innerHTML = `<tr><td colspan="3">No upcoming race</td></tr>`;
            driverList.innerHTML = `<li>No drivers assigned yet</li>`;
            timerDisplay.textContent = "00:00";
            paddockMsg.style.display = "none";
        }
    });

    socket.on("next-race", (race) => {
        if (!race) {
            raceBody.innerHTML = `<tr><td colspan="3">No upcoming race</td></tr>`;
            driverList.innerHTML = `<li>No drivers assigned yet</li>`;
            timerDisplay.textContent = "00:00";
            paddockMsg.style.display = "none";
            previousRaceEnded = false;
            return;
        }

        currentRace = race;
        renderRace(race, previousRaceEnded); // show paddock message if previous race ended
        startCountdown(race.startTime);
        previousRaceEnded = false; // reset after displaying
    });
});
