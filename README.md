# Zhe Gao · 高喆

A bilingual portfolio about quantitative research at Fudan University. The site explores three questions through small, interactive models.

| Research note | Try this |
| --- | --- |
| Price discovery | Shift the bond series in time and compare it with the ETF. |
| Order book | Increase the quantity ahead of an order and watch its first fill move later. |
| Term structure | Move the long end of a yield curve while holding the short end fixed. |

All charts use illustrative data generated in the browser. No real orders, holdings, or market data are included.

## Run locally

Open `index.html` directly, or serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit `http://127.0.0.1:8000/`. No package installation, build step, or environment variables are required.

## Controls

- Drag the landscape or focus it and use the left and right arrow keys. Home resets the viewing angle.
- Use the scene arrows to switch landscapes. Pause stops the automatic motion. The site respects the system’s reduced motion preference.
- Switch between 中文 and English in the header. Open a research note to change a parameter. Press Escape to close it.

## Implementation

- `index.html` holds the primary content and semantic navigation.
- `style.css` defines the layout and mobile views. `mark.svg` is the site mark.
- `terrain.js` generates ridged height fields and projects them onto a canvas with a software renderer.
- `main.js` handles the language toggle, navigation and interactive SVG charts.

The site uses system fonts and local assets. It has no analytics, external scripts or application backend.
