// compile.ts - turn an OpenUI Lang program into one email-safe HTML letter.
// Every mail client is 2003 in disguise: tables for layout, inline styles only,
// no flexbox, no scripts, no background images. The design is a 1950s air mail
// letter: cream paper, two inks (ink black and vermilion), a blue airmail rule,
// typewriter capitals for the mail-service furniture and a serif for the body.
import type { ElementNode } from '@openuidev/react-lang';

export const INK = '#1d1913';
export const PAPER = '#f4ecd8';
export const PAPER_DEEP = '#ebe0c8';
export const SPOT = '#c44227';
export const AIRMAIL = '#2b4a8b';
export const ASH = '#6d6253';
export const BONE = '#faf5e8';

export const FONT_BODY = "Georgia, 'Times New Roman', serif";
export const FONT_MONO = "'Courier New', Courier, monospace";
export const FONT_DISPLAY = "'Palatino Linotype', Palatino, Georgia, serif";

export interface LetterOptions {
  /** address answers reply to; every button and field becomes a mailto to it */
  replyTo?: string;
  /** subject line of the email */
  subject?: string;
  /** small line above the answer, like a postmark's city */
  dateline?: string;
}

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const isElement = (n: unknown): n is ElementNode =>
  !!n && typeof n === 'object' && (n as ElementNode).type === 'element';

/** one airmail stripe row: alternating cells, bulletproof in every client. */
function airmailRule(): string {
  const cells = Array.from({ length: 24 }, (_, i) =>
    `<td width="25" height="6" style="background:${i % 2 === 0 ? SPOT : AIRMAIL};font-size:0;line-height:0;">&nbsp;</td>`,
  ).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${cells}</tr></table>`;
}

/** the letter's paper: 600px cream sheet with a hairline ink frame. */
function openSheet(): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAPER_DEEP};padding:24px 0;"><tr><td align="center">
${airmailRule()}
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${PAPER};border:1px solid ${INK};">`;
}

function closeSheet(): string {
  return `</table>
${airmailRule()}
</td></tr></table>`;
}

/** the letterhead: mail-service furniture in typewriter capitals. */
function letterhead(opts: LetterOptions): string {
  const date = opts.dateline ?? new Date().toUTCString().replace(/^.*?, /, '').replace(/ \d{4}.*$/, '');
  return `<tr><td style="padding:26px 34px 6px 34px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font:11px/1.4 ${FONT_MONO};letter-spacing:2px;color:${INK};text-transform:uppercase;">By air mail · par avion</td>
<td align="right" style="font:11px/1.4 ${FONT_MONO};letter-spacing:2px;color:${ASH};text-transform:uppercase;">${esc(date)}</td>
</tr></table>
</td></tr>`;
}

/** the postmark: a ringed stamp with the house name, drawn with borders only. */
function postmark(): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="84" height="84" align="center" valign="middle" style="width:84px;height:84px;border:2px solid ${SPOT};border-radius:42px;color:${SPOT};font:10px/1.3 ${FONT_MONO};letter-spacing:1px;text-transform:uppercase;">LETTERS<br>·<br>OPENUI<br>·<br>BY POST</td>
</tr></table>`;
}

/** one block of body copy, sized. */
function paragraph(text: string, size?: string): string {
  const sizes: Record<string, string> = { small: '13px', normal: '15px', large: '19px', 'large-heavy': '22px' };
  const px = sizes[size ?? 'normal'] ?? '15px';
  const weight = size === 'large-heavy' ? 'bold' : 'normal';
  const family = size === 'large' || size === 'large-heavy' ? FONT_DISPLAY : FONT_BODY;
  return `<p style="margin:0 0 14px 0;font:${weight} ${px}/1.55 ${family};color:${INK};">${esc(text)}</p>`;
}

/** a ruled data table from Table + Col nodes. */
function dataTable(columns: { label: string; data: unknown[]; type?: string }[]): string {
  const rows = Math.max(...columns.map((c) => c.data.length), 0);
  const head = columns
    .map((c) => `<th align="left" style="font:11px/1.4 ${FONT_MONO};letter-spacing:1.5px;text-transform:uppercase;color:${ASH};border-bottom:2px solid ${INK};padding:6px 10px 6px 0;">${esc(c.label)}</th>`)
    .join('');
  const body = Array.from({ length: rows }, (_, r) =>
    `<tr>${columns
      .map((c, i) => {
        const numeric = c.type === 'number' || typeof c.data[r] === 'number';
        return `<td align="${numeric ? 'right' : 'left'}" style="font:${numeric ? `14px ${FONT_MONO}` : `14px ${FONT_BODY}`};color:${INK};border-bottom:1px dotted ${ASH};padding:7px 10px 7px 0;${i === 0 ? 'font-weight:bold;' : ''}">${esc(c.data[r] ?? '')}</td>`;
      })
      .join('')}</tr>`,
  ).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:4px 0 16px 0;">${head ? `<tr>${head}</tr>` : ''}${body}</table>`;
}

