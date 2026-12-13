// render.test.ts - the renderer's contract: a valid program prints a letter,
// a broken program reports errors, and the HTML stays email-safe (tables,
// inline styles, no scripts, escaped text).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderLetter } from './index.ts';

const GOOD = `root = Stack([h, p, c, b])
h = TextContent("Ledger of a weekend", "large-heavy")
p = TextContent("Every day priced.")
c = Card([t], "plain", "the ledger")
t = Table([a, b2])
a = Col("Day", ["Fri", "Sat"])
b2 = Col("Cost", [3500, 6000], "number")
b = Buttons([keep])
keep = Button("Keep it", @ToAssistant("Keep the plan"), "primary")`;

test('a valid program renders a letter', () => {
  const r = renderLetter(GOOD, { replyTo: 'reader@example.com', subject: 'Tokyo' });
  assert.equal(r.ok, true);
  assert.equal(r.errors.length, 0);
  assert.match(r.html, /Ledger of a weekend/);
  assert.match(r.html, /reader@example\.com/);
  assert.match(r.html, /mailto:/);
});

test('the HTML is email-safe: no scripts, no flexbox, everything inline', () => {
  const r = renderLetter(GOOD);
  assert.doesNotMatch(r.html, /<script/i);
  assert.doesNotMatch(r.html, /display:\s*flex/);
  assert.doesNotMatch(r.html, /@media/);
  assert.match(r.html, /<table role="presentation"/);
  assert.match(r.html, /style="[^"]*font/);
});

test('a broken program reports parse errors instead of throwing', () => {
  const r = renderLetter('root = Nope([x])\nx = TextContent("hi")');
  assert.equal(r.ok, false);
  assert.ok(r.errors.length > 0);
  assert.match(r.errors[0].code, /unknown-component/);
});

test('text is escaped, never injected', () => {
  const r = renderLetter(`root = Stack([t])\nt = TextContent("<img src=x onerror=alert(1)>")`);
  assert.doesNotMatch(r.html, /<img src=x/);
  assert.match(r.html, /&lt;img src=x/);
});

test('an unknown component is reported, not silently swallowed', () => {
  const r = renderLetter(`root = Stack([mystery, t])\nmystery = MysteryBox([x])\nx = TextContent("inside the mystery")\nt = TextContent("still here")`);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /unknown-component/.test(e.code)));
  assert.match(r.html, /still here/);
});
