# Dawn of Rising

A browser strategy-game prototype. Start with one Warrior alongside your architect. Select an Outpost, Road, or Bridge, move over the terrain to preview it, then click to hold the plan at that position. Confirm construction to dispatch the architect; the architect walks to the site while progress is shown. Use **Deconstruct** and click a completed object to remove it.

Build a Barracks from the inventory, click the completed Barracks on the map, then choose **Train Warrior**. Training consumes 3 Bread and takes two seconds; completed Warriors appear beside the Barracks. Choose **Set rally point** to have new Warriors appear at a selected map location instead; set it again to change the destination. Warriors have 50 HP and regenerate 1 HP every five seconds while injured. They move toward and automatically attack reachable Wolves once per second. Click a Warrior to see its target, level, and XP. Each hit grants 1 XP; the first level takes 10 XP, later levels need 1.2 times as much XP, and every level adds 1 damage and 10 maximum HP. Bread healing can be set to **Auto** (consumes Bread only when the reserve exceeds 5), **On**, or **Off** using the Bread healing button. A resting Warrior consumes at most one Bread per rest to heal to full when the selected mode allows it. Kill fatigue decreases by 0.1 seconds per level from its five-second base. At level 5, Warriors unlock Stomp: 8 area damage within 60 units every five seconds, independently of sword attacks. Housing trains Farmers for 1 Bread, also in two seconds.

Build Housing to train Farmers, then place Farms near a Well to grow Crops. A Watermill near the river consumes 2 Crops to produce 1 Grain per 3-second cycle. Each Bakery consumes 5 Grain to bake 1 loaf of Bread per 10-second cycle. Build and select a Market to sell Crops (+10), Grain (+25), or Bread (+50) for supplies, buy Bread for 75 supplies, or hire a Warrior for 1,000 supplies. Trades are one item at a time.

Wolves spawn in packs of three at random intervals of 20–30 seconds. Each has 10 HP, moves toward targets, and attacks Warriors first, then Farms, Housing, and other completed structures for 1 damage every 2.5 seconds. Warriors deal 3–5 damage per second, with a 5% chance to deal 7 damage. Attacks display a brief hit effect. Resting Warriors show an overhead `zZz` countdown. Select a Warrior to see its target's remaining HP and XP progress. Use the mouse wheel or a two-finger pinch to zoom in or out over the map; when zoomed in, drag with the mouse or one finger to pan. The river blocks movement and construction routes unless a completed Bridge spans that crossing.

Use **Save game** and **Load game** to keep or restore your settlement in this browser. Saves include resources, structures, units, and ongoing work; temporary placement and selection modes are cleared when loading. Use **Download save + trace** to export a JSON file with the current save and recent Warrior/Wolf combat state and targets for troubleshooting.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To play from another device on the same network, open the Vite **Network** URL using this computer's LAN IP address (for example, `http://192.168.0.4:5173`). Allow Node.js/Vite through the Windows firewall on private networks if prompted. Run `npm test` for the focused construction and inventory checks, or `npm run build` to create a production build in `dist/`.
