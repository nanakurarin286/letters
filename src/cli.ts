// cli.ts - print one OpenUI Lang program as a letter: to stdout, a file, or
// straight to an inbox.
// Usage: node src/cli.ts <program.openui> [--out letter.html] [--reply-to you@example.com]
//        [--subject "..."] [--send to@example.com]
import { readFileSync, writeFileSync } from 'node:fs';
import { renderLetter } from './index.ts';
import { sendLetter } from './send.ts';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
if (!file) {
  console.error('usage: node src/cli.ts <program.openui> [--out letter.html] [--reply-to address] [--subject text] [--send to@address]');
  process.exit(2);
}
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const source = readFileSync(file, 'utf8');
const subject = opt('subject') ?? 'A letter';
const result = renderLetter(source, { replyTo: opt('reply-to'), subject });
if (result.errors.length > 0) {
  for (const e of result.errors) console.error(`error: ${e.code}: ${e.message}`);
}

const out = opt('out');
if (out) {
  writeFileSync(out, result.html);
  console.error(`wrote ${out} (${result.html.length} bytes)`);
} else if (!opt('send')) {
  process.stdout.write(result.html);
}

const to = opt('send');
if (to) {
  const mail = await sendLetter({ to, subject, html: result.html });
  console.error(mail.message);
  if (mail.previewUrl) console.error(`preview: ${mail.previewUrl}`);
}
process.exitCode = result.ok ? 0 : 1;
