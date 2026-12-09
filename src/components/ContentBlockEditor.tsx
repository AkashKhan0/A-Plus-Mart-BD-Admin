import { ArrowDown, ArrowUp, Eye, List, ListOrdered, Pilcrow, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ContentBlock } from '../types/product';
import { ContentBlockRenderer } from './ContentBlockRenderer';

interface ContentBlockEditorProps {
  label: string;
  helperText: string;
  blocks: ContentBlock[];
  onChange: (next: ContentBlock[]) => void;
}

export function ContentBlockEditor({ label, helperText, blocks, onChange }: ContentBlockEditorProps) {
  const [showPreview, setShowPreview] = useState(false);

  const addParagraph = () => {
    onChange([
      ...blocks,
      {
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'paragraph',
        text: '',
      },
    ]);
  };

  const addList = (style: 'bullet' | 'numbered') => {
    onChange([
      ...blocks,
      {
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'list',
        style,
        items: [''],
      },
    ]);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy);
  };

  const removeBlock = (index: number) => {
    onChange(blocks.filter((_, i) => i !== index));
  };

  const updateParagraphText = (index: number, text: string) => {
    onChange(
      blocks.map((blk, i) => (i === index && blk.type === 'paragraph' ? { ...blk, text } : blk))
    );
  };

  const updateListStyle = (index: number, style: 'bullet' | 'numbered') => {
    onChange(
      blocks.map((blk, i) => (i === index && blk.type === 'list' ? { ...blk, style } : blk))
    );
  };

  const updateListItem = (blockIndex: number, itemIndex: number, value: string) => {
    onChange(
      blocks.map((blk, i) => {
        if (i !== blockIndex || blk.type !== 'list') return blk;
        const nextItems = blk.items.map((item, j) => (j === itemIndex ? value : item));
        return { ...blk, items: nextItems };
      })
    );
  };

  const addListItem = (blockIndex: number) => {
    onChange(
      blocks.map((blk, i) =>
        i === blockIndex && blk.type === 'list' ? { ...blk, items: [...blk.items, ''] } : blk
      )
    );
  };

  const removeListItem = (blockIndex: number, itemIndex: number) => {
    onChange(
      blocks.map((blk, i) => {
        if (i !== blockIndex || blk.type !== 'list') return blk;
        const filtered = blk.items.filter((_, j) => j !== itemIndex);
        return { ...blk, items: filtered.length > 0 ? filtered : [''] };
      })
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{helperText}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPreview((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5" />
          {showPreview ? 'Edit Blocks' : 'Preview Output'}
        </button>
      </div>

      {showPreview ? (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg min-h-[96px]">
          <ContentBlockRenderer blocks={blocks} />
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.length === 0 ? (
            <div className="p-5 bg-slate-50 border border-dashed border-slate-300 rounded-lg text-center">
              <p className="text-xs text-slate-500">
                No content blocks added yet. Add a paragraph, a list, or combine both below.
              </p>
            </div>
          ) : (
            blocks.map((block, index) => (
              <div
                key={block.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    {block.type === 'paragraph' ? (
                      <>
                        <Pilcrow className="w-3.5 h-3.5 text-slate-500" />
                        <span>Paragraph Block</span>
                      </>
                    ) : (
                      <>
                        {block.style === 'numbered' ? (
                          <ListOrdered className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <List className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>{block.style === 'numbered' ? 'Numbered List' : 'Bullet List'}</span>
                        <span className="text-slate-300" aria-hidden="true">/</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateListStyle(index, block.style === 'bullet' ? 'numbered' : 'bullet')
                          }
                          className="text-slate-700 hover:text-slate-900 underline"
                        >
                          Switch to {block.style === 'bullet' ? 'Numbered' : 'Bullets'}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveBlock(index, -1)}
                      disabled={index === 0}
                      aria-label="Move block up"
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded transition-colors"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveBlock(index, 1)}
                      disabled={index === blocks.length - 1}
                      aria-label="Move block down"
                      className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded transition-colors"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(index)}
                      aria-label="Remove block"
                      className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {block.type === 'paragraph' ? (
                  <textarea
                    rows={3}
                    value={block.text}
                    onChange={(e) => updateParagraphText(index, e.target.value)}
                    placeholder="Write a clear product paragraph..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                ) : (
                  <div className="space-y-2">
                    {block.items.map((item, itemIdx) => (
                      <div key={itemIdx} className="flex items-center gap-2">
                        <span className="w-5 text-right text-xs font-mono text-slate-400 tabular-nums shrink-0">
                          {block.style === 'numbered' ? `${itemIdx + 1}.` : '•'}
                        </span>
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => updateListItem(index, itemIdx, e.target.value)}
                          placeholder={`List item ${itemIdx + 1}...`}
                          className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem(index, itemIdx)}
                          aria-label="Remove list item"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addListItem(index)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 pl-7 pt-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add item
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={addParagraph}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Pilcrow className="w-3.5 h-3.5" /> + Add Paragraph
            </button>
            <button
              type="button"
              onClick={() => addList('bullet')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <List className="w-3.5 h-3.5" /> + Add Bullet List
            </button>
            <button
              type="button"
              onClick={() => addList('numbered')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ListOrdered className="w-3.5 h-3.5" /> + Add Numbered List
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
