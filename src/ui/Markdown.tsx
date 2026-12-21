import type { ReactNode } from 'react';
import { Rich } from './components';
import { parseMarkdown, relatedFlags } from './parseMarkdown';

/** `related` renders an inline-code span under a "Related" / "Liên quan" heading, or returns null to keep it as code. */
export function Markdown({ source, related }: { source: string; related?: (span: string) => ReactNode | null }) {
  const blocks = parseMarkdown(source);
  const flags = related ? relatedFlags(blocks) : [];
  return (
    <div className="md">
      {blocks.map((block, i) => {
        const code = flags[i] ? related : undefined;
        switch (block.kind) {
          case 'heading':
            return block.level === 1 ? <h3 key={i}><Rich text={block.text} /></h3> : <h4 key={i}><Rich text={block.text} /></h4>;
          case 'code':
            return <pre key={i} className="md-code">{block.text}</pre>;
          case 'flow':
            return (
              <figure key={i} className="md-flow">
                {block.rows.map((steps, r) => (
                  <ol key={r} className="md-flow-row">
                    {steps.map((step, j) => (
                      <li key={j} className="md-flow-step"><span className="md-flow-box"><Rich text={step} /></span></li>
                    ))}
                  </ol>
                ))}
              </figure>
            );
          case 'list':
            return (
              <ul key={i}>
                {block.items.map((item, j) => (
                  <li key={j}><Rich text={item} code={code} /></li>
                ))}
              </ul>
            );
          case 'paragraph':
            return <p key={i}><Rich text={block.text} code={code} /></p>;
        }
      })}
    </div>
  );
}
