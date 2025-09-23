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
        const selects = container.querySelectorAll("select");

        if (selects.length <= 7) {
            const firstSelect = container.querySelector("select");
            const newSelect = firstSelect.cloneNode(true);
            newSelect.selectedIndex = 0;
            container.appendChild(newSelect);
        }
    });

    removeBtn?.addEventListener("click", () => {
        const selects = container.querySelectorAll("select");

        // Keep at least one select box
        if (selects.length > 1) {
            container.removeChild(selects[selects.length - 1]);
        }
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
});