/** a bar chart made of table cells: it survives every client. */
function barChart(labels: string[], series: unknown[], height = 18): string {
  const values = series.map(Number);
  const max = Math.max(...values.map(Math.abs), 1);
  const rows = labels
    .map((label, i) => {
      const v = values[i] ?? 0;
      const width = Math.max(2, Math.round((Math.abs(v) / max) * 100));
      return `<tr>
<td width="120" style="font:12px ${FONT_MONO};color:${INK};padding:3px 8px 3px 0;" align="right">${esc(label)}</td>
<td style="padding:3px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="${width}%" height="${height}" style="background:${v < 0 ? SPOT : INK};height:${height}px;font-size:0;line-height:0;">&nbsp;</td>
<td style="background:${PAPER_DEEP};font-size:0;line-height:0;">&nbsp;</td>
</tr></table></td>
<td width="52" align="right" style="font:12px ${FONT_MONO};color:${v < 0 ? SPOT : INK};padding:3px 0 3px 8px;">${esc(v)}</td>
</tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 16px 0;">${rows}</table>`;
}

/** one labeled reply field: a rule to write on, and a tap that opens the reply. */
function replyField(label: string, placeholder: string | undefined, kind: string | undefined, replyTo: string | undefined, value?: string): string {
  const hint = value ?? placeholder ?? '';
  const body = encodeURIComponent(`${label}: `);
  const href = replyTo ? `mailto:${replyTo}?subject=${encodeURIComponent('Re: ' + label)}&body=${body}` : undefined;
  const line = `<span style="font:14px ${FONT_MONO};color:${hint ? ASH : INK};border-bottom:1px solid ${INK};display:inline-block;min-width:240px;padding:2px 6px;">${esc(hint || ' ')}&nbsp;</span>`;
  const content = href ? `<a href="${esc(href)}" style="text-decoration:none;">${line}</a>` : line;
  return `<tr><td style="padding:5px 0 12px 0;">
<span style="font:11px ${FONT_MONO};letter-spacing:1.5px;text-transform:uppercase;color:${ASH};">${esc(label)}${kind === 'number' ? ' (number)' : ''}</span><br>
${content}
</td></tr>`;
}

/** a stamp-like reply button: the whole answer travels in a mailto. */
function stampButton(label: string, action: string | undefined, variant: string | undefined, replyTo: string | undefined): string {
  const body = encodeURIComponent(action ? `[${label}] ${action}` : `[${label}]`);
  const href = replyTo ? `mailto:${replyTo}?subject=${encodeURIComponent('Re: ' + label)}&body=${body}` : undefined;
  const primary = variant !== 'secondary';
  const style = primary
    ? `background:${SPOT};color:${BONE};border:2px solid ${SPOT};`
    : `background:transparent;color:${INK};border:2px dashed ${INK};`;
  const inner = `<span style="display:inline-block;${style}font:12px ${FONT_MONO};letter-spacing:2px;text-transform:uppercase;padding:10px 16px;">${esc(label)}</span>`;
  return `<td style="padding:0 10px 10px 0;">${href ? `<a href="${esc(href)}" style="text-decoration:none;">${inner}</a>` : inner}</td>`;
}

/** a card: a boxed panel with an optional flap title. */
function card(children: string, title: string | undefined, variant: string | undefined): string {
  const border = variant === 'urgent' ? SPOT : INK;
  const flap = title
    ? `<div style="font:11px ${FONT_MONO};letter-spacing:2px;text-transform:uppercase;color:${ASH};margin:0 0 8px 0;">${esc(title)}</div>`
    : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;"><tr><td style="border:1.5px solid ${border};padding:14px 16px;background:${variant === 'notice' ? BONE : 'transparent'};">
${flap}${children}
</td></tr></table>`;
}

/** walk one node and return its HTML. Unknown components fall back to their children, never dropped silently. */
function renderNode(node: unknown, opts: LetterOptions): string {
  if (!isElement(node)) return '';
  const props = node.props as Record<string, unknown>;
  const kids = (v: unknown): string => (Array.isArray(v) ? v.map((c) => renderNode(c, opts)).join('') : renderNode(v, opts));
  switch (node.typeName) {
    case 'Stack': {
      const inner = kids(props.children);
      if (props.direction === 'row') return `<table role="presentation" width="100%"><tr><td>${inner}</td></tr></table>`;
      return inner;
    }
    case 'Card':
      return card(kids(props.children), props.title as string | undefined, props.variant as string | undefined);
    case 'TextContent':
      return paragraph(String(props.text ?? ''), props.size as string | undefined);
    case 'Table': {
      const cols = (Array.isArray(props.columns) ? props.columns : []).filter(isElement).map((c) => ({
        label: String((c.props as Record<string, unknown>).label ?? ''),
        data: ((c.props as Record<string, unknown>).data as unknown[]) ?? [],
        type: (c.props as Record<string, unknown>).type as string | undefined,
      }));
      return dataTable(cols);
    }
    case 'BarChart':
      return barChart((props.labels as string[]) ?? [], (props.series as unknown[]) ?? [], Number(props.height ?? 18));
    case 'FormControl': {
      const input = props.input;
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${replyField(
        String(props.label ?? ''),
        isElement(input) ? String((input.props as Record<string, unknown>).placeholder ?? '') : undefined,
        isElement(input) ? String((input.props as Record<string, unknown>).type ?? '') : undefined,
        opts.replyTo,
        isElement(input) ? ((input.props as Record<string, unknown>).value as string | undefined) : undefined,
      )}</table>`;
    }
    case 'Select': {
      const items = ((props.items as unknown[]) ?? []).map((i) => String(i));
      return `<div style="margin:0 0 14px 0;"><span style="font:11px ${FONT_MONO};letter-spacing:1.5px;text-transform:uppercase;color:${ASH};">${esc(props.name ?? '')}</span><br>${items
        .map((i) => `<span style="display:inline-block;border:1px solid ${INK};font:12px ${FONT_MONO};padding:5px 10px;margin:4px 6px 0 0;">${esc(i)}</span>`)
        .join('')}</div>`;
    }
    case 'Buttons': {
      const btns = (Array.isArray(props.buttons) ? props.buttons : []).filter(isElement).map((b) => {
        const bp = b.props as Record<string, unknown>;
        return stampButton(String(bp.label ?? ''), bp.action as string | undefined, bp.variant as string | undefined, opts.replyTo);
      });
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${btns.join('')}</tr></table>`;
    }
    case 'Button': {
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${stampButton(String(props.label ?? ''), props.action as string | undefined, props.variant as string | undefined, opts.replyTo)}</tr></table>`;
    }
    default:
      return Array.isArray(props.children) ? kids(props.children) : '';
  }
}

