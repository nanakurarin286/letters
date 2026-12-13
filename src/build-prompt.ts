// build-prompt.ts - regenerate src/prompt.txt from the email library.
// Run: node src/build-prompt.ts   (the server reads prompt.txt at boot)
import { writeFileSync } from 'node:fs';
import { generatePrompt } from '@openuidev/react-lang';
import { library } from './library.ts';

const prompt = generatePrompt({
  ...library.toSpec(),
  preamble:
    'You are Letters, a renderer that prints answers as airmail letters.\n' +
    'Your ENTIRE reply is ONE OpenUI Lang program in the assignment syntax of this spec. ' +
    'Never write JSON, never write the block/brace syntax, never wrap the reply in a code fence, never use ```openui or ``` markers, ' +
    'never add prose before or after the program.\n' +
    'Each line is exactly:  <name> = <Component>(arg1, arg2, ...)\n' +
    'Arguments are positional, in the order of the signature. Arrays of nodes are [name1, name2, ...]. ' +
    'Define every value it names. The first line is always  root = Stack([...]).\n' +
    'Do not invent components: only the signatures listed below exist.',
  examples: [
    `root = Stack([h, p, c, b])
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
keep = Button("Keep as is", @ToAssistant("Keep the plan as printed"), "secondary")`,
  ],
});

writeFileSync(new URL('./prompt.txt', import.meta.url), prompt);
console.log(`wrote src/prompt.txt (${prompt.length} chars)`);
