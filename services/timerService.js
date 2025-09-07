class timerService {
  constructor(socketService) {
    this.timers = new Map();
    this.socketService = socketService;

  }

  startRaceTimer(raceId) {
    let timeLeft = 60;

    const countdown = setInterval(() => {
      console.log(`Race ${raceId}: ${timeLeft} seconds left`);
      //noting this for myself, this removes one second every second that passes.
      timeLeft = timeLeft - 1;

      if (timeLeft <= 0) {
        console.log(`Race ${raceId} finished!`);
        clearInterval(countdown);
        this.timers.delete(raceId); //removed from storage
      }
    }, 1000);

    //timer is stored so it can be stopped later
    this.timers.set(raceId, countdown);
  }

  stopRaceTimer(raceId) {
    const timer = this.timers.get(raceId);
    if (timer) {
      clearInterval(timer);
      //timer is deleted from storage
      this.timers.delete(raceId);
    }
  }

  clearRaceTimer(raceId) {
    const timer = this.timers.get(raceId);

    if (timer) {
      clearInterval(timer);
      this.timers.delete(raceId);
    }
  }

  updateRaceTimer(raceId) {
    const timerData = this.timers.get(raceId);
    if (!timerData) return;

    timerData.remainingTime -= 1000;

    if (timerData.remainingTime <= 0) {
      timerData.remainingTime = 0;
      this.clearRaceTimer(raceId);

      console.log(`Race ${raceId} time expired`);
    } else {
      console.log(`Race ${raceId}: ${timerData.remainingTime}ms remaining`);
    }
  }

  getRaimingTime(raceId) {
    const timerData = this.timers.get(raceId);
    if (!timerData) return 0;

    console.log(`Remaining time is ${timerData}`);

    return timerData.remainingTime;
  }

  isTimerActive(raceId) {

    // Returns true or false directly
    return this.timers.has(raceId);
  }

  formatTime(milleseconds) {
    if (milleseconds <= 0) return `00:00`;

    const totalSeconds = Math.floor(milleseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }

  broadcastTimerupdate(raceId, remainingTime) {

    this.socketService.broadcast(`timer-update`, {
      raceId: raceId,
      remainingTime: remainingTime,
      formattedTime: this.formatTime(remainingTime),
    });
  }

  broadCastTimerExpired(raceId) {
    this.socketService.broadcast(`timer-expired`, {
      raceId: raceId,
      message: `race time has expired`,
    });
  }

  stopAllTimers() {
    for (const [raceId, timerData] of this.Timers) {
      if (timerData.interValdId) {
        clearInterval(timerData.intervalId);
      }
    }

    this.timers.clear();
  }
}

module.exports = timerService;
