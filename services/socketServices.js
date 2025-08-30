class socketSerices {
    constructio(io) {
        this.io = io;
        this.setupEventHandlers();
    }

    //SocketIO connection established
setupEventHandlers(){
    io.on('connection', (socket) => {
          console.log('A user connected');
           socket.emit('message', 'Welcome to the Racetrack!');

    socket.on('disconnect', () => {
        console.log('A user disconnected');
    });
});

}

broadcastToAll(event,data) {
    this.io.emit(event, data);
}
sendToSocket(socketId,event,data) {
    this.io.emit(socketId).emit(event,data);
}

}

module.exports = socketSerices;
