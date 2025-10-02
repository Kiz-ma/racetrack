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

const app = require("./app");
const driverStore = require("./services/driverStore");
app.use(express.json());
app.use(express.static(`public`));

// Create HTTP server
const server = http.createServer(app);
const io = socketIO(server);

const port = 3000;

const socketService = new socketServices(io);
//timer service was not working, bandaid solution to get the timer to stop after ending session.
const timerService = new TimerService(socketService, (raceId) => {

  try {
    console.log(`Auto-finishing race ${raceId} due to timer expiration`);


    const race = raceStore.getRaceById(raceId);
    if (!race || race.raceStatus !== "running") {
      console.log(`Race ${raceId} already finished, skipping auto-finish`);
      return;
    }


    const finishedRace = raceStore.finishRace(raceId);

    if (finishedRace && finishedRace.participants) {
      const driverStore = require(`./services/driverStore`);
      finishedRace.participants.forEach((participant) => {
        const lapData = lapTracking.getDriverLapData(
          raceId,
          participant.carNumber
        );
        driverStore.updateDriverStats(participant.name, {
          raceId: raceId,
          fastestLap: lapData ? lapData.fastestLap : null,
        });
      });
    }
  } catch (error) {
    console.error(`Error auto finishing race:`, error.message);
  }
});
const fileStorage = new (require('./services/fileStorageService'))();
const lapTracking = new LapTrackingService(socketService, null, fileStorage);

function cleanupOrphanedRaces() {
  const allRaces = raceStore.getAll();
  let cleanedCount = 0;

  allRaces.forEach((race) => {
    if (race.raceStatus === "running") {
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

  const runningRace = raceStore.getAll().filter(r => r.raceStatus === `running`);
    runningRace.forEach((race) => {
    lapTracking.initializeRaceLapData(race.id, race.participants);
      console.log(`Reinitialized lap tracking for race ${race.id}`);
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

        //checks if another timer is running.
        if (timerService.isTimerActive(raceId)) {
            throw new Error('Race timer is already running!');
        }

          //checks if another race is already running, should fix the bug
          const runningRaces = raceStore.getAll().filter(r => r.raceStatus == `running`);
          if (runningRaces.length > 0) {
            throw new Error(`Another race is already running.`)
          }

          const startedRace = raceStore.startRace(raceId);
          // Initialize lap tracking with race participants
          lapTracking.initializeRaceLapData(raceId, startedRace.participants);
          
          // runningRaces.forEach((race) => {
          //   // reinitialize lap tracking for races
          //   lapTracking.initializeRaceLapData(race.id, race.participants);
          //   console.log(`Reinitialized lap tracking for race ${race.id}`);
          // });


          timerService.startRaceTimer(raceId);
          io.emit(`race-started`, startedRace);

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

    socket.on("create-race", (raceId) => {           
        try {
        const create = raceStore.scheduleRace(raceId);
             io.emit("race-created", create);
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
            throw new Error(`Can only start scheduled races!`);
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
 });

socket.on(`record-lap`, (data) => {
    try {

      const race = raceStore.getRaceById(data.raceId);
      if (race && race.raceStatus !== `running`) {
        throw new Error(`Race is not active!`);
      }
        const lapData = lapTracking.recordLap(data.raceId, data.carNumber, Date.now());
        const leaderboard = lapTracking.generateLeaderboard(data.raceId);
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

    //Expired timer doesnt fucking work lmfao

/*   socketService.io.on("timer-expired", (data) => {
      try {
        // Automatically finish the race when timer expires
        const race = raceStore.finishRace(data.raceId);

        if (race) {
          console.log(
            `Race ${data.raceId} auto-finished due to timer expiration`
          );

          // Update driver stats if you want
          if (race.participants) {
            const driverStore = require("./services/driverStore");
            race.participants.forEach((participant) => {
              const lapData = lapTracking.getDriverLapData(
                data.raceId,
                participant.carNumber
              );
              driverStore.updateDriverStats(participant.name, {
                raceId: data.raceId,
                fastestLap: lapData ? lapData.fastestLap : null,
              });
            });
          }
        }
      } catch (error) {
        console.error("Error auto-finishing race:", error.message);
      }
    });
*/

socket.on(`end-session`, (raceId) => {
    try {
       console.log(`Attempting to stop timer for race ${raceId}`);
      timerService.stopRaceTimer(raceId);
      console.log(`Timer stopped for race ${raceId}`);

      const race = raceStore.finishRace(raceId);

      // Update driver statistics using the driver store file
      if (race && race.participants) {
        const driverStore = require("./services/driverStore");
        race.participants.forEach((participant) => {
          const lapData = lapTracking.getDriverLapData(
            raceId,
            participant.carNumber
          );
          driverStore.updateDriverStats(participant.name, {
            raceId: raceId,
            fastestLap: lapData ? lapData.fastestLap : null,
          });
        });
      }

      //Clear lap tracking data for ended race
      lapTracking.raceLapData.delete(raceId);

      // Get next race
      const nextRace = raceStore.getNextRace();

      // Clear timer data
      timerService.clearRaceTimer(raceId);

      // Emit session ended
      io.emit(`session-ended`, {
        endedRace: race,
        nextRace: nextRace,
        proceedToPaddock: !!nextRace,
      });
    } catch (error) {
        socket.emit(`error`, { message: error.message });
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
    const runningRaces = raceStore.getAll().filter(r => r.raceStatus === 'running');
    runningRaces.forEach(race => {
        console.log(`Ending race ${race.id} due to shutdown`);
        try {
            raceStore.finishRace(race.id);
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