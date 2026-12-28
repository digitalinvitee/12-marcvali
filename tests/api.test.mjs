/* The rules of the database, tried from outside through the real API, as an attacker with the public key would.   node --test tests/api.test.mjs */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { up, down, sql, jwt, KEY } from './stack.mjs';

const API = 'http://localhost:4127/api', E = 2027;
let turn = 0;
const call = async (path, { token, body, method, ip, headers } = {}) => {
  const res = await fetch(API + path, { method: method || (body === undefined ? 'GET' : 'POST'), headers: { apikey: KEY, authorization: 'Bearer ' + (token || KEY), 'content-type': 'application/json', 'x-test-ip': ip || '10.1.0.' + (++turn % 250), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
};
const rpc = (name, body, token, more) => call('/rest/v1/rpc/' + name, { token, body, ...more });
async function person(email) {
  await call('/auth/v1/otp', { body: { email, create_user: true } });
  const { code } = await (await fetch('http://localhost:4127/mail?to=' + email)).json();
  assert.match(code, /^\d{6}$/);
  const { data } = await call('/auth/v1/verify', { body: { type: 'email', email, token: code } });
  assert.ok(data.access_token, JSON.stringify(data));
  return { email, id: data.user.id, token: data.access_token };
}
const makeCode = () => { const c = sql('select private.new_code()'); sql(`insert into public.activation_codes (code_hash, edition) values (private.hash_code('${c}'), ${E})`); return c; };
const redeem = (who, code, more) => rpc('redeem_code', { p_code: code, p_edition: E }, who.token, more);
const wish = (n, text, rev = 0) => ({ kind: 'wish', key: String(n), rev, data: { text } });
const save = (who, ...changes) => rpc('save_year', { p_edition: E, p_changes: changes }, who.token);

let ana, beka, owner;
before(async () => {
  await up();
  [ana, beka, owner] = [await person('ana@example.com'), await person('beka@example.com'), await person('owner@example.com')];
  sql(`insert into private.admins (user_id) select id from auth.users where email = 'owner@example.com'`);
});
after(down);

test('the SQL file can be run a second time without harm', () => { sql(readFileSync(new URL('../docs/DATABASE_SETUP.sql', import.meta.url), 'utf8')); });

test('a visitor sees nothing but the price', async () => {
  assert.equal((await call('/rest/v1/products')).data[0].price, 27);
  for (const table of ['profiles', 'orders', 'activation_codes', 'entitlements', 'wishes', 'journal_entries', 'user_progress']) assert.ok((await call('/rest/v1/' + table)).status >= 401, table);
  for (const [f, body] of [['open_year', { p_edition: E }], ['redeem_code', { p_code: 'x', p_edition: E }], ['save_year', { p_edition: E, p_changes: [] }], ['admin_overview', { p_edition: E }], ['admin_generate_codes', { p_count: 1, p_edition: E }], ['delete_my_account', {}]]) assert.ok((await rpc(f, body)).status >= 401, f);
});

test('the private schema is not reachable', async () => {
  assert.equal((await call('/rest/v1/admins', { token: ana.token, headers: { 'accept-profile': 'private' } })).status, 406);
  assert.equal((await rpc('is_admin', {}, ana.token)).status, 404);
});

test('without access nothing can be written or read, by any way', async () => {
  assert.equal((await rpc('open_year', { p_edition: E }, ana.token)).data.access, 'none');
  assert.equal((await save(ana, wish(1, 'free'))).status, 403);
  assert.equal((await call('/rest/v1/wishes', { token: ana.token, body: { edition: E, position: 1, text: 'free' } })).status, 403);
  assert.deepEqual((await call('/rest/v1/wishes', { token: ana.token })).data, []);
});

test('nobody can give access, an order or a right to themselves', async () => {
  const t = { token: ana.token };
  assert.equal((await call('/rest/v1/entitlements', { ...t, body: { user_id: ana.id, edition: E, source: 'admin' } })).status, 403);
  assert.equal((await call('/rest/v1/orders', { ...t, body: { reference: 'GRAPE-000001', edition: E, amount: 1, currency: 'GEL' } })).status, 403);
  assert.equal((await call('/rest/v1/orders?user_id=eq.' + ana.id, { ...t, method: 'PATCH', body: { status: 'confirmed' } })).status, 403);
  assert.equal((await call('/rest/v1/profiles?id=eq.' + ana.id, { ...t, method: 'PATCH', body: { id: beka.id } })).status, 403);
  assert.equal((await call('/rest/v1/activation_codes', t)).status, 403);
  const calls = { admin_overview: { p_edition: E }, admin_orders: { p_edition: E }, admin_customers: { p_edition: E }, admin_generate_codes: { p_count: 1, p_edition: E }, admin_set_access: { p_user: ana.id, p_edition: E, p_active: true }, admin_confirm_order: { p_order: ana.id, p_give: 'code' }, admin_new_code: { p_order: ana.id }, admin_close_order: { p_order: ana.id } };
  for (const [f, body] of Object.entries(calls)) assert.equal((await rpc(f, body, ana.token)).status, 403, f);
});

test('a code opens the year once; a second person and a second time are refused', async () => {
  const code = makeCode();
  assert.equal((await redeem(ana, 'GRAPE-0000-0000-0000-0000')).data.status, 'invalid');
  assert.equal((await redeem(ana, 'nonsense')).data.status, 'format');
  assert.equal((await redeem(ana, 'GRAPE-482193')).data.status, 'reference');
  assert.equal((await redeem(ana, ' ' + code.toLowerCase().replaceAll('-', ' '))).data.status, 'ok');
  assert.equal((await rpc('open_year', { p_edition: E }, ana.token)).data.access, 'active');
  assert.equal((await redeem(beka, code)).data.status, 'used');
  const spare = makeCode();
  assert.equal((await redeem(ana, spare)).data.status, 'already');
  assert.equal((await redeem(beka, spare)).data.status, 'ok', 'the spare code was not consumed');
});

test('ten people at the same moment: exactly one gets the code', async () => {
  const people = await Promise.all(Array.from({ length: 10 }, (_, i) => person(`race${i}@example.com`))), code = makeCode();
  const answers = (await Promise.all(people.map(p => redeem(p, code)))).map(a => a.data.status);
  assert.equal(answers.filter(s => s === 'ok').length, 1); assert.equal(answers.filter(s => s === 'used').length, 9);
  assert.equal(sql(`select count(*) from public.entitlements e join public.activation_codes c on c.id = e.code_id where c.code_hash = private.hash_code('${code}')`), '1');
});

test('guessing is stopped after five tries, also when they come all at once, and a right code waits too', async () => {
  const p = await person('guesser@example.com'), bad = i => 'GRAPE-0000-0000-0000-' + String(i).padStart(4, '0');
  const answers = (await Promise.all(Array.from({ length: 12 }, (_, i) => redeem(p, bad(i))))).map(a => a.data.status);
  assert.equal(answers.filter(s => s === 'invalid').length, 5); assert.equal(answers.filter(s => s === 'wait').length, 7);
  assert.equal((await redeem(p, makeCode())).data.status, 'wait');
});

test('codes: 80 bits, unique, never stored as text', async () => {
  const { data } = await rpc('admin_generate_codes', { p_count: 1000, p_edition: E }, owner.token);
  assert.equal(new Set(data.codes.map(c => c.code)).size, 1000);
  for (const c of data.codes) assert.match(c.code, /^GRAPE(-[0-9A-HJKMNP-TV-Z]{4}){4}$/);
  assert.equal(new Set(data.codes.map(c => c.code).join('').replace(/GRAPE|-/g, '')).size, 32);
  const dump = sql('select a::text from public.activation_codes a; select b::text from private.audit b;');
  for (const c of data.codes.slice(0, 50)) assert.ok(!dump.includes(c.code) && !dump.includes(c.code.slice(6).replaceAll('-', '')));
  for (const n of [0, 1001, -1]) assert.equal((await rpc('admin_generate_codes', { p_count: n, p_edition: E }, owner.token)).status, 400);
});

test('two customers never see or touch each other', async () => {
  assert.deepEqual((await save(ana, wish(1, 'the secret of ana'), { kind: 'entry', key: 'eabc', rev: 0, data: { text: 'diary', entry_date: '2027-01-02' } }, { kind: 'progress', key: '', rev: 0, data: { current_position: 2 } })).data.map(r => r.ok), [true, true, true]);
  for (const table of ['wishes', 'journal_entries', 'user_progress']) {
    assert.deepEqual((await call('/rest/v1/' + table, { token: beka.token })).data, [], table);
    assert.deepEqual((await call(`/rest/v1/${table}?user_id=eq.${ana.id}`, { token: beka.token, method: 'DELETE', headers: { prefer: 'return=representation' } })).data, [], table);
  }
  assert.deepEqual((await call(`/rest/v1/wishes?user_id=eq.${ana.id}`, { token: beka.token, method: 'PATCH', body: { text: 'x' }, headers: { prefer: 'return=representation' } })).data, []);
  assert.equal((await call('/rest/v1/wishes', { token: beka.token, body: { user_id: ana.id, edition: E, position: 5, text: 'x' } })).status, 403);
  assert.deepEqual((await call('/rest/v1/profiles', { token: beka.token })).data.map(p => p.id), [beka.id]);
  assert.deepEqual((await call('/rest/v1/entitlements?select=user_id', { token: beka.token })).data.map(p => p.user_id), [beka.id]);
  assert.equal((await rpc('open_year', { p_edition: E }, ana.token)).data.wishes[0].text, 'the secret of ana');
  assert.deepEqual((await rpc('open_year', { p_edition: E }, beka.token)).data.wishes, []);
});

test('saving: a repeat makes no double, an older phone overwrites nothing', async () => {
  const again = (await save(ana, wish(1, 'the secret of ana'))).data[0];
  assert.equal(again.ok, false); assert.equal(again.current.text, 'the secret of ana');
  assert.equal((await save(ana, wish(1, 'second', 1))).data[0].rev, 2);
  const late = (await save(ana, wish(1, 'from the old phone', 1))).data[0];
  assert.equal(late.ok, false); assert.equal(late.current.text, 'second');
  assert.equal((await save(ana, { kind: 'wish', key: '13', rev: 0, data: { text: 'x' } })).status, 400);
  assert.equal((await save(ana, { ...wish(2, 'ok') }, { ...wish(3, '  ') })).status, 400);
  assert.equal(sql(`select count(*) from public.wishes where user_id = '${ana.id}'`), '1', 'all or nothing');
});

test('an order opens nothing; the owner confirms it and the account is open', async () => {
  const buyer = await person('buyer@example.com');
  const { data: order } = await rpc('create_order', { p_edition: E, p_gift: false }, buyer.token);
  assert.match(order.reference, /^GRAPE-\d{6}$/); assert.equal(order.amount, 27);
  assert.equal((await rpc('create_order', { p_edition: E, p_gift: false }, buyer.token)).data.reference, order.reference);
  await rpc('order_state', { p_order: order.id, p_said_paid: true });
  assert.equal((await rpc('open_year', { p_edition: E }, buyer.token)).data.access, 'none');
  assert.equal((await rpc('admin_orders', { p_edition: E, p_search: order.reference.slice(6) }, owner.token)).data[0].email, 'buyer@example.com');
  assert.equal((await rpc('admin_confirm_order', { p_order: order.id, p_give: 'account' }, owner.token)).data.opened, true);
  assert.equal((await rpc('admin_confirm_order', { p_order: order.id, p_give: 'account' }, owner.token)).data.status, 'confirmed', 'a second tap changes nothing');
  assert.equal((await rpc('open_year', { p_edition: E }, buyer.token)).data.access, 'active');
  const view = (await rpc('admin_overview', { p_edition: E }, owner.token)).data;
  assert.equal(view.revenue, 27); assert.equal(view.confirmed, 1);
});

test('ordered without signing in: open after the first sign in with the same address, and only there', async () => {
  const { data: order } = await rpc('create_order', { p_edition: E, p_email: 'Later@Example.com' });
  assert.equal((await rpc('admin_confirm_order', { p_order: order.id, p_give: 'account' }, owner.token)).data.opened, false);
  assert.equal((await rpc('order_state', { p_order: order.id })).data.status, 'confirmed');
  assert.equal((await rpc('open_year', { p_edition: E }, (await person('other@example.com')).token)).data.access, 'none');
  const later = await person('later@example.com');
  assert.equal((await rpc('open_year', { p_edition: E }, later.token)).data.access, 'active');
  await rpc('admin_set_access', { p_user: later.id, p_edition: E, p_active: false }, owner.token);
  assert.equal((await rpc('open_year', { p_edition: E }, later.token)).data.access, 'revoked', 'a closed access does not open itself again');
  assert.equal((await rpc('admin_new_code', { p_order: order.id }, owner.token)).data.status, 'used', 'one payment, one access');
});

test('a gift is always a code; a lost code is replaced and the old one is dead; money back closes everything', async () => {
  const { data: order } = await rpc('create_order', { p_edition: E, p_email: 'giver@example.com', p_gift: true });
  const first = (await rpc('admin_confirm_order', { p_order: order.id, p_give: 'account' }, owner.token)).data;
  const second = (await rpc('admin_new_code', { p_order: order.id }, owner.token)).data, friend = await person('friend@example.com');
  assert.equal((await redeem(friend, first.code)).data.status, 'invalid');
  assert.equal((await redeem(friend, second.code)).data.status, 'ok');
  assert.equal((await rpc('open_year', { p_edition: E }, (await person('giver@example.com')).token)).data.access, 'none');
  await rpc('admin_close_order', { p_order: order.id }, owner.token);
  assert.equal((await rpc('open_year', { p_edition: E }, friend.token)).data.access, 'revoked');
});

test('closing the access closes the data at once, opening it brings everything back', async () => {
  await rpc('admin_set_access', { p_user: ana.id, p_edition: E, p_active: false }, owner.token);
  assert.equal((await save(ana, wish(4, 'x'))).status, 403);
  assert.deepEqual((await call('/rest/v1/wishes', { token: ana.token })).data, []);
  await rpc('admin_set_access', { p_user: ana.id, p_edition: E, p_active: true }, owner.token);
  assert.equal((await rpc('open_year', { p_edition: E }, ana.token)).data.wishes[0].text, 'second');
});

test('the owner sees no wish and no diary anywhere', async () => {
  for (const [f, body] of [['admin_overview', {}], ['admin_customers', { p_search: '' }], ['admin_orders', { p_view: 'all' }]]) assert.ok(!/second|diary|secret/.test(JSON.stringify((await rpc(f, { p_edition: E, ...body }, owner.token)).data)), f);
  assert.deepEqual((await call('/rest/v1/wishes', { token: owner.token })).data, []);
});

test('orders cannot be made without end', async () => {
  const states = [];
  for (let i = 0; i < 22; i++) states.push((await rpc('create_order', { p_edition: E, p_email: `s${i}@example.com` }, null, { ip: '10.9.9.9' })).data.status);
  assert.equal(states.filter(s => s === 'ok').length, 20); assert.equal(states.at(-1), 'wait');
  assert.equal((await rpc('create_order', { p_edition: E, p_email: 'not an address' })).data.status, 'email');
});

test('deleting the account removes everything personal', async () => {
  assert.equal((await rpc('delete_my_account', {}, ana.token)).status, 204);
  assert.equal(sql(`select (select count(*) from auth.users where id = '${ana.id}') + (select count(*) from public.wishes where user_id = '${ana.id}') + (select count(*) from public.journal_entries where user_id = '${ana.id}') + (select count(*) from public.profiles where id = '${ana.id}') + (select count(*) from public.orders where email = 'ana@example.com')`), '0');
  assert.ok((await rpc('open_year', { p_edition: E }, ana.token)).data.access !== 'active');
});

test('a wrong one-time code does not sign in', async () => {
  await call('/auth/v1/otp', { body: { email: 'beka2@example.com', create_user: true } });
  assert.equal((await call('/auth/v1/verify', { body: { type: 'email', email: 'beka2@example.com', token: '000000' } })).status, 403);
});

test('an address registered beforehand with a password gives the stranger nothing', async () => {
  const email = 'target@example.com', password = 'the-strangers-password';
  await call('/auth/v1/signup', { body: { email, password } });
  await new Promise(r => setTimeout(r, 1200));   // one letter a second
  const target = await person(email); assert.equal((await redeem(target, makeCode())).data.status, 'ok'); await save(target, wish(1, 'private'));
  assert.equal((await call('/auth/v1/token?grant_type=password', { body: { email, password } })).status, 400);
  await call('/auth/v1/user', { method: 'PUT', token: target.token, body: { password } });   // nor can one be added later
  assert.equal((await call('/auth/v1/token?grant_type=password', { body: { email, password } })).status, 400);
  // and if a session with a password existed all the same, the database would not know the person
  const { sub, aud, role, session_id } = JSON.parse(Buffer.from(target.token.split('.')[1], 'base64url')), exp = Math.floor(Date.now() / 1000) + 600;
  for (const amr of [[{ method: 'password', timestamp: 1 }], [{ method: 'otp', timestamp: 1 }, { method: 'password', timestamp: 2 }], ['password'], [], undefined, 'otp']) {
    const token = jwt({ sub, aud, role, session_id, exp, amr });
    assert.deepEqual((await call('/rest/v1/wishes?select=text', { token })).data, []);
    assert.equal((await rpc('open_year', { p_edition: E }, token)).status, 403, JSON.stringify(amr));
  }
  assert.equal((await call('/rest/v1/wishes?select=text', { token: target.token })).data.length, 1);
});
