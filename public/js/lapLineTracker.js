document.addEventListener("DOMContentLoaded", () => {

    //Elements
    const raceTitleEl = document.getElementById("race-title");
    const raceDateEl = document.getElementById("race-date");
    const raceStatusEl = document.getElementById("race-status");
    const timerEl = document.getElementById("race-timer");
    const driverList = document.getElementById("driver-list-body");
    const driverModal = document.getElementById("driver-modal");
    const closeBtn = driverModal.querySelector(".close");
    const raceButtonDiv = document.querySelector(".race-buttons");
    const currentModeEl = document.querySelector(".current-mode");
    const raceInfoDiv = document.getElementById("race-info-div");
    const raceButtonsDiv = document.getElementById("race-buttons-div");
    const noRacesMsgEl = document.getElementById("no-races-msg");

    let currentRace;

    if (!window.currentRace) {
        currentRace = {
            "id": 37,
            "raceName": "Test Race 1758119937461",
            "participants": [
                {
                    "name": "Driver Alpha",
                    "carNumber": 1
                },
                {
                    "name": "Driver Beta",
                    "carNumber": 2
                },
                {
                    "name": "Driver Gamma",
                    "carNumber": 3
                }
            ],
            "raceStatus": "scheduled",
            "startTime": "2025-09-17T14:38:57.462Z",
            "startedAt": "2025-10-01T18:33:20.962Z",
            "scheduledAt": "2025-10-01T18:33:23.556Z"
        };
    } else {
        currentRace = window.currentRace;
    }


    function setRaceInfo() {
        raceTitleEl.innerHTML = currentRace.raceName;
        raceDateEl.innerHTML = new Date(currentRace.startTime).toLocaleString();
        raceStatusEl.innerHTML = currentRace.raceStatus;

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

    socket.on('timer-update', (d) => {
        console.log("lol");
        timerEl.innerText = `${String(Math.floor(d.timeRemaining / 60)).padStart(2, '0')}:${String(d.timeRemaining % 60).padStart(2, '0')}`;
    });

    // When the Drivers button is clicked
    document.querySelector(".race-info-button")
        .addEventListener("click", () => {
            const currentDrivers = currentRace.participants;

            // Clear old list
            driverList.innerHTML = "";

            // Populate driver list
            currentDrivers.forEach(driver => {
                const table = document.getElementById("driver-list-body");
                const row = document.createElement("tr");
                const name = document.createElement("td");
                const number = document.createElement("td");

                name.innerHTML = driver.name;
                number.innerHTML = driver.carNumber;
                row.appendChild(name);
                row.appendChild(number);
                table.appendChild(row);
            });

            driverModal.style.display = "flex";
        });

    function setRaceButtons() {
        raceButtonDiv.innerHTML = ""; // clear old buttons if re-rendered

        currentRace.participants.forEach(driver => {
            const driverButton = document.createElement("button");
            driverButton.classList.add(`button${driver.carNumber%8}`);
            driverButton.innerText = `#${driver.carNumber}`;

            driverButton.addEventListener("click", () => {
                socket.emit("record-lap", {
                    raceId: currentRace.id,
                    carNumber: driver.carNumber
                });
            });

            raceButtonDiv.appendChild(driverButton);
        });
    }

    setRaceButtons();

    socket.on('race-started', (d) => {
        currentRace = d;
        setRaceInfo();
        setRaceButtons();
        noRacesMsgEl.style.display = "none";

        raceInfoDiv.style.display = "inline";
        raceButtonsDiv.style.display = "inline";
    })

    socket.on('session-ended', (d) => {
        console.log("session-ended");
        noRacesMsgEl.style.display = "inline";
        raceInfoDiv.style.display = "none";
        raceButtonsDiv.style.display = "none";
    })

    socket.on('race-status-updated', (d) => {
        currentRace = d;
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
    })

    socket.on("lap-recorded", (lap) => {
        let lapTime;
        if (lap.lapTime === null) {
            lapTime = "---"; // no time yet
        } else {
            lapTime = `${lap.lapTime}ms`;
        }

        console.log(`Car #${lap.carNumber} recorded lap ${lap.currentLap} (${lapTime})`);
    });

    socket.on("leaderboard-update", (leaderboard) => {
        console.table(leaderboard);
    });


    // Close modal when X is clicked
    closeBtn.addEventListener("click", () => {
        driverModal.style.display = "none";
    });

    // Close modal when clicking outside content
    driverModal.addEventListener("click", (e) => {
        if (e.target === driverModal) {
            driverModal.style.display = "none";
        }
    });

});