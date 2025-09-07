const http = require("http");
const socketIO = require("socket.io");
const express = require("express"); 
const SocketService = require("./socketServices");
const TimerService = require("./timerService");

const app = express(); 
app.use(express.static("."));

const server = http.createServer(app); 
const io = socketIO(server);

const socketService = new SocketService(io);
const timerService = new TimerService(socketService);

console.log("Testing service integration...");

server.listen(3002, () => {
  console.log("Test server running on port 3002");
});

server.on("error", (err) => {
  console.error("Server error:", err);
});
