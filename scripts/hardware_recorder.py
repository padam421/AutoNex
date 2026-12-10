"""Laptop-side recorder and local web host for the KAVACH simulator."""
import argparse
import contextlib
import http.client
import json
import mimetypes
import re
import sqlite3
import socket
import subprocess
import sys
import threading
import time
from functools import partial
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "frontend" / "src"
CAM = "192.168.4.1"
MAIN = "192.168.4.2"
FRESH_MS = 3500


def now_ms():
    return time.time_ns() // 1_000_000


class Recorder:
    def __init__(self, filename):
        self.lock = threading.RLock()
        self.frames = threading.Condition(self.lock)
        self.db = sqlite3.connect(filename, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS journal(
                id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL,
                body TEXT NOT NULL, jpeg BLOB);
            CREATE INDEX IF NOT EXISTS kind_id ON journal(kind,id);
            CREATE TABLE IF NOT EXISTS stations(name TEXT PRIMARY KEY, host TEXT NOT NULL);
        """)
        self.samples = self.db.execute("SELECT count(*) FROM journal WHERE kind='sample'").fetchone()[0]
        latest = self.history("sample", None, 1)
        self.latest = latest[0] if latest else None
        cameras = self.history("camera", None, 1)
        self.camera = cameras[0] if cameras else None
        images = self.history("frame", None, 1)
        self.last_image = images[0] if images else None
        wagons = self.history("wagon", None, 1)
        self.wagon = wagons[0] if wagons else None
        stations = dict(self.db.execute("SELECT name,host FROM stations"))
        self.wagon_host = stations.get("Wagon C3")
        self.status = {}
        self.camera_seen = 0
        self.main_host = stations.get("MAIN", MAIN)
        self.frame = None
        self.frame_no = self.frame_at = self.archived_at = 0
        self.failure = {}
        self.record("event", {"source": "Recorder", "state": "Started"})

    def record(self, kind, body, at=None, jpeg=None):
        at = now_ms() if at is None else at
        encoded = json.dumps(body, allow_nan=False, separators=(",", ":"))
        with self.lock, self.db:
            row = self.db.execute("INSERT INTO journal(at,kind,body,jpeg) VALUES(?,?,?,?)",
                                  (at, kind, encoded, jpeg))
            return {"id": row.lastrowid, "at": at, "kind": kind, "body": body}

    def history(self, kind, before, limit):
        conditions, args = [], []
        if kind:
            conditions.append("kind=?")
            args.append(kind)
        if before is not None:
            conditions.append("id<?")
            args.append(before)
        where = " WHERE " + " AND ".join(conditions) if conditions else ""
        with self.lock:
            rows = self.db.execute("SELECT id,at,kind,body FROM journal" + where +
                                   " ORDER BY id DESC LIMIT ?", [*args, limit]).fetchall()
        return [dict(row) | {"body": json.loads(row["body"])} for row in rows]

    def mark(self, source, state):
        with self.lock:
            if self.status.get(source) != state:
                self.record("event", {"source": source, "state": state})
                self.status[source] = state

    def station(self, name, attr, address):
        with self.lock, self.db:
            if getattr(self, attr) != address:
                self.db.execute("INSERT OR REPLACE INTO stations(name,host) VALUES(?,?)", (name, address))
                setattr(self, attr, address)

    def sample(self, data, host, received=None):
        received = now_ms() if received is None else received
        seq, age = data["sequence"], data["age_ms"]
        if type(seq) is not int or type(age) is not int or age < 0 or "distance_cm" not in data:
            raise ValueError("Unexpected sensor packet")
        at = received - age
        with self.lock:
            previous = self.latest
            self.station("MAIN", "main_host", host)
            if previous:
                old = previous["body"]["sequence"]
                known_boot = data.get("boot_id") is not None
                new_boot = known_boot and previous["body"].get("boot_id") != data["boot_id"]
                if old == seq and not new_boot and (known_boot or abs(at - previous["at"]) < FRESH_MS):
                    self.mark("MAIN", "Receiving" if received - previous["at"] < FRESH_MS else "Sample stalled")
                    return
                if new_boot or seq <= old:
                    self.record("event", {"source": "MAIN", "state": "New sequence after board restart or rollover"})
                elif seq > old + 1:
                    self.record("event", {"source": "MAIN", "state": "Missed packets", "count": seq - old - 1})
            self.latest = self.record("sample", data, at)
            self.samples += 1
            self.mark("MAIN", "Receiving" if age < FRESH_MS else "Sample stalled")

    def health(self, data):
        if not isinstance(data.get("camera_ready"), bool) or "state" not in data:
            raise ValueError("Unexpected camera health response")
        with self.lock:
            self.camera = self.record("camera", data)
            self.camera_seen = self.camera["at"]
            self.mark("ESP32-CAM", str(data["state"]))

    def accept_frame(self, jpeg):
        with self.frames:
            self.frame_no += 1
            self.frame_at = now_ms()
            self.frame = jpeg
            self.frames.notify_all()
            if self.frame_at - self.archived_at >= 1000:
                self.last_image = self.record("frame", {"bytes": len(jpeg)}, self.frame_at, jpeg)
                self.archived_at = self.frame_at

    def state(self):
        with self.lock:
            return {"now": now_ms(), "fresh_ms": FRESH_MS, "last": self.latest,
                    "samples": self.samples, "status": dict(self.status), "main_host": self.main_host,
                    "wagon_host": self.wagon_host,
                    "camera": self.camera, "camera_seen": self.camera_seen, "frame_at": self.frame_at,
                    "last_image": self.last_image, "wagon": self.wagon, "errors": dict(self.failure)}

    def worker(self, name, task, interval):
        def run():
            while True:
                start = time.monotonic()
                try:
                    task()
                    with self.lock:
                        self.failure.pop(name, None)
                except (OSError, EOFError, http.client.HTTPException, subprocess.TimeoutExpired,
                        ValueError, TypeError, KeyError, sqlite3.Error) as exc:
                    with self.lock:
                        self.failure[name] = str(exc)[:180]
                    with contextlib.suppress(sqlite3.Error):
                        self.mark(name, "Retrying")
                time.sleep(max(0.08, interval - (time.monotonic() - start)))
        threading.Thread(target=run, daemon=True, name=name).start()

    def read_main(self):
        with self.lock:
            cursor = self.latest["body"] if self.latest else {}
            host = self.main_host
        route = "/api/readings?after={}&boot={}".format(cursor.get("sequence", 0), cursor.get("boot_id", ""))
        data = read_json(host, route)
        packets = data.get("packets", [data])  # Earlier firmware returns one sample.
        if not isinstance(packets, list) or not 1 <= len(packets) <= 8:
            raise ValueError("Unexpected sensor history batch")
        received = now_ms()
        for packet in packets:
            self.sample(packet, host, received)

    def read_wagon(self):
        with self.lock:
            host = self.wagon_host
            cursor = self.wagon["body"] if self.wagon else {}
        if host is None:
            return
        route = "/api/wagon-button?after={}&boot={}".format(cursor.get("sequence", 0), cursor.get("boot_id", ""))
        reply = read_json(host, route)
        packets = reply.get("packets")
        if reply.get("firmware") != "KAVACH wagon C3" or not isinstance(packets, list) or not 1 <= len(packets) <= 8:
            raise ValueError("Waiting for wagon button")
        received = now_ms()
        with self.lock:
            for row in packets:
                if (type(row["pressed"]) is not bool or type(row["age_ms"]) is not int or row["age_ms"] < 0
                        or any(type(row[key]) is not int for key in ("sequence", "count", "boot_id"))):
                    raise ValueError("Invalid wagon button sample")
                same_boot = cursor.get("boot_id") == row["boot_id"]
                if same_boot and cursor.get("sequence") == row["sequence"]:
                    continue
                if same_boot and row["sequence"] > cursor["sequence"] + 1:
                    self.record("event", {"source": "Wagon C3", "state": "Missed packets",
                                          "count": row["sequence"] - cursor["sequence"] - 1})
                self.wagon = self.record("wagon", row, received - row["age_ms"])
                cursor = row
            fresh = received - self.wagon["at"] < FRESH_MS
            self.mark("Wagon C3", "Receiving" if fresh else "Sample stalled")

    def start(self):
        def discover():
            state = self.state()
            # Numeric discovery is limited to the verified train AP. Fall back to
            # each board's own mDNS name when leases change or CAM health is down.
            camera = state["camera"]
            confirmed_ap = (camera and now_ms() - state["camera_seen"] <= 6000 and
                            str(camera["body"].get("firmware", "")).startswith("KAVACH CAM"))
            addresses = ["192.168.4.2", "192.168.4.3", "192.168.4.4", "192.168.4.5"] if confirmed_ap else []
            for name, hostname in (("Wagon C3", "kavach-wagon.local"), ("MAIN", "kavach-main.local")):
                if state["status"].get(name) != "Receiving":
                    try:
                        address = socket.gethostbyname(hostname)
                    except OSError:
                        continue
                    if address not in addresses:
                        addresses.insert(0, address)
            for address in addresses:
                if self.status.get("MAIN") != "Receiving" and address != self.main_host:
                    try:
                        packet = read_json(address, "/api/readings")
                        if "manual_button" in packet and "sequence" in packet:
                            self.station("MAIN", "main_host", address)
                            continue
                    except (OSError, http.client.HTTPException, ValueError):
                        pass
                if self.status.get("Wagon C3") != "Receiving" and address != self.wagon_host:
                    if address == self.main_host and self.status.get("MAIN") == "Receiving":
                        continue
                    try:
                        packet = read_json(address, "/api/wagon-button")
                        if packet.get("firmware") == "KAVACH wagon C3":
                            self.station("Wagon C3", "wagon_host", address)
                    except (OSError, http.client.HTTPException, ValueError):
                        pass

        def video():
            with self.lock:
                ready = self.camera and self.camera["body"]["camera_ready"]
                if not ready or now_ms() - self.camera_seen > 6500:
                    self.mark("Video", "Waiting for camera")
                    return
            with contextlib.closing(http.client.HTTPConnection(CAM, 81, timeout=3)) as conn:
                conn.request("GET", "/stream")
                response = conn.getresponse()
                if response.status != 200 or "multipart/" not in response.getheader("Content-Type", ""):
                    raise ValueError("Camera stream unavailable")
                for jpg in read_mjpeg(response):
                    self.accept_frame(jpg)
                    self.mark("Video", "Receiving")
                    with self.lock:
                        self.failure.pop("Video", None)

        self.worker("MAIN", self.read_main, 0.40)
        self.worker("ESP32-CAM", lambda: self.health(read_json(CAM, "/health")), 2)
        self.worker("Discovery", discover, 3)
        self.worker("Wagon C3", self.read_wagon, 0.5)
        self.worker("Video", video, 1)
        if sys.platform == "win32":
            self.worker("Train Wi-Fi", self.rejoin_wifi, 15)

    def rejoin_wifi(self):
        if self.state()["status"].get("MAIN") == "Receiving":
            return

        def wlan(*args):
            result = subprocess.run(["netsh", "wlan", *args], capture_output=True,
                                    timeout=6, creationflags=subprocess.CREATE_NO_WINDOW)
            return result.stdout.decode(errors="replace") if result.returncode == 0 else ""

        interfaces = wlan("show", "interfaces")
        names = re.findall(r"(?mi)^\s*Name\s*:\s*(.+?)\s*$", interfaces)
        # Only rejoin when this laptop's sole Wi-Fi adapter is disconnected.
        if len(names) != 1 or not re.search(r"(?mi)^\s*State\s*:\s*disconnected\s*$", interfaces):
            return
        interface = "interface=" + names[0].strip()
        if re.search(r"(?mi)^\s*SSID\s+\d+\s*:\s*KAVACH-CAM-TEST\s*$", wlan("show", "networks", interface)):
            wlan("connect", "name=KAVACH-CAM-TEST", interface)


def read_json(host, path):
    with contextlib.closing(http.client.HTTPConnection(host, timeout=1.2)) as conn:
        conn.request("GET", path)
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError("Board HTTP " + str(response.status))
        data = json.loads(response.read(32768))
        if not isinstance(data, dict):
            raise ValueError("Invalid board response")
        return data


def read_mjpeg(stream):
    while True:
        length = 0
        for _ in range(24):
            line = stream.readline(1024)
            if not line:
                raise EOFError("Camera stream ended")
            if line.lower().startswith(b"content-length:"):
                length = int(line.split(b":", 1)[1])
            if length and not line.strip():
                break
        else:
            raise ValueError("Invalid camera frame header")
        if not 4 <= length <= 2_000_000:
            raise ValueError("Invalid camera frame length")
        jpeg = stream.read(length)
        if len(jpeg) != length or not jpeg.startswith(b"\xff\xd8") or not jpeg.endswith(b"\xff\xd9"):
            raise ValueError("Incomplete camera frame")
        yield jpeg


class Handler(BaseHTTPRequestHandler):
    def __init__(self, *args, recorder, **kwargs):
        self.rec = recorder
        super().__init__(*args, **kwargs)

    def log_message(self, *args):
        pass

    def send_bytes(self, data, mime, status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        try:
            self.route()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, TimeoutError):
            pass
        except (ValueError, OverflowError):
            self.send_error(400)
        except sqlite3.Error:
            self.send_error(503, "History temporarily unavailable")

    def route(self):
        host = self.headers.get("Host", "").split(":")[0]
        if host not in ("localhost", "127.0.0.1"):
            self.send_error(403)
            return
        url = urlsplit(self.path)
        path = unquote(url.path)
        args = parse_qs(url.query)
        if path == "/api/hardware/state":
            data = self.rec.state()
        elif path == "/api/hardware/history":
            kind = args.get("kind", [""])[0]
            if kind not in ("", "sample", "wagon", "camera", "frame", "event"):
                raise ValueError("Unknown entry type")
            before = int(args["before"][0]) if "before" in args else None
            limit = min(200, max(1, int(args.get("limit", ["40"])[0])))
            data = self.rec.history(kind, before, limit)
        elif path == "/api/hardware/video":
            self.stream_video()
            return
        elif path.startswith("/api/hardware/frame/"):
            frame = int(path.rsplit("/", 1)[-1])
            with self.rec.lock:
                row = self.rec.db.execute("SELECT jpeg FROM journal WHERE kind='frame' AND id=?", (frame,)).fetchone()
            if row:
                self.send_bytes(row[0], "image/jpeg")
            else:
                self.send_error(404)
            return
        elif path.startswith("/api/"):
            self.send_error(404)
            return
        else:
            file = (WEB / (path.lstrip("/") or "pages/hardware-live.html")).resolve()
            if not file.is_relative_to(WEB) or not file.is_file():
                self.send_error(404)
            else:
                self.send_bytes(file.read_bytes(), mimetypes.guess_type(file.name)[0] or "application/octet-stream")
            return
        self.send_bytes(json.dumps(data, allow_nan=False).encode(), "application/json")

    def stream_video(self):
        self.connection.settimeout(5)
        self.send_response(200)
        self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=kavach")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        seen = -1
        while True:
            with self.rec.frames:
                def fresh_frame():
                    return self.rec.frame_no != seen and self.rec.frame and now_ms() - self.rec.frame_at < 3000
                if not self.rec.frames.wait_for(fresh_frame, timeout=4):
                    return
                seen, jpg = self.rec.frame_no, self.rec.frame
            self.wfile.write(b"--kavach\r\nContent-Type: image/jpeg\r\nContent-Length: " +
                             str(len(jpg)).encode() + b"\r\n\r\n" + jpg + b"\r\n")
            self.wfile.flush()


class LocalServer(ThreadingHTTPServer):
    allow_reuse_address = False

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--open", action="store_true", help="Open dashboard, reusing an existing recorder")
    args = parser.parse_args()
    url = "http://127.0.0.1:8765/pages/hardware-live.html"
    import webbrowser
    try:
        if "fresh_ms" in read_json("127.0.0.1:8765", "/api/hardware/state"):
            if args.open:
                webbrowser.open(url)
            return
    except (OSError, ValueError, http.client.HTTPException):
        pass
    # Bind before touching the journal so a second launch cannot duplicate recording.
    server = LocalServer(("127.0.0.1", 8765), Handler)
    folder = ROOT / ".kavach-hardware"
    folder.mkdir(exist_ok=True)
    recorder = Recorder(folder / "history.sqlite3")
    server.RequestHandlerClass = partial(Handler, recorder=recorder)
    recorder.start()
    if args.open:
        webbrowser.open(url)
    server.serve_forever()


if __name__ == "__main__":
    main()
