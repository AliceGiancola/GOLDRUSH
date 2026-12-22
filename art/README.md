# Artwork for GoldRush

Put picture files in this folder and the game uses them on its own. A file that
is missing keeps the game's built-in drawing, so you can add them one at a time.
Reload the page after adding a file.

## Files

All files are PNG (except the paper card, a JPG) and named exactly as below (lower case).

| File | What it shows | Size |
|---|---|---|
| `tile-hidden.png` | A face-down tile: unexplored rock in the dark of the mine | 240 × 240 |
| `tile-dirt.png` | Plain dug-out earth, nothing worth taking | 240 × 240 |
| `tile-stone.png` | Hard stone, blocks the way | 240 × 240 |
| `tile-copper.png` | A copper vein in the rock | 240 × 240 |
| `tile-silver.png` | A silver vein in the rock | 240 × 240 |
| `tile-gold.png` | A gold vein in the rock | 240 × 240 |
| `tile-<kind>-1.png` … `tile-<kind>-9.png` | Nine variations of any tile above (`hidden`, `dirt`, `stone`, `copper`, `silver`, `gold`). Each square of the board always uses the same one, so the ground doesn't look tiled. They take priority over the single file. | 240 × 240 |
| `paper-card-1.png` … `paper-card-8.png` | The worn old paper behind the player cards, price note, action panel, popups and tutorial: one picture turned and flipped eight ways so the cards don't all look the same. Transparent outside the card's own edge. The outer 34 pixels keep their size; the middle stretches. | any, about 735 × 490 |
| `camp-red.png` | Player 1's camp: a tent and fire, with red canvas or flag | 240 × 240 |
| `camp-blue.png` | Player 2's camp: the same, in blue | 240 × 240 |
| `miner-red.png` | Player 1's miner, full body, standing | 160 × 240, transparent background |
| `miner-blue.png` | Player 2's miner, full body, standing | 160 × 240, transparent background |
| `miner-red-2.png` | Player 1's second miner, the Crew: a different outfit from the first, e.g. miner's helmet with a lamp, overalls in red, shovel | 160 × 240, transparent background |
| `miner-blue-2.png` | Player 2's Crew: the same idea in blue | 160 × 240, transparent background |
| `icon-pick.png`, `icon-cart.png`, `icon-dynamite.png`, `icon-lamp.png`, `icon-miner.png`, `icon-action.png`, `icon-assay.png` | A picture for each shop (and the Assay Office). It shows inside the shop's block of colour on the board, in the shop list, on popups and on the info card. | 160 × 160, transparent background |
| `lobby-computer.png`, `lobby-local.png`, `lobby-online.png` | The pictures on the start screen's "Play against" buttons: the computer, a friend on this device, a friend online | 160 × 160, transparent background |
| `town-assay.png` | Assay Office: where ore is weighed and bought (scales on the sign) | 240 × 240 |
| `shop-pick.png` | Pick shop (mine 2 ore per action) | 240 × 240 |
| `shop-cart.png` | Minecart shop (carry 10 ore) | 240 × 240 |
| `shop-dynamite.png` | Dynamite shop (a blast every 4th turn) | 240 × 240 |
| `shop-lamp.png` | Prospector's Lamp shop (shows hidden ore nearby) | 240 × 240 |
| `shop-miner.png` | Extra Miner shop (a free extra miner) | 240 × 240 |
| `shop-action.png` | Extra Action shop (4 actions per miner) | 240 × 240 |

## What is in the folder now

