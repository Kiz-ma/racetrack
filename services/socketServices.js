class socketServices {
  constructor(io) {
    this.io = io;
    this.setupEventHandlers();
  }

  //SocketIO connection established
  setupEventHandlers() {
    this.io.on("connection", (socket) => {
      console.log("A user connected");
      socket.emit("message", "Welcome to the Racetrack!");

      socket.on("disconnect", () => {
        console.log("A user disconnected");
      });
    });
  }

  // Broadcast to ALL connected clients
  broadcast(event, data) {
    this.io.emit(event, data);
  }
  // Send to specific socket
  sendToSocket(socketId, event, data) {
    this.io.to(socketId).emit(event, data);
  }
}

module.exports = socketServices;
