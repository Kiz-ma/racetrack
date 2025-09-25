document.addEventListener("DOMContentLoaded", () => {
    const socket = window.socket;
    if (!socket) {
        console.error("Socket not initialized!");
        return;
    }

    let currentRaceId = null;

    // Listeners
    socket.on("race-scheduled", (race) => {
        currentRaceId = race.id;
        alert(`Race "${race.raceName}" scheduled with ${race.participants.length} participants!`);
    });

    socket.on("error", (err) => alert(`Error: ${err.message}`));

    // Add/remove racer buttons
    const addBtn = document.getElementById("add-racer");
    const removeBtn = document.getElementById("remove-racer");
    const container = document.getElementById("racer-select-container");

    addBtn?.addEventListener("click", () => {
        const wrappers = container.querySelectorAll('.racer-wrapper');

        if (wrappers.length <= 7) {
            const firstWrapper = container.querySelector('.racer-wrapper');
            const newWrapper = firstWrapper.cloneNode(true);
            newWrapper.querySelector('select').selectedIndex = 0;
            container.appendChild(newWrapper);
        }
    });

    removeBtn?.addEventListener("click", () => {
        const wrappers = container.querySelectorAll('.racer-wrapper');
        if (wrappers.length > 1) container.removeChild(wrappers[wrappers.length - 1]);
    });

    // Submit race
    const submitBtn = document.getElementById("submit-race");
    console.log("Submit button:", submitBtn);

    submitBtn?.addEventListener("click", () => {
        console.log("Submit clicked!");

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

    // Handle delete button clicks
    document.querySelectorAll(".race-delete").forEach(btn => {
        btn.addEventListener("click", () => {
            const raceId = btn.dataset.id;

            if (confirm("Are you sure you want to delete this race?")) {
                socket.emit("delete-race", raceId);
            }
        });
    });

    // Handle race deletion broadcast from server
    socket.on("race-deleted", (deletedRace) => {
        if (!deletedRace) return;

        // Find the row with the matching race id and remove it
        const row = document.querySelector(
            `.race-delete[data-id="${deletedRace.id}"]`
        )?.closest("tr");

        if (row) {
            row.remove();
        }

        alert(`Race "${deletedRace.raceName}" has been deleted.`);
    });
});