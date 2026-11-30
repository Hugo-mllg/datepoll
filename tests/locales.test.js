// Every UI text key used in the code exists in all three languages, with the same $1 substitutions.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const messages = Object.fromEntries(['en', 'de', 'fr'].map((l) => [l, JSON.parse(read(`_locales/${l}/messages.json`))]));

test('all languages have the same keys', () => {
  const keys = Object.keys(messages.en).sort();
  for (const l of ['de', 'fr']) assert.deepEqual(Object.keys(messages[l]).sort(), keys, l);
});

test('every t() key in the code exists', () => {
  const code = ['panel.js', 'content.js', 'fill-poll.js', 'i18n.js'].map(read).join('\n');
  const used = new Set([...code.matchAll(/\bt\('(\w+)'/g)].map((m) => m[1]));
  // Fix buttons get their key from dates.js.
  for (const m of read('dates.js').matchAll(/id: '(\w+)'/g)) used.add(m[1]);
  for (const key of used) assert.ok(messages.en[key], `missing key: ${key}`);
});

test('substitutions match across languages', () => {
  const subs = (msg) => (msg.match(/\$\d/g) ?? []).sort().join();
  for (const key of Object.keys(messages.en)) {
    for (const l of ['de', 'fr']) assert.equal(subs(messages[l][key].message), subs(messages.en[key].message), `${l} ${key}`);
  }
});
