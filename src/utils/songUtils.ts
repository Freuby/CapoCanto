import { CATEGORY_COLORS, SongCategory } from '../types';

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const formatLyrics = (lyrics: string, category: SongCategory) => {
  return escapeHtml(lyrics)
    .split('\n')
    .map((line) => {
      if (line.toLowerCase().includes('coro')) {
        return `<span style="color: ${CATEGORY_COLORS[category]}">${line}</span>`;
      }
      return line;
    })
    .join('\n');
};
