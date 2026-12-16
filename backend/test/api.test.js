import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/config/database.js';
import { createTicketModel, nextStatus } from '../src/models/ticketModel.js';

const staffKey = 'just-for-automated-tests';
const example = { title: 'No water on floor two', category: 'Water', location: 'Hostel A', description: 'No running water since this morning.' };

async function runWorkflow(t, model, checkDatabase) {
  const server = createApp({ model, staffKey, checkDatabase }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const req = (path, verb = 'GET', data, key) => fetch(base + path, {
    method: verb,
    headers: {
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(key ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  const health = await req('/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, database: 'connected' });
  assert.equal((await req('/tickets', 'POST', { ...example, description: 'short' })).status, 400);
  assert.equal((await req('/tickets/CF-NOTFOUND')).status, 404);
  assert.equal((await req('/staff/tickets')).status, 401);
  assert.equal((await req('/staff/tickets', 'GET', undefined, 'wrong-key')).status, 401);
  const created = await req('/tickets', 'POST', { ...example, status: 'Resolved', secret: 'discard me' });
  assert.equal(created.status, 201);
  const ticket = await created.json();
  assert.equal(ticket.status, 'Open');
  assert.equal('secret' in ticket, false);
  const path = '/staff/tickets/' + ticket.reference + '/status';
  assert.equal((await req(path, 'PATCH', { expectedStatus: 'Open' })).status, 401);
  assert.equal((await req(path, 'PATCH', { expectedStatus: 'Resolved' }, staffKey)).status, 400);
  const first = await Promise.all([
    req(path, 'PATCH', { expectedStatus: 'Open' }, staffKey),
    req(path, 'PATCH', { expectedStatus: 'Open' }, staffKey),
  ]);
  assert.deepEqual(first.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await req(path, 'PATCH', { expectedStatus: 'In Progress' }, staffKey)).status, 200);
  const found = await (await req('/tickets/' + ticket.reference.toLowerCase())).json();
  assert.deepEqual(found.history.map((item) => item.status), ['Open', 'In Progress', 'Resolved']);
  assert.equal(found.status, 'Resolved');
  assert.equal('_id' in found, false);
  const queue = await (await req('/staff/tickets', 'GET', undefined, staffKey)).json();
  assert.equal(queue[0].reference, found.reference);
  return found.reference;
}

test('HTTP routes, validation, staff controls and ticket lifecycle', async (t) => {
  const tickets = new Map();
  const model = {
    create(ticket) { tickets.set(ticket.reference, ticket); return ticket; },
    find(reference) { return tickets.get(reference); },
    list() { return Array.from(tickets.values()); },
    advance(reference, expectedStatus, at) {
      const current = tickets.get(reference);
      if (!current || current.status !== expectedStatus) return null;
      const status = nextStatus[expectedStatus];
      current.status = status;
      current.history.push({ status, at });
      return current;
    },
  };
  await runWorkflow(t, model, () => Promise.resolve());
});

test('real MongoDB: indexed writes, concurrent updates and reconnect persistence', {
  skip: !process.env.MONGO_TEST_URI && 'Set MONGO_TEST_URI to a disposable MongoDB server to run this test.',
}, async (t) => {
  const databaseName = 'campusfix_test_' + randomUUID().replace(/-/g, '');
  const connection = await connectDatabase(process.env.MONGO_TEST_URI, databaseName);
  try {
    const model = createTicketModel(connection.db.collection('tickets'));
    await model.initialize();
    const reference = await runWorkflow(t, model, () => connection.db.command({ ping: 1 }));
    const freshConnection = await connectDatabase(process.env.MONGO_TEST_URI, databaseName);
    try {
      const reloaded = await createTicketModel(freshConnection.db.collection('tickets')).find(reference);
      assert.equal(reloaded.status, 'Resolved');
      assert.equal(reloaded.history.length, 3);
      assert.ok((await freshConnection.db.collection('tickets').indexes()).some((index) => index.key.reference === 1 && index.unique));
    } finally { await freshConnection.client.close(); }
  } finally {
    await connection.db.dropDatabase();
    await connection.client.close();
  }
});
