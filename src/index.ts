// index.ts - the public surface: parse OpenUI Lang against the email library,
// then compile the AST into one email-safe HTML letter.
import { createParser } from '@openuidev/react-lang';
import type { ElementNode } from '@openuidev/react-lang';
import { compileLetter, type LetterOptions } from './compile.ts';
import { ROOT_NAME, library } from './library.ts';

export interface RenderResult {
  html: string;
  errors: { code: string; message: string }[];
  ok: boolean;
  /** how many component nodes actually made it into the printed letter */
  nodes: number;
}

const parser = createParser(library.toJSONSchema(), ROOT_NAME);

/** count the component nodes under a parsed root. */
function countNodes(node: unknown): number {
  if (!node || typeof node !== 'object') return 0;
  const n = node as { type?: string; props?: Record<string, unknown> };
  if (n.type !== 'element') return 0;
  let total = 1;
  for (const v of Object.values(n.props ?? {})) {
    if (Array.isArray(v)) total += v.reduce((sum: number, c) => sum + countNodes(c), 0);
    else total += countNodes(v);
  }
  return total;
}

/** parse one OpenUI Lang program and print it as a letter. */
export function renderLetter(source: string, opts: LetterOptions = {}): RenderResult {
  const parsed = parser.parse(source);
  const errors = ((parsed.meta?.errors ?? []) as { code: string; message: string }[]).map((e) => ({
    code: e.code,
    message: e.message,
  }));
  const root = (parsed.root ?? null) as ElementNode | null;
  const nodes = countNodes(root);
  // a root that resolved to an empty shell is as unprintable as a parse error:
  // the referenced names were never defined, so the letter would be blank
  if (root != null && nodes <= 1) {
    const unresolved = (parsed.meta as { unresolved?: string[]; orphaned?: string[] } | undefined) ?? {};
    const names = [...(unresolved.unresolved ?? []), ...(unresolved.orphaned ?? [])];
    errors.push({
      code: 'empty-program',
      message: `the root has no defined children${names.length ? `: ${names.slice(0, 8).join(', ')} ${names.length > 1 ? 'are' : 'is'} referenced but never defined` : ''}`,
    });
  }
  const html = compileLetter(root, opts);
  return { html, errors, ok: errors.length === 0 && root != null, nodes };
}

export { compileLetter, type LetterOptions };
export { library } from './library.ts';
