# !!! - RACETRACK MANAGEMENT SYSTEM - !!!


Welcome to the Racetrack Management system, a real-time management system for Beachside Racetrack, built with Node.js, Socket.IO, and Express. This system allows staff to manage races, track lap times, and provide real-time updates to spectators and drivers!

====================================================================================
# !!! - Features - !!!

- **Real-time Race Management**: Start, monitor, and end race sessions with live updates

- **Lap Time Tracking**: Automated lap recording and leaderboard generation

- **Timer System**: Automatic race timers with configurable duration (10 minutes production, 1 minute dev mode)

- **Flag System**: Safety flag controls (Safe, Hazard, Danger, Finish)

- **Driver Statistics**: Persistent driver performance tracking

- **Multi-race Support**: Schedule and manage multiple upcoming races

====================================================================================
# !!! - Prerequisites - !!!

- Node.js (v14 or higher)
- npm

## !!! - Installation - !!!

1. Clone the repository:

git clone https://gitea.kood.tech/kenetjets/racetrack.git
cd racetrack

Install dependencies:
npm install

Create an env file and copy paste this into the file:

receptionist_key=your_receptionist_key
observer_key=your_observer_key
safety_key=your_safety_key

Note: Replace the values after = with your chosen passwords.
Example: receptionist_key=123 means the receptionist password is 123.


====================================================================================
## !!! - How to RUN the Program - !!!


- 1. Open the terminal
- 2. Write npm start and copy paste the Localhost link into your browser
- 3. If you wish to use the dev mode, then simply write npm dev mode

====================================================================================
## !!! - USAGE GUIDE - !!!

--Front Desk--

Schedule a Race:

Enter race name
Add participants (up to 8 drivers)
Each driver is automatically assigned a car number

====================================================================================

--Race Control--

Edit participant names (only for scheduled races)
Delete upcoming races
View list of scheduled races

====================================================================================

--Race Control--

Start a Race:

Select race from upcoming list
Click "Start Race"
Timer begins automatically
Race mode changes to "Safe"

====================================================================================

--Control Race Flags--

Safe (Green): Normal racing conditions
Hazard (Yellow): Slow down, caution
Danger (Red): Stop racing immediately
Finish (Checkered): Race complete, return to pit

====================================================================================

--End Race Session--

Click "End Session" after race finishes
Driver statistics are automatically updated
Next scheduled race is queued

====================================================================================

--Lap Observer--

Record Laps:

Large buttons for each car (1-8)
Press button when car crosses lap line
First crossing starts lap 1
Subsequent crossings record lap times
Leaderboard updates automatically

====================================================================================

--View Current Race--

See current lap for each driver
View fastest lap times
Monitor race timer

====================================================================================

--Spectators--

Real-time leaderboard showing:

Driver rankings by fastest lap time
Current lap number for each driver
Fastest lap times
Remaining race time
Current flag status