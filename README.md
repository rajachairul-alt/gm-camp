# GM Camp: 30-Day Chess Training

A Progressive Web App (PWA) that runs in any browser, installs on Android like a normal app, and keeps working offline.

## What's inside
- **30-day programme**: 4 weeks (Tactics → Openings → Strategy, Attack & Defence → Endgames & Final Exam), with a daily lesson and tasks that tick off automatically.
- **Play the GM**: a built-in chess engine with 5 levels (Beginner to GM Mode), bullet/blitz/rapid/classical clocks, and games from a standard, opening, endgame or custom FEN start.
- **Live coach**: grades every move (Best / Good / Inaccuracy / Mistake / Blunder), shows the best move and the line, flags hanging pieces, and has an *Opponent's threat* button (the opponent's plan plus advice to defend or counterattack). Also hints, takebacks and PGN export.
- **Tactics**: 623 puzzles mined from engine games and verified with Stockfish 16 (forks, pins, discovered attacks, mates in 1–3, back rank, sacrifices, defence, long calculation, promotion), an Elo puzzle rating, and **Puzzle Rush** (3 or 5 minutes).
- **Openings**: 10 repertoire lines for White and Black, with notes.
- **Endgames**: 8 drills (K+Q, K+R, opposition, Lucena, Philidor, pawn breakthrough, and more).
- **Stats**: accuracy by theme, game history, weakest themes.

All data lives on the device (localStorage). No server, no account, no build step.

---

## Step 1: Put the project on GitHub

You need a free GitHub account (https://github.com/signup).

### Option A: in the browser (no Git needed)
1. Unzip `gm-camp.zip`.
2. Go to https://github.com/new.
3. Repository name: `gm-camp`. Choose **Public** or **Private**. Leave "Add a README" **unchecked**. Click **Create repository**.
4. On the new repo's page, click **uploading an existing file**.
5. Open the unzipped `gm-camp` folder, select **everything inside it** (including the `icons` folder) and drag it onto the page.
   - Drag the folder's *contents*, not the folder itself, so `index.html` ends up at the top level of the repo.
6. Scroll down and click **Commit changes**.

### Option B: with Git on the command line
```bash
# 1. Unzip and enter the folder
unzip gm-camp.zip
cd gm-camp

# 2. Create the local repository
git init
git add .
git commit -m "GM Camp: 30-day chess training app"
git branch -M main

# 3. Create an empty repo named gm-camp at https://github.com/new (no README), then:
git remote add origin https://github.com/YOUR-USERNAME/gm-camp.git
git push -u origin main
```
Replace `YOUR-USERNAME` with your GitHub username. When Git asks for a password, use a **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens), not your account password.

Check: on GitHub you should see `index.html`, `app.js`, `engine.js`, `icons/` etc. at the top level of the repo.

---

## Step 2: Deploy on Vercel

1. Go to https://vercel.com/signup and choose **Continue with GitHub**.
2. Click **Add New… → Project**.
3. Find `gm-camp` in the list and click **Import**. (If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to the repo.)
4. Settings:
   - **Framework Preset:** `Other`
   - **Root Directory:** `./` (leave as is)
   - **Build Command:** leave empty
   - **Output Directory:** leave empty
5. Click **Deploy**. After about 30 seconds you get a URL like `https://gm-camp-xyz.vercel.app`.

From now on, every change you push to GitHub (or upload through the browser) redeploys automatically.

**No GitHub at all?** Install the CLI and deploy the folder directly:
```bash
npm i -g vercel
cd gm-camp
vercel --prod
```

---

## Step 3: Install on Android
1. Open your Vercel URL in **Chrome** on Android.
2. Tap **📲 Install app** on the home screen of the app, or Chrome menu ⋮ → **Install app** / **Add to Home screen**.
3. The GM Camp icon appears on your home screen and opens full-screen, even offline.

Want an **APK** for the Play Store? Go to https://www.pwabuilder.com, paste your Vercel URL → **Package for stores** → **Android**.

---

## Updating the app
- Edit files on GitHub (pencil icon) or push a new commit; Vercel redeploys.
- After changing files, bump `CACHE` in `sw.js` (for example `gmcamp-v2` → `gmcamp-v3`) so installed copies pick up the new version.
- To change the lessons, edit `curriculum.js`.

## Run locally
```bash
npx serve .        # or: python3 -m http.server 8000
```
Then open http://localhost:3000 (or :8000).

## Files
| File | Purpose |
|---|---|
| `index.html` | Layout & styles |
| `app.js` | App logic, coach, all modes |
| `engine.js` | Chess engine (full rules + alpha-beta AI) |
| `worker.js` | Runs the AI in the background so the UI stays smooth |
| `data.js` | Tactics puzzles, openings, endgames |
| `curriculum.js` | The 30-day curriculum (easy to edit) |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: offline support & installation |
| `vercel.json` | Cache headers for the service worker |
