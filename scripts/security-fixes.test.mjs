import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const base = "http://127.0.0.1:3000";
const fixtures = JSON.parse(readFileSync("/tmp/security-fixtures.json", "utf8"));

async function call(path, { cookie, method = "GET", body } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

test("macro requests stay with the assigned trainer, and managers see every request", async () => {
  const trainerList = await call("/api/macro-requests", { cookie: `apf_trainer_session=${fixtures.leah}` });
  assert.equal(trainerList.status, 200);
  const trainerIds = trainerList.body.map((row) => row.id);
  assert.equal(trainerIds.includes(fixtures.otherRequest), false);
  assert.equal(trainerIds.includes(fixtures.ownRequest), true);

  const trainerView = await call(`/api/macro-requests?clientId=${fixtures.otherClientId}`, {
    cookie: `apf_trainer_session=${fixtures.leah}`,
  });
  assert.equal(trainerView.status, 403);

  const trainerApprove = await call(`/api/macro-requests/${fixtures.otherRequest}/approve`, {
    cookie: `apf_trainer_session=${fixtures.leah}`,
    method: "POST",
    body: {},
  });
  assert.equal(trainerApprove.status, 403);

  const managerList = await call("/api/macro-requests", { cookie: `apf_trainer_session=${fixtures.amy}` });
  assert.equal(managerList.status, 200);
  const managerIds = managerList.body.map((row) => row.id);
  assert.equal(managerIds.includes(fixtures.ownRequest), true);
  assert.equal(managerIds.includes(fixtures.otherRequest), true);

  const managerApprove = await call(`/api/macro-requests/${fixtures.otherRequest}/decline`, {
    cookie: `apf_trainer_session=${fixtures.amy}`,
    method: "POST",
    body: {},
  });
  assert.equal(managerApprove.status, 200);
});

test("friend search returns a member only for an exact email", async () => {
  const cookie = `apf_client_session=${fixtures.gregg}`;
  const partial = await call(`/api/friends/search?q=${encodeURIComponent(fixtures.otherName.slice(0, 3))}`, { cookie });
  assert.equal(partial.status, 200);
  assert.deepEqual(partial.body, []);
  const blank = await call("/api/friends/search?q=", { cookie });
  assert.deepEqual(blank.body, []);
  const exact = await call(`/api/friends/search?q=${encodeURIComponent(fixtures.otherEmail)}`, { cookie });
  assert.equal(exact.status, 200);
  assert.equal(exact.body.length, 1);
  assert.equal(exact.body[0].id, fixtures.otherClientIdForFriend);
  assert.equal(exact.body[0].email, undefined);
  const friends = await call("/api/friends", { cookie });
  assert.equal(friends.status, 200);
  assert.equal(Array.isArray(friends.body.friends), true);
});

test("checkout stays unpaid until a manager marks it paid", async () => {
  const created = await call("/api/checkout/complete", {
    cookie: `apf_trainer_session=${fixtures.amy}`,
    method: "POST",
    body: {
      program_id: fixtures.programId,
      buyer_name: "Test Buyer",
      buyer_email: "buyer@example.com",
      buyer_state: "WA",
      plan: "monthly",
    },
  });
  assert.equal(created.status, 200);
  assert.equal(created.body.status, "pay_at_studio");

  const clientPay = await call(`/api/checkout/orders/${created.body.order_id}/paid`, {
    cookie: `apf_client_session=${fixtures.gregg}`,
    method: "POST",
    body: {},
  });
  assert.equal(clientPay.status, 403);

  const trainerPay = await call(`/api/checkout/orders/${created.body.order_id}/paid`, {
    cookie: `apf_trainer_session=${fixtures.leah}`,
    method: "POST",
    body: {},
  });
  assert.equal(trainerPay.status, 403);

  const managerPay = await call(`/api/checkout/orders/${created.body.order_id}/paid`, {
    cookie: `apf_trainer_session=${fixtures.amy}`,
    method: "POST",
    body: {},
  });
  assert.equal(managerPay.status, 200);
  assert.equal(managerPay.body.status, "paid");
});

test("email lookup and sign-in do not reveal whether an account exists", async () => {
  const known = await call("/api/auth/lookup", { method: "POST", body: { email: "fitbodybyamy@gmail.com", role: "trainer" } });
  const unknown = await call("/api/auth/lookup", { method: "POST", body: { email: "nobody-at-all@example.com", role: "trainer" } });
  assert.equal(known.status, 200);
  assert.equal(unknown.status, 200);
  assert.deepEqual(known.body, unknown.body);
  assert.deepEqual(known.body, { needs_setup: false });

  const knownLogin = await call("/api/auth/login", {
    method: "POST",
    body: { email: "fitbodybyamy@gmail.com", password: "wrong-password", role: "trainer" },
  });
  const unknownLogin = await call("/api/auth/login", {
    method: "POST",
    body: { email: "nobody-at-all@example.com", password: "wrong-password", role: "trainer" },
  });
  assert.equal(knownLogin.status, 401);
  assert.equal(unknownLogin.status, 401);
  assert.deepEqual(knownLogin.body, unknownLogin.body);

  const setup = await call("/api/auth/setup", {
    method: "POST",
    body: { email: "nobody-at-all@example.com", password: "long-enough", role: "client" },
  });
  assert.equal(setup.status, 403);
  assert.equal(setup.body.error, "Ask Amy for a one-time setup link to create this password");
});
