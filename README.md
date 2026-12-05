# Dawn of Rising

A browser strategy-game prototype. Select an Outpost, Road, or Bridge, move over the terrain to preview it, then click to hold the plan at that position. Confirm construction to dispatch the architect; the architect walks to the site while progress is shown. Use **Deconstruct** and click a completed object to remove it.

Build a Barracks from the inventory, click the completed Barracks on the map, then choose **Train Warrior**. Training takes two seconds and completed Warriors appear beside the Barracks.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To play from another device on the same network, open the Vite **Network** URL using this computer's LAN IP address (for example, `http://192.168.0.4:5173`). Allow Node.js/Vite through the Windows firewall on private networks if prompted. Run `npm test` for the focused construction and inventory checks, or `npm run build` to create a production build in `dist/`.
