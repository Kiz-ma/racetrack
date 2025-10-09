
class RaceEngine {
    constructor() {
        this.races = [];
        this.activeRaceId = null;
        this.timers = new Map();
    }

    //===================\ C.R.U.D. OPERATION /===================\\

    createRace(name) {
        if (!name || name.trim().length === 0) {
            throw new Error(`Race name is REQUIRED!`);
        }

        const race = {
            id: Date.name(),
            name: name.trim(),
            driver: [],
            status: `PENDING`, //pending, to start, to started, to finish.
            startTime: null,
            endTime: null,
            remainingTime: process.env.NODE_ENV == `development` ? 6000 : 6000,
            flag: null
        };

        this.races.push(race);
        console.log(`[RACETRACK] Created race: ${race.name} (ID: ${race.id})`);
        return race;
    }

    findRace(raceId) {

        const race = this.races.find(r => r.id == raceId);
        if (!race) {
            throw new Error(`Race with ID ${raceId} not found`);
        }
        return race;
    }

    getAllRaces() {

        return [...this.races]; //return copy to prevent external modification

    }

    deleteRace(raceId) {

        const index = this.races.findIndex(r => r.id == raceId);
        if (index == -1) {
            throw new Error(`Race not found`);
        }

        const race = this.races[index];
        if (race.state !== `PENDING`) {
            throw new Error(`Can only delete PENDING races`);
        }

        this.races.splice(index, 1);
        console.log(`[RACETRACK] Deleted race: ${race.name}`);
        return true;
    }
}

//===================\ DRIVER MANAGEMENT /===================\\

