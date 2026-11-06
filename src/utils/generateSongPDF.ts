import jsPDF from 'jspdf';
import { Song, CATEGORY_COLORS, SongCategory } from '../types';

const CATEGORY_LABELS: Record<SongCategory, string> = {
  angola: 'Angola',
  saoBentoPequeno: 'São Bento Pequeno',
  saoBentoGrande: 'São Bento Grande',
  sambaDeRoda: 'Samba de roda',
  maculele: 'Maculelê',
  puxadaDeRede: 'Puxada de rede',
  autre: 'Autre',
};

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [0, 0, 0];
  return [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16),
  ];
}

export async function generateSongPDF(song: Song): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  let y = margin;
  const lineHeight = 7;

  const categoryColor = CATEGORY_COLORS[song.category];
  const [r, g, b] = hexToRgb(categoryColor);

  // === Header: App name ===
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text('CapoCanto', margin, y);
  y += 8;

  // === Title ===
  doc.setFontSize(20);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(song.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 8 + 3;

  // === Category badge ===
  doc.setFillColor(r, g, b);
  const badgeText = CATEGORY_LABELS[song.category];
  const badgeWidth = doc.getTextWidth(badgeText) + 8;
  const badgeHeight = 7;

  // Draw rounded-ish rectangle (simple rect for compatibility)
  doc.rect(margin, y, badgeWidth, badgeHeight, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(badgeText, margin + 4, y + 5);

  y += badgeHeight + 8;

  // === Mnemonic ===
  if (song.mnemonic) {
    doc.setFillColor(245, 245, 245);
    const mnemonicLines = doc.splitTextToSize(song.mnemonic, contentWidth - 4);
    const mnemonicHeight = mnemonicLines.length * 5 + 5;
    doc.rect(margin, y - 1, contentWidth, mnemonicHeight, 'F');

    doc.setTextColor(60, 60, 60);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text(mnemonicLines, margin + 2, y + 3);
    y += mnemonicHeight + 5;
  }

  // === Lyrics section ===
  if (song.lyrics) {
    // Separator before lyrics
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;

    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.setFont('helvetica', 'bold');
    doc.text('Paroles', margin, y);
    y += 6;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 30, 30);

    const lines = song.lyrics.split('\n');

    for (const line of lines) {
      // Check if we need a new page
      if (y > pageHeight - margin - 20) {
        doc.addPage();
        y = margin + 5;
      }

      const isCoro = line.toLowerCase().includes('coro');

      if (isCoro) {
        doc.setTextColor(r, g, b);
        doc.setFont('helvetica', 'bold');
      } else {
        doc.setTextColor(30, 30, 30);
        doc.setFont('helvetica', 'normal');
      }

      if (line.trim() === '') {
        y += 3; // small spacing for empty lines
        continue;
      }

      const wrappedLines = doc.splitTextToSize(line, contentWidth);

      for (const wrappedLine of wrappedLines) {
        if (y > pageHeight - margin - 15) {
          doc.addPage();
          y = margin + 5;
        }
        doc.text(wrappedLine, margin, y);
        y += lineHeight;
      }
    }

    y += 6;
  }

  // === Media Link ===
  if (song.mediaLink) {
    // Add a little breathing room if we didn't just finish the lyrics section
    if (!song.lyrics) {
      y += 4;
    }

    // Check for new page
    if (y > pageHeight - margin - 30) {
      doc.addPage();
      y = margin + 5;
    }

    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'bold');
    doc.text('Média', margin, y);
    y += 6;

    const linkText = song.mediaLink;
    const maxLinkWidth = contentWidth - 5;
    const displayLink = linkText.length > 70 ? linkText.substring(0, 67) + '...' : linkText;

    doc.setTextColor(30, 100, 200);
    doc.setFont('helvetica', 'normal');
    doc.text(displayLink, margin, y);

    // Make the link area clickable
    const linkWidth = Math.min(doc.getTextWidth(displayLink), maxLinkWidth);
    doc.link(margin, y - 4, linkWidth, 8, { url: song.mediaLink });
  }

  // === Footer ===
  const footerY = pageHeight - 12;
  doc.setFontSize(8);
  doc.setTextColor(140, 140, 140);
  doc.text('Partagé depuis CapoCanto', margin, footerY);

  return doc;
}

export async function downloadSongPDF(song: Song): Promise<void> {
  const doc = await generateSongPDF(song);
  const safeTitle = song.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`${safeTitle}.pdf`);
}

export async function generateSongPDFFile(song: Song): Promise<File> {
  const doc = await generateSongPDF(song);
  const safeTitle = song.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const pdfBlob = doc.output('blob');
  return new File([pdfBlob], `${safeTitle}.pdf`, { type: 'application/pdf' });
}
