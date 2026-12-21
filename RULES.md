# Gold Rush: Rules

Two prospectors share one mountain. Dig, mine, haul ore back to camp and sell it.
**Win** by reaching **$1,000**, or by leaving your rival unable to pay wages.

## Setup

- The board is an **8×8 grid**. Player 1 (Red Camp) is in the top-left corner. Player 2 (Blue Camp) is in the bottom-right corner.
- Every other tile starts **face-down**. The layout is random but mirrored, so both players get an identical mountain.
- The 62 hidden tiles are:

  | Tile | Count | Notes |
  |---|---|---|
  | Dirt | 28 | Open ground |
  | Stone | 14 | Takes a second dig to clear |
  | Copper vein | 8 | $15 per ore |
  | Silver vein | 4 | $40 per ore |
  | Gold vein | 4 | $90 per ore |
  | Cave-in | 4 | Ends your turn when dug |

- The tiles next to each camp are always dirt, so both players have a safe start.
- Each player starts with **$300** and **1 miner** at their camp.

## Turns

- Player 1 takes a turn, then Player 2. That makes one **round**.
- On your turn you have **3 action points (AP)**. Unused AP is lost.

| Action | Cost | What it does |
|---|---|---|
| **Move** | 1 AP | Move one miner to a neighbouring tile (up, down, left or right). The tile must be face-up and not stone. You can't enter your rival's camp. |
| **Dig** | 1 AP | Flip a face-down tile next to one of your miners. If it's stone, dig it again to turn it into dirt. |
| **Mine** | 1 AP | A miner standing on a vein takes 1 ore, or 2 with a Steel Pick, if it has room to carry it. |
| **Haul** | 1 AP | A miner standing in your camp sells all the ore it carries. |
| **Buy** | free | Buy an upgrade from the shop, any time during your turn. |
| **Blast** | 1 AP | Use a stick of Dynamite (see Upgrades). |

- Each miner can carry **2 ore**, or **6** with a Mine Cart. Ore isn't money until it's hauled to camp and sold.
- **Cave-in:** if you dig a cave-in, your turn ends immediately and the tile becomes dirt.

## Veins

- Each vein can be mined **5 times**. After that it runs dry and turns into dirt. A counter on the tile shows how many times it has been mined.
- **Veins can grow, once.** Each of the mountain's original veins can spread **one time per game**. At the start of each round, every face-up original vein that hasn't spread yet has a **1 in 3 chance** to pick a neighbouring tile (face-down or dirt) to spread into at the end of the round. The board shows these targets as dashed outlines, so both players can see them coming.
- A vein that grew out of another vein never spreads, so no metal takes over the board.
- A vein that runs dry during the round doesn't spread.
- The new tile becomes a fresh vein of the same metal. If it was face-down, it stays face-down until someone digs it.

## Upgrades

Upgrades belong to the player, so they apply to all of that player's miners.

| Upgrade | Price | Effect |
|---|---|---|
| **Steel Pick** | $60 | Mine 2 ore per action instead of 1. |
| **Mine Cart** | $80 | Each miner carries 6 ore instead of 2. |
| **Second Miner** | $120 | A second miner appears in your camp. Maximum 2 miners. Adds $7 to your wages. |
| **Dynamite** | $40 each | Costs 1 AP to use. Pick a tile up to 2 steps from one of your miners: the 3×3 area around it is flipped face-up and all stone in it is cleared. A cave-in hit by a blast collapses harmlessly. Any **rival miner** caught in the blast is sent back to their camp and loses the ore it was carrying. |

## Money and wages

- At the **end of every round**, each player pays **$7 per miner** in wages.
- **Hired miner quits:** if you can't pay your Second Miner, he quits and leaves the board, along with any ore he was carrying. You then pay wages for the miner you have left.
- **Bankrupt:** if you can't pay even your first miner's wages, you lose.
  - If both players go bankrupt in the same round, whoever had more cash before wages wins. If that's equal too, it's a draw.
- **Win:** the moment a sale takes you to **$1,000 or more**, you win.
- **No round limit.** Play on until someone wins. The **End game** button (click it twice to confirm) ends the game at once: the player with the most cash wins. **New game** also asks for a second click while a game is running.

## Events

From round 2 on, each round has a **1 in 7 chance** of an event card; most rounds are quiet. An event applies to that round only. The deck holds one of each card and is reshuffled once all 7 have been drawn.

| Event | Effect |
|---|---|
| Gold Fever | Gold sells for $135. |
| Copper Glut | Copper sells for $7. |
| Silver Rush | Silver sells for $60. |
| Miners' Strike | Wages are doubled. |
| Tax Collector | Each player pays 10% of their cash now, rounded down. |
| Assayer's Tip | Two random face-down tiles are flipped. A cave-in flipped this way is safely shored up and becomes dirt. |
| Rockslide | One random face-up dirt tile with no miner on it turns to stone. |

## Computer opponent

Use the **Player 2** button at the top of the screen to have the computer play Player 2. The game remembers this choice. You can switch at any time, even in the middle of a game.

The computer plays by the same rules and sees the same board. It:
- buys the Steel Pick first, then the Mine Cart, a Second Miner and Dynamite, always keeping enough cash for two rounds of wages;
- digs toward the nearest vein it can see, mines until its load is full, then walks home to sell;
- heads home early if selling would win the game or if it's running short of wage money;
- throws Dynamite at your miner when it is carrying 2 or more ore and is in range.

## Artwork

The tile, camp and miner pictures can be replaced with hand-made art. See [art/README.md](art/README.md) for the file names and sizes. Any picture that's missing uses the built-in drawing.
