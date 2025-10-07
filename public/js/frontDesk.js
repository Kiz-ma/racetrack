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

    socket.on("race-updated", (updatedRace) => {
        console.log("Race updated:", updatedRace);

        // Update race in local cache
        const idx = window.races.findIndex(r => r.id === updatedRace.id);
        if (idx !== -1) {
            window.races[idx] = updatedRace;
        }

        // Show alert and refresh after user closes it
        alert(`Race "${updatedRace.raceName}" updated successfully!`);
        window.location.reload();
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
            if (document.getElementById("edit-race-datetime"))
                document.getElementById("edit-race-datetime").value = race.startTime
                    ? new Date(race.startTime).toISOString().slice(0, 16)
                    : "";

            // Populate participants
            const container = document.getElementById("edit-racer-select-container");
            container.innerHTML = "";

            // All available drivers from server render
            const allDrivers = window.drivers || [];

            race.participants.forEach(p => {
                const wrapper = document.createElement("div");
                wrapper.className = "racer-wrapper";

                const select = document.createElement("select");
                select.className = "racer-select";

                const placeholder = document.createElement("option");
                placeholder.value = "";
                placeholder.textContent = "-- Choose a racer --";
                select.appendChild(placeholder);

                allDrivers.forEach(d => {
                    const opt = document.createElement("option");
                    opt.value = d.name;
                    opt.textContent = d.name;
                    if (d.name === p.name) opt.selected = true;
                    select.appendChild(opt);
                });

                const carInput = document.createElement("input");
                carInput.type = "number";
                carInput.className = "car-number-input";
                carInput.min = "1";
                carInput.max = "99";
                carInput.value = p.carNumber || "";

                wrapper.appendChild(select);
                wrapper.appendChild(carInput);
                container.appendChild(wrapper);
            });

            // If fewer than 8 participants, add blanks for the rest
            for (let i = race.participants.length; i < 8; i++) {
                const wrapper = document.createElement("div");
                wrapper.className = "racer-wrapper";

                const select = document.createElement("select");
                select.className = "racer-select";
                const placeholder = document.createElement("option");
                placeholder.value = "";
                placeholder.textContent = "-- Choose a racer --";
                select.appendChild(placeholder);

                allDrivers.forEach(d => {
                    const opt = document.createElement("option");
                    opt.value = d.name;
                    opt.textContent = d.name;
                    select.appendChild(opt);
                });

                const carInput = document.createElement("input");
                carInput.type = "number";
                carInput.className = "car-number-input";
                carInput.min = "1";
                carInput.max = "99";
                carInput.placeholder = "Car #";

                wrapper.appendChild(select);
                wrapper.appendChild(carInput);
                container.appendChild(wrapper);
            }

            editModal.style.display = "flex";
        });
    });

    // Close modal
    editCloseBtn.addEventListener("click", () => editModal.style.display = "none");
    editModal.addEventListener("click", (e) => { if (e.target === editModal) editModal.style.display = "none"; });

    // RACE EDIT FORM
    document.getElementById("edit-race-form").addEventListener("submit", (e) => {
        e.preventDefault();

        const raceId = editRaceId.value;
        const newName = editTitle.value.trim();
        const newTime = document.getElementById("edit-race-datetime")?.value;

        if (!newName) {
            alert("Race name is required!");
            return;
        }

        // Collect racer selections
        const participantSelects = document.querySelectorAll("#edit-racer-select-container .racer-select");
        const participants = [];
        const selectedNames = new Set();
        let hasDuplicate = false;

        participantSelects.forEach((select) => {
            const name = select.value.trim();
            // Ignore empty selects
            if (!name) return;

            if (selectedNames.has(name)) {
                alert(`Duplicate racer "${name}" detected. Each racer must be unique.`);
                hasDuplicate = true;
            } else {
                selectedNames.add(name);
                participants.push({ name });
            }
        });

        if (hasDuplicate) return; // stop early on duplicates

        // Validate participant list
        if (participants.length === 0) {
            alert("You must select at least one racer!");
            return;
        }

        if (participants.length > 8) {
            alert("A race can have a maximum of 8 racers!");
            return;
        }

        // Prepare updates
        const updates = {};
        if (newName) updates.raceName = newName;
        if (newTime) updates.startTime = newTime;
        updates.participants = participants;

        // Send to server only if all checks pass
        socket.emit("edit-race", {
            raceId,
            updates
        });

        // Close modal only after successful emit
        editModal.style.display = "none";
    });


});