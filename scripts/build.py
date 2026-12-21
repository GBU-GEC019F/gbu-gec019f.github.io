"""Validate reviewed public listings and build a dependency-free Pages artifact."""
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
GROUPS = [f"G{i:02d}" for i in range(1, 18)]
LEGACY_SESSION = "fall-2026"


def session_id(value):
    if not isinstance(value, str) or not re.fullmatch(r"(?:spring|summer|fall|winter)-[0-9]{4}", value):
        raise ValueError("session must look like fall-2026")
    return value


def text(record, key, maximum=500):
    value = record.get(key)
    if not isinstance(value, str) or not value.strip() or len(value) > maximum:
        raise ValueError(f"{key} must be nonempty text of at most {maximum} characters")
    return value


def url(record, key, required=False, github=False):
    value = record.get(key, "")
    if not value and not required:
        return
    if not isinstance(value, str):
        raise ValueError(f"{key} must be a URL")
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError(f"{key} must be an HTTPS URL without credentials")
    if github and parsed.hostname != "github.com":
        raise ValueError(f"{key} must link to github.com")


def validate(record, kind):
    if not isinstance(record, dict):
        raise ValueError("record must be a JSON object")
    allowed = {"id", "group", "title", "summary", "repository", "demo", "submission", "tags", "session", "title_zh", "summary_zh"} if kind == "projects" else {"id", "name", "github", "website", "session"}
    if set(record) - allowed:
        raise ValueError(f"Unexpected fields: {sorted(set(record) - allowed)}")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", text(record, "id", 80)):
        raise ValueError("id must be a lowercase URL-safe identifier")
    if kind == "projects":
        if record.get("group") not in GROUPS:
            raise ValueError("group must be G01 through G17")
        text(record, "title", 100)
        text(record, "summary", 500)
        for key, maximum in (("title_zh", 100), ("summary_zh", 500)):
            if key in record:
                text(record, key, maximum)
        url(record, "repository", required=True, github=True)
        url(record, "demo")
        url(record, "submission", required=True, github=True)
        submission = urlparse(record["submission"])
        repository = urlparse(record["repository"])
        if not re.fullmatch(re.escape(repository.path.rstrip("/")) + r"/commit/[0-9a-f]{40}", submission.path):
            raise ValueError("submission must link to a full 40-character commit in the project repository")
        tags = record.get("tags", [])
        if not isinstance(tags, list) or len(tags) > 5 or any(not isinstance(t, str) or not t.strip() or len(t) > 32 for t in tags):
            raise ValueError("tags must contain at most five short strings")
    else:
        text(record, "name", 100)
        url(record, "github", required=True, github=True)
        url(record, "website", required=True)
    # Original untagged records always belong to Fall 2026.
    return dict(record, session=session_id(record.get("session", LEGACY_SESSION)))


def group_directory():
    path = ROOT / "data/group-directory.json"
    if not path.exists():
        return []
    rows = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("group directory must be an array")
    seen = set()
    showcase_numbers = set()
    for row in rows:
        if set(row) - {"showcase"} != {"group", "session", "name", "projects"}:
            raise ValueError("Unexpected group directory fields")
        key = (session_id(row["session"]), row["group"])
        if row["group"] not in GROUPS or key in seen:
            raise ValueError("Invalid or duplicate directory group")
        seen.add(key)
        text(row, "name", 100)
        if "showcase" in row:
            showcase = row["showcase"]
            if set(showcase) - {"website"} != {"number", "title", "title_zh", "summary", "summary_zh"}:
                raise ValueError("Unexpected showcase fields")
            if "website" in showcase:
                url(showcase, "website", required=True)
                if not (urlparse(showcase["website"]).hostname or "").endswith(".github.io"):
                    raise ValueError("The showcase website must be hosted on GitHub Pages")
            number = showcase["number"]
            if type(number) is not int or not 1 <= number <= len(GROUPS) or (key[0], number) in showcase_numbers:
                raise ValueError("Invalid or duplicate showcase number")
            showcase_numbers.add((key[0], number))
            for field in ("title", "title_zh", "summary", "summary_zh"):
                text(showcase, field, 500 if field.startswith("summary") else 100)
        if not isinstance(row["projects"], list) or not row["projects"]:
            raise ValueError("Directory groups need a project or explicit pending entry")
        for project in row["projects"]:
            if set(project) != {"title", "title_zh", "summary", "summary_zh", "repository", "demo", "stage"}:
                raise ValueError("Unexpected directory project fields")
            for field, maximum in (("title",100),("title_zh",100),("summary",500),("summary_zh",500)):
                text(project, field, maximum)
            if project["stage"] not in {"course", "prototype", "planned"}:
                raise ValueError("Invalid directory project stage")
            url(project, "repository", github=True, required=project["stage"] != "planned")
            url(project, "demo")
            if project["stage"] == "planned" and (project["repository"] or project["demo"]):
                raise ValueError("Pending directory records must not imply published links")
    return rows


