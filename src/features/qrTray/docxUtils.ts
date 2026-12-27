import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface ParsedDocx {
  paragraphs: string[];
  plainText: string;
  wordCount: number;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num: string) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function escapeXmlEntities(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isLegacyDocFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.doc') && !name.endsWith('.docx');
}

/**
 * Extracts real paragraphs from a .docx ZIP container strictly in browser memory.
 * Uses DOMParser when available and falls back safely if XML namespaces vary.
 */
export async function parseDocxFile(file: File): Promise<ParsedDocx> {
  if (isLegacyDocFile(file)) {
    throw new Error(
      'Legacy binary .doc files cannot be edited or converted directly in the browser. Please save the file as .docx or .pdf and upload it again.'
    );
  }

  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const docXmlEntry = zip.file('word/document.xml');

  if (!docXmlEntry) {
    throw new Error(
      'Unable to read word/document.xml from this file. Please verify it is a valid, unencrypted .docx document.'
    );
  }

  const xmlText = await docXmlEntry.async('text');
  const paragraphs: string[] = [];

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
    const pNodes = Array.from(xmlDoc.getElementsByTagName('w:p'));

    for (const pNode of pNodes) {
      const chunks: string[] = [];
      const walk = (node: Node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          const tag = el.tagName;
          if (tag === 'w:t') {
            chunks.push(el.textContent ?? '');
            return;
          }
          if (tag === 'w:tab') {
            chunks.push('\t');
            return;
          }
          if (tag === 'w:br' || tag === 'w:cr') {
            chunks.push('\n');
            return;
          }
        }
        for (const child of Array.from(node.childNodes)) {
          walk(child);
        }
      };
      walk(pNode);
      paragraphs.push(chunks.join(''));
    }
  } else {
    const pMatches = xmlText.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? [];
    for (const pXml of pMatches) {
      const textParts: string[] = [];
      const tRegex = /<w:t[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>/g;
      let match: RegExpExecArray | null;
      while ((match = tRegex.exec(pXml)) !== null) {
        if (match[1] !== undefined) {
          textParts.push(decodeXmlEntities(match[1]));
        } else if (match[0].includes('w:tab')) {
          textParts.push('\t');
        } else {
          textParts.push('\n');
        }
      }
      paragraphs.push(textParts.join(''));
    }
  }

  // Trim trailing empty blank lines without stripping internal paragraph breaks
  while (paragraphs.length > 0 && paragraphs[paragraphs.length - 1].trim() === '') {
    paragraphs.pop();
  }

  const plainText = paragraphs.join('\n\n');
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

  return { paragraphs, plainText, wordCount };
}

/**
 * Rebuilds a valid .docx File from edited plain text while preserving the original
 * ZIP package (styles, relationships, metadata) whenever available.
 */
export async function saveTextToDocxFile(originalFile: File, editedText: string): Promise<File> {
  const buffer = await originalFile.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const docXmlEntry = zip.file('word/document.xml');
  if (!docXmlEntry) {
    throw new Error('Original .docx structure is missing word/document.xml.');
  }

  const existingXml = await docXmlEntry.async('text');
  const paragraphs = editedText.split(/\n{2,}|\r\n\r\n/);

  const pXmlList = paragraphs.map((block) => {
    const lines = block.split(/\r?\n/);
    const runs = lines
      .map((line, idx) => {
        const prefix = idx > 0 ? '<w:br/>' : '';
        return `${prefix}<w:t xml:space="preserve">${escapeXmlEntities(line)}</w:t>`;
      })
      .join('');
    return `<w:p><w:r>${runs}</w:r></w:p>`;
  });

  // Preserve section properties (<w:sectPr>...</w:sectPr>) so page size/margins stay valid
  const sectMatch = existingXml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/);
  const sectPr = sectMatch ? sectMatch[0] : '';

  const bodyStart = existingXml.indexOf('<w:body>');
  const bodyEnd = existingXml.lastIndexOf('</w:body>');

  let updatedXml: string;
  if (bodyStart !== -1 && bodyEnd !== -1) {
    updatedXml =
      existingXml.slice(0, bodyStart + '<w:body>'.length) +
      pXmlList.join('') +
      sectPr +
      existingXml.slice(bodyEnd);
  } else {
    updatedXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pXmlList.join('')}${sectPr}</w:body></w:document>`;
  }

  zip.file('word/document.xml', updatedXml);
  const outBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  return new File([outBlob], originalFile.name, {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    lastModified: Date.now(),
  });
}

function sanitizePdfText(text: string): string {
  // Standard Helvetica supports WinAnsi (ASCII + common Latin-1 punctuation).
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\xA1-\xFF]/g, ' ');
}

/**
 * Generates a real downloadable multi-page PDF document from text/paragraphs locally using pdf-lib.
 */
export async function exportTextToPdfBytes(title: string, text: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4 width in pt
  const pageHeight = 841.89; // A4 height in pt
  const margin = 52;
  const usableWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  const cleanTitle = sanitizePdfText(title.replace(/\.[^.]+$/, ''));
  if (cleanTitle.trim()) {
    page.drawText(cleanTitle, {
      x: margin,
      y: cursorY - 14,
      size: 16,
      font: boldFont,
      color: rgb(0.06, 0.11, 0.24),
      maxWidth: usableWidth,
    });
    cursorY -= 32;
    page.drawLine({
      start: { x: margin, y: cursorY + 8 },
      end: { x: pageWidth - margin, y: cursorY + 8 },
      thickness: 0.75,
      color: rgb(0.82, 0.85, 0.9),
    });
    cursorY -= 12;
  }

  const wrapParagraph = (rawLine: string): string[] => {
    const clean = sanitizePdfText(rawLine);
    if (!clean.trim()) return [''];
    const words = clean.split(' ');
    const lines: string[] = [];
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= usableWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle extremely long single words gracefully
        if (font.widthOfTextAtSize(word, fontSize) > usableWidth) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= usableWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  const rawLines = text.split(/\r?\n/);
  for (const rawLine of rawLines) {
    const wrapped = wrapParagraph(rawLine);
    for (const line of wrapped) {
      if (cursorY - lineHeight < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        cursorY = pageHeight - margin;
      }
      if (line) {
        page.drawText(line, {
          x: margin,
          y: cursorY - fontSize,
          size: fontSize,
          font,
          color: rgb(0.12, 0.16, 0.24),
        });
      }
      cursorY -= lineHeight;
    }
  }

  pdfDoc.setTitle(cleanTitle || 'Document');
  return pdfDoc.save();
}