- `icon-*`, `camp-red`, `camp-blue`, `miner-red`, `miner-red-2`, `miner-blue`, `miner-blue-2`: from the **Worlds Without End** icon pack (Compact edition, PNG 256 px), cropped to the picture and resized. Its licence allows use in games but **not redistributing the original files**. Pack files used: pick `cave_0193`, mine cart `cave_0148`, dynamite `market_0166` (a bundle of candles recoloured as dynamite: dark red sticks with a cream cord, so it stands out on the shop's orange tile and the wicks read as fuses; the pack has no dynamite), lamp `cave_0329`, Extra Miner (helmet) `cave_0353`, Extra Action (hourglass) `camp_0340`, Assay Office (scales) `market_0305`, red tent `camp_0157`, blue tent `camp_0159`, miners `cave_0121` and `cave_0124` (Red), `cave_0105` (holding the pick `cave_0193`, added for the game) and `cave_0112` (Blue). The pack's miners all dress alike, so the game stands each on a disc in their camp's colour and outlines them in it.
- `lobby-computer` (a straw training dummy `camp_0233`), `lobby-local` (the two players' miners side by side, `miner-red` and `miner-blue`, the blue one mirrored), `lobby-online` (a brass compass `cave_0188`): from the same pack, for the start screen.
- `ui-music` (a lute `market_0369`), `ui-sound` (a desk bell `tavern_0285`): the music and sound buttons, from the same pack made into solid dark silhouettes.
- `flag-en`, `flag-it`: the language button's flags (British and Italian), painted for the game to match the pack: waving cloth with soft folds and a dark outline.
- `miner-red-sheet`, `miner-red-2-sheet`, `miner-blue-sheet`, `miner-blue-2-sheet`: animation sheets made from the same four miners, six 160 × 240 frames side by side: 1-2 standing (breathing), 3-4 walking (rocking, lifted), 5-6 swinging the pick (leaning back, then forward). The game uses these when they exist, else the single pictures.
- `event-fever` (gold coins `market_0308`), `event-crash` (gold ore `cave_0275`), `event-silver` (silver coins `market_0309`), `event-boom` (copper ingot `cave_0282`), `event-glut` (copper ore `cave_0274`), `event-strike` (notice board `market_0385`), `event-rumour` (map scroll `cave_0187`): event pictures, 160 × 160, also from the pack.
- `../music/a-town-that-says-yall.mp3` and `../music/song-2.mp3`: the two backing tracks, from *Minstrel's Tales: The Barren Lands* by soopurkul (https://soopurkul.itch.io/minstrels-tales-the-barren-lands).
- `../sfx/`: sound effects. `dig.wav` (digging), `stone.wav` (hitting and breaking stone) and `mine-ore.wav` (mining ore) are `FFS_tile_move_neutral`, `FFS_tile_move_rock` and `FFS_tile_move_metal` from the **Free Fantasy Strategy SFX** pack by Shmank. `sell.wav` and `purchase.wav` (selling ore, buying a shop) are `Sell` and `Purchase` from the **Cute & Cozy UI Audio Free Sample** by **Case Portman Audio** (https://caseportman.itch.io/cute-cozy-ui-sfx-free-sample-pack), whose licence requires this credit. Free Fantasy Strategy SFX: https://shmank.itch.io/free-fantasy-strategy-sound-effects.

- `tile-hidden-1..9`: unexplored ground, cut from `dark-rich-soil-001` (a 1024 × 1024 texture split into a 3 × 3 grid). The game shows it a shade darker than dug dirt.
- `tile-dirt-1..9`: dug-out earth, cut from `muddy-trail-001`.
- `tile-stone-1..9`: stone, cut from `mineral-stone-001`.
- `tile-copper-1..9`, `tile-silver-1..9`, `tile-gold-1..9`: the same nine stone pieces with an ore seam and nuggets painted on in each metal's colour.
- `paper-card-1..8`: an old paper card (`download.jpg`), with the yellow taken out, the background around it cut away, then turned and flipped into eight versions.

## Notes for the artist

- **Style:** match the reference pictures. They are mid-1800s printed ephemera:
  hand-engraved and woodcut-style line work, cross-hatching for shade, a
  slightly uneven hand-inked line, and muted hand-tinted colour on aged paper.
  Not clean vector or computer-drawn line art.
- **Tiles** fill the whole square (no transparent edges) and are seen from
  straight above or as a flat card. They are shown small (about 60 pixels),
  so keep the main shape bold and readable; the three metals must be easy to
  tell apart at a glance: copper is orange-brown, silver is pale grey-white,
  gold is bright yellow.
- **Miners** are a prospector: hat, beard or moustache, braces, boots, a pick
  or shovel. Both miners can share one drawing, but the red one wears red (shirt
  or bandana) and the blue one wears blue, so they can't be mixed up. The game
  shows each figure as it is, with no badge.
- Keep the feet at the bottom edge of the picture: the figure stands in the
  lower-right corner of the tile.
- Square tiles are cropped to fit if they are not exactly square.
- **Shops** are drawn by the game as plain blocks of colour on the dirt, from the palette in the GR2 folder: Pick sage #7FB088, Mine Cart Limeade #C9D763, Dynamite salmon #F6967C (far from the Red player's #A8321E, and dark red dynamite stands out on it), Prospector's Lamp Lemon Curd #FADD8B, Extra Miner dusky rose #A65587, Extra Action sky blue #5B93DE. Their lightness steps down evenly from Lamp (lightest) through Mine Cart, Dynamite, Pick and Extra Action to Extra Miner (darkest), so they differ even in black and white; all of them are light enough for dark text. Shop pictures, if you add them, should keep those colours so players can tell them apart.
- **Buildings** (the Assay Office and the shops) are frontier false-front shops, seen from the front. Make
  each one easy to tell apart at a glance (its sign or something in the window
  shows the upgrade). Leave the top edge fairly plain: the game draws the
  owner's red or blue flag and frame over the picture.
- `title-sticker.png`: the GOLDRUSH title from the team's Canva design (its two words closed up into one), cut out as a solid sticker with small gaps and holes in the outline filled: the gold wordmark with a thick border following the letters, filled with a top-to-bottom gradient: soft pastel pink #E4CCE1 at the top to pale blue #C4D5F2 at the bottom, fitted to the letters so both ends show in full. Also the logo at the top left, and a thin gold rim. Shown on the welcome screen.
- `icon-goldrush-32.png`, `-180.png`, `-512.png`: the browser icon, the "G" of the title cut out as its own sticker with the same border (the 180 one, for phones' home screens, sits on the table brown).
- `../fonts/GoldRush-Regular.ttf`: the GoldRush display font, made from the same wordmark. Used for the big titles, cash and prices. Player names use Rye (Google Fonts), the western wood type closest to the logo's lettering.
- Text font: Crimson Pro (a book serif, loaded from Google Fonts) for all the text: buttons, labels, shop names and descriptions. The GoldRush font is the accent: headings, titles, cash and prices; player names are in Rye.
