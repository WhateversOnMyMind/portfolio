-- The initial schema was also applied through the Cloudflare dashboard.
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  date TEXT NOT NULL, flairs TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('draft','published')),
  created INTEGER NOT NULL, updated INTEGER
);
CREATE INDEX IF NOT EXISTS project_feed ON projects(status, created DESC);
CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY, url TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS gallery_feed ON gallery(created DESC);
