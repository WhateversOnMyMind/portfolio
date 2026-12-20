CREATE TABLE projects (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  date TEXT NOT NULL, flairs TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('draft','published')),
  created INTEGER NOT NULL, updated INTEGER
);
CREATE INDEX project_feed ON projects(status, created DESC);
CREATE TABLE gallery (
  id INTEGER PRIMARY KEY, url TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL
);
CREATE INDEX gallery_feed ON gallery(created DESC);
