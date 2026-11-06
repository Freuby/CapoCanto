import jsPDF from 'jspdf';
import { Song } from '../types';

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

  // === Title ===
  doc.setFontSize(20);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(song.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 8 + 2;

  // === Mnemonic (parentheses + italic under title) ===
  if (song.mnemonic) {
    doc.setFontSize(11);
    doc.setTextColor(90, 90, 90);
    doc.setFont('helvetica', 'italic');
    const mnemonicText = `(${song.mnemonic})`;
    const mnemonicLines = doc.splitTextToSize(mnemonicText, contentWidth);
    doc.text(mnemonicLines, margin, y);
    y += mnemonicLines.length * 5.5 + 6;
  } else {
    y += 4;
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
        doc.setFont('helvetica', 'bold');
      } else {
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
  doc.text('CapoCanto', margin, footerY);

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
