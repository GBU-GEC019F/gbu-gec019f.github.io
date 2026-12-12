"""Session validation and historical-record retention checks."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import build


class SessionTests(unittest.TestCase):
    def student(self, **changes):
        return dict(id="example", name="Test fixture", github="https://github.com/example",
                    website="https://example.github.io", **changes)

    def test_explicit_session(self):
        self.assertEqual(build.validate(self.student(session="fall-2026"), "students")["session"], "fall-2026")

    def test_legacy_session_stays_fall_2026(self):
        self.assertEqual(build.validate(self.student(), "students")["session"], "fall-2026")

    def test_malformed_sessions_rejected(self):
        for value in (None, 2026, "Fall 2026", "fall-26", "../../private"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                build.validate(self.student(session=value), "students")

    def test_future_session_retains_past_records_and_scopes_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "data/students").mkdir(parents=True)
            (root / "data/projects").mkdir()
            config = dict(id="spring-2027", label="Spring 2027", organization="GBU-GEC019F",
                          team="spring-2027-class", team_url="https://github.com/orgs/GBU-GEC019F/teams/spring-2027-class")
            (root / "data/session.json").write_text(json.dumps(config), encoding="utf-8")
            (root / "data/students/old.json").write_text(json.dumps(self.student()), encoding="utf-8")
            (root / "data/students/new.json").write_text(json.dumps(self.student(session="spring-2027")), encoding="utf-8")
            with patch.object(build, "ROOT", root):
                catalog = build.catalog()
                self.assertEqual(catalog["session"]["id"], "spring-2027")
                self.assertEqual({r["session"] for r in catalog["students"]}, {"fall-2026", "spring-2027"})
                (root / "data/students/duplicate.json").write_text(json.dumps(self.student()), encoding="utf-8")
                with self.assertRaisesRegex(ValueError, "Duplicate"):
                    build.catalog()


if __name__ == "__main__":
    unittest.main()
