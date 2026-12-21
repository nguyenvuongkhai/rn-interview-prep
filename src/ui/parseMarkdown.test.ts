import { describe, expect, it } from 'vitest';
import { parseMarkdown, relatedFlags } from './parseMarkdown';

describe('parseMarkdown', () => {
  it('reads headings and joins paragraph lines', () => {
    expect(parseMarkdown('## Title\nline one\nline two\n\nnext')).toEqual([
      { kind: 'heading', level: 2, text: 'Title' },
      { kind: 'paragraph', text: 'line one line two' },
      { kind: 'paragraph', text: 'next' },
    ]);
  });

  it('reads bullet lists', () => {
    expect(parseMarkdown('- a\n* b\n\nafter')).toEqual([
      { kind: 'list', items: ['a', 'b'] },
      { kind: 'paragraph', text: 'after' },
    ]);
  });

  it('keeps code fences verbatim', () => {
    expect(parseMarkdown('```ts\nconst a = 1;\n\n  b();\n```\ntext')).toEqual([
      { kind: 'code', lang: 'ts', text: 'const a = 1;\n\n  b();' },
      { kind: 'paragraph', text: 'text' },
    ]);
  });

  it('accepts a fence with extra text after the language', () => {
    expect(parseMarkdown('```c++ title\nx\n```')).toEqual([{ kind: 'code', lang: 'c', text: 'x' }]);
  });

  it('reads a flow fence as chains of steps', () => {
    expect(parseMarkdown('```flow\nState -> `remember` ->  Skip\n\nA->B\n```\nafter')).toEqual([
      { kind: 'flow', rows: [['State', '`remember`', 'Skip'], ['A', 'B']] },
      { kind: 'paragraph', text: 'after' },
    ]);
  });

  it('drops empty steps in a flow', () => {
    expect(parseMarkdown('```flow\n-> A -> -> B ->\n```')).toEqual([{ kind: 'flow', rows: [['A', 'B']] }]);
  });

  it('keeps arrows inside inline code in a flow step', () => {
    expect(parseMarkdown('```flow\n`(Int) -> String` -> done\n```')).toEqual([
      { kind: 'flow', rows: [['`(Int) -> String`', 'done']] },
    ]);
  });

  it('runs an unclosed fence to the end', () => {
    expect(parseMarkdown('```\nx')).toEqual([{ kind: 'code', lang: '', text: 'x' }]);
  });
});

describe('relatedFlags', () => {
  it('marks the blocks under a Related heading', () => {
    const blocks = parseMarkdown('## TL;DR\ntext\n\n## Related\n`a`, `b`\n\n- `c`');
    expect(relatedFlags(blocks)).toEqual([false, false, false, true, true]);
  });

  it('accepts the Vietnamese heading in any case', () => {
    expect(relatedFlags(parseMarkdown('## LIÊN QUAN\n`a`'))).toEqual([false, true]);
  });

  it('stops at the next heading of the same or a higher level', () => {
    const blocks = parseMarkdown('## Related\n`a`\n### Sub\n`b`\n## Next\n`c`');
    expect(relatedFlags(blocks)).toEqual([false, true, false, true, false, false]);
  });

  it('marks nothing without a Related heading', () => {
    expect(relatedFlags(parseMarkdown('## Related work\n`a`'))).toEqual([false, false]);
  });
});
