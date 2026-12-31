# FC 27 Intel — free starter website

A responsive fan-made dashboard with separate sections for:
- Weekly content/event outlook
- Early-content leaks from X/Twitter accounts
- Official EA announcements
- Weekly trading calendar

## Time handling
The trading schedule uses `Europe/London` as the canonical timezone, including UK daylight-saving changes. The Friday 6PM countdown targets the same absolute instant worldwide; browsers may show the visitor's local clock separately.

## Run locally
Open `index.html` in a browser. For local JSON feed loading, use a local static server (for example `python -m http.server`).

## Deploy free
1. Create a public GitHub repository and upload these files.
2. Go to Settings → Pages → deploy from the `main` branch / root.
3. Your site will be published on GitHub Pages.

## Feed setup
`data/leaks.json`, `data/official.json`, and `data/weekly.json` are the data endpoints the site reads. Add JSON arrays, for example:

```json
[
  {
    "title": "New promo player reveal",
    "description": "A source posted an early reveal of an upcoming item.",
    "url": "https://x.com/account/status/123",
    "date": "2027-01-02T18:00:00Z"
  }
]
```

## Important limitation
This starter is the website/front-end, not a fully reliable X crawler. X's official API access may cost money, and scraping public pages/RSS mirrors can break or be blocked. To automate ingestion at zero cost, a separate scheduled GitHub Actions workflow needs to be configured around accessible RSS feeds or a public-source bridge. The included feed files keep leaks, EA posts and weekly schedule separate. Do not publish API secrets in this repository.

## Source lists
Edit `config.js` to add the X accounts and official EA source URLs. Actual monitored handles and the desired feed bridge still need to be supplied/configured.