def catalog():
    session = json.loads((ROOT / "data/session.json").read_text(encoding="utf-8"))
    session_id(session.get("id"))
    for key in ("label", "organization", "team"):
        text(session, key, 100)
    url(session, "team_url", required=True, github=True)
    if session["team_url"] != f"https://github.com/orgs/{session['organization']}/teams/{session['team']}":
        raise ValueError("team_url must match the configured organization and team")
    data = {"session": session, "groups": GROUPS, "projects": [], "students": [], "group_directory": group_directory()}
    for kind in ("projects", "students"):
        seen = set()
        for path in sorted((ROOT / "data" / kind).glob("*.json")):
            record = validate(json.loads(path.read_text(encoding="utf-8")), kind)
            key = (record["session"], record["id"])
            if key in seen:
                raise ValueError(f"Duplicate {kind} id: {record['id']}")
            seen.add(key)
            data[kind].append(record)
    return data


def build():
    data = catalog()
    destination = ROOT / "dist"
    destination.mkdir(exist_ok=True)
    # Explicit allowlist: course materials and development documents never enter Pages.
    for filename in ("index.html", "zh.html", "styles.css", "app.js"):
        shutil.copyfile(ROOT / filename, destination / filename)
    (destination / "assets/fonts").mkdir(parents=True, exist_ok=True)
    for filename in ("Newsreader.ttf", "OFL.txt"):
        shutil.copyfile(ROOT / "assets/fonts" / filename, destination / "assets/fonts" / filename)
    (destination / "assets/gbu").mkdir(parents=True, exist_ok=True)
    for filename in ("course-logo.png", "showcase-cover.png", "campus-line-art.png"):
        shutil.copyfile(ROOT / "assets/gbu" / filename, destination / "assets/gbu" / filename)
    (destination / "assets/showcase").mkdir(parents=True, exist_ok=True)
    showcase_files = ("hero.webp", "opening.webm", *(f"{n:02}.webp" for n in range(1, 18)))
    for filename in showcase_files:
        shutil.copyfile(ROOT / "assets/showcase" / filename, destination / "assets/showcase" / filename)
    (destination / "data").mkdir(exist_ok=True)
    (destination / "data/catalog.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    (destination / "templates").mkdir(exist_ok=True)
    for filename in ("project.json", "student.json"):
        shutil.copyfile(ROOT / "templates" / filename, destination / "templates" / filename)
    # Only reviewed paths are part of the archived Fall 2026 exhibition.
    edition = ROOT / "fall-2026"
    source = edition / "highlights"
    for name in (edition / "public-files.txt").read_text(encoding="utf-8").splitlines():
        path = source / name
        if (not path.resolve().is_relative_to(source.resolve()) or path.is_symlink()
                or path.suffix not in {".html", ".css", ".js", ".png", ".txt"}
                or path.relative_to(source).as_posix() != name):
            raise ValueError(f"Invalid exhibition file: {name}")
        target = destination / "fall-2026/highlights" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
    (destination / ".nojekyll").touch()
    directory = [p for g in data['group_directory'] if g['session'] == data['session']['id'] for p in g['projects']]
    linked = sum(bool(p['repository']) for p in directory)
    print(f"Built {len(data['projects'])} submission listings, {len(data['students'])} portfolios, "
          f"{len(GROUPS)} groups; directory: {linked} linked projects, {len(directory)-linked} pending")


if __name__ == "__main__":
    build()
