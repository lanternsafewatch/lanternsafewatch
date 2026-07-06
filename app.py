import json
import logging
import os
import re
import smtplib
import sqlite3
import ssl
import uuid
from datetime import datetime, timedelta
from email.message import EmailMessage
from pathlib import Path
from urllib import parse as urlparse
from urllib import request as urlrequest

from functools import wraps

from flask import Flask, jsonify, make_response, render_template, request, session, url_for

app = Flask(__name__)
app.secret_key = os.environ.get("LANTERN_SECRET_KEY") or os.urandom(32).hex()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
ADMIN_USERNAME = os.environ.get("LANTERN_ADMIN_USERNAME", "admin").strip()
ADMIN_PASSWORD = os.environ.get("LANTERN_ADMIN_PASSWORD", "Metallica@$69").strip()
REPORT_STATUSES = {"active", "hidden"}
CRIME_TYPES = {"Theft", "Vandalism", "Vehicle break-in", "Stolen package", "Trespassing", "Other"}
MESSAGE_STATUSES = {"open", "resolved"}
MAX_FEEDBACK_MESSAGE_LEN = 2000
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
POSTAL_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9\s\-]{2,10}$")
BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "reports.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


SAMPLE_REPORTS = [
    {
        "location_name": "Main St & 5th Ave, Manhattan",
        "latitude": 40.7128,
        "longitude": -74.006,
        "crime_type": "Theft",
        "description": "Wallet stolen from jacket pocket while waiting at a crosswalk.",
        "incident_date": "2026-06-20",
        "incident_time": "18:30",
    },
    {
        "location_name": "Times Square, New York",
        "latitude": 40.758,
        "longitude": -73.9855,
        "crime_type": "Vandalism",
        "description": "Fresh graffiti tags found on a storefront shutter overnight.",
        "incident_date": "2026-06-22",
        "incident_time": "02:15",
    },
    {
        "location_name": "West 14th St, Chelsea",
        "latitude": 40.7411,
        "longitude": -74.0048,
        "crime_type": "Vehicle break-in",
        "description": "Car window smashed and items taken from the back seat.",
        "incident_date": "2026-06-21",
        "incident_time": "23:45",
    },
    {
        "location_name": "Brooklyn Heights Promenade",
        "latitude": 40.6964,
        "longitude": -73.9973,
        "crime_type": "Stolen package",
        "description": "Porch pirate grabbed a delivery box minutes after drop-off.",
        "incident_date": "2026-06-23",
        "incident_time": "14:10",
    },
    {
        "location_name": "Park Slope, Brooklyn",
        "latitude": 40.6710,
        "longitude": -73.9814,
        "crime_type": "Trespassing",
        "description": "Unknown person seen entering a backyard through a side gate.",
        "incident_date": "2026-06-19",
        "incident_time": "01:20",
    },
    {
        "location_name": "Union Square, Manhattan",
        "latitude": 40.7359,
        "longitude": -73.9911,
        "crime_type": "Other",
        "description": "Verbal incident reported near the subway entrance.",
        "incident_date": "2026-06-24",
        "incident_time": "17:05",
    },
    {
        "location_name": "East Village, Manhattan",
        "latitude": 40.7265,
        "longitude": -73.9815,
        "crime_type": "Theft",
        "description": "Bicycle lock cut and bike taken from a street rack.",
        "incident_date": "2026-06-18",
        "incident_time": "06:40",
    },
    {
        "location_name": "Financial District, Manhattan",
        "latitude": 40.7075,
        "longitude": -74.0089,
        "crime_type": "Other",
        "description": "Suspicious activity reported near an ATM — person loitering for over an hour.",
        "incident_date": "2026-06-17",
        "incident_time": "21:30",
    },
    {
        "location_name": "Williamsburg, Brooklyn",
        "latitude": 40.7081,
        "longitude": -73.9571,
        "crime_type": "Stolen package",
        "description": "Two packages missing from an apartment building lobby.",
        "incident_date": "2026-06-16",
        "incident_time": "11:55",
    },
    {
        "location_name": "Upper West Side, Manhattan",
        "latitude": 40.7870,
        "longitude": -73.9754,
        "crime_type": "Trespassing",
        "description": "Someone attempted to open a ground-floor apartment window.",
        "incident_date": "2026-06-15",
        "incident_time": "03:10",
    },
]


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                location_name TEXT NOT NULL,
                latitude REAL,
                longitude REAL,
                crime_type TEXT NOT NULL,
                description TEXT NOT NULL,
                incident_date TEXT NOT NULL,
                incident_time TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS area_alert_subscriptions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                radius_km REAL NOT NULL,
                location_label TEXT,
                unsubscribe_token TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL,
                UNIQUE(email, latitude, longitude, radius_km)
            )
        """)
        _migrate_postal_alert_subscriptions(conn)
        _ensure_alert_subscription_columns(conn)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS correction_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                report_id INTEGER,
                email TEXT,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'open',
                admin_reply TEXT,
                created_at TEXT NOT NULL,
                resolved_at TEXT,
                FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE SET NULL
            )
        """)
        _ensure_reports_columns(conn)
        _migrate_legacy_media(conn)
        _migrate_vehicle_crime_type(conn)
        _migrate_package_crime_type(conn)
        _seed_sample_reports(conn)
        conn.commit()


