// server.ts - the demo server: serves public/ and the same renderer the CLI
// runs, behind two small endpoints (render and chat). Node 22+ runs the TS
// directly, so the page never carries a second copy of the logic.
//   GET  /            the demo page
//   POST /api/render  {source, subject} -> {html, errors, ok}
//   POST /api/chat    {messages} -> the model's OpenUI Lang, proxied so no key
//                     ever reaches the browser
// Env: LETTERS_BASE_URL, LETTERS_MODEL, LETTERS_API_KEY (the model, optional:
// without them the page still renders any pasted program).
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderLetter } from './src/index.ts';
import { library, ROOT_NAME } from './src/library.ts';
import { repairProgram } from './src/repair.ts';

const root = resolve(fileURLToPath(new URL('./public', import.meta.url)));
const port = Number(process.env.PORT ?? 8787);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

/** read a JSON body, capped at 1 MiB. */
function readBody(req: import('node:http').IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > 1_048_576) { fail(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => done(Buffer.concat(chunks).toString('utf8')));
    req.on('error', fail);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  const path = url.pathname;
  const json = (code: number, value: unknown) => {
    res.writeHead(code, { 'Content-Type': MIME['.json'] });
    res.end(JSON.stringify(value));
  };

  if (path === '/api/render' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req));
      const result = renderLetter(String(body.source ?? ''), {
        replyTo: body.replyTo ?? 'reply@letters.demo',
        subject: body.subject ?? 'A letter',
      });
      json(200, result);
    } catch (err) {
      json(400, { error: String(err) });
    }
    return;
  }

  if (path === '/api/chat' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req));
      const baseUrl = process.env.LETTERS_BASE_URL;
      const model = process.env.LETTERS_MODEL;
      const apiKey = process.env.LETTERS_API_KEY;
      if (!baseUrl || !model) { json(503, { error: 'no model configured' }); return; }
      const systemPrompt =
        process.env.LETTERS_SYSTEM_PROMPT ??
        (existsSync(new URL('./prompt.txt', import.meta.url))
          ? readFileSync(new URL('./prompt.txt', import.meta.url), 'utf8')
          : `You answer as a printed airmail letter in OpenUI Lang. Components: ${Object.keys(library.toSpec().components as Record<string, unknown>).join(', ')}`);
      const call = async (messages: { role: string; content: string }[]) => {
        const upstream = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
          body: JSON.stringify({ model, messages, max_tokens: 3000, temperature: 1 }),
        });
        if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
        const data = (await upstream.json()) as { choices?: { message?: { content?: string } }[] };
        const raw = data.choices?.[0]?.message?.content ?? '';
        // models love wrapping the program in a fence: peel it, keep the program
        const fenced = raw.match(/```(?:openui|openui-lang)?\s*\n([\s\S]*?)```/);
        return (fenced ? fenced[1] : raw).trim();
      };
      // proofread: an unparsable program goes back to the model with its errors, twice at most
      const history = [{ role: 'system', content: systemPrompt }, ...(body.messages ?? [])];
      let content = await call(history);
      const tidied = repairProgram(content);
      if (tidied.source !== content && content.length > 0) {
        const base = renderLetter(content);
        const fixed = renderLetter(tidied.source);
        if (!base.ok && fixed.ok) content = tidied.source; // the tidy fixed it: keep
        else if (base.ok) content = tidied.source; // tidy kept it valid: cleaner for the puzzle
      }
      for (let attempt = 0; attempt < 2; attempt++) {
        const proof = renderLetter(content);
        if (proof.ok) break;
        history.push({ role: 'assistant', content });
        history.push({
          role: 'user',
          content:
            'That program does not parse. Fix it and reply with the corrected program only, in <name> = <Component>(...) lines.\n' +
            proof.errors.map((e) => `- ${e.message}`).join('\n'),
        });
        content = await call(history);
      }
      json(200, { content });
    } catch (err) {
      json(400, { error: String(err) });
    }
    return;
  }

  if (path === '/api/config') {
    json(200, {
      modelConfigured: Boolean(process.env.LETTERS_BASE_URL && process.env.LETTERS_MODEL),
    });
    return;
  }

  // static files
  let filePath = path === '/' ? '/index.html' : path;
  const file = join(root, filePath);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Letters demo on http://127.0.0.1:${port}`);
});
