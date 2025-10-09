document.addEventListener("DOMContentLoaded", () => {
    const socket = io();

    // authenticate as race-control
    socket.emit("authenticate", { interface: "race-control", key: "<your_safety_key>" });

    socket.on("authenticated", (data) => {
        if (!data.success) alert("Race Control authentication failed!");
        else console.log("Authenticated as Race Control");
    });

    socket.on("error", (err) => {
        console.error("Server error:", err.message);
    });

    // Elements
    const timerEl = document.getElementById("time-remaining");
    const raceList = document.getElementById("race-list");
    const detailPanel = document.getElementById("race-details");
    const titleEl = document.getElementById("info-title");
    const dateEl = document.getElementById("info-date");
    const statusEl = document.getElementById("info-status");
    const driverModal = document.getElementById("driver-modal");
    const driverList = document.getElementById("driver-list-body");
    const closeBtn = driverModal.querySelector(".close");
    const modeEl = document.querySelector(".current-mode");
    const buttonContainer = document.querySelector(".button-container");
    const finishedMsg = document.getElementById("race-finished-label");

    let currentRace = null;

    // --- Load a race into the panel ---
    function loadRace(race) {
        finishedMsg.innerHTML = "";
        currentRace = race;

        titleEl.textContent = race.raceName;
        dateEl.textContent = new Date(race.startTime).toLocaleString();
        statusEl.textContent = race.raceStatus;

        // Show panel
        raceList.style.display = "none";
        detailPanel.style.display = "block";

        // Set mode icon
        switch (race.raceStatus) {
            case "scheduled": modeEl.textContent = "⌚"; break;
            case "ready": modeEl.textContent = "⏱️"; break;
            case "finished": modeEl.textContent = "🏁"; break;
            case "safe": modeEl.textContent = "🟢"; break;
            case "hazard": modeEl.textContent = "⚠️"; break;
            case "danger": modeEl.textContent = "🛑"; break;
            default: modeEl.textContent = "😎";
        }

        setRaceControls();
    }

    // --- Populate drivers modal ---
    document.querySelector(".race-info-buttons .race-info-button:nth-child(1)")
        .addEventListener("click", () => {
            if (!currentRace) return;

            driverList.innerHTML = "";

            currentRace.participants.forEach(driver => {
                const row = document.createElement("tr");
                row.innerHTML = `<td>${driver.name}</td><td>${driver.carNumber}</td>`;
                driverList.appendChild(row);
            });

            driverModal.style.display = "flex";
        });

    // --- Close driver modal ---
    closeBtn.addEventListener("click", () => { driverModal.style.display = "none"; });
    driverModal.addEventListener("click", (e) => { if (e.target === driverModal) driverModal.style.display = "none"; });

    // --- Create buttons based on race status ---
    function setRaceControls() {
        const buttonDiv = document.querySelector(".race-state-buttons");
        if (!buttonDiv || !currentRace) return;

        buttonDiv.innerHTML = ""; // clear previous buttons

        const makeBtn = (text, classes = []) => {
            const btn = document.createElement("button");
            btn.textContent = text;
            btn.classList.add("state", ...classes);
            return btn;
        };

        // --- SCHEDULED ---
        if (currentRace.raceStatus === "scheduled") {
            const prepareBtn = makeBtn("Prepare", ["button-prepare"]);
            prepareBtn.addEventListener("click", () => {
                if (confirm("Set this race to READY? This marks it as safe to start.")) {
                    socket.emit("set-race-status", { raceId: currentRace.id, status: "ready" });
                }
            });
            buttonDiv.appendChild(prepareBtn);
        }

        // --- READY ---
        else if (currentRace.raceStatus === "ready") {
            const startBtn = makeBtn("Start Race", ["button-start"]);
            startBtn.addEventListener("click", () => {
                if (confirm(`Start ${currentRace.raceName}?`)) {
                    socket.emit("start-race", currentRace.id);
                    console.log("Starting race: " + currentRace.id);
                }
            });

            const cancelBtn = makeBtn("Cancel Ready", ["button-cancel"]);
            cancelBtn.addEventListener("click", () => {
                if (confirm("Unset READY and revert this race to SCHEDULED?")) {
                    socket.emit("set-race-status", { raceId: currentRace.id, status: "scheduled" });
                    alert(`${currentRace.raceName} is no longer ready.`);
                }
            });

            buttonDiv.appendChild(startBtn);
            buttonDiv.appendChild(cancelBtn);
        }

        // --- ACTIVE STATES ---
        else if (["safe", "hazard", "danger"].includes(currentRace.raceStatus)) {
            const safeBtn = makeBtn("Safe", ["button-safe"]);
            const hazardBtn = makeBtn("Hazard", ["button-hazard"]);
            const dangerBtn = makeBtn("Danger", ["button-danger"]);
            const finishBtn = makeBtn("Finish", ["button-finish"]);

            safeBtn.addEventListener("click", () =>
                socket.emit("set-race-status", { raceId: currentRace.id, status: "safe" })
            );
            hazardBtn.addEventListener("click", () =>
                socket.emit("set-race-status", { raceId: currentRace.id, status: "hazard" })
            );
            dangerBtn.addEventListener("click", () =>
                socket.emit("set-race-status", { raceId: currentRace.id, status: "danger" })
            );

            finishBtn.addEventListener("click", () => {
                if (confirm("Finish this race visually (not final)?")) {
                    // Just change the *local* UI to show finished
                    currentRace.raceStatus = "finished";
                    loadRace(currentRace); // reload the UI with the new 'finished' look
                }
            });

            [safeBtn, hazardBtn, dangerBtn, finishBtn].forEach(btn => buttonDiv.appendChild(btn));
        }

        // --- FINISHED ---
        else if (currentRace.raceStatus === "finished") {
            finishedMsg.textContent = "Race finished (not yet ended).";

            const endSessionBtn = document.createElement("button");
            endSessionBtn.textContent = "End Race Session";
            endSessionBtn.classList.add("button-finish");
            endSessionBtn.classList.add("state");

            endSessionBtn.addEventListener("click", () => {
                if (confirm("End this race session for real?")) {
                    socket.emit("set-race-status", { raceId: currentRace.id, status: "finished" });
                    socket.emit("end-session", currentRace.id);
                }
            });

            buttonContainer.appendChild(finishedMsg);
            buttonDiv.appendChild(endSessionBtn);
        }
    }

    // --- Bind race list buttons ---
    document.querySelectorAll(".view-race").forEach(btn => {
        btn.addEventListener("click", () => {
            const race = JSON.parse(btn.dataset.race);
            loadRace(race);
        });
    });

    // --- Socket updates ---
    socket.on('race-status-updated', (updatedRace) => {
        if (currentRace && updatedRace.id === currentRace.id) {
            currentRace = updatedRace;
            loadRace(currentRace); // rebuild buttons dynamically
        }
    });

    socket.on('race-started', (d) => { if (currentRace && currentRace.id === d.id) loadRace(d); });

    socket.on('timer-update', (d) => {
        timerEl.innerText = `${String(Math.floor(d.timeRemaining / 60)).padStart(2, '0')}:${String(d.timeRemaining % 60).padStart(2, '0')}`;
    });

    socket.on('session-ended', (d) => {
        console.log("Ending Session");
        raceList.style.display = "block";
        detailPanel.style.display = "none";
        timerEl.innerText = "--:--";

        const tbody = raceList.querySelector("tbody");
        tbody.innerHTML = ""; // clear

        d.raceList.forEach(race => {
            if (race.raceStatus !== "finished") {
                const row = document.createElement("tr");
                row.innerHTML = `
            <td>${race.raceName}</td>
            <td>${new Date(race.startTime).toLocaleString()}</td>
            <td>${race.raceStatus}</td>
            <td>
                <button class="view-race" data-race='${JSON.stringify(race)}'>View</button>
            </td>`;
                tbody.appendChild(row);
            }
        });

        socket.on("next-race-updated", (race) => {
            const nextRaceEl = document.getElementById("next-race"); // your element
            if (!race) {
                nextRaceEl.textContent = "No upcoming races";
                return;
            }

            nextRaceEl.textContent = `${race.raceName} — ${new Date(race.startTime).toLocaleString()}`;
        });

        // Rebind view buttons
        tbody.querySelectorAll(".view-race").forEach(btn => {
            btn.addEventListener("click", () => {
                const race = JSON.parse(btn.dataset.race);
                loadRace(race);
            });
        });
    });
});