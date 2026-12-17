# GBU GEC019F

Building Agentic AI Products with Vibe Coding · Great Bay University

Public course hub: https://gbu-gec019f.github.io/

The site lists work from 17 groups (G01–G17) and links to student-owned portfolios. Each group project keeps its own source repository. A website listing is published after instructor/TA review; it is not a grade or a substitute for assignment-specific evidence requirements.

## Update the website

Current session: **Fall 2026**, student team **`fall-2026-class`** in **GBU-GEC019F**. `data/session.json` selects the current session and its team link. Project and student records include `"session": "fall-2026"`; the public gallery and portfolio directory show the current session only. Older untagged records remain assigned to Fall 2026, even when the current session changes. IDs may repeat across different sessions. When opening a future session, update the session configuration, visible HTML fallback, and submission templates; retain past records with their original session tags.

See [CONTRIBUTING.md](CONTRIBUTING.md). Add project JSON records to `data/projects/` and portfolio JSON records to `data/students/`. Never place student IDs, grades, credentials, private reports, teacher notes, or the instructor's private project source here.

`main` is published. Use `dev` for integration work and `feature/<short-name>` for changes. Open pull requests into `main` for publication review. Students should fork this website repository when contributing a listing.

## Local preview

Requires Python 3. Run from this repository:

```sh
python scripts/build.py
python -m http.server 8000 --directory dist --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. Stop with Ctrl+C. The site has no frontend packages, account system, analytics, or remote font dependencies.

## Publication

Repository Settings → Pages → Source: **GitHub Actions**. The included workflow validates listings on PRs and pushes to `main`/`dev`, and publishes `main` only. The builder copies an explicit public-file allowlist into `dist`; development documents and course files are excluded.

Instructor/TAs should review all public text and outbound links before merging. GitHub checks validate format, not correctness, authorship, link availability, or grades. GitHub access on the campus network has not been verified; contact the teaching team for an approved alternative if access is blocked.

## Languages

English: `index.html`. 简体中文: `zh.html`. The header language buttons preserve the selected group and search. Shared catalog data and filtering are identical in both languages. Optional `title_zh` and `summary_zh` fields supply reviewed Chinese project text; without them the original student text is retained. The existing linked Fall 2026 highlights are preserved in their original edition.

## Fall 2026 group directory

`data/group-directory.json` represents all 17 groups, using the roster row order for website IDs G01–G17 (these are catalog IDs, not AILab team IDs). Named group entries include verified public repositories and author-published website URLs where available. Earlier course projects, current prototypes and project directions awaiting links are labeled separately. Directory entries are discovery links, not submitted or graded versions; exact-commit project submissions remain in `data/projects/`. Personal work belongs in `data/students/`. Do not infer project ownership from an unchanged instructor-sample fork or an unrelated personal repository. Missing links remain explicit.
