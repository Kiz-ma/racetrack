const http = require('http');
const socketIO = require('socket.io');
const dotenv = require('dotenv');
const express = require("express");

// Load .env file
dotenv.config();

// checks for envoirement variables
if (!process.env.receptionist_key || !process.env.observer_key || !process.env.safety_key) {
    console.error('Missing environment variables!');
    console.error('Set: receptionist_key, observer_key, safety_key');
    process.exit(1);
}

const socketServices = require('./services/socketServices');
const TimerService = require("./services/timerService");
const LapTrackingService = require("./services/lapTrackingService");
const raceStore = require("./services/raceStore");
const driverStore = require("./services/driverStore");

const app = require("./app");
app.use(express.json());
app.use(express.static(`public`));

// Create HTTP server
const server = http.createServer(app);
const io = socketIO(server);

const port = 3000;

const socketService = new socketServices(io);
const timerService = new TimerService(socketService);
const fileStorage = new (require('./services/fileStorageService'))();
const lapTracking = new LapTrackingService(socketService, fileStorage);

function cleanupOrphanedRaces() {
  const allRaces = raceStore.getAll();
  let cleanedCount = 0;

  allRaces.forEach((race) => {
    if (race.raceStatus !== "scheduled" && race.raceStatus !== "finished" && race.raceStatus !== "ready") {
      // Check if this race has an active timer
      if (!timerService.isTimerActive(race.id)) {
        console.log(`Cleaning up orphaned race ${race.id} - ${race.raceName}`);
        // Mark it as finished since it has no active timer
        try {
          raceStore.finishRace(race.id);
          cleanedCount++;
        } catch (err) {
          // If it can't be finished, force update the status
          race.raceStatus = "finished";
          cleanedCount++;
        }
      }
    }
  });

  if (cleanedCount > 0) {
    console.log(
      `Cleaned up ${cleanedCount} orphaned races from previous session`
    );
  }
}

// ----------------- This is now in /services/socketService.js
// SocketIO events
// io.on('connection', (socket) => {
//     console.log('A user connected');
//     socket.emit('message', 'Welcome to the Racetrack!');
//     socket.on('disconnect', () => {
//         console.log('A user disconnected');
//     });
// });

