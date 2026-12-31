# Free setup: GitHub Pages + scheduled feed refresh

## 1) Upload the site
- Sign in at https://github.com and create a **Public** repository, e.g. `fc27-intel`.
- Download and unzip `fc27_intel_website_v2.zip` locally.
- Upload all files/folders from the extracted directory to the repository root (not the enclosing folder).
- Commit to the `main` branch.

## 2) Select your own X accounts
- Open `sources.json` in the repository.
- In `x_accounts`, replace the sample usernames with the X handles you want, without `@`.
- Save/commit. You can add or remove handles whenever you want.
- Example: `"x_accounts": ["FutSheriff", "DonkTrading"]` (examples only; choose your own).

## 3) Publish free
- Repository → Settings → Pages.
- Under Build and deployment choose **Deploy from a branch**.
- Select `main` and `/ (root)`, then Save.
- Wait for GitHub Pages to provide your site URL.

## 4) Enable automatic updates
- Repository → Actions → if prompted, enable workflows.
- Open **Update FC 27 feeds** → Run workflow to test manually.
- Workflow is scheduled every 30 minutes and writes newly discovered posts to `data/leaks.json`.
- GitHub Actions schedule can start late or be delayed; it is not guaranteed real-time.

## 5) Change the accounts later
Edit `sources.json` → `x_accounts`, commit changes. The next workflow run uses the updated list.

## Limitations / troubleshooting
- This starter uses the public RSSHub Twitter/X timeline route. Public instances may rate-limit, block GitHub runner requests, or change route behavior. If no posts arrive, check the Actions run log; the source bridge may be unavailable.
- The script stores public posts and links; it does not guarantee that each post is a true upcoming-content leak. Curation/filtering for promo/content reveals can be added as a separate stage.
- Official EA feed and weekly content calendar are not fully automated in this starter; verified official RSS/API sources or a maintained calendar source must be connected separately. No EA AI summary is included.
- For GitHub Pages, the repository must remain public on the Free plan. Never place passwords, API keys or private data in it.
- Schedule is 30 minutes, not instant. GitHub Actions scheduled workflows may be delayed, especially under load.
