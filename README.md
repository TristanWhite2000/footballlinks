# Football Links

A two-game football connections board game, played against a friend or the computer. Data comes from Wikipedia.

## Put it online free with GitHub Pages
1. Create a free account at github.com and click New repository. Name it e.g. `football-links`, set it Public.
2. Click "uploading an existing file", drag in everything in this folder (including the hidden `.github` folder), and commit.
3. Go to Settings > Pages. Under Build and deployment choose Deploy from a branch, branch `main`, folder `/ (root)`, and Save.
4. After a minute the game is live at `https://YOUR-USERNAME.github.io/football-links/`.

To update later, edit or upload files on GitHub; it republishes automatically. There is no cost per update.

## Data refresh
`.github/workflows/refresh-data.yml` re-runs the data pipeline in `data-pipeline/` every Monday and commits any changes. Run it manually from the Actions tab. Check the pipeline README before the first run; if the workflow fails, the site keeps working with the existing `data.json`.
If you change `data.json`, bump the `?v=` number in `app.js`'s fetch so browsers reload it.
