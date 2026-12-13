// build-page.ts - bundle the renderer for the browser demo: the same
// library+compile code the CLI runs, compiled to one classic script so the
// page works from file:// and GitHub Pages with no server.
// Run: node build-page.ts
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('public/vendor', { recursive: true });

await build({
  entryPoints: ['src/browser.ts'],
  bundle: true,
  format: 'iife',
  globalName: 'Letters',
  outfile: 'public/vendor/letters.js',
  platform: 'browser',
  target: ['es2020'],
  minify: false,
  sourcemap: false,
  logLevel: 'warning',
});

// the page needs no server: rewrite app.js to use the bundled global
const app = `
// app.js - the demo page. It prints the letter with the same renderer the CLI
// runs (bundled into /vendor/letters.js), so the page and the tool always agree.
const $ = (id) => document.getElementById(id);

let flameRaf = 0;
function startFlame() {
  const canvas = $('flame-canvas');
  canvas.hidden = false;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const W = canvas.width;
  const H = canvas.height;
  const parts = [];
  let frame = 0;
  const tick = () => {
    frame++;
    ctx.clearRect(0, 0, W, H);
    if (frame < 24) {
      for (let i = 0; i < 3; i++) {
        parts.push({
          x: W / 2 + (Math.random() - 0.5) * 340,
          y: H * 0.62 + (Math.random() - 0.5) * 120,
          vx: (Math.random() - 0.5) * 1.8,
          vy: -Math.random() * 3.4 - 0.8,
          r: 1.5 + Math.random() * 3.5,
          life: 0,
        });
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life++;
      if (p.life > 56) { parts.splice(i, 1); continue; }
      const a = (1 - p.life / 56) * 0.55;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = \`hsla(\${26 + p.life * 0.4}, 95%, \${48 + p.life * 0.35}%, \${a})\`;
      ctx.fill();
    }
    if (frame < 24 || parts.length > 0) flameRaf = requestAnimationFrame(tick);
    else { canvas.hidden = true; }
  };
  cancelAnimationFrame(flameRaf);
  flameRaf = requestAnimationFrame(tick);
}

const EXAMPLE = \`root = Stack([h, p, c, b])
h = TextContent("Tokyo, three days, under two thousand yen a day", "large-heavy")
p = TextContent("Here it is as a ledger: every day priced, the one expensive meal marked.", "normal")
c = Card([t, ch], "plain", "the ledger")
t = Table([d, ct])
d = Col("Day", ["Fri", "Sat"])
ct = Col("Cost (yen)", [3500, 6000], "number")
ch = BarChart(["Fri", "Sat"], [3500, 6000])
b = Card([f, a], "plain", "reply on this letter")
f = FormControl("Anything you would swap?", Input("swap", "e.g. a quiet garden", "text"))
a = Buttons([keep])
keep = Button("Keep as is", @ToAssistant("Keep the plan as printed"), "secondary")\`;

function addMessage(kind, text) {
  const chat = $('chat');
  const div = document.createElement('div');
  div.className = \`msg \${kind}\`;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function setBusy(on) {
  $('send').disabled = on;
  $('send').textContent = on ? 'Burning…' : 'Send & burn';
}

function showLetter(html) {
  const frame = $('letter-frame');
  const doc = frame.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
  const fit = () => {
    const h = doc.documentElement?.scrollHeight ?? 720;
    frame.style.height = \`\${Math.max(500, h + 8)}px\`;
  };
  requestAnimationFrame(fit);
  setTimeout(fit, 150);
  const wrap = $('letter-wrap');
  wrap.hidden = false;
  wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

window.addEventListener('DOMContentLoaded', () => {
  const prompt = $('prompt');

  $('send').addEventListener('click', async () => {
    const q = prompt.value.trim();
    if (!q) return;
    addMessage('q', q);
    setBusy(true);
    try {
      let source = '';
      try {
        const resp = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [{ role: 'user', content: q }] }),
        });
        if (resp.ok) source = (await resp.json()).content ?? '';
        else throw new Error(String(resp.status));
      } catch {
        addMessage('r', '(no model here - printing the example instead)');
      }
      if (!source.trim()) source = EXAMPLE;
      addMessage('r', source);
      let result = Letters.renderLetter(source, { replyTo: 'reply@letters.demo', subject: q.slice(0, 60) });
      if (!result.ok && source.trim() !== EXAMPLE.trim()) {
        addMessage('r', "(the model's program did not parse - printing the example letter)");
        result = Letters.renderLetter(EXAMPLE, { replyTo: 'reply@letters.demo', subject: q.slice(0, 60) });
      }
      showLetter(result.html);
      startFlame();
    } finally {
      setBusy(false);
    }
  });

  $('reset').addEventListener('click', () => {
    $('chat').innerHTML = '';
    $('letter-wrap').hidden = true;
    prompt.value = '';
    prompt.focus();
  });
});
`;
writeFileSync('public/app.js', app);
console.log('wrote public/vendor/letters.js and public/app.js');
