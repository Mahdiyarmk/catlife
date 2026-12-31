# CAT LIFE — Online 3D Cat Town (Starter)

A mobile-friendly browser game prototype. Players join one shared town, move their cats around, see other players in real time, and chat.

## Requirements
- Node.js 18 or newer
- Internet connection (the browser loads Three.js from jsDelivr)

## Run locally
1. Extract the ZIP.
2. Open a terminal in the `cat_life_online` folder.
3. Run:
   ```bash
   npm install
   npm start
   ```
4. Open `http://localhost:3000`.

## Test with more than one device
All devices must be on the same Wi-Fi and use the computer's local network address, for example `http://192.168.1.20:3000` (replace with your computer's actual local IP). Allow Node.js through the Windows firewall if prompted.

## Put it online
To let friends connect from anywhere, deploy the Node.js project to a host that supports persistent WebSocket connections (for example a Node app service). Use the public HTTPS URL on every phone. A static-only hosting service is not enough because the game needs the Socket.IO server.

## Current prototype
- Shared 3D town
- Cat avatars with names and different fur colors
- Keyboard movement and mobile joystick
- Real-time player positions
- Simple shared text chat

## Next development milestones
1. Replace placeholder cat geometry with polished animated cat models.
2. Add account/profile, saved cat appearance, and persistent player data.
3. Add homes, furniture, shops, coins, pet-care needs, and activities.
4. Add moderation, rate limits, and privacy controls before public launch.

This is an early prototype, not a finished production game. Do not put private information in chat or usernames.