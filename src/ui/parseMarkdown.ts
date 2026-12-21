export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'flow'; rows: string[][] }
  | { kind: 'list'; items: string[] }
  | { kind: 'paragraph'; text: string };

const FENCE = /^```(\w*).*$/;
const FENCE_END = /^```\s*$/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^[-*]\s+/;
const CODE_SPAN = /(`[^`]*`)/;
const BLOCK_START = /^(```|#{1,3}\s|[-*]\s)/;

/** Splits a line on `->`, leaving arrows inside inline code (e.g. Swift or Kotlin function types) alone. */
function flowSteps(line: string): string[] {
  const steps = [''];
  for (const part of line.split(CODE_SPAN)) {
    if (CODE_SPAN.test(part)) {
      steps[steps.length - 1] += part;
      continue;
    }
    const pieces = part.split('->');
    steps[steps.length - 1] += pieces[0];
    steps.push(...pieces.slice(1));
  }
  return steps.map((step) => step.trim()).filter(Boolean);
}

/** A ```flow fence: each non-empty line is one chain of steps joined by `->`. */
function flowBlock(lines: string[]): Block {
  return { kind: 'flow', rows: lines.map(flowSteps).filter((steps) => steps.length > 0) };
}

/** The subset challenge prompts and lessons use: headings, paragraphs, bullet lists, code fences, ```flow diagrams. Inline `code` is left to <Rich>. */
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !FENCE_END.test(lines[i])) body.push(lines[i++]);
      i++;
      blocks.push(fence[1] === 'flow' ? flowBlock(body) : { kind: 'code', lang: fence[1], text: body.join('\n') });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length as 1 | 2 | 3, text: heading[2].trim() });
      i++;
      continue;
    }
    if (BULLET.test(line)) {
      const items: string[] = [];
      while (i < lines.length && BULLET.test(lines[i])) items.push(lines[i++].replace(BULLET, '').trim());
      blocks.push({ kind: 'list', items });
      continue;
    }
    // the first line always goes in, so a line that only looks like a block start cannot stall the loop
    const paragraph: string[] = [lines[i++].trim()];
    while (i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i])) paragraph.push(lines[i++].trim());
    blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
  }
  return blocks;
}

const RELATED = /^(related|liên quan)$/i;

/** Marks each block that sits under a "Related" / "Liên quan" heading, up to the next heading of the same or a higher level. */
export function relatedFlags(blocks: Block[]): boolean[] {
  let level: number | null = null;
  return blocks.map((block) => {
    if (block.kind !== 'heading') return level !== null;
    if (RELATED.test(block.text)) level = block.level;
    else if (level !== null && block.level <= level) level = null;
    return false;
  });
}
