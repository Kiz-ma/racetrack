// const runningRaces = raceStore.getAll().filter(r => r.raceStatus == `running`);
// if (runningRaces.length > 0) {
//     throw new Error(`Another race is already running.`)
// }
//
document.addEventListener("DOMContentLoaded", () => {
    // const raceStore = require("../../services/raceStore.js");

    // Elements
    const raceList = document.getElementById("race-list")
    const detailPanel = document.getElementById("race-details");
    const titleEl = document.getElementById("info-title");
    const dateEl = document.getElementById("info-date");
    const statusEl = document.getElementById("info-status");
    const driverModal = document.getElementById("driver-modal");
    const driverList = document.getElementById("driver-list-body");
    const timerEl = document.getElementById("time-remaining");
    const closeBtn = driverModal.querySelector(".close");

    let currentRace = null;

    document.querySelectorAll(".view-race").forEach(btn => {
        btn.addEventListener("click", () => {
            currentRace = JSON.parse(btn.dataset.race);

            // Fill race info
            titleEl.textContent = currentRace.raceName;
            dateEl.textContent = new Date(currentRace.startTime).toLocaleString();
            statusEl.textContent = currentRace.raceStatus;

            // Show panel
            raceList.style.display = "none";
            detailPanel.style.display = "block";

            console.log("Viewing race:", currentRace);
        });
    });

    // When the Drivers button is clicked
    document.querySelector(".race-info-buttons .race-info-button:nth-child(1)")
        .addEventListener("click", () => {
            // Example driver data — replace with your actual race data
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

    document.querySelector(".race-info-buttons .race-info-button:nth-child(2)")
        .addEventListener("click", () => {
            socket.emit("start-race", currentRace.id);
        })

    document.querySelector(".race-state-buttons .button-safe")
        .addEventListener("click", () => {
            console.log("le safe");
        })

    document.querySelector(".race-state-buttons .button-hazard")
        .addEventListener("click", () => {
            console.log("le hazard");
        })

    document.querySelector(".race-state-buttons .button-danger")
        .addEventListener("click", () => {
            console.log("le danger");
        })

    document.querySelector(".race-state-buttons .button-finish")
        .addEventListener("click", () => {
            console.log("le finish");
        })

    document.querySelector(".race-state-buttons .button-disqualify")
        .addEventListener("click", () => {
            console.log("le disqualify");
        })

    socket.on('timer-update', (d) => {
        timerEl.innerText = `${String(Math.floor(d.timeRemaining / 60)).padStart(2, '0')}:${String(d.timeRemaining % 60).padStart(2, '0')}`;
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