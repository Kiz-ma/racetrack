const data = require ('/data/races.json');
const table = document.querySelector(".upcoming-race-table");

console.log(`Script running`);

data.races.forEach(race => {

    const row = document.createElement("tr");
    row.classList.add("race-row");

    row.innerHTML = `
        <td>${race.raceName}</td>
        <td>${date}</td>
        <td>${race.raceStatus}</td>
        <td>
            <button class="race-edit" data-id="${race.id}">Edit</button>
            <button class="race-delete" data-id="${race.id}">Delete</button>
        </td>
    `;

    // append the row to the table
    table.appendChild(row);
});