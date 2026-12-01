# elytek

Static 4-page multi-experience site for **ELYTEK TECHNOLOGY** (Commercial Micro-LED Display Architecture, Interactive Kiosks, & Enterprise IT Infrastructure).

## Pages

- `index.html` — Scroll-reactive hero LED canvas, interactive Optical Pitch Lab shader, 6-service command switcher, and real-time Telemetry Bus.
- `services.html` — Interactive 6-panel image-led service gallery (`LED Display Systems`, `Interactive Kiosks`, `Networking & Cabling`, `Server & Continuity`, `Security & Access`, `Managed IT & Hosting`) and filterable/searchable 39-model hardware catalogue (`data/products.json`).
- `our-work.html` — Full-viewport backgroundless 3D WebGL installation spiral overlaying `PORTFOLIO` and aligned 16-photo bento installation gallery.
- `contact.html` — Full-viewport GLSL particle wordmark (`"ELYTEK"`) with smooth cursor-carry wake + architectural project brief console.
- `404.html` — Custom branded fallback page for unknown routes.

## Netlify Deployment

Pre-configured for zero-build static deployment on Netlify:

- `netlify.toml` — Publish root (`.`), CSS/image optimization (with ES module JS bundling disabled), asset caching headers, security headers, clean route aliases, and 404 fallback.
- `_headers` & `_redirects` — Standalone cache-control, security headers, clean route aliases (`/services`, `/our-work`, `/portfolio`, `/contact`), and `404` catch-all.

## Local Preview

Pure static ES module bundle (no build step required):

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/`.
