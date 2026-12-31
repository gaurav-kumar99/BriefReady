import {
  CORE_BRIEF_FIELDS,
  DATE_EFFORT_KEYWORDS,
  DEFAULT_SAMPLE_REPLY,
  SAMPLE_REPLIES,
  SCOPE_KEYWORDS,
  STATUS,
} from '../constants/briefConstants.js';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeWithIndexMap(str) {
  const normChars = [];
  const origStarts = [];
  const origEnds = [];

  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i);
    let end = i + (cp > 0xffff ? 2 : 1);

    while (end < str.length) {
      const nextCp = str.codePointAt(end);
      const nextChar = String.fromCodePoint(nextCp);
      if (!/^\p{M}$/u.test(nextChar)) break;
      end += nextCp > 0xffff ? 2 : 1;
    }

    let seg = str.slice(i, end).normalize('NFC');
    seg = seg
      .replace(/[\u2018\u2019\u201A]/g, "'")
      .replace(/[\u201C\u201D\u201E]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ');

    for (let k = 0; k < seg.length; k++) {
      normChars.push(seg[k]);
      origStarts.push(i);
      origEnds.push(end);
    }

    i = end;
  }

  return {
    norm: normChars.join(''),
    origStarts,
    origEnds,
  };
}

/**
 * Finds the start/end range of `quote` inside `text`, ignoring case and extra
 * whitespace (including Unicode letters, combining marks, and smart punctuation)
 * while requiring the quoted words in the exact same order.
 */
export function findQuoteMatch(text, quote) {
  if (!text || !quote) return null;
  const tokens = quote.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('\\s+')})`, 'iu');
  const match = text.match(pattern);
  if (match && match.index !== undefined) {
    return {
      start: match.index,
      end: match.index + match[0].length,
    };
  }

  const { norm: normText, origStarts, origEnds } = normalizeWithIndexMap(text);
  const { norm: normQuote } = normalizeWithIndexMap(quote);
  const normTokens = normQuote.trim().split(/\s+/).filter(Boolean);
  if (normTokens.length === 0) return null;

  const normPattern = new RegExp(`(${normTokens.map(escapeRegExp).join('\\s+')})`, 'iu');
  const normMatch = normText.match(normPattern);
  if (!normMatch || normMatch.index === undefined || normMatch[0].length === 0) {
    return null;
  }

  return {
    start: origStarts[normMatch.index],
    end: origEnds[normMatch.index + normMatch[0].length - 1],
  };
}

/**
 * Returns true when `text` contains non-ASCII Unicode letters (non-English
 * scripts or accented characters), ignoring standard English smart punctuation.
 */
export function detectNonEnglishText(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  for (const ch of text) {
    if (ch.codePointAt(0) > 127 && /\p{L}/u.test(ch)) {
      return true;
    }
  }
  return false;
}

export function buildInitialBriefLines(points) {
  const confirmed = points.filter((p) => p.label === STATUS.CONFIRMED);
  const lines = confirmed.map((p, idx) => ({
    id: `brief-${idx}-${Date.now()}`,
    category: p.category,
    text: p.text,
    edited: false,
  }));

  const isCoveredByConfirmed = (aliases) =>
    confirmed.some((p) => {
      const haystack = `${p.category} ${p.text}`.toLowerCase();
      return aliases.some((alias) => haystack.includes(alias));
    });

  for (const field of CORE_BRIEF_FIELDS) {
    if (!isCoveredByConfirmed(field.aliases)) {
      lines.push({
        id: `brief-core-${field.category}-${Date.now()}`,
        category: field.category,
        text: 'To be confirmed',
        edited: false,
      });
    }
  }

  const existingCategories = new Set(lines.map((l) => l.category.toLowerCase()));
  for (const p of points) {
    if (p.label !== STATUS.CONFIRMED && !existingCategories.has(p.category.toLowerCase())) {
      existingCategories.add(p.category.toLowerCase());
      lines.push({
        id: `brief-other-${p.category}-${Date.now()}`,
        category: p.category,
        text: 'To be confirmed',
        edited: false,
      });
    }
  }

  return lines;
}

export function syncBriefLineForConfirmed(prevLines, category, text) {
  const lowerCat = category.toLowerCase();
  const idx = prevLines.findIndex(
    (l) => l.category.toLowerCase() === lowerCat || l.category.toLowerCase().includes(lowerCat)
  );
  if (idx !== -1) {
    return prevLines.map((line, i) => (i === idx ? { ...line, text, edited: true } : line));
  }
  return [
    ...prevLines,
    {
      id: `brief-reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      text,
      edited: true,
    },
  ];
}

