import fs from 'node:fs';
import path from 'node:path';
import sqlite3 from 'sqlite3';

const DB_PATH =
  process.env.DB_PATH ||
  path.join(import.meta.dirname, '..', '..', 'data', 'marathon.db');

let db;

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ lastId: this.lastID, changes: this.changes });
      }
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

function toRegistration(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    registrationRef: row.registration_ref,
    name: row.name,
    email: row.email,
    ticketId: row.ticket_id,
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function initDatabase() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

  db = await new Promise((resolve, reject) => {
    const database = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve(database);
      }
    });
  });

  await run(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_ref TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      ticket_id INTEGER,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'failed')),
      created_at TEXT NOT NULL
    )
  `);
}

export function closeDatabase() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export async function createRegistration({ name, email, registrationRef }) {
  const result = await run(
    `INSERT INTO registrations (registration_ref, name, email, created_at)
     VALUES (?, ?, ?, ?)`,
    [registrationRef, name, email, new Date().toISOString()],
  );

  return result.lastId;
}

export async function confirmRegistration(id, ticketId) {
  await run(
    `UPDATE registrations SET ticket_id = ?, status = 'confirmed' WHERE id = ?`,
    [ticketId, id],
  );
}

export async function markRegistrationFailed(id) {
  await run(`UPDATE registrations SET status = 'failed' WHERE id = ?`, [id]);
}

export async function getRegistration(id) {
  const row = await get(`SELECT * FROM registrations WHERE id = ?`, [id]);
  return toRegistration(row);
}

export async function getRegistrationByEmail(email) {
  const row = await get(`SELECT * FROM registrations WHERE email = ?`, [email]);
  return toRegistration(row);
}

export async function deleteRegistration(id) {
  const result = await run(`DELETE FROM registrations WHERE id = ?`, [id]);
  return result.changes > 0;
}

export async function deleteRegistrationByEmail(email) {
  const result = await run(`DELETE FROM registrations WHERE email = ?`, [
    email,
  ]);
  return result.changes > 0;
}
