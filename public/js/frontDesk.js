document.addEventListener("DOMContentLoaded", () => {
    const socket = window.socket;
    if (!socket) {
        console.error("Socket not initialized!");
        return;
    }

    let currentRaceId = null;

    // SOCKET LISTENERS
    socket.on("race-created", (race) => {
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
        const raceName = document.getElementById("race-title").value;
        const startTime = document.getElementById("race-datetime").value;

        // Collect participants from the form
        const participants = [];
        document.querySelectorAll("#racer-select-container .racer-wrapper").forEach((wrapper, index) => {
            const name = wrapper.querySelector(".racer-select").value;
            const carNumber = wrapper.querySelector("input[type='number']").value;
            if (name && carNumber) {
                participants.push({ name, carNumber: parseInt(carNumber) });
            }
        });

        const raceData = {
            raceName,
            startTime,
            participants
        };

        // Send to server via socket
        socket.emit("create-race", raceData);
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

    // RACE EDIT MODAL
    const editModal = document.getElementById("edit-race-modal");
    const editCloseBtn = editModal.querySelector(".close");

    const editRaceId = document.getElementById("edit-race-id");
    const editTitle = document.getElementById("edit-race-title");

    const races = window.races || [];

    // Open modal on Edit click
    document.querySelectorAll(".race-edit").forEach(btn => {
        btn.addEventListener("click", () => {
            const raceId = btn.dataset.id;
            const race = window.races.find(r => r.id == raceId);
            if (!race) return;

            editRaceId.value = race.id;
            editTitle.value = race.raceName;

            editModal.style.display = "flex";
        });
    });

    // Close modal
    editCloseBtn.addEventListener("click", () => editModal.style.display = "none");
    editModal.addEventListener("click", (e) => { if (e.target === editModal) editModal.style.display = "none"; });

    // Prevent form submission for now
    document.getElementById("edit-race-form").addEventListener("submit", (e) => {
        e.preventDefault();
        alert("Visual only lol");
        editModal.style.display = "none";
    });

});