def _migrate_postal_alert_subscriptions(conn):
    old_table = conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='postal_alert_subscriptions'"
    ).fetchone()
    if not old_table:
        return
    conn.execute("DROP TABLE postal_alert_subscriptions")


def _ensure_alert_subscription_columns(conn):
    columns = {
        row[1] for row in conn.execute("PRAGMA table_info(area_alert_subscriptions)").fetchall()
    }
    if "postal_code" not in columns:
        conn.execute("ALTER TABLE area_alert_subscriptions ADD COLUMN postal_code TEXT")


def _ensure_reports_columns(conn):
    columns = {
        row[1] for row in conn.execute("PRAGMA table_info(reports)").fetchall()
    }
    if "postal_code" not in columns:
        conn.execute("ALTER TABLE reports ADD COLUMN postal_code TEXT")
    if "status" not in columns:
        conn.execute("ALTER TABLE reports ADD COLUMN status TEXT NOT NULL DEFAULT 'active'")
    if "moderation_note" not in columns:
        conn.execute("ALTER TABLE reports ADD COLUMN moderation_note TEXT")
    if "moderated_at" not in columns:
        conn.execute("ALTER TABLE reports ADD COLUMN moderated_at TEXT")
    if "has_photo_reference" not in columns:
        conn.execute(
            "ALTER TABLE reports ADD COLUMN has_photo_reference INTEGER NOT NULL DEFAULT 0"
        )
    if "has_video_reference" not in columns:
        conn.execute(
            "ALTER TABLE reports ADD COLUMN has_video_reference INTEGER NOT NULL DEFAULT 0"
        )


def _parse_bool(value):
    if value is None:
        return False
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("true", "1", "yes", "on")


def _migrate_vehicle_crime_type(conn):
    conn.execute(
        "UPDATE reports SET crime_type = 'Vehicle break-in' WHERE crime_type = 'Vehicle'"
    )


def _migrate_package_crime_type(conn):
    conn.execute(
        """
        UPDATE reports
        SET crime_type = 'Stolen package'
        WHERE crime_type IN ('Package', 'Package theft', 'Package stolen')
        """
    )


def _migrate_legacy_media(conn):
    table = conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='report_media'"
    ).fetchone()
    if not table:
        return

    rows = conn.execute(
        "SELECT report_id, media_type FROM report_media"
    ).fetchall()
    for row in rows:
        if row["media_type"] == "image":
            conn.execute(
                "UPDATE reports SET has_photo_reference = 1 WHERE id = ?",
                (row["report_id"],),
            )
        elif row["media_type"] == "video":
            conn.execute(
                "UPDATE reports SET has_video_reference = 1 WHERE id = ?",
                (row["report_id"],),
            )
    conn.execute("DROP TABLE report_media")


