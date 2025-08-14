const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const dotenv = require('dotenv');

// Load .env file
dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.get('/', (req, res) => {
    res.send('<h1>Racetrack server is running!</h1>');
});

app.use(express.static('public'));

io.on('connection', (socket) => {
    console.log('A user connected');
    socket.emit('message', 'Welcome to the Racetrack!');
    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

server.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});
