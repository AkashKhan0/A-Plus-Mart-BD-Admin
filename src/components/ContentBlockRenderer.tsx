import type { ContentBlock } from '../types/product';

interface ContentBlockRendererProps {
  blocks: ContentBlock[];
  compact?: boolean;
}

export function ContentBlockRenderer({ blocks, compact = false }: ContentBlockRendererProps) {
  if (!blocks || blocks.length === 0) {
    return <p className="text-sm text-slate-400">No description content.</p>;
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {blocks.map((block) => {
        if (block.type === 'paragraph') {
          if (!block.text.trim()) return null;
          return (
            <p key={block.id} className="text-sm text-slate-700 leading-relaxed">
              {block.text}
            </p>
          );
        }

        const validItems = block.items.map((item) => item.trim()).filter(Boolean);
        if (validItems.length === 0) return null;

        if (block.style === 'numbered') {
          return (
            <ol
              key={block.id}
              className="list-decimal pl-5 space-y-1 text-sm text-slate-700 leading-relaxed"
            >
              {validItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
          );
        }

        return (
          <ul
            key={block.id}
            className="list-disc pl-5 space-y-1 text-sm text-slate-700 leading-relaxed"
          >
            {validItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}
