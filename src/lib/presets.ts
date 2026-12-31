import { z } from 'zod';

// Zod's compiled fast path needs eval, which the site's security policy forbids.
z.config({ jitless: true });

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date as YYYY-MM-DD');

const inquirySchema = z.strictObject({
  clientName: z.string().min(1),
  company: z.string().nullable(),
  budgetRange: z.string().nullable(),
  timeline: z.string().nullable(),
  deliverables: z.array(z.string().min(1)).min(1),
  urgency: z.enum(['low', 'medium', 'high']),
});

const receiptSchema = z.strictObject({
  vendor: z.string().min(1),
  date: isoDate.nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Expected a three letter currency code'),
  subtotal: z.number().nullable(),
  tax: z.number().nullable(),
  total: z.number(),
  items: z
    .array(
      z.strictObject({
        description: z.string().min(1),
        quantity: z.number().positive(),
        unitPrice: z.number(),
        amount: z.number(),
      }),
    )
    .min(1),
});

const meetingSchema = z.strictObject({
  meetingTitle: z.string().min(1),
  attendees: z.array(z.string().min(1)),
  decisions: z.array(z.string().min(1)),
  actionItems: z.array(
    z.strictObject({
      owner: z.string().nullable(),
      task: z.string().min(1),
      dueDate: isoDate.nullable(),
    }),
  ),
});

export interface Preset {
  id: 'inquiry' | 'receipt' | 'meeting';
  name: string;
  schema: z.ZodType<Record<string, unknown>>;
  /** Array field that becomes the rows of the CSV. Without one, the CSV is a single row. */
  rowsKey?: string;
  sample: string;
  /** Raw model replies replayed by demo mode, first pass then repair pass. */
  demoReplies: string[];
}

export const presets: [Preset, ...Preset[]] = [
  {
    id: 'inquiry',
    name: 'Client inquiry',
    schema: inquirySchema,
    sample: `hey!! got your number from Dami at the studio

so im Renee Okafor, i run Harbor & Vine (its a wine bar, opening the 2nd spot in Fells Point).
website is embarrassing tbh. what we need:
 - online reservations
 - a menu page i can edit MYSELF without calling anybody
 - photo gallery

budget wise somewhere like 3-4.5k?? could stretch a bit if the reservations thing is good
opening is march 14 so it HAS to be live before then, sooner the better honestly

call after 3 im useless in the mornings
- R`,
    demoReplies: [
      `{"clientName":"Renee Okafor","company":"Harbor & Vine","budgetRange":"3-4.5k","timeline":"live before march 14","deliverables":["online reservations","a menu page i can edit MYSELF","photo gallery"],"urgency":"high"}`,
    ],
  },
  {
    id: 'receipt',
    name: 'Receipt',
    schema: receiptSchema,
    rowsKey: 'items',
    sample: `** BELAIR RD HARDWARE **
  thank you come again
03/14/2026  6:42PM   reg 02  cashier T.

2 x LED BULB 60W 4PK    @ 8.99     17.98
1 x EXT CORD 25FT                  21.50
3 x PAINTERS TAPE 1.5"  @ 6.25     18.75
   ---- ---- ----
SUBTTL            58.23
TAX 6%             3.49
TOTAL  USD        61.72
VISA ****         61.72
returns w/ receipt 30 days`,
    demoReplies: [
      `{"vendor":"BELAIR RD HARDWARE","date":"03/14/2026","currency":"USD","subtotal":58.23,"tax":3.49,"total":"61.72","items":[{"description":"LED BULB 60W 4PK","quantity":2,"unitPrice":8.99,"amount":17.98},{"description":"EXT CORD 25FT","quantity":1,"unitPrice":21.5,"amount":21.5},{"description":"PAINTERS TAPE 1.5\\"","quantity":3,"unitPrice":6.25,"amount":18.75}]}`,
      `{"vendor":"BELAIR RD HARDWARE","date":"2026-03-14","currency":"USD","subtotal":58.23,"tax":3.49,"total":61.72,"items":[{"description":"LED BULB 60W 4PK","quantity":2,"unitPrice":8.99,"amount":17.98},{"description":"EXT CORD 25FT","quantity":1,"unitPrice":21.5,"amount":21.5},{"description":"PAINTERS TAPE 1.5\\"","quantity":3,"unitPrice":6.25,"amount":18.75}]}`,
    ],
  },
  {
    id: 'meeting',
    name: 'Meeting notes',
    schema: meetingSchema,
    rowsKey: 'actionItems',
    sample: `spring menu sync  (tues 2026-02-03, ran long again)
there: Ife, Marcus, Jo.. Priya dialed in late

- marcus: supplier went up 8% on lamb. ugh
- DECIDED drop the lamb shank, keep the suya platter
- decided soft launch is feb 20
- Ife -> send final menu copy by 2026-02-10
- Marcus to call two other suppliers by 2026-02-06
- someone needs to reprint the table cards?? nobody took it
- jo's birthday next week lol get cake`,
    demoReplies: [
      `{"meetingTitle":"spring menu sync","attendees":["Ife","Marcus","Jo","Priya"],"decisions":["drop the lamb shank, keep the suya platter","soft launch is feb 20"],"actionItems":[{"owner":"Ife","task":"send final menu copy","dueDate":"2026-02-10"},{"owner":"Marcus","task":"call two other suppliers","dueDate":"2026-02-06"},{"owner":null,"task":"reprint the table cards","dueDate":null}]}`,
    ],
  },
];
