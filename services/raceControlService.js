class raceControlService {

    constructor(socketService, raceTimers, dataService) {
        this.socketService = socketService;
        this.raceTimers = raceTimers;
        this.dataService = dataService;
        this.currentRace = null;
        this.raceState = `IDLE`;
        this.raceSore = require(`/raceStore`);

        this.activeTimers = newMap();
        this.raceFlag = newMap();
        this.raceLap = newMap();
        this.VALID_flags = [`safe`,`hazard`,`danger`,`finish`];
    }

    //async read the raceStore service file, without blocking the other files from running.
    async startRace(raceId, userId) {

      const race = this.raceSore.startRace(raceId);
      //check if race exists
      if (!race) throw new Error(`Race not found`);

      this.raceFlag.set(raceId, `safe`);
      await this.raceTimers.startRaceTimers(raceId);

      this.socketService.broadcastRaceStart({
        race,
        flag: `safe`,
        timeStarted: true,
      });
      return race;
    }

    async changeFlag(raceId, flagType, userId) {
    
        const race = this.raceStore.getAll().find(race = race.id = raceId);
        //check if race exists
        if(!race) throw new Error(`Race not found`);

        //invalid flag
        if(!VALD_flags.includes(flagType)) {
            throw new Error ('invalid flag type'); //hmmm no flags?   
        }

        if(flagType == `finish`) {
            await this.finishRace(raceId, userId);
        }

        this.broadcastRaceUpdate(`flag-changed`, raceId, { flag: flagType});

        return race;
    }

    broadcastRaceUpdate(eventType, raceId, data) {
        this.socketService.broadcast(`race-${eventType}`, {
            raceId,
            timeStamp: Date.now(),
            ...data
        });
    }
}
