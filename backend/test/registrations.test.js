import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'marathon-test-'));
process.env.DB_PATH = path.join(tempDir, 'test.db');

const database = await import('../src/services/database.js');
const { default: registrationsRouter } = await import(
  '../src/routes/registrations.js'
);

let server;
let baseUrl;
let nextRef = 1;

function deleteRequest(id) {
  return fetch(`${baseUrl}/api/registrations/${id}`, { method: 'DELETE' });
}

async function addRegistration(name, email) {
  const id = await database.createRegistration({
    name,
    email,
    registrationRef: String(nextRef++),
  });
  await database.confirmRegistration(id, id);
  return id;
}

describe('DELETE /api/registrations/:id', () => {
  before(async () => {
    await database.initDatabase();

    const app = express();
    app.use('/api/registrations', registrationsRouter);

    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await database.closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('erases the row and keeps the other registrations', async () => {
    const annaId = await addRegistration('Anna Andersson', 'anna@example.com');
    const bertilId = await addRegistration('Bertil Berg', 'bertil@example.com');

    const response = await deleteRequest(annaId);

    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.equal(await database.getRegistration(annaId), null);
    assert.equal(
      await database.getRegistrationByEmail('anna@example.com'),
      null,
    );

    const bertil = await database.getRegistration(bertilId);
    assert.equal(bertil.name, 'Bertil Berg');
  });

  it('answers 404 when the registration is already deleted', async () => {
    const id = await addRegistration('Cecilia Carlsson', 'cecilia@example.com');

    assert.equal((await deleteRequest(id)).status, 204);

    const response = await deleteRequest(id);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      error: 'Registration not found',
    });
  });

  it('answers 404 for an ID that never existed', async () => {
    const response = await deleteRequest(9999);
    assert.equal(response.status, 404);
  });

  it('answers 400 for an invalid ID', async () => {
    for (const id of ['0', 'abc', '-1', '1.5', '007']) {
      const response = await deleteRequest(id);
      assert.equal(response.status, 400, `ID ${id}`);
      assert.deepEqual(await response.json(), {
        error: 'Registration ID must be a positive whole number',
      });
    }
  });

  it('lets the email be registered again after the erasure', async () => {
    const id = await addRegistration('David Dahl', 'david@example.com');
    await deleteRequest(id);

    const newId = await addRegistration('David Dahl', 'david@example.com');
    assert.ok(newId > id);
  });
});
