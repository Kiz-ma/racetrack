const TimerService = require("./timerService");

// Mock socket service
const mockSocket = {
  broadcast: (event, data) => console.log(`Broadcasting: ${event}`, data),
};

const timerService = new TimerService(mockSocket);

// Test basic functionality
console.log("Testing timer service...");
timerService.startRaceTimer(1);
console.log("Timer active:", timerService.isTimerActive(1));
