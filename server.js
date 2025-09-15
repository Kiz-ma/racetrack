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
          const race = raceStore.startRace(raceId);

          // Initialize lap tracking with race participants
          lapTracking.initializeRaceLapData(raceId, race.participants);
          
          timerService.startRaceTimer(raceId);
          io.emit(`race-started`, race);
        } catch (error) {
                socket.emit(`error`, { message: error.message});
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
        
  
    socket.on(`record-lap`, (data) => {
        try {
            const lapData = lapTracking.recordLap(data.raceId, data.carNumber, Date.now());
            const leaderboard = lapTracking.generateLeaderboard(data.raceId);
            io.emit(`lap-recorded`, lapData);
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

                const race = raceStore.finishRace(raceId);

                const nextRace = raceStore.getNextRace();

                timerService.clearRaceTimer(raceId);

                io.emit(`session-ended`, {
                    endedRace: race,
                    nextRace: nextRace,
                    proceedToPaddock: !!nextRace
                });
            } catch (error) {
                socket.emit(`error`, { message: error.message });
              }
            });
        
    });

server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
