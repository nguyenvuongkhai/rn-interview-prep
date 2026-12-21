export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'paragraph'; text: string };

const FENCE = /^```(\w*).*$/;
const FENCE_END = /^```\s*$/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^[-*]\s+/;
const BLOCK_START = /^(```|#{1,3}\s|[-*]\s)/;

/** The subset challenge prompts and lessons use: headings, paragraphs, bullet lists, code fences. Inline `code` is left to <Rich>. */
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
      blocks.push({ kind: 'code', lang: fence[1], text: body.join('\n') });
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
