import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const VALID_LABELS = new Set(['Confirmed', 'Unclear', 'Missing']);

/**
 * Loads GEMINI_API_KEY and GEMINI_MODEL from .env.local when running locally
 * outside of Vercel (without overriding already-set environment variables).
 */
function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

/**
 * Ensures any returned quote is an exact verbatim substring of the original request.
 */
function verifyExactQuote(requestText, quote, label) {
  if (label === 'Missing' || typeof quote !== 'string') return '';
  const trimmed = quote.trim();
  if (!trimmed) return '';
  if (requestText.includes(trimmed)) return trimmed;

  const lowerReq = requestText.toLowerCase();
  const idx = lowerReq.indexOf(trimmed.toLowerCase());
  if (idx !== -1) {
    return requestText.slice(idx, idx + trimmed.length);
  }
  return '';
}

function normalizePoints(rawPoints, requestText) {
  if (!Array.isArray(rawPoints)) return [];

  return rawPoints.map((item) => {
    const label = VALID_LABELS.has(item?.label) ? item.label : 'Unclear';
    const rawPriority = Number(item?.priority);
    const priority = Number.isInteger(rawPriority)
      ? Math.min(3, Math.max(1, rawPriority))
      : 2;

    const options = Array.isArray(item?.options)
      ? item.options.map((o) => String(o).trim()).filter(Boolean)
      : [];

    return {
      category: String(item?.category || 'General').trim(),
      text: String(item?.text || '').trim(),
      label,
      quote: verifyExactQuote(requestText, item?.quote, label),
      question: label === 'Confirmed' ? '' : String(item?.question || '').trim(),
      priority,
      options,
    };
  });
}

const SYSTEM_INSTRUCTION = `You are BriefReady, a requirements analyst that audits a client's raw project request.

Return a JSON object with a "points" array. Each item must have:
- category: short topic name (e.g., "Goal", "Target Audience", "Features", "Design", "Timeline", "Budget", "Platform", "Integrations", "Content")
- text: concise summary of the requirement or gap
- label: exactly one of "Confirmed", "Unclear", or "Missing"
- quote: exact verbatim substring copied from the client's request. For "Missing" items, quote MUST be "".
- question: a clear, specific follow-up question for the client (empty string "" for "Confirmed" items)
- priority: integer 1 (critical/blocking), 2 (important), or 3 (nice-to-have)
- options: array of concrete choices (2-5 options) to clarify vague wording or help the client pick (empty array [] if not needed, e.g. for Confirmed items)

Strict grounding rules:
1. Never invent requirements, features, budgets, timelines, or constraints that the client did not state.
2. Every "Confirmed" and "Unclear" point must be directly grounded in the request with an exact verbatim quote copied character-for-character from the request.
3. Unstated items (such as missing timeline, budget, target users, platform, success criteria, or integrations) MUST be labeled "Missing" with quote set to "".`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    points: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          text: { type: 'string' },
          label: { type: 'string', enum: ['Confirmed', 'Unclear', 'Missing'] },
          quote: { type: 'string' },
          question: { type: 'string' },
          priority: { type: 'integer' },
          options: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['category', 'text', 'label', 'quote', 'question', 'priority', 'options'],
      },
    },
  },
  required: ['points'],
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  loadLocalEnv();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();

  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not set. Add it to .env.local on the server.',
    });
  }

  if (!model) {
    return res.status(500).json({
      error: 'GEMINI_MODEL is not set. Add it to .env.local on the server.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const requestText = typeof body.request === 'string' ? body.request.trim() : '';

  if (!requestText) {
    return res.status(400).json({ error: 'Please provide a non-empty project request.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: `Analyze this client project request:\n\n"""\n${requestText}\n"""`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const parsed = JSON.parse(response.text || '{"points":[]}');
    const points = normalizePoints(parsed.points, requestText);

    return res.status(200).json({ points, model });
  } catch (err) {
    const status = err?.status || err?.code || 500;
    const message = err?.message || 'Failed to analyze project request with Gemini.';
    return res.status(typeof status === 'number' && status >= 400 && status < 600 ? status : 500).json({
      error: message,
    });
  }
}
