import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from hardware_recorder import Recorder, read_mjpeg


def packet(seq, age=50, boot=None):
    result = {"sequence": seq, "age_ms": age, "distance_cm": None,
              "motion": None, "manual_button": {"pressed": False, "count": 0}}
    if boot is not None:
        result["boot_id"] = boot
    return result


class RecorderTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.path = Path(self.folder.name) / "history.sqlite3"
        self.store = Recorder(self.path)
        self.addCleanup(lambda: self.store.db.close())

    def test_legacy_duplicate_stale_gap_and_restart(self):
        with patch("hardware_recorder.read_json", return_value=packet(10)):
            self.store.read_main()
            self.store.read_main()
        self.assertEqual(self.store.samples, 1)
        self.assertIsNone(self.store.latest["body"]["distance_cm"])
        t = self.store.latest["at"]
        self.store.sample(packet(10, 6000), "192.168.4.3", t + 6000)
        self.assertEqual(self.store.status["MAIN"], "Sample stalled")
        self.store.sample(packet(13), "192.168.4.3", t + 7000)
        events = self.store.history("event", None, 20)
        self.assertIn({"source": "MAIN", "state": "Missed packets", "count": 2}, [e["body"] for e in events])
        self.store.db.close()
        self.store = Recorder(self.path)
        self.assertEqual((self.store.samples, self.store.main_host), (2, "192.168.4.3"))
        self.assertNotIn("MAIN", self.store.status)
        self.assertEqual(self.store.latest["body"]["sequence"], 13)

    def test_batch_replay_cursor_and_boot_change(self):
        with patch("hardware_recorder.read_json", side_effect=[
            {"packets": [packet(1, 7000, 33), packet(2, 6000, 33)]},
            {"packets": [packet(3, 50, 33)]},
            {"packets": [packet(3, 7000, 33)]},
            {"packets": [packet(3, 50, 45)]}
        ]) as fetch:
            for _ in range(4):
                self.store.read_main()
        self.assertEqual(fetch.call_args_list[1].args[1], "/api/readings?after=2&boot=33")
        first = self.store.history("sample", None, 2)
        older = self.store.history("sample", first[-1]["id"], 2)
        self.assertEqual([r["body"]["sequence"] for r in first + older], [3, 3, 2, 1])
        self.assertEqual(self.store.samples, 4)
        self.assertTrue(any("restart" in r["body"]["state"] for r in self.store.history("event", None, 12)))

    def test_camera_failure_is_independent_and_saved_image_survives(self):
        self.store.health({"state": "SENSOR_INIT_FAILED", "camera_ready": False, "error_code": "0x106"})
        self.store.sample(packet(9), "192.168.4.2")
        self.assertEqual(self.store.status["MAIN"], "Receiving")
        jpeg = b"\xff\xd8image\xff\xd9"
        with patch("hardware_recorder.now_ms", side_effect=[15000, 15200, 16001]):
            for _ in range(3):
                self.store.accept_frame(jpeg)
        self.assertEqual(len(self.store.history("frame", None, 10)), 2)
        self.store.db.close()
        self.store = Recorder(self.path)
        self.assertEqual(self.store.frame_at, 0)
        self.assertEqual(self.store.last_image["at"], 16001)
        self.assertEqual(self.store.camera["body"]["error_code"], "0x106")

    def test_wagon_press_and_release_in_same_wifi_poll(self):
        rows = [{"sequence": 1, "age_ms": 670, "boot_id": 7, "count": 1, "pressed": True},
                {"sequence": 2, "age_ms": 250, "boot_id": 7, "count": 1, "pressed": False}]
        self.store.station("Wagon C3", "wagon_host", "192.168.4.4")
        with patch("hardware_recorder.read_json", side_effect=[
            {"firmware": "KAVACH wagon C3", "packets": rows},
            {"firmware": "KAVACH wagon C3", "packets": rows[-1:]}
        ]):
            self.store.read_wagon()
            self.store.read_wagon()
        self.assertEqual(self.store.samples, 0)
        saved = self.store.history("wagon", None, 8)
        self.assertEqual([r["body"]["pressed"] for r in saved], [False, True])
        self.assertEqual(saved[0]["at"] - saved[1]["at"], 420)
        self.assertEqual(self.store.status["Wagon C3"], "Receiving")

    def test_c3_sensor_packet_is_independent_and_duplicate_goes_stale(self):
        row = {"sequence": 1, "boot_id": 1, "age_ms": 30, "count": 0, "pressed": False,
               "tof": {"status": "OK", "distance_mm": 92, "range_status": 0},
               "wheel": {"do_raw": 1, "ao_raw": 2876}}
        self.store.station("Wagon C3", "wagon_host", "192.168.4.4")
        def report():
            with patch("hardware_recorder.read_json", return_value={"firmware": "KAVACH wagon C3", "packets": [row]}):
                self.store.read_wagon()
        with patch("hardware_recorder.now_ms", return_value=10000):
            report()
            current = self.store.state()
            self.assertIsNone(current["last"])
            self.assertEqual(current["wagon"]["body"]["tof"]["distance_mm"], 92)
            self.assertEqual(current["wagon"]["body"]["wheel"]["ao_raw"], 2876)
            self.assertEqual(current["wagon_host"], "192.168.4.4")
        with patch("hardware_recorder.now_ms", return_value=14500):
            report()
            self.assertEqual(self.store.state()["status"]["Wagon C3"], "Sample stalled")
        row = dict(row, boot_id=2, tof={"status": "INVALID_RANGE", "distance_mm": None, "range_status": 4})
        report()
        self.assertIsNone(self.store.state()["wagon"]["body"]["tof"]["distance_mm"])
        self.assertEqual(self.store.state()["status"]["Wagon C3"], "Receiving")

    def test_camera_stream_parser_handles_frame_eof_and_truncation(self):
        headers = b"\r\n--k\r\nContent-Type: image/jpeg\r\nContent-Length: 5\r\n\r\n"
        jpeg = b"\xff\xd8A\xff\xd9"
        frames = read_mjpeg(io.BytesIO(headers + jpeg + headers + jpeg))
        self.assertEqual([next(frames), next(frames)], [jpeg, jpeg])
        with self.assertRaises(EOFError):
            next(frames)
        with self.assertRaises(ValueError):
            next(read_mjpeg(io.BytesIO(headers + jpeg[:-2])))


if __name__ == "__main__":
    unittest.main()
