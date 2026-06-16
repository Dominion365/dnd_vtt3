# D&D VTT WebSocket Server

WebSocket server for D&D Virtual Tabletop with support for both local network and online (internet) play.

## Quick Start

```bash
cd server
npm install
npm start
```

## Running Modes

### Local Network (Default)
```bash
npm start
# Server runs on ws://localhost:8080
# All players must be on the same LAN/WiFi
```

### Online Mode (Internet Play)
```bash
npm run online
# Server runs locally AND opens a public tunnel
# Share the generated URL with remote players
```

You can also start the server normally and enable online mode from the in-game Network Menu.

## Configuration

### Port
```bash
# Via environment variable
PORT=9090 npm start

# Via command line argument
node server.js 9090

# Online mode with custom port
node server.js 9090 --online
```

## API Endpoints

The server also provides HTTP API endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/status` | GET | Server status, room count, player count, tunnel info |
| `/api/tunnel` | GET | Current tunnel status |
| `/api/tunnel/open` | POST | Open online tunnel |
| `/api/tunnel/close` | POST | Close online tunnel |

### Example: Open tunnel via API
```bash
curl -X POST http://localhost:8080/api/tunnel/open
```

## How Online Mode Works

1. **Host** starts the server locally (`npm start`)
2. **Host** connects via the in-game Network Menu
3. **Host** clicks "Go Online" in the Online Mode panel
4. Server creates a public tunnel via [localtunnel](https://localtunnel.me)
5. A `wss://` URL is generated and displayed
6. **Host** shares this URL with remote players
7. **Remote players** paste the URL into their "Server URL" field and connect

### Important Notes
- The tunnel URL changes each time you enable online mode
- Online mode requires an internet connection on the host machine
- Latency will be higher for online play compared to LAN
- The tunnel is powered by localtunnel.me (free service)
- If the tunnel disconnects, you can re-enable it from the Network Menu

## WebSocket Messages

### Tunnel-related messages (client → server)
- `OPEN_TUNNEL` - Request server to open online tunnel
- `CLOSE_TUNNEL` - Request server to close online tunnel
- `GET_TUNNEL_STATUS` - Request current tunnel status

### Tunnel-related messages (server → client)
- `TUNNEL_STATUS` - Broadcast tunnel status updates to all clients
- `TUNNEL_OPENED` - Sent to requesting client when tunnel opens
- `TUNNEL_CLOSED` - Sent to requesting client when tunnel closes
- `TUNNEL_ERROR` - Sent when tunnel operation fails

## Features

- **Role-based access control** (Observer/Player/Gamemaster)
- **Room management** with random codes and passwords
- **Online mode** via localtunnel for internet play
- **Persistent rooms** (cleanup after 30min inactivity)
- **Role switching** during session
- **State synchronization** for all game actions
- **HTTP API** for server management
- **Heartbeat** system for connection monitoring