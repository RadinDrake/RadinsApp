import { describe, expect, it } from 'vitest';
import { merge } from '../src/sync/merge';

const task = (id: string, title: string) => ({ id, title });

describe('sync merge', () => {
  it('keeps additions from both devices and applies deletions', () => {
    const base = [task('a', 'A'), task('b', 'B')];
    const out = merge(base, [task('a', 'A'), task('c', 'C')], [...base, task('d', 'D')]);
    expect(out).toEqual([task('a', 'A'), task('c', 'C'), task('d', 'D')]);
  });
  it('keeps diary text written on both devices for the same day', () => {
    const day = (id: string, text: string) => [{ id, date: '2027-01-02', content: text }];
    const out = merge(undefined, day('x', 'phone'), day('y', 'laptop')) as { content: string }[];
    expect(out).toHaveLength(1);
    expect(out[0].content).toContain('phone');
    expect(out[0].content).toContain('laptop');
  });
  it('merges habit completion dates', () => {
    expect(merge(['1'], ['1', '2'], ['3'])).toEqual(['2', '3']);
  });
});
