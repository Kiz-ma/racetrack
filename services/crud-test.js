const raceStore = require("./raceStore");

// Test creating a race
const race = raceStore.scheduleRace({
  raceName: "Test Race",
  participants: [{ name: "Driver 1" }, { name: "Driver 2" }],
});
console.log("Created race:", race);

// Test adding a participant
raceStore.addParticipant(race.id, "Driver 3");
console.log("After adding:", raceStore.getRaceById(race.id));

// Test getting upcoming races
console.log("Upcoming races:", raceStore.getUpcomingRaces());
