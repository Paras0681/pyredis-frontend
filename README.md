# pyredis frontend
![pyredis-demo page](image.png)
A React + Vite terminal UI using xterm.js. It is intentionally a thin client:
commands are sent as plain text over WebSocket, and text responses are printed
in the terminal.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

## WebSocket bridge contract (initial draft)

- Browser connects to `ws://localhost:8765` by default.
- On Enter, the terminal sends one command line as a WebSocket text frame,
  e.g. `PING` or `SET name Alice`.
- The bridge returns one text frame containing the command response.
- The bridge is responsible for parsing the command line, encoding it as RESP,
  sending it to the pyredis TCP server, reading the RESP response, and
  converting it to readable text.

This is a deliberately small initial contract. We can refine framing, errors,
authentication, and multi-line/binary handling when implementing the bridge.

Set `VITE_WS_URL` to change the bridge address. For a deployed HTTPS site,
use a secure `wss://` URL.