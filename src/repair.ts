// repair.ts - before printing, tidy the habits models bring from JSON: named
// arguments (this language is positional, so they are mapped into signature
// order), a first line that names the root component instead of `root`, and
// stray code fences. Tidy only: the parser still judges the result.
import { library } from './library.ts';

export interface Repair {
  source: string;
  notes: string[];
}

/** parameter names per component, in signature order: [name, required]. */
const SIGNATURES: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  const components = library.toSpec().components as Record<string, { signature: string }>;
  for (const [name, c] of Object.entries(components)) {
    const inner = c.signature.slice(name.length + 1, -1); // drop  Name(...)
    const params = splitTop(inner).map((p) => p.split(':')[0].trim().replace(/\?$/, ''));
    map.set(name, params);
  }
  return map;
})();

/** split on commas that are not inside brackets or strings. */
function splitTop(text: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = '', inStr = false, esc = false;
  for (const ch of text) {
    if (inStr) {
      cur += ch;
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** map one call's arguments into signature order. */
function orderArgs(component: string, args: string[]): { args: string[]; dropped: number } {
  const params = SIGNATURES.get(component);
  if (!params) return { args, dropped: 0 };
  const named = new Map<string, string>();
  const positional: string[] = [];
  let dropped = 0;
  for (const a of args) {
    const m = a.match(/^([A-Za-z_][\w$]*)\s*[=:]\s*([\s\S]*)$/);
    if (m) named.set(m[1], m[2]);
    else positional.push(a);
  }
  if (named.size === 0) return { args: positional, dropped: 0 };
  let pi = 0;
  const ordered: string[] = [];
  for (const p of params) {
    if (named.has(p)) ordered.push(named.get(p)!);
    else if (pi < positional.length) ordered.push(positional[pi++]);
    else ordered.push('');
  }
  dropped += positional.length - pi;
  for (const k of named.keys()) if (!params.includes(k)) dropped++;
  // trim trailing empties (optional args can be omitted)
  while (ordered.length > 0 && ordered[ordered.length - 1] === '') ordered.pop();
  return { args: ordered, dropped };
}

/** rewrite  name = Comp(...)  with its args in signature order. */
function repairLine(line: string): { line: string; dropped: number } {
  const m = line.match(/^(\s*[A-Za-z_$][\w$]*\s*=\s*)([A-Za-z_$][\w$]*)\s*\(([\s\S]*)\)\s*$/);
  if (!m) return { line, dropped: 0 };
  const [, lhs, comp, inner] = m;
  const { args, dropped } = orderArgs(comp, splitTop(inner));
  if (dropped === 0 && !inner.includes(':') && !inner.match(/[A-Za-z_]\w*\s*=/)) return { line, dropped: 0 };
  return { line: `${lhs}${comp}(${args.join(', ')})`, dropped };
}

export function repairProgram(source: string): Repair {
  const notes: string[] = [];
  let droppedTotal = 0;
  // peel a code fence if the whole answer is wrapped in one
  let text = source.trim();
  const fence = text.match(/^```[\w-]*\s*\n([\s\S]*?)\n?```$/);
  if (fence) { text = fence[1]; notes.push('peeled a code fence'); }

  let lines = text
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '' && !l.trim().startsWith('//'))
    .filter((l) => {
      // provider watermarks and other prose tails are not the letter
      if (/delivered by/i.test(l)) { notes.push('dropped a provider watermark line'); return false; }
      return true;
    })
    .map((l) => {
      const { line, dropped } = repairLine(l);
      droppedTotal += dropped;
      return line;
    });
  if (droppedTotal > 0) notes.push(`re-ordered named arguments into signature order (${droppedTotal} value(s) dropped as unknown)`);

  // a statement cut mid-line (the model ran out of tokens) cannot parse: drop
  // the incomplete tail rather than print half a letter
  const complete: string[] = [];
  for (const line of lines) {
    let depth = 0, inStr = false, esc = false;
    for (const ch of line) {
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
    }
    if (depth !== 0 || inStr) { notes.push(`dropped an incomplete statement: ${line.slice(0, 60)}…`); break; }
    complete.push(line);
  }
  lines = complete;

  const first = lines.findIndex((l) => l.trim() !== '');
  if (first !== -1) {
    const m = lines[first].match(/^\s*(\w+)\s*=\s*(\w+)\s*\(/);
    if (m && m[1] === m[2]) {
      lines[first] = lines[first].replace(/^\s*\w+\s*=/, 'root =');
      notes.push(`first line named the root component ${m[1]}: rewritten as root = ${m[2]}(...)`);
    }
  }
  return { source: lines.join('\n'), notes };
}
