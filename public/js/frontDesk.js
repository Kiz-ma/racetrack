document.addEventListener("DOMContentLoaded", () => {
    const socket = window.socket;
    if (!socket) {
        console.error("Socket not initialized!");
        return;
    }

    let currentRaceId = null;

    // SOCKET LISTENERS
    socket.on("race-scheduled", (race) => {
        currentRaceId = race.id;
        alert(`Race "${race.raceName}" scheduled with ${race.participants.length} participants!`);
    });

    socket.on("race-deleted", (deletedRace) => {
        if (!deletedRace) return;

        const row = document.querySelector(
            `.race-delete[data-id="${deletedRace.id}"]`
        )?.closest("tr");

        if (row) row.remove();

        alert(`Race "${deletedRace.raceName}" has been deleted.`);
    });

    socket.on("driver-created", (driver) => {
        alert(`Driver "${driver.name}" added.`);
        // Optionally update the racer <select> lists here dynamically
    });

    socket.on("driver-exists", (driver) => {
        alert(`Driver "${driver.name}" already exists!`);
    });

    socket.on("error", (err) => alert(`Error: ${err.message}`));


    // RACE CREATION
    const addBtn = document.getElementById("add-racer");
    const removeBtn = document.getElementById("remove-racer");
    const container = document.getElementById("racer-select-container");

    addBtn?.addEventListener("click", () => {
        const wrappers = container.querySelectorAll(".racer-wrapper");

        if (wrappers.length <= 7) {
            const firstWrapper = container.querySelector(".racer-wrapper");
            const newWrapper = firstWrapper.cloneNode(true);
            newWrapper.querySelector("select").selectedIndex = 0;
            container.appendChild(newWrapper);
        }
    });

    removeBtn?.addEventListener("click", () => {
        const wrappers = container.querySelectorAll(".racer-wrapper");
        if (wrappers.length > 1) container.removeChild(wrappers[wrappers.length - 1]);
    });

    const submitBtn = document.getElementById("submit-race");
    submitBtn?.addEventListener("click", () => {
        const title = document.getElementById("race-title").value.trim();
        const datetime = document.getElementById("race-datetime").value;
        const racers = Array.from(container.querySelectorAll(".racer-select"))
            .map(sel => sel.value)
            .filter(v => v)
            .map(name => ({ name }));

        if (!title || !datetime || racers.length === 0) {
            alert("Please fill out all fields and select at least one racer.");
            return;
        }

        socket.emit("schedule-race", {
            raceName: title,
            startTime: new Date(datetime).toISOString(),
            participants: racers
        });
    });

    // RACE DELETE
    document.querySelectorAll(".race-delete").forEach(btn => {
        btn.addEventListener("click", () => {
            const raceId = btn.dataset.id;
            if (confirm("Are you sure you want to delete this race?")) {
                socket.emit("delete-race", raceId);
            }
        });
    });

    // DRIVER CREATION
    const driverForm = document.getElementById("new-driver-form");
    driverForm?.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("driver-name").value.trim();

        if (!name) {
            alert("Driver name is required.");
            return;
        }

        socket.emit("create-driver", {
            name
        });

        driverForm.reset();
    });
});