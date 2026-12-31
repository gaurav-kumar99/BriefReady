import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Checklist from './components/Checklist.jsx';
import EditableBrief from './components/EditableBrief.jsx';
import Header from './components/Header.jsx';
import PointsList from './components/PointsList.jsx';
import QuestionsList from './components/QuestionsList.jsx';
import ReadinessCard from './components/ReadinessCard.jsx';
import ReplyUpdatePanel from './components/ReplyUpdatePanel.jsx';
import RequestPanel from './components/RequestPanel.jsx';
import { MAX_REQUEST_LENGTH, STATUS } from './constants/briefConstants.js';
import {
  buildInitialBriefLines,
  buildMarkdownExport,
  computePointCounts,
  computeReadinessScore,
  formatBriefForCopy,
  formatQuestionsForCopy,
  getRankedQuestions,
  syncBriefLineForConfirmed,
} from './utils/briefHelpers.js';
import {
  clearSavedState,
  loadSavedState,
  loadSavedTheme,
  saveState,
  saveTheme,
} from './utils/storage.js';

export default function App() {
  const [saved] = useState(() => loadSavedState());
  const [theme, setTheme] = useState(() => loadSavedTheme());

  const [requestText, setRequestText] = useState(saved?.requestText || '');
  const [attachments, setAttachments] = useState([]);
  const [analyzedRequest, setAnalyzedRequest] = useState(saved?.analyzedRequest || '');
  const [points, setPoints] = useState(Array.isArray(saved?.points) ? saved.points : []);
  const [selectedPointIndex, setSelectedPointIndex] = useState(null);
  const [briefLines, setBriefLines] = useState(Array.isArray(saved?.briefLines) ? saved.briefLines : []);
  const [checkedDeliverables, setCheckedDeliverables] = useState(
    saved?.checkedDeliverables && typeof saved.checkedDeliverables === 'object'
      ? saved.checkedDeliverables
      : {}
  );
  const [questionDrafts, setQuestionDrafts] = useState(
    saved?.questionDrafts && typeof saved.questionDrafts === 'object'
      ? saved.questionDrafts
      : {}
  );
  const [usedModel, setUsedModel] = useState(saved?.usedModel || '');

  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState(saved?.replyText || '');
  const [replyAnalysis, setReplyAnalysis] = useState(
    saved?.replyAnalysis && typeof saved.replyAnalysis === 'object' ? saved.replyAnalysis : null
  );
  const [replyHistory, setReplyHistory] = useState(
    Array.isArray(saved?.replyHistory) ? saved.replyHistory : []
  );
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedTarget, setCopiedTarget] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const quoteViewerRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveState({
      requestText,
      analyzedRequest,
      points,
      briefLines,
      checkedDeliverables,
      questionDrafts,
      usedModel,
      replyText,
      replyAnalysis,
      replyHistory,
    });
  }, [
    requestText,
    analyzedRequest,
    points,
    briefLines,
    checkedDeliverables,
    questionDrafts,
    usedModel,
    replyText,
    replyAnalysis,
    replyHistory,
  ]);

  const counts = useMemo(() => computePointCounts(points), [points]);
  const readinessScore = useMemo(
    () => computeReadinessScore(counts[STATUS.CONFIRMED], points.length),
    [counts, points.length]
  );

  const confirmedDeliverables = useMemo(
    () =>
      points
        .map((p, idx) => ({ ...p, originalIndex: idx }))
        .filter((p) => p.label === STATUS.CONFIRMED),
    [points]
  );

  const doneDeliverablesCount = useMemo(
    () =>
      confirmedDeliverables.filter((item) =>
        Boolean(checkedDeliverables[`deliv-${item.originalIndex}`])
      ).length,
    [confirmedDeliverables, checkedDeliverables]
  );

  const rankedQuestions = useMemo(() => getRankedQuestions(points), [points]);

  const selectedPoint =
    selectedPointIndex !== null ? points[selectedPointIndex] || null : null;

  const handleSelectPoint = useCallback(
    (index) => {
      const nextIndex = selectedPointIndex === index ? null : index;
      setSelectedPointIndex(nextIndex);
      if (nextIndex !== null) {
        requestAnimationFrame(() => {
          quoteViewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    },
    [selectedPointIndex]
  );

  async function handleAnalyze(e) {
    e.preventDefault();
    const trimmed = requestText.trim();

    if (!trimmed && attachments.length === 0) {
      setError('Please enter a client project request or attach a supported file before analyzing.');
      return;
    }

    if (trimmed.length > MAX_REQUEST_LENGTH) {
      setError(`Project request exceeds the ${MAX_REQUEST_LENGTH}-character limit.`);
      return;
    }

    setLoading(true);
    setError('');
    setSelectedPointIndex(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: trimmed,
          attachments: attachments.map(({ name, mimeType, data }) => ({ name, mimeType, data })),
        }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}.`);
      }

      const nextPoints = Array.isArray(data.points) ? data.points : [];
      setAnalyzedRequest(trimmed);
      setPoints(nextPoints);
      setBriefLines(buildInitialBriefLines(nextPoints));
      setCheckedDeliverables({});
      setQuestionDrafts({});
      setReplyText('');
      setReplyAnalysis(null);
      setReplyHistory([]);
      setReplyError('');
      setUsedModel(data.model || '');
    } catch (err) {
      setError(err.message || 'Unable to reach the analysis service. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyzeReply(e) {
    e.preventDefault();
    const trimmedReply = replyText.trim();

    if (!trimmedReply) {
      setReplyError('Please paste the client reply before analyzing.');
      return;
    }

    if (trimmedReply.length > MAX_REQUEST_LENGTH) {
      setReplyError(`Client reply exceeds the ${MAX_REQUEST_LENGTH}-character limit.`);
      return;
    }

    setReplyLoading(true);
    setReplyError('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'reply',
          originalRequest: analyzedRequest,
          currentPoints: points,
          clientReply: trimmedReply,
        }),
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Reply analysis failed with status ${res.status}.`);
      }

      setReplyAnalysis({
        resolved: Array.isArray(data.resolved) ? data.resolved : [],
        conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
        newPoints: Array.isArray(data.newPoints) ? data.newPoints : [],
      });
    } catch (err) {
      setReplyError(err.message || 'Unable to analyze client reply. Please try again.');
    } finally {
      setReplyLoading(false);
    }
  }

  function handleAcceptResolved(item) {
    const isVerified = Boolean(item.quote) && !item.quoteUnverified;
    const nextLabel = isVerified ? STATUS.CONFIRMED : STATUS.UNCLEAR;

    setPoints((prev) => {
      const idx =
        item.targetIndex >= 0 && item.targetIndex < prev.length
          ? item.targetIndex
          : prev.findIndex((p) => p.category.toLowerCase() === item.category.toLowerCase());

      if (idx !== -1) {
        return prev.map((p, i) =>
          i === idx
            ? {
                ...p,
                label: nextLabel,
                text: item.text,
                quote: item.quote || '',
                quoteUnverified: !isVerified,
                question: isVerified ? '' : item.warning || 'Quote could not be verified — please check.',
              }
            : p
        );
      }

      return [
        ...prev,
        {
          category: item.category,
          text: item.text,
          label: nextLabel,
          quote: item.quote || '',
          quoteUnverified: !isVerified,
          question: isVerified ? '' : item.warning || 'Quote could not be verified — please check.',
          priority: item.priority || 2,
          options: [],
        },
      ];
    });

    if (nextLabel === STATUS.CONFIRMED) {
      setBriefLines((prev) => syncBriefLineForConfirmed(prev, item.category, item.text));
    }
    setReplyHistory((prev) => [
      {
        action: `Accepted "${item.category}" as ${nextLabel}`,
        text: item.text,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
    setReplyAnalysis((prev) =>
      prev ? { ...prev, resolved: prev.resolved.filter((r) => r.id !== item.id) } : prev
    );
  }

  function handleDismissResolved(id) {
    setReplyAnalysis((prev) =>
      prev ? { ...prev, resolved: prev.resolved.filter((r) => r.id !== id) } : prev
    );
  }

  function handleResolveConflict(conflict, choice) {
    if (choice === 'reply') {
      setPoints((prev) => {
        const idx =
          conflict.targetIndex >= 0 && conflict.targetIndex < prev.length
            ? conflict.targetIndex
            : prev.findIndex((p) => p.category.toLowerCase() === conflict.category.toLowerCase());

        if (idx !== -1) {
          return prev.map((p, i) =>
            i === idx
              ? {
                  ...p,
                  label: conflict.replyQuote ? STATUS.CONFIRMED : STATUS.UNCLEAR,
                  text: conflict.replyText,
                  quote: conflict.replyQuote,
                  quoteUnverified: !conflict.replyQuote,
                  question: conflict.replyQuote ? '' : 'Reply quote could not be verified — please check.',
                }
              : p
          );
        }
        return prev;
      });
      setBriefLines((prev) => syncBriefLineForConfirmed(prev, conflict.category, conflict.replyText));
    }

    setReplyHistory((prev) => [
      {
        action:
          choice === 'reply'
            ? `Conflict "${conflict.category}": used client reply`
            : `Conflict "${conflict.category}": kept original`,
        text: choice === 'reply' ? conflict.replyText : conflict.originalText,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);

    setReplyAnalysis((prev) =>
      prev ? { ...prev, conflicts: prev.conflicts.filter((c) => c.id !== conflict.id) } : prev
    );
  }

  function handleAddNewReplyPoint(item, targetLabel) {
    const isVerified = Boolean(item.quote) && !item.quoteUnverified;
    const effectiveLabel =
      targetLabel === STATUS.CONFIRMED && !isVerified ? STATUS.UNCLEAR : targetLabel;

    const newPoint = {
      category: item.category,
      text: item.text,
      label: effectiveLabel,
      quote: item.quote || '',
      quoteUnverified: !isVerified,
      question:
        effectiveLabel === STATUS.CONFIRMED
          ? ''
          : item.question || 'Please confirm this new requirement.',
      priority: item.priority || 2,
      options: item.options || [],
    };

    setPoints((prev) => [...prev, newPoint]);
    if (effectiveLabel === STATUS.CONFIRMED) {
      setBriefLines((prev) => syncBriefLineForConfirmed(prev, item.category, item.text));
    }
    setReplyHistory((prev) => [
      {
        action: `Added "${item.category}" as ${effectiveLabel}`,
        text: item.text,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
    setReplyAnalysis((prev) =>
      prev ? { ...prev, newPoints: prev.newPoints.filter((n) => n.id !== item.id) } : prev
    );
  }

  function handleClear() {
    setRequestText('');
    setAttachments([]);
    setAnalyzedRequest('');
    setPoints([]);
    setSelectedPointIndex(null);
    setBriefLines([]);
    setCheckedDeliverables({});
    setQuestionDrafts({});
    setUsedModel('');
    setReplyOpen(false);
    setReplyText('');
    setReplyAnalysis(null);
    setReplyHistory([]);
    setReplyError('');
    setError('');
    setCopiedTarget('');
    setActiveTab('all');
    clearSavedState();
  }

  async function copyText(target, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget((curr) => (curr === target ? '' : curr)), 2000);
    } catch {
      setError('Could not copy to clipboard. Please copy manually.');
    }
  }

  function handleExportMarkdown() {
    const md = buildMarkdownExport({
      readinessScore,
      counts,
      confirmedDeliverables,
      checkedDeliverables,
      briefLines,
      rankedQuestions,
      questionDrafts,
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'briefready-brief.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const hasWork = Boolean(requestText || attachments.length > 0 || points.length > 0);
  const showSection = (section) => activeTab === 'all' || activeTab === section;

  return (
    <div className="print-root min-h-screen overflow-x-hidden bg-[#FDFBD4] text-[#38240D] transition-colors duration-200 dark:bg-[#38240D] dark:text-[#FDFBD4]">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        hasWork={hasWork}
        onClear={handleClear}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-0">
          <RequestPanel
            requestText={requestText}
            onChangeRequest={(val) => {
              setRequestText(val);
              setSelectedPointIndex(null);
              if (error) setError('');
            }}
            attachments={attachments}
            onAddAttachment={(att) => {
              setAttachments((prev) => [...prev, att]);
              if (error) setError('');
            }}
            onRemoveAttachment={(id) =>
              setAttachments((prev) => prev.filter((att) => att.id !== id))
            }
            onSelectSample={(text) => {
              setRequestText(text);
              setSelectedPointIndex(null);
              setError('');
            }}
            onAnalyze={handleAnalyze}
            onClear={handleClear}
            hasWork={hasWork}
            loading={loading}
            usedModel={usedModel}
            error={error}
            analyzedRequest={analyzedRequest}
            selectedPoint={selectedPoint}
            onClearHighlight={() => setSelectedPointIndex(null)}
            quoteViewerRef={quoteViewerRef}
          />

          <div className="min-w-0 space-y-10 lg:col-span-7 lg:pl-8">
            {points.length === 0 ? (
              <div className="border-t border-[#38240D]/15 py-12 dark:border-[#FDFBD4]/15">
                <div className="font-mono-label text-[11px] uppercase tracking-widest text-[#713600]/75 dark:text-[#FDFBD4]/60">
                  00 · Review Desk
                </div>
                <h2 className="font-serif-display mt-2 text-2xl text-[#38240D] dark:text-[#FDFBD4]">
                  Ready to audit a client request
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#713600] dark:text-[#FDFBD4]/85">
                  Pick a sample or paste a client request on the left and click{' '}
                  <span className="font-semibold text-[#C05800]">Analyze</span> to generate verified points, a deliverables checklist, an editable brief, and ranked client questions.
                </p>
              </div>
            ) : (
              <>
                <ReadinessCard
                  readinessScore={readinessScore}
                  counts={counts}
                  activeTab={activeTab}
                  onChangeTab={setActiveTab}
                  onExportMarkdown={handleExportMarkdown}
                  onPrintPdf={() => window.print()}
                />

                <ReplyUpdatePanel
                  isOpen={replyOpen}
                  onToggleOpen={() => setReplyOpen((o) => !o)}
                  originalRequest={analyzedRequest || requestText}
                  replyText={replyText}
                  onChangeReplyText={(val) => {
                    setReplyText(val);
                    if (replyError) setReplyError('');
                  }}
                  onAnalyzeReply={handleAnalyzeReply}
                  replyLoading={replyLoading}
                  replyError={replyError}
                  replyAnalysis={replyAnalysis}
                  onAcceptResolved={handleAcceptResolved}
                  onDismissResolved={handleDismissResolved}
                  onResolveConflict={handleResolveConflict}
                  onAddNewPoint={handleAddNewReplyPoint}
                  replyHistory={replyHistory}
                />

                {showSection('points') && (
                  <PointsList
                    points={points}
                    selectedPointIndex={selectedPointIndex}
                    onSelectPoint={handleSelectPoint}
                  />
                )}

                {showSection('checklist') && (
                  <Checklist
                    confirmedDeliverables={confirmedDeliverables}
                    checkedDeliverables={checkedDeliverables}
                    doneCount={doneDeliverablesCount}
                    onToggleDeliverable={(key) =>
                      setCheckedDeliverables((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                  />
                )}

                {showSection('brief') && (
                  <EditableBrief
                    briefLines={briefLines}
                    copiedTarget={copiedTarget}
                    onCopyBrief={() => copyText('brief', formatBriefForCopy(briefLines))}
                    onExportMarkdown={handleExportMarkdown}
                    onPrintPdf={() => window.print()}
                    onAddLine={() =>
                      setBriefLines((prev) => [
                        ...prev,
                        {
                          id: `brief-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          category: 'Custom',
                          text: '',
                          edited: true,
                        },
                      ])
                    }
                    onChangeLine={(id, field, value) =>
                      setBriefLines((prev) =>
                        prev.map((line) =>
                          line.id === id ? { ...line, [field]: value, edited: true } : line
                        )
                      )
                    }
                    onDeleteLine={(id) =>
                      setBriefLines((prev) => prev.filter((line) => line.id !== id))
                    }
                  />
                )}

                {showSection('questions') && (
                  <QuestionsList
                    rankedQuestions={rankedQuestions}
                    questionDrafts={questionDrafts}
                    copiedTarget={copiedTarget}
                    onCopyQuestions={() =>
                      copyText('questions', formatQuestionsForCopy(rankedQuestions, questionDrafts))
                    }
                    onSelectChoice={(pointIndex, choice) =>
                      setQuestionDrafts((prev) => {
                        const current = prev[pointIndex] || { selected: '', custom: '' };
                        return {
                          ...prev,
                          [pointIndex]: {
                            ...current,
                            selected: current.selected === choice ? '' : choice,
                          },
                        };
                      })
                    }
                    onCustomChoiceText={(pointIndex, custom) =>
                      setQuestionDrafts((prev) => ({
                        ...prev,
                        [pointIndex]: { selected: 'Something else', custom },
                      }))
                    }
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="no-print mx-auto max-w-7xl border-t border-[#38240D]/15 px-4 py-6 sm:px-6 dark:border-[#FDFBD4]/15">
        <div className="space-y-2 text-xs text-[#713600]/75 dark:text-[#FDFBD4]/60">
          <h2 className="font-mono-label text-[11px] font-medium uppercase tracking-widest text-[#713600] dark:text-[#FDFBD4]/85">
            Limitations &amp; Scope · What does NOT work yet
          </h2>
          <ul className="list-disc space-y-1 pl-4 leading-relaxed">
            <li>
              <span className="font-medium text-[#38240D] dark:text-[#FDFBD4]">Non-English languages:</span>{' '}
              Adds prompt/localization edge cases and quote-matching quirks that weren&apos;t part of the core English MVP test set.
            </li>
            <li>
              <span className="font-medium text-[#38240D] dark:text-[#FDFBD4]">Media &amp; attachments (voice notes, images, PDFs):</span>{' '}
              Multimodal parsing increases latency, token cost, and misread-text risk compared to plain pasted text.
            </li>
            <li>
              <span className="font-medium text-[#38240D] dark:text-[#FDFBD4]">Automated benchmark &amp; external user-study metrics:</span>{' '}
              Not claimed because manual smoke tests were run rather than a formal eval harness or external study.
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