export function classifyQuestionTier(point) {
  const haystack = `${point.category} ${point.text} ${point.question}`.toLowerCase();

  if (SCOPE_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return {
      tier: 1,
      tierLabel: 'Changes what will be built',
      reason: 'Changes what will be built — defines core scope before work starts.',
    };
  }

  if (DATE_EFFORT_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return {
      tier: 2,
      tierLabel: 'Date and effort',
      reason: 'Affects date and effort — determines schedule, ownership, or workload.',
    };
  }

  return {
    tier: 3,
    tierLabel: 'Look and details',
    reason: 'Clarifies look and details — refines visual or secondary details.',
  };
}

export function getRankedQuestions(points) {
  return points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.label === STATUS.UNCLEAR || point.label === STATUS.MISSING)
    .map(({ point, index }) => ({
      ...point,
      pointIndex: index,
      ...classifyQuestionTier(point),
    }))
    .sort((a, b) => a.tier - b.tier || a.priority - b.priority);
}

export function computePointCounts(points) {
  return points.reduce(
    (acc, p) => {
      acc[p.label] = (acc[p.label] || 0) + 1;
      return acc;
    },
    { [STATUS.CONFIRMED]: 0, [STATUS.UNCLEAR]: 0, [STATUS.MISSING]: 0 }
  );
}

export function computeReadinessScore(confirmedCount, totalCount) {
  return totalCount > 0 ? Math.round((confirmedCount / totalCount) * 100) : 0;
}

export function getSampleReplyForRequest(originalRequest) {
  const lower = (originalRequest || '').toLowerCase();
  const matched = SAMPLE_REPLIES.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  return matched || DEFAULT_SAMPLE_REPLY;
}

export function formatBriefForCopy(briefLines) {
  return (
    briefLines
      .map((line) => `- ${line.category}: ${line.text || 'To be confirmed'}${line.edited ? ' (Edited)' : ''}`)
      .join('\n') || 'No brief lines.'
  );
}

export function formatQuestionsForCopy(rankedQuestions, questionDrafts) {
  return (
    rankedQuestions
      .map((q, idx) => {
        const draft = questionDrafts[q.pointIndex];
        let suggestionNote = '';
        if (draft?.selected) {
          const detail =
            draft.selected === 'Something else' && draft.custom?.trim()
              ? `Something else: ${draft.custom.trim()}`
              : draft.selected;
          suggestionNote = `\n   Suggested option (not yet confirmed): ${detail}`;
        }
        return `${idx + 1}. [${q.tierLabel}] ${q.category}: ${q.question || q.text}\n   Reason: ${q.reason}${suggestionNote}`;
      })
      .join('\n\n') || 'No open questions.'
  );
}

export function buildMarkdownExport({
  readinessScore,
  counts,
  confirmedDeliverables,
  checkedDeliverables,
  briefLines,
  rankedQuestions,
  questionDrafts,
}) {
  const timestamp = new Date().toISOString();
  const checklistMd =
    confirmedDeliverables.length > 0
      ? confirmedDeliverables
          .map((item) => {
            const checked = Boolean(checkedDeliverables[`deliv-${item.originalIndex}`]);
            return `- [${checked ? 'x' : ' '}] **${item.category}:** ${item.text}`;
          })
          .join('\n')
      : '_No confirmed deliverables yet._';

  const briefMd =
    briefLines.length > 0
      ? briefLines
          .map(
            (line) =>
              `- **${line.category}:** ${line.text || 'To be confirmed'}${line.edited ? ' _(Edited)_' : ''}`
          )
          .join('\n')
      : '_No brief lines._';

  const questionsMd =
    rankedQuestions.length > 0
      ? rankedQuestions
          .map((q, idx) => {
            const draft = questionDrafts[q.pointIndex];
            let draftLine = '';
            if (draft?.selected) {
              const detail =
                draft.selected === 'Something else' && draft.custom?.trim()
                  ? `Something else: ${draft.custom.trim()}`
                  : draft.selected;
              draftLine = `\n   - Suggested option (not yet confirmed): ${detail}`;
            }
            return `${idx + 1}. **[${q.tierLabel}] ${q.category}:** ${q.question || q.text}\n   - _Why ask:_ ${q.reason}${draftLine}`;
          })
          .join('\n')
      : '_No open questions._';

  return [
    '# BriefReady Project Brief',
    '',
    `**Brief Readiness Score:** ${readinessScore}%`,
    `**Summary:** ${counts[STATUS.CONFIRMED]} Confirmed · ${counts[STATUS.UNCLEAR]} Unclear · ${counts[STATUS.MISSING]} Missing`,
    '',
    '## Confirmed Deliverables Checklist',
    checklistMd,
    '',
    '## Editable Brief',
    briefMd,
    '',
    '## Ranked Client Questions',
    questionsMd,
    '',
    '---',
    `Exported: ${timestamp}`,
    'Generated by BriefReady — verified quotes only.',
  ].join('\n');
}
