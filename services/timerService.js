const raceStore = require("../services/raceStore");

class timerService {
  constructor(socketService) {
    this.timers = new Map();
    this.socketService = socketService;
  }

  startRaceTimer(raceId) {

  const duration = process.env.NODE_ENV === "development" ? 60 : 600;
    let timeLeft = duration;

    const countdown = setInterval(() => {
        timeLeft--;

        // Broadcast INSIDE the interval
        this.socketService.broadcast('timer-update', {
            raceId: raceId,
            timeRemaining: timeLeft
        });

        console.log(`Race ${raceId}: ${timeLeft} seconds left`);

      if (timeLeft <= 0) {
        clearInterval(countdown);
        this.timers.delete(raceId);

        console.log(`Race ${raceId} timer expired — ending race session...`);

        try {
          // Finish the race in raceStore
          const endedRace = raceStore.finishRace(raceId);

          // Broadcast full race object so clients can update UI
          this.socketService.broadcast("race-status-updated", endedRace);

          // Also broadcast timer-expired for countdown UI
          this.socketService.broadcast("timer-expired", {
            raceId,
            message: "Race time has expired",
          });

          // Determine next race if any
          const nextRace = raceStore.getNextRace();

          // Broadcast session-ended
          this.socketService.broadcast("session-ended", {
            endedRace,
            nextRace,
            proceedToPaddock: !!nextRace,
          });

          console.log(`Race ${raceId} ended. Proceed to paddock.`);
        } catch (err) {
          console.error(`Failed to finish race ${raceId}:`, err.message);
        }
      }
    }, 1000);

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

  getRemaingTime(raceId) {
    const timerData = this.timers.get(raceId);
    if (!timerData) return 0;

    console.log(`Remaining time is ${timerData}`);

    return timerData.remainingTime;
  }

  isTimerActive(raceId) {
    // Returns true or false directly
    return this.timers.has(raceId);
  }

  formatTime(milliseconds) {
    if (milliseconds <= 0) return `00:00`;

    const totalSeconds = Math.floor(milliseconds / 1000);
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
    for (const [raceId, timerData] of this.timers) {
      if (timerData.interValdId) {
        clearInterval(timerData.intervalId);
      }
    }

    this.timers.clear();
  }
}

module.exports = timerService;
