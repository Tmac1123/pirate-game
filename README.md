# Marrowtide: game and party server

This folder is the whole game in one package. `server.js` hands out the game from `public/` and runs the party
relay on the same address, so whoever opens the site can make or join a party with no setup.

## Run it on your computer
    npm install
    npm start            # then open http://localhost:8080

## Put it online (Render, free)
1. Put this folder in a GitHub repository (github.com, New repository, then "uploading an existing file" and drag in everything here, `public` folder included).
2. On render.com: New, Web Service, pick the repository. Build command `npm install`, start command `npm start`, plan Free. (Or New, Blueprint: `render.yaml` fills this in.)
3. Render gives you an address like `https://marrowtide.onrender.com`. That address is the game, and parties work on it.
4. Your own domain: in Render, Settings, Custom Domains, add `marrowtide.com` and `www.marrowtide.com`, then add the DNS records Render shows you at the place you bought the domain.

The free plan sleeps after 15 minutes with nobody playing; the first visit after that takes about a minute to wake it.
A paid instance (about $7 a month) stays awake.

## How a party works
1. One player picks **Create a party** and gets a random 5-letter code. Friends pick **Join a party** and type it. Up to 3 captains.
2. Everyone waits on a lobby island (with skeletons to fight). The host can press Start once at least 2 are in.
3. Everyone votes: **Team waves** (all on one ship) or **Free-for-all** (a ship each, first to 5 sinkings). Most votes wins, a tie is random, the vote lasts 15 seconds at most.
4. When the match ends, everyone returns to the lobby. If the host leaves, the next player becomes host.

## Feedback log
The in-game Feedback button sends its text here. It is appended to `feedback.log` next to `server.js`
(on Render's free plan this file is wiped when the service restarts).

## Safety
Messages are size-limited (24 KB) and rate-limited (90 per second). Only known message types are relayed, and host-only
types are accepted from the host alone. Names are stripped to letters, numbers and a few symbols. Files are only served
from `public/`. No accounts, nothing stored except `feedback.log`.
