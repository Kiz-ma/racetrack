document.addEventListener("DOMContentLoaded", () => {
    const socket = window.socket;

    // --- Elements ---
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
    const nextRaceEl = document.getElementById("next-race");

    let currentRace = null;

    // --- Authentication ---
    socket.emit("authenticate", { interface: "race-control", key: "<your_safety_key>" });

    socket.on("authenticated", (data) => {
        if (!data.success) alert("Race Control authentication failed!");
        else console.log("Authenticated as Race Control");
    });

    socket.on("error", (err) => console.error("Server error:", err.message));

    // --- Utility Functions ---
    function loadRace(race) {
        currentRace = race;
        finishedMsg.textContent = "";
        titleEl.textContent = race.raceName;
        dateEl.textContent = new Date(race.startTime).toLocaleString();
        statusEl.textContent = race.raceStatus;

        // Mode icon
        const icons = { scheduled: "⌚", ready: "⏱️", finished: "🏁", safe: "🟢", hazard: "⚠️", danger: "🛑" };
        modeEl.textContent = icons[race.raceStatus] || "😎";

        setRaceControls();
        detailPanel.style.display = "block";
        raceList.style.display = "none";
    }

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
                if (confirm("Set this race to READY?")) {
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
                }
            });

            const cancelBtn = makeBtn("Cancel Ready", ["button-cancel"]);
            cancelBtn.addEventListener("click", () => {
                if (confirm("Unset READY?")) {
                    socket.emit("set-race-status", { raceId: currentRace.id, status: "scheduled" });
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
                currentRace.raceStatus = "finished";
                loadRace(currentRace);
            });

            [safeBtn, hazardBtn, dangerBtn, finishBtn].forEach(btn => buttonDiv.appendChild(btn));
        }

        // --- FINISHED ---
        else if (currentRace.raceStatus === "finished") {
            finishedMsg.textContent = "Race finished (not yet ended).";
            const endSessionBtn = makeBtn("End Race Session", ["button-finish"]);
            endSessionBtn.addEventListener("click", () => {
                if (confirm("End this race session?")) {
                    socket.emit("end-session", currentRace.id);
                }
            });

            buttonContainer.appendChild(finishedMsg);
            buttonDiv.appendChild(endSessionBtn);
        }
    }

    function populateDriverModal() {
        driverList.innerHTML = "";
        currentRace?.participants.forEach(driver => {
            const row = document.createElement("tr");
            row.innerHTML = `<td>${driver.name}</td><td>${driver.carNumber}</td>`;
            driverList.appendChild(row);
        });
        driverModal.style.display = "flex";
    }

    // --- Event Listeners ---
    document.querySelector(".race-info-buttons .race-info-button:nth-child(1)")?.addEventListener("click", populateDriverModal);

    closeBtn.addEventListener("click", () => driverModal.style.display = "none");
    driverModal.addEventListener("click", (e) => { if (e.target === driverModal) driverModal.style.display = "none"; });

    document.querySelectorAll(".view-race").forEach(btn => {
        btn.addEventListener("click", () => {
            const race = JSON.parse(btn.dataset.race);
            loadRace(race);
        });
    });

    // --- Socket Event Listeners (only once) ---
    socket.on("race-status-updated", (updatedRace) => {
        if (currentRace && currentRace.id === updatedRace.id) loadRace(updatedRace);
    });

    socket.on("race-started", (race) => {
        if (currentRace && currentRace.id === race.id) loadRace(race);
    });

    socket.on("timer-update", (data) => {
        timerEl.innerText = `${String(Math.floor(data.timeRemaining / 60)).padStart(2,'0')}:${String(data.timeRemaining % 60).padStart(2,'0')}`;
    });

    socket.on("session-ended", (data) => {
        raceList.style.display = "block";
        detailPanel.style.display = "none";
        timerEl.innerText = "--:--";

        const tbody = raceList.querySelector("tbody");
        tbody.innerHTML = "";
        data.raceList.forEach(race => {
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

        // Rebind view buttons
        tbody.querySelectorAll(".view-race").forEach(btn => {
            btn.addEventListener("click", () => {
                const race = JSON.parse(btn.dataset.race);
                loadRace(race);
            });
        });
    });

    socket.on("next-race-updated", (race) => {
        if (!race) nextRaceEl.textContent = "No upcoming races";
        else nextRaceEl.textContent = `${race.raceName} — ${new Date(race.startTime).toLocaleString()}`;
    });
});