def _seed_sample_reports(conn):
    count = conn.execute(
        "SELECT COUNT(*) FROM reports WHERE latitude IS NOT NULL AND longitude IS NOT NULL"
    ).fetchone()[0]
    if count >= len(SAMPLE_REPORTS):
        return

    now = datetime.utcnow().isoformat()
    for sample in SAMPLE_REPORTS:
        exists = conn.execute(
            """
            SELECT 1 FROM reports
            WHERE location_name = ? AND crime_type = ? AND incident_date = ?
            """,
            (sample["location_name"], sample["crime_type"], sample["incident_date"]),
        ).fetchone()
        if exists:
            continue

        conn.execute(
            """
            INSERT INTO reports
                (location_name, latitude, longitude, crime_type, description,
                 incident_date, incident_time, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sample["location_name"],
                sample["latitude"],
                sample["longitude"],
                sample["crime_type"],
                sample["description"],
                sample["incident_date"],
                sample["incident_time"],
                now,
            ),
        )


def _admin_configured():
    return bool(ADMIN_USERNAME and ADMIN_PASSWORD)


def _admin_authenticated():
    return session.get("admin_authenticated") is True


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not _admin_configured():
            return jsonify({"error": "Admin access is not configured."}), 503
        if not _admin_authenticated():
            return jsonify({"error": "Authentication required."}), 401
        return view(*args, **kwargs)

    return wrapped


def _public_report_filter():
    return "(status IS NULL OR status = 'active')"


def _is_recent_report(report, hours=48):
    created_at = report.get("created_at")
    if not created_at:
        return False
    try:
        created = datetime.fromisoformat(str(created_at))
    except ValueError:
        return False
    return datetime.utcnow() - created <= timedelta(hours=hours)


def _geocode_location_name(location_name):
    query = str(location_name or "").strip()
    if not query:
        return None
    try:
        results = _nominatim_search({"q": query, "format": "json", "limit": 1})
        if results:
            return float(results[0]["lat"]), float(results[0]["lon"])
    except Exception as exc:
        app.logger.warning("Geocode lookup failed for %r: %s", query, exc)
    return None


def _row_to_report(row):
    report = dict(row)
    if not report.get("status"):
        report["status"] = "active"
    report["has_photo_reference"] = bool(report.get("has_photo_reference"))
    report["has_video_reference"] = bool(report.get("has_video_reference"))
    return report


def _row_to_feedback(row):
    item = dict(row)
    if not item.get("status"):
        item["status"] = "open"
    return item


def _attach_report_summary(conn, feedback_items):
    report_ids = [c["report_id"] for c in feedback_items if c.get("report_id")]
    if not report_ids:
        for item in feedback_items:
            item["report"] = None
        return feedback_items

    placeholders = ",".join("?" * len(report_ids))
    rows = conn.execute(
        f"""
        SELECT id, location_name, crime_type, incident_date, incident_time
        FROM reports
        WHERE id IN ({placeholders})
        """,
        report_ids,
    ).fetchall()
    by_id = {row["id"]: dict(row) for row in rows}
    for item in feedback_items:
        rid = item.get("report_id")
        item["report"] = by_id.get(rid)
    return feedback_items


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/reports", methods=["GET"])
def list_reports():
    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)
    radius_km = request.args.get("radius", default=15, type=float)
    postal_raw = str(request.args.get("postal_code", "")).strip()

    with get_db() as conn:
        rows = conn.execute(
            f"""
            SELECT * FROM reports
            WHERE {_public_report_filter()}
            ORDER BY created_at DESC, incident_date DESC, incident_time DESC
            """
        ).fetchall()

    reports = [_row_to_report(row) for row in rows]

    def within_radius(report, center_lat, center_lng, radius):
        report_lat = report.get("latitude")
        report_lng = report.get("longitude")
        if report_lat is None or report_lng is None:
            return False
        return _haversine_km(center_lat, center_lng, report_lat, report_lng) <= radius

    def keep_for_location_filter(report, center_lat, center_lng, radius):
        return _is_recent_report(report) or within_radius(report, center_lat, center_lng, radius)

    if postal_raw:
        normalized_postal = _normalize_postal_code(postal_raw)
        coords = _geocode_postal_code(postal_raw) if normalized_postal else None
        if coords:
            lat, lng = coords
            reports = [
                r for r in reports
                if keep_for_location_filter(r, lat, lng, radius_km)
            ]
        elif normalized_postal:
            reports = [
                r for r in reports
                if _normalize_postal_code(r.get("postal_code") or "") == normalized_postal
                or _is_recent_report(r)
            ]
        else:
            reports = []
    elif lat is not None and lng is not None:
        reports = [
            r for r in reports
            if keep_for_location_filter(r, lat, lng, radius_km)
        ]

    return jsonify(reports)


@app.route("/api/reports", methods=["POST"])
def create_report():
    data = request.get_json() if request.is_json else request.form

    required = ["location_name", "crime_type", "description", "incident_date", "incident_time"]
    missing = [f for f in required if not str(data.get(f, "")).strip()]
    if missing:
        app.logger.warning("Report submission rejected, missing fields: %s", ", ".join(missing))
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    crime_type = str(data["crime_type"]).strip()
    if crime_type not in CRIME_TYPES:
        app.logger.warning("Report submission rejected, invalid crime type: %s", crime_type)
        return jsonify({"error": f"Invalid incident type: {crime_type}"}), 400

    has_photo_reference = _parse_bool(data.get("has_photo_reference"))
    has_video_reference = _parse_bool(data.get("has_video_reference"))

    lat = data.get("latitude")
    lng = data.get("longitude")
    try:
        lat = float(lat) if lat not in (None, "") else None
        lng = float(lng) if lng not in (None, "") else None
    except (TypeError, ValueError):
        lat, lng = None, None

    location_name = str(data["location_name"]).strip()
    if lat is None or lng is None:
        geocoded = _geocode_location_name(location_name)
        if geocoded:
            lat, lng = geocoded
            app.logger.info("Geocoded report location %r to %s, %s", location_name, lat, lng)
        else:
            app.logger.warning("Report submission rejected, no coordinates for %r", location_name)
            return jsonify({
                "error": "Could not determine map coordinates for this location. Set your location or try a more specific address.",
            }), 400

    submitted_postal = str(data.get("postal_code", "")).strip()
    postal_code = (
        _normalize_postal_code(submitted_postal)
        if submitted_postal and _is_valid_postal_code(submitted_postal)
        else _resolve_postal_code(lat, lng, location_name)
    )

    created_at = datetime.utcnow().isoformat()

    try:
        with get_db() as conn:
            cursor = conn.execute(
                """
                INSERT INTO reports
                    (location_name, latitude, longitude, crime_type, description,
                     incident_date, incident_time, created_at, postal_code, status,
                     has_photo_reference, has_video_reference)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    location_name,
                    lat,
                    lng,
                    crime_type,
                    str(data["description"]).strip(),
                    str(data["incident_date"]).strip(),
                    str(data["incident_time"]).strip(),
                    created_at,
                    postal_code,
                    "active",
                    int(has_photo_reference),
                    int(has_video_reference),
                ),
            )
            report_id = cursor.lastrowid
            conn.commit()
            row = conn.execute("SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
            if not row:
                raise RuntimeError(f"Inserted report {report_id} could not be read back")
            report = _row_to_report(row)

        app.logger.info(
            "Created report id=%s status=%s location=%r lat=%s lng=%s",
            report["id"],
            report.get("status"),
            location_name,
            lat,
            lng,
        )
    except Exception as exc:
        app.logger.exception("Failed to create report for %r: %s", location_name, exc)
        return jsonify({"error": "Failed to save report. Please try again."}), 500

    try:
        _notify_area_subscribers(report)
    except Exception as exc:
        app.logger.error(
            "Subscriber notification failed for report %s: %s",
            report["id"],
            exc,
            exc_info=True,
        )

    return jsonify(report), 201


@app.route("/admin")
def admin_page():
    authenticated = _admin_authenticated()
    response = make_response(
        render_template(
            "admin.html",
            admin_configured=_admin_configured(),
            authenticated=authenticated,
            admin_username=session.get("admin_username") if authenticated else None,
        )
    )
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    return response


@app.route("/api/admin/session", methods=["GET"])
def admin_session():
    return jsonify({
        "authenticated": _admin_authenticated(),
        "configured": _admin_configured(),
        "username": session.get("admin_username"),
    })


@app.route("/api/admin/login", methods=["POST"])
def admin_login():
    if not _admin_configured():
        return jsonify({"error": "Admin access is not configured."}), 503

    data = request.get_json() or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    if username != ADMIN_USERNAME or password != ADMIN_PASSWORD:
        return jsonify({"error": "Invalid username or password."}), 401

    session["admin_authenticated"] = True
    session["admin_username"] = username
    session.permanent = True
    return jsonify({"ok": True, "username": username})


@app.route("/api/admin/logout", methods=["POST"])
def admin_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/feedback", methods=["POST"])
def create_feedback():
    data = request.get_json() or {}
    message = str(data.get("message", "")).strip()
    email = str(data.get("email", "")).strip().lower() or None
    report_id = data.get("report_id")

    if not message:
        return jsonify({"error": "Please enter your feedback message."}), 400
    if len(message) > MAX_FEEDBACK_MESSAGE_LEN:
        return jsonify({"error": f"Message is too long (max {MAX_FEEDBACK_MESSAGE_LEN} characters)."}), 400
    if email and not _is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400

    parsed_report_id = None
    if report_id not in (None, ""):
        try:
            parsed_report_id = int(report_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Report number must be a valid number."}), 400

    with get_db() as conn:
        if parsed_report_id is not None:
            exists = conn.execute("SELECT id FROM reports WHERE id = ?", (parsed_report_id,)).fetchone()
            if not exists:
                return jsonify({"error": "That report number was not found."}), 404

        now = datetime.utcnow().isoformat()
        cursor = conn.execute(
            """
            INSERT INTO correction_requests
                (report_id, email, message, status, created_at)
            VALUES (?, ?, ?, 'open', ?)
            """,
            (parsed_report_id, email, message, now),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM correction_requests WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        feedback = _row_to_feedback(row)
        _attach_report_summary(conn, [feedback])

    return jsonify({
        "ok": True,
        "message": "Thanks for your feedback — the admin has received your message.",
        "feedback": feedback,
    }), 201


@app.route("/api/admin/stats", methods=["GET"])
@admin_required
def admin_stats():
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status IS NULL OR status = 'active' THEN 1 ELSE 0 END) AS active,
                SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden
            FROM reports
            """
        ).fetchone()
        open_feedback = conn.execute(
            "SELECT COUNT(*) FROM correction_requests WHERE status = 'open'"
        ).fetchone()[0]
    stats = dict(rows)
    stats["open_feedback"] = open_feedback
    return jsonify(stats)


@app.route("/api/admin/reports", methods=["GET"])
@admin_required
def admin_list_reports():
    status = str(request.args.get("status", "all")).strip().lower()
    crime_type = str(request.args.get("crime_type", "")).strip()
    query = str(request.args.get("q", "")).strip()
    limit = min(max(request.args.get("limit", default=100, type=int), 1), 500)
    offset = max(request.args.get("offset", default=0, type=int), 0)

    clauses = []
    params = []

    if status != "all":
        if status not in REPORT_STATUSES:
            return jsonify({"error": "Invalid status filter."}), 400
        clauses.append("status = ?")
        params.append(status)

    if crime_type:
        clauses.append("crime_type = ?")
        params.append(crime_type)

    if query:
        like = f"%{query}%"
        clauses.append(
            "(location_name LIKE ? OR description LIKE ? OR postal_code LIKE ? OR crime_type LIKE ?)"
        )
        params.extend([like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with get_db() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) FROM reports {where_sql}",
            params,
        ).fetchone()[0]
        rows = conn.execute(
            f"""
            SELECT * FROM reports
            {where_sql}
            ORDER BY incident_date DESC, incident_time DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
        reports = [_row_to_report(row) for row in rows]

    return jsonify({
        "reports": reports,
        "total": total,
        "limit": limit,
        "offset": offset,
    })


@app.route("/api/admin/reports/<int:report_id>", methods=["PATCH"])
@admin_required
def admin_update_report(report_id):
    data = request.get_json() or {}
    updates = {}
    errors = []

    with get_db() as conn:
        row = conn.execute("SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
        if not row:
            return jsonify({"error": "Report not found."}), 404
        current = _row_to_report(row)

        if "status" in data:
            status = str(data.get("status", "")).strip().lower()
            if status not in REPORT_STATUSES:
                errors.append("Status must be 'active' or 'hidden'.")
            else:
                updates["status"] = status
                updates["moderated_at"] = datetime.utcnow().isoformat()
                if "note" in data:
                    updates["moderation_note"] = str(data.get("note", "")).strip() or None
        elif "note" in data:
            updates["moderation_note"] = str(data.get("note", "")).strip() or None

        if "location_name" in data:
            location_name = str(data["location_name"]).strip()
            if not location_name:
                errors.append("Location cannot be empty.")
            else:
                updates["location_name"] = location_name

        if "crime_type" in data:
            crime_type = str(data["crime_type"]).strip()
            if crime_type not in CRIME_TYPES:
                errors.append("Invalid incident type.")
            else:
                updates["crime_type"] = crime_type

        if "description" in data:
            description = str(data["description"]).strip()
            if not description:
                errors.append("Description cannot be empty.")
            else:
                updates["description"] = description

        if "incident_date" in data:
            incident_date = str(data["incident_date"]).strip()
            if not incident_date:
                errors.append("Date cannot be empty.")
            else:
                updates["incident_date"] = incident_date

        if "incident_time" in data:
            incident_time = str(data["incident_time"]).strip()
            if not incident_time:
                errors.append("Time cannot be empty.")
            else:
                updates["incident_time"] = incident_time

        if "has_photo_reference" in data:
            updates["has_photo_reference"] = int(_parse_bool(data["has_photo_reference"]))

        if "has_video_reference" in data:
            updates["has_video_reference"] = int(_parse_bool(data["has_video_reference"]))

        if "postal_code" in data:
            submitted_postal = str(data["postal_code"]).strip()
            if submitted_postal and not _is_valid_postal_code(submitted_postal):
                errors.append("Invalid postal code.")
            else:
                updates["postal_code"] = (
                    _normalize_postal_code(submitted_postal) if submitted_postal else None
                )

        if "latitude" in data or "longitude" in data:
            try:
                lat = (
                    float(data["latitude"])
                    if data.get("latitude") not in (None, "")
                    else current.get("latitude")
                )
                lng = (
                    float(data["longitude"])
                    if data.get("longitude") not in (None, "")
                    else current.get("longitude")
                )
            except (TypeError, ValueError):
                errors.append("Invalid map coordinates.")
            else:
                updates["latitude"] = lat
                updates["longitude"] = lng

        if errors:
            return jsonify({"error": " ".join(errors)}), 400

        if not updates:
            return jsonify({"error": "No fields to update."}), 400

        if (
            ("location_name" in updates or "latitude" in updates or "longitude" in updates)
            and "postal_code" not in updates
        ):
            lat = updates.get("latitude", current.get("latitude"))
            lng = updates.get("longitude", current.get("longitude"))
            loc = updates.get("location_name", current.get("location_name"))
            resolved_postal = _resolve_postal_code(lat, lng, loc)
            if resolved_postal:
                updates["postal_code"] = resolved_postal

        set_clause = ", ".join(f"{key} = ?" for key in updates)
        conn.execute(
            f"UPDATE reports SET {set_clause} WHERE id = ?",
            [*updates.values(), report_id],
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
        report = _row_to_report(updated)

    return jsonify(report)


@app.route("/api/admin/reports/<int:report_id>", methods=["DELETE"])
@admin_required
def admin_delete_report(report_id):
    with get_db() as conn:
        row = conn.execute("SELECT id FROM reports WHERE id = ?", (report_id,)).fetchone()
        if not row:
            return jsonify({"error": "Report not found."}), 404

        conn.execute("DELETE FROM reports WHERE id = ?", (report_id,))
        conn.commit()

    return jsonify({"ok": True, "deleted_id": report_id})


@app.route("/api/admin/feedback", methods=["GET"])
@admin_required
def admin_list_feedback():
    status = str(request.args.get("status", "open")).strip().lower()
    limit = min(max(request.args.get("limit", default=100, type=int), 1), 500)
    offset = max(request.args.get("offset", default=0, type=int), 0)

    clauses = []
    params = []
    if status != "all":
        if status not in MESSAGE_STATUSES:
            return jsonify({"error": "Invalid status filter."}), 400
        clauses.append("status = ?")
        params.append(status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with get_db() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) FROM correction_requests {where_sql}",
            params,
        ).fetchone()[0]
        rows = conn.execute(
            f"""
            SELECT * FROM correction_requests
            {where_sql}
            ORDER BY
                CASE WHEN status = 'open' THEN 0 ELSE 1 END,
                created_at DESC,
                id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()
        feedback_items = [_row_to_feedback(row) for row in rows]
        _attach_report_summary(conn, feedback_items)

    return jsonify({
        "feedback": feedback_items,
        "total": total,
        "limit": limit,
        "offset": offset,
    })


@app.route("/api/admin/feedback/<int:feedback_id>", methods=["PATCH"])
@admin_required
def admin_update_feedback(feedback_id):
    data = request.get_json() or {}
    status = str(data.get("status", "")).strip().lower() or None
    admin_reply = str(data.get("admin_reply", "")).strip() or None

    if status and status not in MESSAGE_STATUSES:
        return jsonify({"error": "Status must be 'open' or 'resolved'."}), 400

    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM correction_requests WHERE id = ?",
            (feedback_id,),
        ).fetchone()
        if not row:
            return jsonify({"error": "Feedback not found."}), 404

        current = _row_to_feedback(row)
        new_status = status or current["status"]
        if "admin_reply" in data:
            new_reply = str(data.get("admin_reply", "")).strip() or None
        else:
            new_reply = current.get("admin_reply")
        resolved_at = current.get("resolved_at")
        if new_status == "resolved" and current["status"] != "resolved":
            resolved_at = datetime.utcnow().isoformat()
        elif new_status == "open":
            resolved_at = None

        conn.execute(
            """
            UPDATE correction_requests
            SET status = ?, admin_reply = ?, resolved_at = ?
            WHERE id = ?
            """,
            (new_status, new_reply, resolved_at, feedback_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT * FROM correction_requests WHERE id = ?",
            (feedback_id,),
        ).fetchone()
        feedback = _row_to_feedback(updated)
        _attach_report_summary(conn, [feedback])

    return jsonify(feedback)


def _haversine_km(lat1, lng1, lat2, lng2):
    from math import asin, cos, radians, sin, sqrt

    r = 6371
    dlat = radians(lat2 - lat1)
    dlng = radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return 2 * r * asin(sqrt(a))


def _normalize_postal_code(code):
    return re.sub(r"[\s\-]", "", str(code).strip().upper())


def _is_valid_email(email):
    return bool(EMAIL_RE.match(email))


def _is_valid_postal_code(code):
    normalized = _normalize_postal_code(code)
    return bool(normalized) and bool(POSTAL_RE.match(code.strip()))


def _round_coord(value):
    return round(float(value), 5)


def _is_valid_radius_km(radius):
    try:
        radius = float(radius)
    except (TypeError, ValueError):
        return False
    return 0.5 <= radius <= 50


def _extract_postal_from_text(text):
    if not text:
        return None
    zip_match = re.search(r"\b(\d{5})(?:-\d{4})?\b", text)
    if zip_match:
        return zip_match.group(1)
    ca_match = re.search(r"\b([A-Za-z]\d[A-Za-z])\s*(\d[A-Za-z]\d)\b", text)
    if ca_match:
        return _normalize_postal_code(ca_match.group(1) + ca_match.group(2))
    return None


def _resolve_postal_code(lat, lng, location_name=""):
    submitted = _extract_postal_from_text(location_name)
    if submitted:
        return submitted

    if lat is None or lng is None:
        return None

    try:
        url = (
            "https://nominatim.openstreetmap.org/reverse"
            f"?lat={lat}&lon={lng}&format=json&addressdetails=1"
        )
        req = urlrequest.Request(
            url,
            headers={"User-Agent": "LanternCommunityApp/1.0 (community-safety)"},
        )
        with urlrequest.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode())
        address = data.get("address") or {}
        for key in ("postcode", "postal_code", "zip"):
            if address.get(key):
                return _normalize_postal_code(address[key])
    except Exception as exc:
        app.logger.warning("Postal code lookup failed: %s", exc)

    return None


def _format_canadian_postal(code):
    normalized = _normalize_postal_code(code)
    if len(normalized) == 6 and re.match(r"^[A-Z]\d[A-Z]\d[A-Z]\d$", normalized):
        return f"{normalized[:3]} {normalized[3:]}"
    return normalized


def _is_canadian_postal(code):
    return bool(re.match(r"^[A-Z]\d[A-Z]\d[A-Z]\d$", _normalize_postal_code(code)))


def _is_us_zip(code):
    return bool(re.match(r"^\d{5}$", _normalize_postal_code(code)))


def _nominatim_search(params):
    query = urlparse.urlencode(params)
    url = f"https://nominatim.openstreetmap.org/search?{query}"
    req = urlrequest.Request(
        url,
        headers={"User-Agent": "LanternCommunityApp/1.0 (community-safety)"},
    )
    with urlrequest.urlopen(req, timeout=8) as resp:
        return json.loads(resp.read().decode())


def _geocode_with_photon(query, normalized_postal):
    url = f"https://photon.komoot.io/api/?q={urlparse.quote(query)}&limit=5"
    req = urlrequest.Request(
        url,
        headers={"User-Agent": "LanternCommunityApp/1.0 (community-safety)"},
    )
    with urlrequest.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode())

    features = data.get("features") or []
    exact = None
    fallback = None
    for feature in features:
        props = feature.get("properties") or {}
        if props.get("country") != "Canada":
            continue
        coords = feature.get("geometry", {}).get("coordinates") or []
        if len(coords) < 2:
            continue
        postcode = _normalize_postal_code(props.get("postcode") or props.get("name") or "")
        candidate = (float(coords[1]), float(coords[0]))
        if postcode == normalized_postal:
            return candidate
        if exact is None:
            exact = candidate
        if fallback is None and postcode[:3] == normalized_postal[:3]:
            fallback = candidate

    return exact or fallback


def _geocode_postal_code(postal_code):
    normalized = _normalize_postal_code(postal_code)
    if not normalized:
        return None

    try:
        if _is_us_zip(normalized):
            data = _nominatim_search({
                "postalcode": normalized,
                "countrycodes": "us",
                "format": "json",
                "limit": "1",
            })
            if data:
                return float(data[0]["lat"]), float(data[0]["lon"])

        if _is_canadian_postal(normalized):
            formatted = _format_canadian_postal(normalized)
            data = _nominatim_search({
                "q": formatted,
                "countrycodes": "ca",
                "format": "json",
                "limit": "1",
            })
            if data and "Canada" in data[0].get("display_name", ""):
                return float(data[0]["lat"]), float(data[0]["lon"])

            photon_coords = _geocode_with_photon(formatted, normalized)
            if photon_coords:
                return photon_coords

        data = _nominatim_search({
            "q": normalized,
            "format": "json",
            "limit": "1",
        })
        if data:
            return float(data[0]["lat"]), float(data[0]["lon"])
    except Exception as exc:
        app.logger.warning("Postal code geocode failed for %s: %s", postal_code, exc)

    return None


def _smtp_settings():
    return {
        "host": os.environ.get("SMTP_HOST", "").strip(),
        "port": int(os.environ.get("SMTP_PORT", "587")),
        "user": os.environ.get("SMTP_USER", "").strip(),
        "password": os.environ.get("SMTP_PASSWORD", "").strip(),
        "from_addr": os.environ.get("SMTP_FROM", os.environ.get("SMTP_USER", "alerts@lantern.local")).strip(),
        "use_tls": os.environ.get("SMTP_USE_TLS", "true").lower() != "false",
        "enabled": os.environ.get("MAIL_ENABLED", "").lower() == "true",
    }


def _send_email(to_addr, subject, body):
    settings = _smtp_settings()
    if not settings["enabled"] or not settings["host"]:
        app.logger.info("Email alert (SMTP not configured) to %s: %s", to_addr, subject)
        app.logger.debug(body)
        return False

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings["from_addr"]
    message["To"] = to_addr
    message.set_content(body)

    try:
        with smtplib.SMTP(settings["host"], settings["port"], timeout=15) as server:
            if settings["use_tls"]:
                server.starttls(context=ssl.create_default_context())
            if settings["user"]:
                server.login(settings["user"], settings["password"])
            server.send_message(message)
        return True
    except Exception as exc:
        app.logger.error("Failed to send alert email to %s: %s", to_addr, exc)
        return False


def _format_radius_km(radius):
    try:
        radius = float(radius)
    except (TypeError, ValueError):
        return "your chosen distance"
    if radius < 1:
        return f"{round(radius * 1000)} m"
    if radius >= 10:
        return f"{round(radius)} km"
    rounded = round(radius, 1)
    return f"{int(rounded)} km" if rounded == int(rounded) else f"{rounded:g} km"


def _format_alert_area_label(subscription):
    radius_text = _format_radius_km(subscription.get("radius_km"))
    postal = (subscription.get("postal_code") or "").strip()
    if postal:
        return f"within {radius_text} of {postal}"
    label = (subscription.get("location_label") or "").strip()
    if label:
        return f"within {radius_text} of {label}"
    return f"within {radius_text} of your area"


def _build_alert_email(report, subscription, unsubscribe_url):
    area_label = _format_alert_area_label(subscription)
    return (
        f"A new incident was reported {area_label}.\n\n"
        f"Type: {report['crime_type']}\n"
        f"Location: {report['location_name']}\n"
        f"Date: {report['incident_date']} at {report['incident_time']}\n\n"
        f"{report['description']}\n\n"
        f"View on Lantern: {url_for('index', _external=True)}?report={report['id']}\n\n"
        f"Unsubscribe from alerts for this area: {unsubscribe_url}\n"
    )


def _notify_area_subscribers(report):
    report_lat = report.get("latitude")
    report_lng = report.get("longitude")
    if report_lat is None or report_lng is None:
        return

    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT email, latitude, longitude, radius_km, postal_code,
                   location_label, unsubscribe_token
            FROM area_alert_subscriptions
            """
        ).fetchall()

    for row in rows:
        distance = _haversine_km(
            row["latitude"], row["longitude"], report_lat, report_lng
        )
        if distance > row["radius_km"]:
            continue
        subscription = dict(row)
        unsubscribe_url = url_for("unsubscribe_alert", token=row["unsubscribe_token"], _external=True)
        area_label = _format_alert_area_label(subscription)
        subject = f"Lantern alert: {report['crime_type']} {area_label}"
        body = _build_alert_email(report, subscription, unsubscribe_url)
        _send_email(row["email"], subject, body)


@app.route("/api/alerts/subscribe", methods=["POST"])
def subscribe_area_alert():
    data = request.get_json() or {}
    email = str(data.get("email", "")).strip().lower()
    postal_raw = str(data.get("postal_code", "")).strip()

    if not _is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if not postal_raw or not _is_valid_postal_code(postal_raw):
        return jsonify({"error": "Please enter a valid postal code."}), 400

    postal_code = _normalize_postal_code(postal_raw)

    try:
        radius_km = round(float(data.get("radius_km", 5)), 1)
    except (TypeError, ValueError):
        return jsonify({"error": "Choose a valid alert distance."}), 400

    if not _is_valid_radius_km(radius_km):
        return jsonify({"error": "Alert distance must be between 0.5 and 50 km."}), 400

    coords = _geocode_postal_code(postal_code)
    if not coords:
        return jsonify({"error": "We could not find that postal code. Check it and try again."}), 400

    latitude, longitude = _round_coord(coords[0]), _round_coord(coords[1])
    token = uuid.uuid4().hex
    now = datetime.utcnow().isoformat()

    with get_db() as conn:
        existing = conn.execute(
            """
            SELECT unsubscribe_token FROM area_alert_subscriptions
            WHERE email = ? AND postal_code = ? AND radius_km = ?
            """,
            (email, postal_code, radius_km),
        ).fetchone()
        if existing:
            return jsonify({
                "ok": True,
                "message": f"You are already signed up for email alerts {_format_alert_area_label({'postal_code': postal_code, 'radius_km': radius_km})}.",
                "email": email,
                "postal_code": postal_code,
                "radius_km": radius_km,
                "unsubscribe_token": existing["unsubscribe_token"],
            })

        conn.execute(
            """
            INSERT INTO area_alert_subscriptions
                (email, latitude, longitude, radius_km, postal_code, location_label,
                 unsubscribe_token, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (email, latitude, longitude, radius_km, postal_code, postal_code, token, now),
        )
        conn.commit()

    area_text = _format_alert_area_label({
        "postal_code": postal_code,
        "radius_km": radius_km,
    })
    return jsonify({
        "ok": True,
        "message": f"You are all set — we will email you when a new incident is reported {area_text}.",
        "email": email,
        "postal_code": postal_code,
        "radius_km": radius_km,
        "unsubscribe_token": token,
    }), 201


@app.route("/api/alerts/unsubscribe", methods=["POST"])
def unsubscribe_area_alert():
    data = request.get_json() or {}
    token = str(data.get("token", "")).strip()

    if not token:
        return jsonify({"error": "Provide a subscription token."}), 400

    with get_db() as conn:
        row = conn.execute(
            "SELECT id FROM area_alert_subscriptions WHERE unsubscribe_token = ?",
            (token,),
        ).fetchone()
        if not row:
            return jsonify({"error": "Subscription not found."}), 404

        conn.execute("DELETE FROM area_alert_subscriptions WHERE id = ?", (row["id"],))
        conn.commit()

    return jsonify({"ok": True, "message": "You have been unsubscribed from this alert."})


@app.route("/alerts/unsubscribe/<token>")
def unsubscribe_alert(token):
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT email, radius_km, postal_code, location_label FROM area_alert_subscriptions
            WHERE unsubscribe_token = ?
            """,
            (token,),
        ).fetchone()
        if row:
            conn.execute(
                "DELETE FROM area_alert_subscriptions WHERE unsubscribe_token = ?",
                (token,),
            )
            conn.commit()
            area_text = _format_alert_area_label(dict(row))
            message = (
                f"You have been unsubscribed from alerts {area_text} "
                f"({row['email']})."
            )
        else:
            message = "This unsubscribe link is invalid or has already been used."

    return render_template("unsubscribe.html", message=message)


init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)