import { useRef, useState } from 'react';
import { MAX_REQUEST_LENGTH, SAMPLE_REQUESTS } from '../constants/briefConstants.js';
import { detectNonEnglishText, findQuoteMatch } from '../utils/briefHelpers.js';
import {
  formatBytes,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
  processIntakeFile,
} from '../utils/fileExtractor.js';

function HighlightedText({ text, quote }) {
  const match = findQuoteMatch(text, quote);
  if (!match) return text;
  return (
    <>
      {text.slice(0, match.start)}
      <mark className="rounded-sm bg-[#C05800]/20 px-1 py-0.5 font-medium text-[#38240D] ring-1 ring-[#C05800]/50 dark:bg-[#C05800]/40 dark:text-[#FDFBD4]">
        {text.slice(match.start, match.end)}
      </mark>
      {text.slice(match.end)}
    </>
  );
}

export default function RequestPanel({
  requestText,
  onChangeRequest,
  attachments = [],
  onAddAttachment,
  onRemoveAttachment,
  onSelectSample,
  onAnalyze,
  onClear,
  hasWork,
  loading,
  usedModel,
  error,
  analyzedRequest,
  selectedPoint,
  onClearHighlight,
  quoteViewerRef,
}) {
  const isNearLimit = requestText.length >= MAX_REQUEST_LENGTH - 200;
  const hasNonEnglish = detectNonEnglishText(requestText);
  const fileInputRef = useRef(null);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileNote, setFileNote] = useState({ type: '', message: '' });

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFileBusy(true);
    setFileNote({ type: '', message: '' });
    try {
      const existingBytes = attachments.reduce((sum, att) => sum + (att.size || 0), 0);
      const result = await processIntakeFile(file, existingBytes);
      if (result.error) {
        setFileNote({ type: 'error', message: result.error });
        return;
      }
      if (result.kind === 'text') {
        const nextText = requestText.trim()
          ? `${requestText.trim()}\n\n${result.text}`.slice(0, MAX_REQUEST_LENGTH)
          : result.text;
        onChangeRequest(nextText);
      } else if (result.kind === 'attachment') {
        if (attachments.length >= MAX_ATTACHMENTS) {
          setFileNote({
            type: 'error',
            message: `Maximum ${MAX_ATTACHMENTS} attachments allowed. Remove one before adding another.`,
          });
          return;
        }
        onAddAttachment?.(result.attachment);
      }
      if (result.warning) {
        setFileNote({ type: 'info', message: result.warning });
      }
    } catch {
      setFileNote({
        type: 'error',
        message: 'Could not read this file in the browser. Please paste the text directly.',
      });
    } finally {
      setFileBusy(false);
    }
  }

  return (
    <div className="no-print min-w-0 space-y-8 lg:sticky lg:top-8 lg:col-span-5 lg:border-r lg:border-[#38240D]/15 lg:pr-8 dark:lg:border-[#FDFBD4]/15">
      <form onSubmit={onAnalyze} className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-label mr-1 text-[11px] uppercase tracking-wider text-[#713600]/75 dark:text-[#FDFBD4]/60">
            Samples:
          </span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onSelectSample(sample.text)}
              className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#713600] transition hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 border-b border-[#38240D]/15 pb-3 dark:border-[#FDFBD4]/15">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,.webm,text/plain,text/markdown,application/pdf,image/png,image/jpeg,image/webp,audio/mpeg,audio/wav,audio/mp4,audio/webm"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Import text, PDF, image, or audio file"
            />
            <button
              type="button"
              disabled={loading || fileBusy}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-sm border border-[#38240D]/15 px-2.5 py-1 text-xs font-medium text-[#713600] transition hover:border-[#C05800]/60 hover:bg-[#F5F1C1] hover:text-[#38240D] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:border-[#C05800]/60 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              {fileBusy ? 'Reading file...' : 'Attach / Import file'}
            </button>
            <span className="text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
              .txt, .md, .pdf, images (PNG/JPG/WEBP), audio (MP3/WAV/M4A/WEBM) · max {MAX_ATTACHMENTS} files / {formatBytes(MAX_ATTACHMENT_BYTES)}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[#713600]/75 dark:text-[#FDFBD4]/60">
            Text files &amp; selectable PDFs load into the editable box below (5,000-char limit). Scanned PDFs, images, and voice notes are sent only when you click Analyze — multimodal parsing increases latency, token cost, and misread-text risk, and nothing is stored on the server.
          </p>
          {attachments.length > 0 && (
            <ul className="space-y-1.5 pt-1" aria-label="Pending attachments">
              {attachments.map((att) => (
                <li
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#C05800] pl-2.5 text-xs text-[#38240D] dark:text-[#FDFBD4]"
                >
                  <span className="min-w-0 truncate">
                    {att.name}{' '}
                    <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
                      ({att.mimeType} · {formatBytes(att.size)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment?.(att.id)}
                    className="font-mono-label rounded-sm px-1.5 py-0.5 text-[11px] text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {fileNote.message && (
            <p
              role={fileNote.type === 'error' ? 'alert' : 'status'}
              className={`border-l-2 pl-3 text-xs leading-relaxed ${
                fileNote.type === 'error'
                  ? 'border-rose-700 font-medium text-rose-800 dark:border-rose-400 dark:text-rose-300'
                  : 'border-[#C05800] text-[#713600] dark:text-[#FDFBD4]/85'
              }`}
            >
              {fileNote.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#38240D]/15 pb-2 dark:border-[#FDFBD4]/15">
          <label
            htmlFor="project-request"
            className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600] dark:text-[#FDFBD4]/85"
          >
            Original Request
          </label>
          <span
            className={`font-mono-label text-[11px] ${
              isNearLimit
                ? 'font-semibold text-[#C05800]'
                : 'text-[#713600]/75 dark:text-[#FDFBD4]/60'
            }`}
            aria-live="polite"
          >
            {requestText.length} / {MAX_REQUEST_LENGTH}
          </span>
        </div>

        <textarea
          id="project-request"
          rows={9}
          maxLength={MAX_REQUEST_LENGTH}
          value={requestText}
          onChange={(e) => onChangeRequest(e.target.value)}
          placeholder="Paste the client's email, message, or project brief here..."
          className="w-full resize-y border-0 border-b border-[#38240D]/15 bg-transparent px-0 py-2 text-sm leading-relaxed text-[#38240D] placeholder:text-[#713600]/65 transition focus:border-[#C05800] focus:outline-none dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4] dark:placeholder:text-[#FDFBD4]/50"
        />

        {hasNonEnglish && (
          <p
            role="status"
            className="border-l-2 border-amber-600 pl-3 text-xs leading-relaxed text-[#713600] dark:border-amber-400 dark:text-[#FDFBD4]/85"
          >
            Non-English / non-ASCII script detected — BriefReady analyzes text as-is without translating or inventing facts, though localization and quote-matching edge cases may occur.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="font-mono-label text-[11px] text-[#713600]/75 dark:text-[#FDFBD4]/60">
            {usedModel ? `MODEL: ${usedModel}` : 'READY'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClear}
              disabled={loading || !hasWork}
              className="rounded-sm border border-[#38240D]/15 px-3.5 py-2 text-xs font-medium text-[#713600] transition hover:bg-[#F5F1C1] hover:text-[#38240D] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:border-[#FDFBD4]/15 dark:text-[#FDFBD4]/85 dark:hover:bg-[#472E12] dark:hover:text-[#FDFBD4]"
            >
              Clear
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-sm bg-[#C05800] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FDFBD4] transition hover:bg-[#A64B00] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#C05800] focus:ring-offset-2 focus:ring-offset-[#FDFBD4] dark:focus:ring-offset-[#38240D]"
            >
              {loading && (
                <svg
                  className="h-3.5 w-3.5 animate-spin text-[#FDFBD4]"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              )}
              {loading ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="border-l-2 border-rose-700 pl-3 text-sm font-medium text-rose-800 dark:border-rose-400 dark:text-rose-300"
        >
          Error: {error}
        </div>
      )}

      {analyzedRequest && (
        <section
          ref={quoteViewerRef}
          aria-label="Highlighted quote in original request"
          className="space-y-2.5 border-t border-[#38240D]/15 pt-6 dark:border-[#FDFBD4]/15"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600] dark:text-[#FDFBD4]/85">
              {selectedPoint ? `Quote Highlight · ${selectedPoint.category}` : 'Quote Viewer'}
            </h2>
            {selectedPoint && (
              <button
                type="button"
                onClick={onClearHighlight}
                className="font-mono-label rounded-sm px-2 py-0.5 text-[11px] font-medium text-[#C05800] transition hover:bg-[#F5F1C1] focus:outline-none focus:ring-2 focus:ring-[#C05800] dark:hover:bg-[#472E12]"
              >
                Clear highlight
              </button>
            )}
          </div>

          {selectedPoint ? (
            selectedPoint.quote ? (
              <p className="whitespace-pre-wrap break-words border-l-2 border-[#C05800] pl-3.5 text-sm leading-relaxed text-[#38240D] dark:text-[#FDFBD4]">
                <HighlightedText text={analyzedRequest} quote={selectedPoint.quote} />
              </p>
            ) : (
              <p className="text-xs italic text-[#713600]/75 dark:text-[#FDFBD4]/60">
                No matching verbatim quote in the original request for this point.
              </p>
            )
          ) : (
            <p className="text-xs text-[#713600]/75 dark:text-[#FDFBD4]/60">
              Select any point on the right to highlight its exact quote here.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