io.on("connection", (socket) => {
  
    //authentication
    socket.on(`authenticate`, async (data) => {
        const { interface, key } = data;
        let isValid = false;

        switch(interface) {

            //front desk is a placeholder for now just for testing.
            case `front-desk`:
                isValid = (key == process.env.receptionist_key);
                break;
            case `race-control`:
                isValid = (key == process.env.safety_key);
                break;
            case `lap-tracker`:
                isValid = (key == process.env.observer_key);
                break;
        }

    if (!isValid) {
        setTimeout(() => {
            socket.emit(`authenticate`, { success: false });
        }, 500);
        return;
        }
    socket.emit(`authenticated`, {success: true});
    socket.join(interface);
    });

    // Send currently running race if any
    const runningRace = raceStore.getAll().find(r => r.raceStatus !== "scheduled" && r.raceStatus !== "finished" && r.raceStatus !== "ready");
    if (runningRace) {
        socket.emit("race-started", runningRace);

        // Also emit current leaderboard if laps exist
        const leaderboard = lapTracking.generateLeaderboard(runningRace.id);
        socket.emit("leaderboard-update", leaderboard);
    }

    socket.on(`schedule-race`, (data) => {
        try {
            const race = raceStore.scheduleRace(data);
            io.emit(`race-scheduled`, race);
        } catch (error) {
            socket.emit(`error`, {message: error.message});
        }
        });

    socket.on('start-race', (raceId) => {
        try {
            const race = raceStore.getRaceById(raceId);
            if (!race) throw new Error('Race not found!');

            const runningRaces = raceStore.getAll().filter(r => r.raceStatus !== 'scheduled' && r.raceStatus !== 'finished' && r.raceStatus !== "ready");
            if (runningRaces.length > 0) throw new Error('Another race is already running.');

            const startedRace = raceStore.startRace(raceId); // now works

            lapTracking.initializeRaceLapData(raceId, startedRace.participants);

            startedRace.participants.forEach(p => {
                const carData = lapTracking.getDriverLapData(raceId, p.carNumber);
                if (carData) carData.raceStartTime = Date.now();
            });

            io.emit('race-started', startedRace);

            const leaderboard = lapTracking.generateLeaderboard(raceId);
            io.emit('leaderboard-update', leaderboard);

            timerService.startRaceTimer(raceId);
            io.emit('race-status-updated', startedRace);

        } catch (error) {
            console.error(error);
            socket.emit('error', { message: error.message });
        }
    });

    socket.on("create-race", (raceData) => {
        try {
            const race = raceStore.scheduleRace(raceData);
            io.emit("race-created", race);
        } catch (error) {
            socket.emit("error", { message: error.message });
        }
    });

    socket.on("delete-race", (raceId) => {
          try {
            const deleted = raceStore.deleteRace(raceId);
            io.emit("race-deleted", deleted);
          } catch (error) {
            socket.emit("error", { message: error.message });
          }
        });

    socket.on(`set-race-status`, (data) => {
        try {
            const { raceId, status } = data;
            const race = raceStore.getRaceById(raceId);

            if (!race) throw new Error(`Race not found!`);

            // Only one race can be ready
            if (status === "ready") {
                const alreadyReady = raceStore.getAll().find(r => r.raceStatus === "ready");
                if (alreadyReady && alreadyReady.id !== raceId) {
                    throw new Error(`Another race (${alreadyReady.raceName}) is already READY.`);
                }
            }

            // Update race status
            if (status === "running") {
                if (race.raceStatus !== "ready") throw new Error("Can only start a READY race!");
                race.raceStatus = "safe";
            } else {
                race.raceStatus = status;
            }

            raceStore.saveToFile();

            // Emit updated race to all clients
            io.emit("race-status-updated", race);

            // --- NEW: emit the next upcoming race ---
            // Get the chronologically next scheduled race
            let nextRace = raceStore.getNextRace();

            // If the race we just updated is the current "nextRace" AND it's READY/started,
            // we want to skip it and go to the following scheduled race
            if (nextRace && nextRace.id === race.id && ["ready", "safe", "hazard", "danger"].includes(race.raceStatus)) {
                const upcoming = raceStore.getUpcomingRaces().filter(r => r.id !== race.id);
                nextRace = upcoming.length ? upcoming[0] : null;
            }

            io.emit("next-race", nextRace);

        } catch (error) {
            socket.emit("error", { message: error.message });
        }
    });

    socket.on('record-lap', async (data) => {
        try {
            // Await the lap recording since it's async
            const lapData = await lapTracking.recordLap(data.raceId, data.carNumber, Date.now());

            // Generate safe leaderboard
            const leaderboard = lapTracking.generateLeaderboard(data.raceId);

            // Emit to all clients
            io.emit('leaderboard-update', leaderboard);
        } catch (error) {
            console.error("Error in record-lap:", error);
            socket.emit('error', { message: error.message });
        }
    });

    socket.on(`change-flag`, (data) => {
        try{
            io.emit(`flag-changed`, { flag: data.flag});
        } catch (error) {
            socket.emit(`error`, { message: error.message});
        }
    });

    socket.on("check-ready-status", (data, callback) => {
        const allRaces = raceStore.getAll();
        const readyExists = allRaces.some(r => r.raceStatus === "ready");
        callback({ readyExists });
    });

    socket.on("edit-race", (data) => {
        try {
            const { raceId, updates } = data;
            const race = raceStore.getRaceById(raceId);
            if (!race) throw new Error("Race not found!");

            console.log(race.raceStatus);
            if (race.raceStatus !== "scheduled") {
                throw new Error("Can only edit scheduled races!");
            }

            if (updates.raceName) race.raceName = updates.raceName;
            if (updates.startTime) race.startTime = updates.startTime;

            if (updates.participants) {
                const names = updates.participants.map(p => p.name);
                const uniqueNames = new Set(names);
                if (names.length !== uniqueNames.size) {
                    throw new Error("Each driver name must be different!");
                }

                race.participants = updates.participants.map((p, index) => ({
                    name: p.name,
                    carNumber: p.carNumber
                }));
            }

            raceStore.saveToFile();

            // Broadcast the updated race
            io.emit("race-updated", race);
        } catch (error) {
            socket.emit("error", { message: error.message });
        }
    });

    socket.on(`edit-participant`, (data) => {
      try {

        const race = raceStore.editParticipant(
            data.raceId,
            data.oldName,
            data.newName
        );
        io.emit(`edit-participant`, race);
      } catch (error) {
        socket.emit(`error`, { message: error.message });
      }
    });

    socket.on(`end-session`, (raceId) => {
        try {
            console.log("Ending session 1");
            timerService.stopRaceTimer(raceId);

            console.log("Ending session 2");
            let race;
            try {
                race = raceStore.finishRace(raceId);
                console.log("Race finished successfully");
            } catch (err) {
                console.error("Error finishing race:", err);
                race = raceStore.getRaceById(raceId);
                race.raceStatus = "finished";
            }

            // Reset timers to zero for all clients
            io.emit("timer-update", { timeRemaining: 0, totalTime: 0 });

            // Update driver stats
            if (race && race.participants) {
                const driverStore = require('./services/driverStore');
                race.participants.forEach(participant => {
                    const lapData = lapTracking.getDriverLapData(raceId, participant.carNumber);
                    driverStore.updateDriverStats(participant.name, {
                        raceId,
                        fastestLap: lapData ? lapData.fastestLap : null
                    });
                });
            }

            const nextRace = raceStore.getNextRace();
            timerService.clearRaceTimer(raceId);

            const updatedRaces = raceStore.getAll();

            io.emit(`session-ended`, {
                endedRace: race,
                nextRace,
                proceedToPaddock: !!nextRace,
                raceList: updatedRaces
            });

            console.log("Session ended cleanly");
        } catch (error) {
            console.error("Error in end-session:", error);
            socket.emit(`error`, { message: error.message });
        }
    });

    socket.on("create-driver", (driverData) => {
        try {
            const driver = driverStore.createDriver(
                driverData.name,
                driverData.additionalInfo || {}
            );

            if (driver.alreadyExists) {
                socket.emit("driver-exists", driver);
            } else {
                io.emit("driver-created", driver);
            }
        } catch (error) {
            socket.emit("error", { message: error.message });
        }
    });
    });

server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);

    cleanupOrphanedRaces();
});

process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    
    // Stop all active timers
    timerService.stopAllTimers();
    
    // Mark all running races as finished
    const runningRaces = raceStore.getAll().filter(r => r.raceStatus !== "scheduled" && r.raceStatus !== "finished" && r.raceStatus !== "ready");
    runningRaces.forEach(race => {
        console.log(`Ending race ${race.id} due to shutdown`);
        try {
            raceStore.finishRace(race.id);
            const updatedRaces = raceStore.getAll();
            // Emit session ended
            io.emit(`session-ended`, {
                endedRace: race,
                nextRace: nextRace,
                proceedToPaddock: !!nextRace,
                raceList: updatedRaces
            });
        } catch (err) {
            // Force update if normal finish fails
            race.raceStatus = 'finished';
        }
    });
    
    process.exit(0);
});

process.on('SIGTERM', () => {
    process.exit(0);
});