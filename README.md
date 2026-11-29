# Chhutti 🏠 — with Onee

A cute little office-hours timer for Chrome. Start it when you reach office, and **Onee** tells you when it's time to go home.

<p>
  <img src="docs/setup.png" width="260" alt="Setup screen">
  <img src="docs/running.png" width="260" alt="Running screen">
  <img src="docs/done.png" width="260" alt="Chhutti screen">
</p>

## Features

- **One-tap start**: pick your shift (7h / 8h / 9h, or adjust in 15 min steps) and hit **Office shuru 🚀**
- **Extra buffer**: 5 min by default, so an 8h shift pings you at **8h 5m**
- **Live countdown** with a progress bar, start time and chhutti time
- **Toolbar badge** showing time left (`4h`, `25m`, then `GO`)
- **Chhutti alert**: a cute chime 🔔, a Chrome notification that stays on screen, and a small celebration window, so you can't miss it even if OS notifications are muted
- **Onee's mood follows your day**: chill while you work, excited in the last hour, celebrating at the end. Click Onee to make it laugh.
- **Daily reset**: yesterday's finished session clears itself. If Chrome was closed when time ran out, you get the alert as soon as it reopens.
- Neobrutalist UI, no tracking and no network calls. Everything stays in `chrome.storage.local`.

## Install

1. Clone this repo
2. Open `chrome://extensions` and turn on **Developer mode**
3. Click **Load unpacked** and select the `src/` folder
4. Pin **Chhutti** to your toolbar

## Usage

1. Open the popup when you reach office
2. Set your shift and extra buffer (both are saved for next time)
3. Click **Office shuru 🚀**
4. Get back to work. Onee pings you when it's chhutti time.

Started by mistake? Click **Reset karo** twice.

### Quick test

After starting a session, open the extension's service worker console from `chrome://extensions` and run:

```js
chrome.alarms.create('chhutti-end', { when: Date.now() + 5000 })
```

## Project structure

```
src/
  manifest.json     MV3 manifest (storage, alarms, notifications, offscreen)
  background.js     Service worker: alarms, badge, notification, celebration window
  store.js          Shared session/settings helpers
  popup.html/js     Main popup
  done.html/js      Celebration window
  offscreen.html/js Plays the chime (service workers can't play audio)
  sounds/chime.wav  Chhutti chime
  styles.css        Neobrutalism styles
  onee/onee.js      Generated Onee avatar runtime (static ES module)
  icons/            Extension icons
scripts/
  build-onee.mjs    Regenerates src/onee/onee.js from the Onee avatar export
```

## Updating the Onee avatar

MV3 extensions can't import Blob URLs, so the avatar export is converted into a static module:

```bash
node scripts/build-onee.mjs /path/to/onee-avatar
```

The folder must contain `avatar-runtime.ts` and `onee.avatar.ts`. Available animations include `idle`, `working`, `excited`, `celebrate`, `laughing`, `happy`, `sleeping` and more.
