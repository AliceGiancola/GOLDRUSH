# Calaveras County

A two-player mining game for the browser: dig for ore, sell it at the Assay Office,
and use the money to buy up the shops dotted around the mountain. Own 4 of the 6 shops to win, or bankrupt
your rival.

## Play

Play it online at **https://alicegiancola.github.io/Hackathon_Game/**, or open `index.html` in any modern browser. There is nothing to install or build.

The start screen asks for your name and who you play against:

- **The computer.**
- **A friend here:** two people share one screen.
- **A friend online:** one player clicks **Host a game** and reads out the 5-letter code; the other enters it and clicks **Join**. The two browsers connect directly (through the free [PeerJS](https://peerjs.com) service), so both need internet access. This works from the GitHub Pages site and from a local copy of `index.html`.

## Publishing

The site is served by GitHub Pages from the `main` branch: in the repository's **Settings → Pages**, set **Source** to *Deploy from a branch*, **Branch** to `main` and the folder to `/ (root)`. Each push to `main` updates the site within a minute or two.

## Rules

See [RULES.md](RULES.md).

## Files

| File | Contents |
|---|---|
| `index.html` | Page layout |
| `style.css` | Look and feel |
| `game.js` | Game rules, state and drawing |
| `art/` | Optional hand-made pictures for tiles, camps, shops and miners: see [art/README.md](art/README.md) |
