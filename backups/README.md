# Design backups

Two complementary layers — use both, they cover different failure modes.

## 1. Milestone `.penpot` exports (this folder, tracked)

The `.penpot` format is Penpot's portable, re-importable design archive.
Export is **browser-side only** (frontend worker `exports.cljs`; the backend
has no export RPC), so exports are produced manually from the Penpot UI:

1. Reach a verified milestone: `node penpot_lint.js` clean (or only known
   documented findings) and `exports/` baselines refreshed.
2. In the Penpot UI: file menu → **Export file** (or project → export).
3. Save the archive here as `design-<YYYYMMDD>-<short-note>.penpot`,
   e.g. `design-20261225-m3-contrast-clean.penpot`.
4. Commit it. These are tracked: they are the human-restorable history of
   the design, independent of the database.

Restore: Penpot UI → import the `.penpot` (creates a new file/project).

## 2. Full-state `pg_dump` (disaster recovery, not tracked)

The database + assets volumes are the live source of truth. Before any
major-version upgrade or destructive operation, dump the DB:

```bash
docker exec penpot-penpot-postgres-1 \
  pg_dump -U penpot penpot > /tmp/penpot_$(date +%Y%m%d_%H%M).sql
```

Keep dumps in `/tmp` (or wherever), never commit them — they contain all
user data and are environment-coupled. Restore with `psql` into a fresh
volume. Penpot's own docs recommend Docker volume backups for the assets
volume too (`docs/technical-guide/getting-started/docker.md`).

## Why both

- `.penpot` = design-level, portable, reviewable in git, restorable anywhere.
- `pg_dump` = full state (users, projects, media, comments), but tied to
  this stack's schema/version.
