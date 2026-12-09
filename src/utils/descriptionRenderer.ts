import type { ContentBlock } from '../types/product';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function blocksToHtml(blocks: ContentBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === 'paragraph') {
        const trimmed = block.text.trim();
        if (!trimmed) return '';
        return `<p>${escapeHtml(trimmed)}</p>`;
      }
      const validItems = block.items.map((item) => item.trim()).filter(Boolean);
      if (validItems.length === 0) return '';
      const tag = block.style === 'numbered' ? 'ol' : 'ul';
      const listItems = validItems.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
      return `<${tag}>${listItems}</${tag}>`;
    })
    .filter(Boolean)
    .join('\n');
}

export function summarizeBlocks(blocks: ContentBlock[]): string {
  for (const block of blocks) {
    if (block.type === 'paragraph' && block.text.trim()) {
      return block.text.trim();
    }
    if (block.type === 'list' && block.items.length > 0) {
      const first = block.items.find((i) => i.trim());
      if (first) return first.trim();
    }
  }
  return 'No description provided.';
}

export function calculateDiscountPercent(regularPrice: number, offerPrice: number | null): number {
  if (!offerPrice || offerPrice <= 0 || offerPrice >= regularPrice || regularPrice <= 0) {
    return 0;
  }
  return Math.round(((regularPrice - offerPrice) / regularPrice) * 100);
}

export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}
