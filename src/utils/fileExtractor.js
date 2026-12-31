import { MAX_REQUEST_LENGTH } from '../constants/briefConstants.js';

export const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3 MB raw total (safe under Vercel 4.5 MB JSON limit)
export const MAX_ATTACHMENTS = 2;

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/webm',
]);

const EXT_TO_MIME = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.webm': 'audio/webm',
};

let pdfjsReady = null;

async function getPdfJs() {
  if (!pdfjsReady) {
    pdfjsReady = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, workerUrl]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default;
      return pdfjs;
    });
  }
  return pdfjsReady;
}

async function extractPdfText(file) {
  const pdfjs = await getPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;

  const pageTexts = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    if (strings.length > 0) {
      pageTexts.push(strings.join(' '));
    }
  }

  return pageTexts.join('\n\n').trim();
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

function resolveMimeType(file) {
  const rawType = (file.type || '').toLowerCase().split(';')[0].trim();
  if (ALLOWED_MEDIA_MIME_TYPES.has(rawType)) return rawType;

  const name = (file.name || '').toLowerCase();
  for (const [ext, mime] of Object.entries(EXT_TO_MIME)) {
    if (name.endsWith(ext)) return mime;
  }
  return rawType;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Processes an optional user-selected file client-side:
 * - .txt / .md: extracts plain text into the editable textarea.
 * - .pdf: attempts client-side text extraction; if scanned/empty, falls back
 *   to an optional base64 attachment with a clear warning.
 * - Images & audio/voice notes: prepares an inline base64 attachment within
 *   strict size limits with a clear latency/token/misread warning.
 */
export async function processIntakeFile(file, existingAttachmentBytes = 0) {
  if (!file) {
    return { error: 'No file selected.' };
  }

  const name = (file.name || '').toLowerCase();
  const isText =
    name.endsWith('.txt') ||
    name.endsWith('.md') ||
    file.type === 'text/plain' ||
    file.type === 'text/markdown';

  if (isText) {
    const raw = (await file.text()).trim();
    if (!raw) {
      return { error: `The selected file "${file.name}" is empty.` };
    }
    if (raw.length > MAX_REQUEST_LENGTH) {
      return {
        kind: 'text',
        text: raw.slice(0, MAX_REQUEST_LENGTH),
        warning: `Extracted ${raw.length.toLocaleString()} characters from "${file.name}" — trimmed to the ${MAX_REQUEST_LENGTH.toLocaleString()}-character limit. Review and edit before clicking Analyze.`,
      };
    }
    return {
      kind: 'text',
      text: raw,
      warning: `Loaded ${raw.length.toLocaleString()} characters from "${file.name}". Review or edit before clicking Analyze.`,
    };
  }

  const mimeType = resolveMimeType(file);
  if (!ALLOWED_MEDIA_MIME_TYPES.has(mimeType)) {
    return {
      error:
        'Unsupported file type. Supported: .txt, .md, .pdf, images (PNG/JPG/WEBP), and audio/voice notes (MP3/WAV/M4A/WEBM).',
    };
  }

  if (mimeType === 'application/pdf') {
    try {
      const extracted = await extractPdfText(file);
      if (extracted) {
        if (extracted.length > MAX_REQUEST_LENGTH) {
          return {
            kind: 'text',
            text: extracted.slice(0, MAX_REQUEST_LENGTH),
            warning: `Extracted ${extracted.length.toLocaleString()} characters from "${file.name}" — trimmed to the ${MAX_REQUEST_LENGTH.toLocaleString()}-character limit. Review and edit before clicking Analyze.`,
          };
        }
        return {
          kind: 'text',
          text: extracted,
          warning: `Extracted ${extracted.length.toLocaleString()} characters from "${file.name}". Review or edit before clicking Analyze.`,
        };
      }
    } catch {
      // Fall through to optional PDF attachment if client-side extraction fails
    }
  }

  if (file.size <= 0) {
    return { error: `The selected file "${file.name}" is empty.` };
  }

  if (existingAttachmentBytes + file.size > MAX_ATTACHMENT_BYTES) {
    return {
      error: `Attachment exceeds the ${formatBytes(MAX_ATTACHMENT_BYTES)} total media limit (${formatBytes(file.size)} selected).`,
    };
  }

  const data = await readFileAsBase64(file);
  const isScannedPdf = mimeType === 'application/pdf';

  return {
    kind: 'attachment',
    attachment: {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      mimeType,
      size: file.size,
      data,
    },
    warning: isScannedPdf
      ? `No selectable text found in "${file.name}". Attached as a scanned PDF — multimodal parsing increases latency, token cost, and misread-text risk, and points without text quotes remain Unclear.`
      : `Attached "${file.name}" (${formatBytes(file.size)}). Multimodal parsing increases latency, token cost, and misread-text risk, and points without text quotes remain Unclear.`,
  };
}
