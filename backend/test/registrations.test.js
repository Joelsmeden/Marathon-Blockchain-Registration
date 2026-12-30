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

function deleteByEmailRequest(body) {
  return fetch(`${baseUrl}/api/registrations`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

before(async () => {
  await database.initDatabase();

  const app = express();
  app.use(express.json());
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

describe('DELETE /api/registrations', () => {
  it('erases the row for the email and keeps the others', async () => {
    await addRegistration('Erik Ek', 'erik@example.com');
    const fridaId = await addRegistration('Frida Falk', 'frida@example.com');

    const response = await deleteByEmailRequest({ email: 'erik@example.com' });

    assert.equal(response.status, 204);
    assert.equal(
      await database.getRegistrationByEmail('erik@example.com'),
      null,
    );
    assert.equal((await database.getRegistration(fridaId)).name, 'Frida Falk');
  });

  it('matches the email regardless of case and spaces', async () => {
    await addRegistration('Gustav Gran', 'gustav@example.com');

    const response = await deleteByEmailRequest({
      email: '  Gustav@Example.COM ',
    });

    assert.equal(response.status, 204);
    assert.equal(
      await database.getRegistrationByEmail('gustav@example.com'),
      null,
    );
  });

  it('answers 404 when no registration has the email', async () => {
    const response = await deleteByEmailRequest({
      email: 'nobody@example.com',
    });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      error: 'No registration found for this email',
    });
  });

  it('answers 400 for a missing or invalid email', async () => {
    for (const body of [{}, { email: '' }, { email: 'not-an-email' }, { email: 42 }]) {
      const response = await deleteByEmailRequest(body);
      assert.equal(response.status, 400, JSON.stringify(body));
      const result = await response.json();
      assert.equal(result.error, 'Invalid input');
      assert.ok(result.fields.email);
    }
  });
});

describe('DELETE /api/registrations/:id', () => {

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
