class raceControlService {
  constructor(socketService, raceTimers, dataService) {
    this.socketService = socketService;
    this.raceTimers = raceTimers;
    this.dataService = dataService;
    this.currentRace = null;
    this.raceState = `IDLE`;
    this.raceStore = require(`./raceStore`);

    this.activeTimers = new Map();
    this.raceFlag = new Map();
    this.raceLap = new Map();
    this.VALID_FLAGS = [`safe`, `hazard`, `danger`, `finish`];
  }

  //async read the raceStore service file, without blocking the other files from running.
  async startRace(raceId, userId) {
    
    //check if race exists
    const race = this.raceStore.startRace(raceId);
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
    const race = this.raceStore.getAll().find((race) => race.id == raceId);
    //check if race exists
    if (!race) throw new Error(`Race not found`);

    //invalid flag
    if (!this.VALID_FLAGS.includes(flagType)) {
      throw new Error("invalid flag type"); //hmmm no flags?
    }

        if (race.raceStatus !== "running") {
          throw new Error("Can only change flags during active race");
        }

    //sets flag
    this.raceFlag.set(raceId, flagType);

    //finish flag ends race.
    if (flagType == `finish`) {
      await this.finishRace(raceId, userId);
    }

    this.broadcastRaceUpdate(`flag-changed`, raceId, { flag: flagType });

    return race;
  }

  broadcastRaceUpdate(eventType, raceId, data) {
    this.socketService.broadcast(`race-${eventType}`, {
      raceId,
      timeStamp: Date.now(),
      ...data,
    });
  }

  async finishRace(raceId, userId) {
    //check if race exists
    const race = this.raceStore.finishRace(raceId);
    if (!race) throw new Error(`Race not found`);

    //stop race timer
    await this.raceTimers.stopRaceTimer(raceId);

    //finished flag
    this.raceFlag.set(raceId, `finish`);
    this.raceState = `FINISHED!!1!1!!!!!11`;

    const finalResults = this.calculateFinalResults(raceId);

    //final results
    this.broadcastRaceUpdate(`Race finished`, raceId, {
      race,
      finalResults,
      completedAt: Date.now(),
    });
  }

  async endRaceSession(raceId, userId) {

    const nextRace = this.raceStore.getNextRace();

    //validation
    if (!this.isAuthorized(userId, `end-session`)) {
        throw new Error(`Unauthorized`);
    }

    this.validateSessionEnd(raceId);

    //clean up timers
    await this.raceTimers.clearRaceTimer(raceId);

    //clean up race
    this.activeTimers.delete(raceId);
    this.raceFlag.delete(raceId);
    this.raceLap.delete(raceId);

    //reset race status
    this.currentRace = null;
    this.raceState = `IDLE`;

    //set flag to danger(requirement)
    this.raceFlag.set(raceId, `danger`);

    //broadcast that this shit is OVER

    this.broadcastRaceUpdate(`session-ended`, raceId, {
        sessionEnded: true,
        nextRace: nextRace,
        proceedToPaddock: true
    });

    return {
        sessionEnded: true,
        nextRace: nextRace
    };

  }

  isAuthorized(userId, operation) {

    // Basic authorization check - expand based on your auth system
    if (!userId) {
      return false;
    }

    // Add role-based checks here if needed
    // For now, assume any authenticated user can perform race operations
    return true;
  }

  validateRaceStart(race) {

    if(!race) {
        throw new Error(`Race not found`);
    }

    if(!race.participants || race.participants.length == 0) {
        throw new Error(`Race needs to have participants to start`);
    }

    if(race.participants.length > 8) {
        throw new Error(`Race cannot have more then 8 racists`);
    }

    if(race.raceStatus !== 'scheduled') {
        throw new Error(`Race must be scheduled to start`);
  }
  return true;
}
}
