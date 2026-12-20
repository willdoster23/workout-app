# Training Log

A workout tracker for iPhone. It runs offline from your home screen and backs up your data to a private GitHub repo.

## One-time setup (about 10 minutes)

### 1. Put the app on GitHub Pages
1. On GitHub, create a **public** repo named `workout-app`.
2. Upload everything in this folder to it: drag and drop on the repo page, or use git (see the end of this file).
3. In the repo, go to **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**.
4. After a minute the app is live at **https://willdoster23.github.io/workout-app/**

### 2. Make the private data repo
1. Create a **private** repo named `workout-data`. Tick **"Add a README"** so it isn't empty.

### 3. Make an access token that can only touch that repo
1. Go to https://github.com/settings/personal-access-tokens/new (a fine-grained token).
2. Name: `training-log`. Expiration: the longest it offers.
3. **Repository access → Only select repositories → `workout-data`**
4. **Permissions → Repository permissions → Contents → Read and write**
5. Click Generate, then copy the token (it starts with `github_pat_`).

### 4. Install it on your iPhone
1. Open https://willdoster23.github.io/workout-app/ in **Safari**.
2. Tap **Share → Add to Home Screen**.
3. **From now on, open it only from the home screen icon.** The icon app and a Safari tab keep separate data.
4. In the app, go to **Settings**, paste the token, and tap **Save and sync now**. The status should say "Synced just now", and `workouts.json` appears in your `workout-data` repo.

## Getting your data on your computer
```
git clone https://github.com/willdoster23/workout-data.git
cd workout-data
git pull        # run this whenever you want the latest
```
Every sync is a commit, so the repo history works as a backup of every version.

The app also has **Settings → Export backup file** if you ever want a copy without GitHub.

## Changing locations or workout types
Edit `js/config.js`, then push to the `workout-app` repo. The phone picks up the change on its next launch or the one after, because it loads from its offline copy first.

## Pushing changes with git (instead of uploading by hand)
```
cd workout-app
git init -b main
git add .
git commit -m "Training Log"
git remote add origin https://github.com/willdoster23/workout-app.git
git push -u origin main
```
After that, publishing changes is just `git add . && git commit -m "..." && git push`.

## Working on it with Claude
`CLAUDE.md` has the file map, data format and rules, and Claude Code loads it automatically. To keep usage low, start a fresh session for each change and name the area, e.g. *"In the workout screen, make the set inputs bigger"* or *"Add a rest timer to workout.js"*.
