# Gorge Run Online

## Run locally
1. Install Node.js 18 or newer.
2. In this folder: `npm install`, then `npm start`.
3. Open http://localhost:3000. Do not open index.html directly; multiplayer needs the server.
4. Phones on the same Wi-Fi: open `http://YOUR-PC-IP:3000` (allow Node through the firewall).

## Play
Online multiplayer > Create room > Copy room code. Friends open the same address, enter the code and press Join room. Maximum 10 per room.

## Deploy (Render, Railway, Fly.io or a VPS)
1. Push these files to a GitHub repository.
2. On Render: New > Web Service, pick the repo. Build command `npm install`, start command `npm start`.
3. Share the https address it gives you.

Hosting requirements: a long-running Node process with WebSocket support, so static hosts (GitHub Pages, Netlify static) will not work. `PORT` is read from the environment. Run one instance only, because rooms live in memory; a restart closes them. Free tiers may sleep when idle and take a while to wake. The browser also loads Three.js from a CDN.

## What is shared
Players' cars, walking avatars, braking and headlights are synchronised. Traffic, animals, parked cars, doors, weather and time of day stay local to each device.

The server validates the shape and range of updates and limits each player to their own state, but driving physics runs on the client, so it does not stop a modified client from cheating.
