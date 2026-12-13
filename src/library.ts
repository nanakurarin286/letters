// library.ts - the email component library: the components the model may use,
// their positional argument order, and the system prompt that tells the model
// to answer as a letter. Every component here maps 1:1 to an email-safe HTML
// pattern in compile.ts: tables, real text, no flex, no background images.
import { z } from 'zod';
import { createLibrary, defineComponent } from '@openuidev/react-lang';

/** vertical letter section */
const Stack = defineComponent({
  name: 'Stack',
  props: z.object({ children: z.array(z.any()), direction: z.string().optional(), gap: z.string().optional() }),
  description: 'vertical (or "row" horizontal) group of sections, in order down the page',
  component: null,
});

/** a boxed panel with a heading */
const Card = defineComponent({
  name: 'Card',
  props: z.object({ children: z.array(z.any()), variant: z.string().optional(), title: z.string().optional() }),
  description: 'boxed panel, optional title printed as its flap. variant: "plain" | "notice" | "urgent"',
  component: null,
});

/** one block of body copy */
const TextContent = defineComponent({
  name: 'TextContent',
  props: z.object({ text: z.string(), size: z.string().optional() }),
  description: 'a paragraph of the letter. size: "small" | "normal" | "large" | "large-heavy"',
  component: null,
});

/** data table */
const Table = defineComponent({
  name: 'Table',
  props: z.object({ columns: z.array(z.any()) }),
  description: 'a ruled table of data',
  component: null,
});

/** one table column */
const Col = defineComponent({
  name: 'Col',
  props: z.object({ label: z.string(), data: z.array(z.any()), type: z.string().optional() }),
  description: 'one column: label, values in row order, type "text" | "number"',
  component: null,
});

/** CSS-only bar chart that survives every mail client */
const BarChart = defineComponent({
  name: 'BarChart',
  props: z.object({ labels: z.array(z.string()), series: z.array(z.any()), height: z.number().optional() }),
  description: 'horizontal bar chart drawn with table cells; labels and one values array',
  component: null,
});

/** a labeled field whose value the reader fills by replying */
const FormControl = defineComponent({
  name: 'FormControl',
  props: z.object({ label: z.string(), input: z.any(), hint: z.string().optional() }),
  description: 'a labeled field the reader fills in the reply',
  component: null,
});

/** a reply field */
const Input = defineComponent({
  name: 'Input',
  props: z.object({ name: z.string(), placeholder: z.string().optional(), type: z.string().optional(), value: z.string().optional() }),
  description: 'one reply field: name, placeholder, type "text" | "number" | "date"',
  component: null,
});

/** a choice the reader makes by replying */
const Select = defineComponent({
  name: 'Select',
  props: z.object({ name: z.string(), items: z.array(z.string()), placeholder: z.string().optional() }),
  description: 'a choice the reader picks by replying with its label',
  component: null,
});

/** the reply actions */
const Buttons = defineComponent({
  name: 'Buttons',
  props: z.object({ buttons: z.array(z.any()), direction: z.string().optional() }),
  description: 'row of stamp-like reply buttons',
  component: null,
});

/** one reply action: a mailto link that carries the reader's answer back */
const Button = defineComponent({
  name: 'Button',
  props: z.object({ label: z.string(), action: z.string().optional(), variant: z.string().optional() }),
  description: 'one reply action: label, @ToAssistant action, variant "primary" | "secondary"',
  component: null,
});

export const library = createLibrary({
  components: [Stack, Card, TextContent, Table, Col, BarChart, FormControl, Input, Select, Buttons, Button],
  root: 'Stack',
});

export const ROOT_NAME = 'Stack';
