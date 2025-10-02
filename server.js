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
    if (race.raceStatus !== "scheduled" && race.raceStatus !== "finished") {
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

    socket.on(`schedule-race`, (data) => {
        try {
            const race = raceStore.scheduleRace(data);
            io.emit(`race-scheduled`, race);
        } catch (error) {
            socket.emit(`error`, {message: error.message});
        }
        });

    socket.on(`start-race`, (raceId) => {

        try {

            //gets race without starting it
          const race = raceStore.getRaceById(raceId);
          if(!race) throw new Error(`Race not found!`);

          //checks if another race is already running, should fix the bug
          const runningRaces = raceStore.getAll().filter(r => r.raceStatus !== "scheduled" && r.raceStatus !== "finished");
          if (runningRaces.length > 0) {
            throw new Error(`Another race is already running.`)
          }

          const startedRace = raceStore.startRace(raceId);
          // Initialize lap tracking with race participants
          lapTracking.initializeRaceLapData(raceId, startedRace.participants);

          // Set raceStartTime for each car
          startedRace.participants.forEach(participant => {
              const carData = lapTracking.getDriverLapData(raceId, participant.carNumber);
              if (carData) {
                  carData.raceStartTime = Date.now(); // or use startedRace.startedAt if you want exact race start timestamp
              }
          });


          timerService.startRaceTimer(raceId);
          io.emit(`race-started`, startedRace);
          io.emit('race-status-updated', startedRace);

        } catch (error) {
                socket.emit(`error`, { message: error.message});
            }
        });
                socket.on("setting-curret-racestatus", (raceId) => {
                  try {
                    const deleted = raceStore.deleteRace(raceId);
                    io.emit("race-deleted", deleted);
                  } catch (error) {
                    socket.emit("error", { message: error.message });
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

        if (status == `running` && race.raceStatus != `scheduled`) {
            throw new Error(`cCan only start scheduled races!`);
        }
        if (status == `finished` && race.raceStatus != `running`) {
            throw new Error(`Can only finish running races`);
        }

        race.raceStatus = status;
        raceStore.saveToFile();
        io.emit(`race-status-updated`, race);
    } catch (error) {
        socket.emit(`error`, { message: error.message });
    }
 })
socket.on(`record-lap`, (data) => {
    try {
        const lapData = lapTracking.recordLap(data.raceId, data.carNumber, Date.now());
        const leaderboard = lapTracking.generateLeaderboard(data.raceId);
        // Don't emit lap-recorded here if recordLap already broadcasts it
        // io.emit(`lap-recorded`, lapData);  // Comment this out if duplicate
        io.emit(`leaderboard-update`, leaderboard);
    } catch (error) {
        socket.emit(`error`, { message: error.message });
    }
});

    socket.on(`change-flag`, (data) => {
        try{
            io.emit(`flag-changed`, { flag: data.flag});
        } catch (error) {
            socket.emit(`error`, { message: error.message});
        }
    });

        socket.on(`edit-race`, (data) => {
          try {
            const { raceId, updates } = data;

            const race = raceStore.getRaceById(raceId);
            if (!race) throw new Error(`Race not found!`);

            if (race.raceStatus != `scheduled`) {
                throw new Error(`Can only edit scheduled races!`)
            }

            if (updates.raceName) {
                race.raceName = updates.raceName;
            }

          if (updates.startTime) {
            race.startTime = updates.startTime;
          }

          if (updates.participants) {
            const names = updates.participants.map(p => p.names);
            const uniqueNames = new Set(names);
            if (names.length !== uniqueNames.size) {
                throw new Error(`Each driver name must be different!`);
            }

            race.participants = updates.participants.map((p, index) => ({
                name: p.name,
                carNumber: index + 1
            })); 
          }

          raceStore.saveToFile();

            io.emit(`edit-participant`, race);
          } catch (error) {
            socket.emit(`error`, { message: error.message });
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
        console.log("Ending session");

        timerService.stopRaceTimer(raceId);
        

        const race = raceStore.finishRace(raceId);
        
        // Update driver statistics using the driver store file
        if (race && race.participants) {
            const driverStore = require('./services/driverStore');
            race.participants.forEach(participant => {
                const lapData = lapTracking.getDriverLapData(raceId, participant.carNumber);
                driverStore.updateDriverStats(participant.name, {
                    raceId: raceId,
                    fastestLap: lapData ? lapData.fastestLap : null
                });
            });
        }
        
        // Get next race
        const nextRace = raceStore.getNextRace();
        
        // Clear timer data
        timerService.clearRaceTimer(raceId);

        const updatedRaces = raceStore.getAll();

        // Emit session ended
        io.emit(`session-ended`, {
            endedRace: race,
            nextRace: nextRace,
            proceedToPaddock: !!nextRace,
            raceList: updatedRaces
        });
    } catch (error) {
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
    const runningRaces = raceStore.getAll().filter(r => r.raceStatus !== "scheduled" && r.raceStatus !== "finished");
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