from contextlib import closing
from datetime import datetime, timedelta
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sqlite3
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
SITE = ROOT.parent / 'portfolio'
DB = ROOT / 'page-views.sqlite3'
ZONE = ZoneInfo('Asia/Kolkata')
EXCLUDED = {'/analytics/', '/blog/write/'}
ROUTES = {
    '/' if page.parent == SITE else '/' + page.parent.relative_to(SITE).as_posix() + '/'
    for page in SITE.rglob('index.html')
} - EXCLUDED


def today():
    return datetime.now(ZONE).date()


def record(path):
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute('''INSERT INTO views(day, path, count) VALUES (?, ?, 1)
                      ON CONFLICT(day, path) DO UPDATE SET count = count + 1''',
                   (today().isoformat(), path))


def summarize():
    end = today()
    dates = [(end - timedelta(days=offset)).isoformat() for offset in range(6, -1, -1)]
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute('BEGIN')
        total, pages = db.execute('SELECT COALESCE(SUM(count), 0), COUNT(DISTINCT path) FROM views').fetchone()
        routes = db.execute('SELECT path, SUM(count) AS views FROM views GROUP BY path ORDER BY views DESC, path LIMIT 12').fetchall()
        daily = dict(db.execute('SELECT day, SUM(count) FROM views WHERE day >= ? GROUP BY day', (dates[0],)))
    return dict(total=total, pages=pages,
                routes=[dict(path=path, views=views) for path, views in routes],
                days=[dict(day=date, views=daily.get(date, 0)) for date in dates])


class PortfolioHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def list_directory(self, _path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/api/analytics':
            payload = json.dumps(summarize()).encode('utf-8')
            self.send_response(HTTPStatus.OK)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(payload)
            return
        self.status = None
        self.countable = path.removesuffix('index.html') if path.endswith('/index.html') else path
        super().do_GET()

    def send_response(self, code, message=None):
        self.status = code
        super().send_response(code, message)

    def end_headers(self):
        if self.command == 'GET' and getattr(self, 'countable', None) in ROUTES and self.status == HTTPStatus.OK:
            try:
                record(self.countable)
            except sqlite3.Error:
                # Static pages should still load when analytics storage is unavailable.
                pass
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute('PRAGMA journal_mode=WAL')
        db.execute('''CREATE TABLE IF NOT EXISTS views(
                      day TEXT NOT NULL, path TEXT NOT NULL, count INTEGER NOT NULL,
                      PRIMARY KEY(day, path))''')
    with ThreadingHTTPServer(('0.0.0.0', 3000), partial(PortfolioHandler, directory=SITE)) as server:
        server.serve_forever()
