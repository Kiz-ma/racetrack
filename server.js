const http = require('http');
const socketIO = require('socket.io');
const dotenv = require('dotenv');
const app = require('./app')

const port = 3000;

// Load .env file
//TEST COMMENT
dotenv.config();

// Create HTTP server
const server = http.createServer(app);
const io = socketIO(server);

// SocketIO events
io.on('connection', (socket) => {
    console.log('A user connected');
    socket.emit('message', 'Welcome to the Racetrack!');
    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
