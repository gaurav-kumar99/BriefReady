import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const VALID_LABELS = new Set(['Confirmed', 'Unclear', 'Missing']);
export const MAX_REQUEST_LENGTH = 5000;

export const REQUIRED_BRIEF_FIELDS = [
  {
    category: 'Deliverable',
    aliases: ['deliverable', 'deliverables', 'final output', 'end product'],
    question: 'What exact deliverable(s) should be handed over (e.g., website, web app, mobile app, design files)?',
    priority: 1,
    options: ['Marketing website', 'Web application', 'Mobile app', 'Design prototype'],
  },
  {
    category: 'Pages or items',
    aliases: ['pages or items', 'pages', 'screens', 'sections', 'items', 'views', 'sitemap'],
    question: 'Which specific pages, screens, or items need to be included?',
    priority: 1,
    options: ['Single landing page', '3-5 core pages', 'Full multi-page site', 'Custom screen list'],
  },
  {
    category: 'Features',
    aliases: ['features', 'feature', 'functionality', 'capabilities', 'scope'],
    question: 'What core features or interactive functionality are required?',
    priority: 1,
    options: ['Contact form', 'User authentication', 'Payments / checkout', 'CMS / admin panel'],
  },
  {
    category: 'Content provider',
    aliases: ['content provider', 'content', 'copy', 'copywriting', 'assets', 'images'],
    question: 'Who will provide the text copy, images, and brand assets?',
    priority: 2,
    options: ['Client provides all content', 'Agency writes copy & sources assets', 'Shared / hybrid'],
  },
  {
    category: 'Deadline',
    aliases: ['deadline', 'timeline', 'due date', 'launch date', 'schedule', 'timeframe'],
    question: 'What is the target deadline or launch date?',
    priority: 1,
    options: ['Within 2 weeks', '1 month', '2-3 months', 'Flexible'],
  },
  {
    category: 'Definition of done',
    aliases: ['definition of done', 'acceptance criteria', 'success criteria', 'sign-off', 'sign off', 'completion'],
    question: 'How will we know the project is complete and ready for final sign-off?',
    priority: 2,
    options: ['Deployed to production', 'Client UAT sign-off', 'Staging preview approved', 'Source code + docs delivered'],
  },
];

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

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks that the quoted words appear in the same order in requestText,
 * ignoring capital letters and extra spaces. Returns the exact matched
 * substring from requestText, or "" if not found.
 */
export function verifyExactQuote(requestText, quote, label) {
  if (label === 'Missing' || typeof quote !== 'string' || typeof requestText !== 'string') {
    return '';
  }

  const tokens = quote.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return '';

  const pattern = new RegExp(tokens.map(escapeRegExp).join('\\s+'), 'i');
  const match = requestText.match(pattern);
  return match ? match[0] : '';
}

function hasFieldCoverage(points, field) {
  return points.some((point) => {
    const haystack = `${point.category} ${point.text}`.toLowerCase();
    return field.aliases.some((alias) => haystack.includes(alias));
  });
}

export function normalizePoints(rawPoints, requestText) {
  const inputPoints = Array.isArray(rawPoints) ? rawPoints : [];

  const normalized = inputPoints.map((item) => {
    let label = VALID_LABELS.has(item?.label) ? item.label : 'Unclear';
    const rawPriority = Number(item?.priority);
    const priority = Number.isInteger(rawPriority)
      ? Math.min(3, Math.max(1, rawPriority))
      : 2;

    const options = Array.isArray(item?.options)
      ? item.options.map((o) => String(o).trim()).filter(Boolean)
      : [];

    const verifiedQuote = verifyExactQuote(requestText, item?.quote, label);
    let question = String(item?.question || '').trim();
    let quoteUnverified = false;

    if (label === 'Confirmed' && !verifiedQuote) {
      label = 'Unclear';
      quoteUnverified = true;
      question = question
        ? `Please check this point (quote not found in request): ${question}`
        : 'Quote could not be verified in the original request — please check this point.';
    }

    return {
      category: String(item?.category || 'General').trim(),
      text: String(item?.text || '').trim(),
      label,
      quote: verifiedQuote,
      quoteUnverified,
      question: label === 'Confirmed' ? '' : question,
      priority,
      options,
    };
  });

  for (const field of REQUIRED_BRIEF_FIELDS) {
    if (!hasFieldCoverage(normalized, field)) {
      normalized.push({
        category: field.category,
        text: `${field.category} was not mentioned in the request.`,
        label: 'Missing',
        quote: '',
        quoteUnverified: false,
        question: field.question,
        priority: field.priority,
        options: field.options,
      });
    }
  }

  return normalized;
}

const SYSTEM_INSTRUCTION = `You are BriefReady, a requirements analyst that audits a client's raw project request.

Return a JSON object with a "points" array. Each item must have:
- category: short topic name (e.g., "Deliverable", "Pages or items", "Features", "Content provider", "Deadline", "Definition of done", "Design", "Budget", "Platform")
- text: concise summary of the requirement or gap
- label: exactly one of "Confirmed", "Unclear", or "Missing"
- quote: exact verbatim substring copied from the client's request. For "Missing" items, quote MUST be "".
- question: a clear, specific follow-up question for the client (empty string "" for "Confirmed" items)
- priority: integer 1 (critical/blocking), 2 (important), or 3 (nice-to-have)
- options: array of concrete choices (2-5 options) to clarify vague wording or help the client pick (empty array [] if not needed, e.g. for Confirmed items)

Strict grounding rules:
1. Never invent requirements, features, budgets, timelines, or constraints that the client did not state.
2. Every "Confirmed" and "Unclear" point must be directly grounded in the request with an exact verbatim quote copied from the request.
3. Unstated items (such as missing deliverable, pages or items, features, content provider, deadline, or definition of done) MUST be labeled "Missing" with quote set to "".`;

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

  if (requestText.length > MAX_REQUEST_LENGTH) {
    return res.status(400).json({
      error: `Project request is too long (${requestText.length} characters). Maximum allowed is ${MAX_REQUEST_LENGTH} characters.`,
    });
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
