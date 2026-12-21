# Artwork for Calaveras County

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
| `paper-card.jpg` | The worn old paper behind the player cards, shop list, popups and tutorial. Its edge (the outer 34 pixels) keeps its size; the middle stretches. | any, about 735 × 490 |
| `camp-red.png` | Player 1's camp: a tent and fire, with red canvas or flag | 240 × 240 |
| `camp-blue.png` | Player 2's camp: the same, in blue | 240 × 240 |
| `miner-red.png` | Player 1's miner, full body, standing | 160 × 240, transparent background |
| `miner-blue.png` | Player 2's miner, full body, standing | 160 × 240, transparent background |
| `miner-red-2.png` | Player 1's second miner, the Crew: a different outfit from the first, e.g. miner's helmet with a lamp, overalls in red, shovel | 160 × 240, transparent background |
| `miner-blue-2.png` | Player 2's Crew: the same idea in blue | 160 × 240, transparent background |
| `town-assay.png` | Assay Office: where ore is weighed and bought (scales on the sign) | 240 × 240 |
| `shop-pick.png` | Pick shop (mine 2 ore per action) | 240 × 240 |
| `shop-cart.png` | Minecart shop (carry 10 ore) | 240 × 240 |
| `shop-dynamite.png` | Dynamite shop (a blast every 3rd turn) | 240 × 240 |
| `shop-stakes.png` | Stakes shop (claim stakes on veins) | 240 × 240 |
| `shop-miner.png` | Extra Miner shop (a free extra miner) | 240 × 240 |
| `shop-action.png` | Extra Action shop (4 actions per miner) | 240 × 240 |

## What is in the folder now

- `tile-hidden-1..9`: unexplored ground, cut from `dark-rich-soil-001` (a 1024 × 1024 texture split into a 3 × 3 grid). The game shows it a shade darker than dug dirt.
- `tile-dirt-1..9`: dug-out earth, cut from `muddy-trail-001`.
- `tile-stone-1..9`: stone, cut from `mineral-stone-001`.
- `tile-copper-1..9`, `tile-silver-1..9`, `tile-gold-1..9`: the same nine stone pieces with an ore seam and nuggets painted on in each metal's colour.
- `paper-card.jpg`: an old paper card, with the yellow taken out so it reads as aged off-white.

## Notes for the artist

- **Style:** match the reference pictures. They are 1849 printed ephemera:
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
  adds a small 1 or 2 badge beside each figure as well.
- Keep the feet at the bottom edge of the picture: the figure stands in the
  lower-right corner of the tile.
- Square tiles are cropped to fit if they are not exactly square.
- **Shops** each have their own colour and roof shape in the game (Pick slate grey, Mine Cart green, Dynamite orange, Stakes mustard, Extra Miner purple, Extra Action teal). Keep those colours so players can tell them apart, and paint the shop's name on a board across the bottom, as the built-in drawings do.
- **Buildings** (the Assay Office and the shops) are frontier false-front shops, seen from the front. Make
  each one easy to tell apart at a glance (its sign or something in the window
  shows the upgrade). Leave the top edge fairly plain: the game draws the
  owner's red or blue flag and frame over the picture.
