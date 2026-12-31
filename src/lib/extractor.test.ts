import { describe, expect, it } from 'vitest';
import { toCsv } from './exportUtils';
import { demoComplete, extract, parseJson, traceFields } from './extractor';
import { presets } from './presets';

const byId = (id: string) => presets.find((p) => p.id === id)!;

describe('extract', () => {
  it.each(presets)('demo for $name ends in valid data', async (preset) => {
    const result = await extract(preset, preset.sample, demoComplete(preset, 0));
    expect(result.status).toBe(preset.id === 'receipt' ? 'repaired' : 'validated');
    expect(preset.schema.safeParse(result.data).success).toBe(true);
  });

  it('feeds the exact validation errors back for the repair pass', async () => {
    const receipt = byId('receipt');
    const seen: string[] = [];
    const replay = demoComplete(receipt, 0);
    await extract(receipt, receipt.sample, (system, messages) => {
      seen.push(messages.at(-1)!.content);
      return replay(system, messages);
    });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toContain('date: Expected a date as YYYY-MM-DD');
    expect(seen[1]).toContain('total:');
  });

  it('stops after one repair and reports failure', async () => {
    let calls = 0;
    const result = await extract(byId('meeting'), 'x', async () => (calls++, 'not json'));
    expect(calls).toBe(2);
    expect(result).toMatchObject({ status: 'failed', data: null });
  });
});

it('parses JSON inside a code fence', () => {
  expect(parseJson('Sure:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
});

describe('traceFields', () => {
  it('finds values word for word and never inside a longer number', () => {
    const text = 'qty 3 total 58.23 price 21.50';
    const [three, eight, price] = traceFields([3, 58, 21.5], text);
    expect(three!.span).toEqual([4, 5]);
    expect(eight!.span).toBeNull();
    expect(text.slice(...price!.span!)).toBe('21.50');
  });
});

describe('toCsv', () => {
  it('writes one row per line item', async () => {
    const receipt = byId('receipt');
    const { data } = await extract(receipt, receipt.sample, demoComplete(receipt, 0));
    const lines = toCsv(receipt, data!).split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[3]).toContain('"PAINTERS TAPE 1.5"""');
  });

  it('neutralises spreadsheet formulas but keeps negative numbers', () => {
    const csv = toCsv(byId('inquiry'), { a: '=HYPERLINK("x")', b: -5 });
    expect(csv.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")",-5`);
  });
});
