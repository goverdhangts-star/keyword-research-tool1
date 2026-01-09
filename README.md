# Free Keyword Research Tool

A lightweight, local-hosted SEO Keyword Research Utility built with Bootstrap 5 and JavaScript. Powered by the RapidAPI SEO Keyword Research API.

## Features
- **Keyword Ideas**: Generates 100+ related keywords from a seed term.
- **Data Metrics**: Shows Search Volume, CPC, and Competition.
- **Intent Detection**: Automatically classifies intent (Informational, Transactional, etc.).
- **Volume Badges**: Visual indicators (🔥 Very High to 📉 Very Low).
- **Export**: Download results as CSV or copy to clipboard.
- **Responsive**: Fully optimized for mobile and desktop.

## Setup & Usage

1. **Clone or Download** this repository.
2. **Open `index.html`** in any modern web browser.
3. **Enter a keyword** (e.g., "running shoes") and click **Find**.
4. **Note**: The tool is configured for **India (IN)** data by default.

## Configuration
- The API settings are located in `js/app.js`.
- You may need to replace the `API_KEY` if the current one hits its rate limits.
- Currently uses the `keynew.php` endpoint from the RapidAPI provider.

## Tech Stack
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Framework**: Bootstrap 5.3
- **Icons**: Google Fonts (Inter)

## Disclaimer
Search volume data is provided by third-party APIs and may differ from official Google Keyword Planner data.
