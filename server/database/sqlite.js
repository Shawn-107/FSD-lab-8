import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const defaultPath = fileURLToPath(new URL('./database.db', import.meta.url));

export function openDatabase(path = defaultPath) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS software (
      id TEXT PRIMARY KEY,
      product TEXT NOT NULL,
      vendor TEXT NOT NULL,
      version TEXT NOT NULL,
      category TEXT NOT NULL,
      environment TEXT NOT NULL,
      priority TEXT NOT NULL,
      notes TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE (product COLLATE NOCASE, vendor COLLATE NOCASE, version COLLATE NOCASE, environment)
    );
  `);
  const findById = db.prepare('SELECT * FROM software WHERE id = ?');
  const insert = db.prepare('INSERT INTO software VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const update = db.prepare(`
    UPDATE software SET product=?, vendor=?, version=?, category=?, environment=?, priority=?, notes=?, updatedAt=?
    WHERE id=?
  `);
  const remove = db.prepare('DELETE FROM software WHERE id = ?');

  return {
    list({ category, environment, query }) {
      const clauses = [];
      const params = [];
      if (category) { clauses.push('category = ?'); params.push(category); }
      if (environment) { clauses.push('environment = ?'); params.push(environment); }
      if (query) {
        const fields = ['product', 'vendor', 'version', 'category', 'environment', 'priority', 'notes'];
        clauses.push(`(${fields.map(field => `instr(lower(${field}), lower(?)) > 0`).join(' OR ')})`);
        params.push(...fields.map(() => query));
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      return db.prepare(`SELECT * FROM software ${where} ORDER BY createdAt DESC, id`).all(...params);
    },
    get(id) { return findById.get(id); },
    create({ product, vendor, version, category, environment, priority, notes }) {
      const id = randomUUID();
      const now = new Date().toISOString();
      insert.run(id, product, vendor, version, category, environment, priority, notes, now, now);
      return findById.get(id);
    },
    update(id, { product, vendor, version, category, environment, priority, notes }) {
      const result = update.run(product, vendor, version, category, environment, priority, notes, new Date().toISOString(), id);
      return result.changes ? findById.get(id) : null;
    },
    remove(id) { return remove.run(id).changes > 0; },
    close() { db.close(); }
  };
}
