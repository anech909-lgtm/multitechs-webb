# Multi Techs Solutions Website

Static + Python backend multi-page website for Multi Techs Solutions featuring interactive 3D WebGL hero visuals, a 5-stage technology review explorer, filterable demo portfolio and case studies, a full Partnerships portal, persistent light/dark theme toggle, and CSRF-protected form handling.

## Run locally (with backend APIs)

From the project directory, run the zero-dependency Python server (`server.py`):

```powershell
py server.py
```

Open <http://localhost:8000>. Stop the server with `Ctrl+C`.

Backend endpoints:
- `GET /api/health`
- `GET /api/csrf-token`
- `POST /api/partnerships`
- `POST /api/contact`

On static hosts (Netlify / Cloudflare / Apache), `assets/contact-form.js` and `assets/partnership-form.js` automatically fall back to FormSubmit (`info@multitechsolutions.com`).

## Validate JavaScript syntax

```powershell
Get-Content app.js -Raw | node --input-type=commonjs --check
Get-Content scene.js -Raw | node --input-type=commonjs --check
Get-Content assets/contact-form.js -Raw | node --input-type=commonjs --check
Get-Content assets/partnership-form.js -Raw | node --input-type=commonjs --check
```
"# multitechsolution" 
"# multitech" 