/** the footer: seal, house line, and the honest small print. */
function footer(): string {
  return `<tr><td style="padding:8px 34px 30px 34px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="46" valign="middle"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="34" height="34" align="center" valign="middle" style="width:34px;height:34px;background:${SPOT};border-radius:17px;color:${BONE};font:14px Georgia,serif;">L</td></tr></table></td>
<td style="font:10px/1.5 ${FONT_MONO};letter-spacing:1.5px;text-transform:uppercase;color:${ASH};">Letters · an OpenUI renderer for the mail · printed, not chatted</td>
</tr></table></td></tr>`;
}

/** compile a parsed OpenUI AST root into the full email HTML. */
export function compileLetter(root: ElementNode | null, opts: LetterOptions = {}): string {
  const body = root ? renderNode(root, opts) : paragraph('(nothing to print)');
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(opts.subject ?? 'A letter')}</title></head>
<body style="margin:0;padding:0;background:${PAPER_DEEP};">
${openSheet()}
${letterhead(opts)}
<tr><td style="padding:10px 34px 0 34px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top">
<h1 style="margin:0 0 18px 0;font:bold 30px/1.15 ${FONT_DISPLAY};color:${INK};letter-spacing:-0.3px;">${esc(opts.subject ?? 'A letter from the machine')}</h1>
${body}
</td>
<td width="104" valign="top" align="right" style="width:104px;">${postmark()}</td>
</tr></table>
</td></tr>
${footer()}
${closeSheet()}
</body></html>`;
}
