# RACETRACK MANAGEMENT SYSTEM


Welcome to the Racetrack Management system, a real-time management system for Beachside Racetrack, built with Node.js, Socket.IO, and Express. This system allows staff to manage races, track lap times, and provide real-time updates to spectators and drivers!

---

# Features

- **Real-time Race Management**: Start, monitor, and end race sessions with live updates

- **Lap Time Tracking**: Automated lap recording and leaderboard generation

- **Timer System**: Automatic race timers with configurable duration (10 minutes production, 1 minute dev mode)

- **Flag System**: Safety flag controls (Safe, Hazard, Danger, Finish)

- **Driver Statistics**: Persistent driver performance tracking

- **Multi-race Support**: Schedule and manage multiple upcoming races

---
# Prerequisites

- Node.js (v14 or higher)
- npm

## Installation

1. Clone the repository:

```bash
git clone https://gitea.kood.tech/kenetjets/racetrack.git
cd racetrack
```
Install dependencies:
```bash
npm install
```

Create an env file and copy paste this into the file:

```text
receptionist_key=your_receptionist_key
observer_key=your_observer_key
safety_key=your_safety_key
```

<p>Note: Replace the values after = with your chosen passwords.</p>
Example: receptionist_key=123 means the receptionist password is 123.


---
## How to RUN the Program


- 1. Open the terminal
- 2. Write npm start and copy paste the Localhost link into your browser
- 3. If you wish to use the dev mode, then simply write npm run dev

---

## Project routing
```text
| Interface        | Persona           | Route               |
| ---------------- | ----------------- | ------------------- |
| Default          | Public            | `/`                 |
| Front Desk       | Receptionist      | `/front-desk`       |
| Race Control     | Safety Official   | `/race-control`     |
| Lap-line Tracker | Lap-line Observer | `/lap-line-tracker` |
| Leader Board     | Guest             | `/leader-board`     |
| Next Race        | Race Driver       | `/next-race`        |
| Race Countdown   | Race Driver       | `/race-countdown`   |
| Race Flag        | Race Driver       | `/race-flags`       |
```

---

# USAGE GUIDE

### Front Desk - Receptionist

#### Schedule a Race:

- Enter race name
- Add participants (up to 8 drivers)
- Each driver is automatically assigned a car number

#### Edit or Manage Races

- Edit participant names (only for scheduled races)
- Delete upcoming races
- View and manage the full race schedule

---

### Race Control - Safety

#### Start a Race:

- Select race from upcoming list
- Click "**Prepare**"
- Once the race is "Ready", click "**Start Race**" to begin the race timer
- Timer begins automatically
- Race mode changes to "Safe"

#### Control Race Flags:

- **Safe (Green)**: Normal racing conditions
- **Hazard (Yellow)**: Slow down, caution
- **Danger (Red)**: Stop racing immediately
- **Finish (Checkered)**: Race complete, return to pit.

#### End Race Session:

- Click "End Session" after you have set the race to finished.
- Driver statistics are automatically updated
- Scheduled races are shown after the race ends

---

### Lap Line Tracker - Observer

#### Record Laps:
- Press a driver’s button when they cross the lap line
- The first press starts lap 1
- Subsequent presses record lap times
- The leaderboard updates automatically

#### View Current Race

- Displays current lap for each driver
- Shows fastest lap times
- Displays race timer and current flag

---

### Spectators

#### Real-time leaderboard showing:

- Driver rankings by fastest lap time
- Current lap number for each driver
- Fastest lap times
- Remaining race time
- Current race status/flag

---

## Dependencies

- dotenv: 17.2.1
- ejs: 3.1.10
- express: 5.1.0
- express-ejs-layouts: 2.5.1
- express-session: 1.18.2
- socket.io: 4.8.1
- cross-env: 10.1.0