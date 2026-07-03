# LanternSafeWatch

**LanternSafeWatch** is a community safety notification website that helps neighbors stay informed about local incidents. The public-facing app is branded as **Lantern** — *Lighting up your streets*.

## Features

- **Postal code crime alerts** — Subscribe to email notifications for incidents near your postal code or ZIP, with configurable radius
- **Interactive map** — View and submit community safety reports pinned to real locations
- **Photo & video upload** — Attach up to 5 images or videos per report (images up to 10 MB, videos up to 50 MB)
- **Email notifications** — SMTP-powered alerts when new reports match subscriber areas
- **Social sharing** — Share reports to social platforms with pre-filled captions and Instagram integration
- **Feedback system** — Users can submit feedback; admins can review and resolve messages
- **Admin dashboard** — Manage reports, moderate content, and handle feedback

## Tech Stack

- Python 3 / Flask
- SQLite (`reports.db`)
- Leaflet map (OpenStreetMap)
- Vanilla JavaScript frontend

## Quick Start

```bash
cd lanternsafewatch
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000 in your browser.

### Production

```bash
gunicorn app:app --bind 0.0.0.0:$PORT --timeout 120
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: `5000`) |
| `LANTERN_SECRET_KEY` | Flask session secret key |
| `LANTERN_ADMIN_USERNAME` | Admin login username |
| `LANTERN_ADMIN_PASSWORD` | Admin login password |
| `MAIL_ENABLED` | Set to `true` to enable email alerts |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP port (default: `587`) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `SMTP_FROM` | Sender address (default: `alerts@lantern.local`) |
| `SMTP_USE_TLS` | Enable TLS (default: `true`) |

## Project Structure

```
lanternsafewatch/
├── app.py              # Flask application and API routes
├── reports.db          # SQLite database
├── requirements.txt    # Python dependencies
├── Procfile            # Heroku / PaaS process definition
├── static/
│   ├── css/style.css
│   └── js/
│       ├── app.js      # Main frontend logic
│       └── admin.js    # Admin dashboard logic
├── templates/          # HTML templates
└── uploads/            # User-uploaded media
```

## License

MIT — see [LICENSE](LICENSE).