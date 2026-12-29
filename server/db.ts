// DB（SQLite）を開いて、テーブルを用意するファイル
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

// planner.db が1つのファイルになっていて、この中に全部のデータが入る
const file = process.env.PLANNER_DB ?? fileURLToPath(new URL('../planner.db', import.meta.url))

export const db = new DatabaseSync(file)

// 親を消したら中のデータも消えるように、つながりの機能を有効にする
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS worlds (
    id      INTEGER PRIMARY KEY,
    name    TEXT NOT NULL,
    edition TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS pages (
    id         INTEGER PRIMARY KEY,
    world_id   INTEGER NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,
    name       TEXT    NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS blocks (
    id               INTEGER PRIMARY KEY,
    page_id          INTEGER NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    x                INTEGER NOT NULL,
    z                INTEGER NOT NULL,
    name             TEXT    NOT NULL DEFAULT '',
    type             TEXT    NOT NULL DEFAULT 'impulse',
    facing           TEXT    NOT NULL DEFAULT 'east',
    command          TEXT    NOT NULL DEFAULT '',
    is_conditional   INTEGER NOT NULL DEFAULT 0,
    is_always_active INTEGER NOT NULL DEFAULT 0,
    delay            INTEGER NOT NULL DEFAULT 0,
    has_chest        INTEGER NOT NULL DEFAULT 0,
    chest_name       TEXT    NOT NULL DEFAULT '',
    UNIQUE (page_id, x, z)
  );

  CREATE TABLE IF NOT EXISTS chest_items (
    id          INTEGER PRIMARY KEY,
    block_id    INTEGER NOT NULL REFERENCES blocks(id) ON DELETE CASCADE,
    slot        INTEGER NOT NULL,
    item        TEXT    NOT NULL,
    custom_name TEXT    NOT NULL DEFAULT '',
    count       INTEGER NOT NULL DEFAULT 1,
    memo        TEXT    NOT NULL DEFAULT '',
    UNIQUE (block_id, slot)
  );

  CREATE TABLE IF NOT EXISTS scores (
    id        INTEGER PRIMARY KEY,
    world_id  INTEGER NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,
    objective TEXT    NOT NULL,
    name      TEXT    NOT NULL DEFAULT '',
    purpose   TEXT    NOT NULL DEFAULT '',
    UNIQUE (world_id, objective, name)
  );

  CREATE TABLE IF NOT EXISTS tags (
    id       INTEGER PRIMARY KEY,
    world_id INTEGER NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,
    name     TEXT    NOT NULL,
    purpose  TEXT    NOT NULL DEFAULT '',
    UNIQUE (world_id, name)
  );
`)
