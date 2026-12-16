# Grid & BESS Asset Dashboard

An interactive, auto-refreshing dashboard for tracking grid and Battery Energy Storage System (BESS) assets.
Built with plain HTML, CSS and JavaScript, with Chart.js for the charts.

> **Demo project.** All data in `data.json` is fictional sample data.

## Features
- KPI cards: total assets, active, in maintenance, faults, total capacity, average health
- Status doughnut chart and asset health bar chart
- Searchable, filterable and sortable asset table
- Maintenance due-soon highlighting
- Auto-refresh every 60 seconds, plus a manual refresh button
- Friendly error message if data cannot be loaded

## Project files
| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `style.css` | Styling and responsive layout |
| `app.js` | Loads `data.json`, renders KPIs, charts and table |
| `data.json` | Sample asset data |

## Run locally
1. Install VS Code and the **Live Server** extension.
2. Open this folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server**.

Opening `index.html` by double-clicking will not load the data, because browsers block `fetch` from local files.

## Publish with GitHub Pages
1. Push these files to a public GitHub repository.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After a minute or two the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Data format
`data.json` is a list of assets:

```json
{
  "AssetID": "GRD-001",
  "AssetName": "Northfield Substation",
  "Type": "Grid",
  "Location": "Pune",
  "Status": "Active",
  "CapacityMW": 120,
  "HealthPercent": 94,
  "NextMaintenance": "2027-02-15"
}
```

- `Type`: `Grid` or `BESS`
- `Status`: `Active`, `Maintenance` or `Fault`
- `NextMaintenance`: date in `YYYY-MM-DD` format

## Architecture (planned)
Power Apps (data entry) > SharePoint list > Power Automate scheduled flow > `data.json` in this repo > GitHub Pages dashboard.

The Power Apps and SharePoint parts are built separately; this repository contains the public dashboard.

## Screenshots
Add screenshots of the dashboard and your Power Apps app here.
