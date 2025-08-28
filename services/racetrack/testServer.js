const express = require(`express`);
const http = require(`http`);
const socketIo = require(`socket.io`);

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static(`public`));

let testRaceState = {
  isActive: false,
  timeRemaining: 0,
  currentFlag: `none`,
};

io.on(`connection`, (socket) => {
    console.log(`client connected: ${socket.id}`);

    socket.emit(`race-state`, testRaceState);

    socket.on(`start-timer`, (data) => {
        testRaceState.isActvie = true;
        testRaceState.timeRemaining = data.duration * 1000;

        const timer = setInterval(() => {
            testRaceState.timeRemaining -= 1000;

            io.emit(`timer-update`, {
                timeRemaining: testRaceState.timeRemaining,
                formattedTime: formatTime(testRaceState.timeRemaining)
            });

            if (testRaceState.timeRemaining <= 0) {
                clearInterval(timer);   
                testRaceState.isActive = false;  
                io.emit(`timer-finished`);
            }
        }, 1000);
    });

    socket.on(`change-flag`, (data) => {
        testRaceState.currentFlag = data.flag;
        io.emit('flag-update', {flag: data.flag});
    });

});

function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2,`0`)}`;
}

//link very important
server.listen(3001, () => {
    console.log(`server running: http://localhost:3001/test.html`);
});