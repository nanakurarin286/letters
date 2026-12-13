# Letters

**An OpenUI renderer for the mail.** The model answers in OpenUI Lang; Letters prints that answer as an email-safe airmail letter and can post it to an inbox.

Built for the [OpenUI Buildathon](https://www.burnthechat.com) (Burn The Chat), Renderer track.

## What it is

- `src/library.ts` - the email component library the model writes against: `Stack`, `Card`, `TextContent`, `Table`/`Col`, `BarChart`, `FormControl`/`Input`/`Select`, `Buttons`/`Button`.
- `src/compile.ts` - the renderer: OpenUI AST in, one self-contained HTML email out. Table layout, inline styles, no scripts, no flexbox, no background images: it survives Gmail, Outlook and Apple Mail. The design is a 1950s air mail letter: cream paper, two inks, a blue airmail rule, a postmark, typewriter capitals for the mail furniture.
- `src/repair.ts` - before printing, tidies the habits models bring from JSON: named arguments (mapped into signature order), a first line that names the root component, code fences, provider watermarks, statements cut off by the token limit.
- `src/send.ts` - posts the letter: an Ethereal test inbox out of the box (no account, gives a preview URL), real SMTP when `SMTP_HOST` is set.
- `src/cli.ts` - `node src/cli.ts letter.openui --out letter.html`, `--reply-to you@example.com`, `--subject "..."`, `--send to@example.com`.
- `server.ts` - the live demo: type a question, the model writes OpenUI Lang, a proofreading loop re-prompts it with parse errors up to twice, and the letter is printed below. `run-demo.sh` wires the model route this machine has.

## Run

```bash
npm install
./run-demo.sh            # demo on http://127.0.0.1:8787
node --test src/render.test.ts   # the renderer's contract: 5 tests
```

Reply actions are `mailto:` links: every stamp and field the reader taps opens a reply with their answer filled in, so the letter is a round trip, not a dead end.

## Email-safety rules this renderer keeps

- layout is `table role="presentation"`, never `div` + flex/grid
- every style is inline; no `<style>`, no `@media`, no scripts
- text is escaped; no user text ever becomes markup
- charts are table cells with widths, not images
- 600px sheet, the width every client shows whole
