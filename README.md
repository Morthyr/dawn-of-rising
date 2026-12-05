# Dawn of Rising

A browser strategy-game prototype. Select an Outpost, Road, or Bridge, move over the terrain to preview it, then click to hold the plan at that position. Confirm construction to dispatch the architect; the architect walks to the site while progress is shown. Use **Deconstruct** and click a completed object to remove it.

Build a Barracks from the inventory, click the completed Barracks on the map, then choose **Train Warrior**. Training consumes 3 Bread and takes two seconds; completed Warriors appear beside the Barracks. Choose **Set rally point** to have new Warriors appear at a selected map location instead; set it again to change the destination. Housing trains Farmers for 1 Bread, also in two seconds.

Build Housing to train Farmers, then place Farms near a Well to grow Crops. A Watermill near the river consumes 2 Crops to produce 1 Grain per 3-second cycle. Each Bakery consumes 5 Grain to bake 1 loaf of Bread per 10-second cycle. Build and select a Market to sell Crops (+10), Grain (+25), or Bread (+50) for supplies, or buy Bread for 75 supplies. Trades are one item at a time.

Use **Save game** and **Load game** to keep or restore your settlement in this browser. Saves include resources, structures, units, and ongoing work; temporary placement and selection modes are cleared when loading.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To play from another device on the same network, open the Vite **Network** URL using this computer's LAN IP address (for example, `http://192.168.0.4:5173`). Allow Node.js/Vite through the Windows firewall on private networks if prompted. Run `npm test` for the focused construction and inventory checks, or `npm run build` to create a production build in `dist/`.
