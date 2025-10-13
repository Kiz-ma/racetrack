document.addEventListener("DOMContentLoaded", () => {
    const socket = io();

    const raceInfoDiv = document.getElementById("race-info-table");
    const noRacesMsgEl = document.getElementById("no-races-msg");
    const noRacesDiv = document.getElementById("race-info-div");
    const tbody = document.querySelector(".leader-board tbody");
    const timerEl = document.getElementById("race-timer");
    const currentModeEl = document.querySelector(".current-mode");
    const currentRace = window.currentRace;

    let leaderboardData = [];

    function formatLap(ms) {
        if (ms == null) return "---";
        const totalSeconds = (ms / 1000).toFixed(3);
        const [sec, milli] = totalSeconds.split(".");
        const mins = Math.floor(sec / 60);
        const s = sec % 60;
        return `${mins}:${s.toString().padStart(2, "0")}.${milli}`;
    }

    function renderLeaderboard(drivers) {
        console.log("Rendering leaderboard", drivers);
        drivers.sort((a, b) => {
            if (a.currentLap != null && b.currentLap != null) {
                return b.currentLap - a.currentLap;
            }
            return 0; // keep original order if no laps yet
        });

        tbody.innerHTML = "";
        drivers.forEach((driver, index) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td class="car-num num${driver.carNumber%8}">#${driver.carNumber}</td>
                <td>${driver.name}</td>
                <td>${driver.currentLap || 0}</td>
                <td>${formatLap(driver.lastLap)}</td>
                <td>${formatLap(driver.bestLap)}</td>
            `;
            tbody.appendChild(row);
        });
    }

    function setRaceInfo() {
        console.log("currentRace: " + currentRace);
        if (currentRace){
            switch (currentRace.raceStatus) {
                case "scheduled":
                    currentModeEl.innerText = "⌚";
                    break;

                case "ready":
                    currentModeEl.innerText = "⏱️";
                    break;

                case "finished":
                    currentModeEl.innerText = "🏁";
                    break;

                case "safe":
                    currentModeEl.innerText = "🟢";
                    break;

                case "hazard":
                    currentModeEl.innerText = "⚠️";
                    break;

                case "danger":
                    currentModeEl.innerText = "🛑";
                    break;

                default:
                    currentModeEl.innerText = "ts broken bruz 😭";
                    break;
            }
        }
    }

    setRaceInfo();

    // Socket Events
    socket.on("race-started", race => {
        console.log("tbody element:", tbody);

        raceInfoDiv.style.display = "inline";
        if (noRacesMsgEl) noRacesMsgEl.style.display = "none";

        // Seed leaderboard with participants even if they haven't done laps
        leaderboardData = race.participants.map(p => ({
            name: p.name || p.raceId,
            carNumber: p.carNumber,
            currentLap: 0,
            lastLap: null,
            bestLap: null
        }));

        console.log(leaderboardData);

        setRaceInfo();
        renderLeaderboard(leaderboardData);
    });

    socket.on("leaderboard-update", drivers => {
        leaderboardData = drivers.map(d => ({
            name: d.name || d.raceId,
            carNumber: d.carNumber,
            currentLap: d.currentLap,
            lastLap: d.lastLap,
            bestLap: d.bestLap
        }));

        setRaceInfo();
        renderLeaderboard(leaderboardData);
    });

    socket.on("timer-update", d => {
        if (timerEl) {
            timerEl.innerText =
                `${String(Math.floor(d.timeRemaining / 60)).padStart(2, "0")}:` +
                `${String(d.timeRemaining % 60).padStart(2, "0")}`;
        }
    });

    socket.on('race-status-updated', (d) => {
        switch (d.raceStatus) {
            case "scheduled":
                currentModeEl.textContent = "⌚";
                break;
            case "finished":
                currentModeEl.textContent = "🏁";
                break;
            case "safe":
                currentModeEl.textContent = "🟢";
                break;
            case "hazard":
                currentModeEl.textContent = "⚠️";
                break;
            case "danger":
                currentModeEl.textContent = "🛑";
                break;
            default:
                currentModeEl.textContent = "😎";
        }
    });

    socket.on("session-ended", () => {
        console.log("Session ended, clearing leaderboard");
        tbody.innerHTML = "";
        if (noRacesMsgEl) noRacesMsgEl.style.display = "grid";
        if (noRacesDiv) noRacesDiv.style.display = "inline";
        if (raceInfoDiv) raceInfoDiv.style.display = "none";
    });

    // If race was already running when page loaded
    if (window.currentRace) {
        raceInfoDiv.style.display = "inline";
        if (noRacesMsgEl) noRacesMsgEl.style.display = "none";

        leaderboardData = window.currentRace.participants.map(p => ({
            name: p.name,
            carNumber: p.carNumber,
            currentLap: 0,
            lastLap: null,
            bestLap: null
        }));

        setRaceInfo();
        renderLeaderboard(leaderboardData);
    }
});