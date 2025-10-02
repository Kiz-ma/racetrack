document.addEventListener("DOMContentLoaded", () => {

    //Elements
    const raceTitleEl = document.getElementById("race-title");
    const raceDateEl = document.getElementById("race-date");
    const raceStatusEl = document.getElementById("race-status");
    const timerEl = document.getElementById("race-timer");
    const driverList = document.getElementById("driver-list-body");
    const driverModal = document.getElementById("driver-modal");
    const closeBtn = driverModal.querySelector(".close");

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