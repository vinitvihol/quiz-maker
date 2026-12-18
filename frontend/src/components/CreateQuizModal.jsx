import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FileUp,
  Sparkles,
  X,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { quizApi } from '../lib/api';
import { PRESET_TOPICS } from '../lib/topics';
import {
  ButtonToProgress,
  TapPillTabs,
  ToggleSquash,
} from './motion';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const MAX_TEXT_CHARS = 15000;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_PDF_PAGES = 10;

const MODE_TABS = [
  { value: 'topic', label: 'Topic', icon: Sparkles },
  { value: 'notes', label: 'Paste Notes', icon: FileText },
  { value: 'pdf', label: 'Upload PDF', icon: FileUp },
];

const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const COUNT_OPTIONS = [
  { value: 3, label: '3 Qs' },
  { value: 5, label: '5 Qs' },
  { value: 10, label: '10 Qs' },
];

function normalizeMode(raw) {
  if (raw === 'text' || raw === 'notes') return 'notes';
  if (raw === 'pdf') return 'pdf';
  return 'topic';
}

function CreatorPanel({
  isModal = false,
  onClose,
  initialMode,
  initialTopic,
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const queryMode = searchParams.get('mode');
  const queryTopic = searchParams.get('topic') || '';
  const resolvedMode = normalizeMode(initialMode || queryMode);
  const resolvedTopic = (initialTopic || queryTopic).trim();

  const [mode, setMode] = useState(resolvedMode);
  const [selectedPreset, setSelectedPreset] = useState(() => {
    const match = PRESET_TOPICS.find(
      (t) => t.label.toLowerCase() === resolvedTopic.toLowerCase()
    );
    return match ? match.label : '';
  });
  const [customTopic, setCustomTopic] = useState(() => {
    const match = PRESET_TOPICS.find(
      (t) => t.label.toLowerCase() === resolvedTopic.toLowerCase()
    );
    return match ? '' : resolvedTopic;
  });

  const [notesTitle, setNotesTitle] = useState('');
  const [notesText, setNotesText] = useState('');
  const [pdfMeta, setPdfMeta] = useState(null);
  const [pdfParsing, setPdfParsing] = useState(false);

  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(20);

  useEffect(() => {
    if (!generating) return;
    const interval = setInterval(() => {
      setGenProgress((p) => (p < 88 ? Math.min(88, p + Math.ceil((90 - p) * 0.16)) : p));
    }, 380);
    return () => clearInterval(interval);
  }, [generating]);

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid .pdf file.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('PDF exceeds the 10 MB limit. Please choose a smaller document.');
      return;
    }

    setPdfParsing(true);
    try {
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const pagesToRead = Math.min(pdf.numPages, MAX_PDF_PAGES);
      let combined = '';

      for (let i = 1; i <= pagesToRead; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(' ');
        combined += `${pageText}\n`;
      }

      const cleaned = combined.replace(/\s+/g, ' ').trim();
      if (!cleaned || cleaned.length < 40) {
        setPdfMeta(null);
        setError(
          'No selectable text found in this PDF. It appears to be a scanned image PDF — try pasting text directly instead.'
        );
        return;
      }

      const truncated = cleaned.length > MAX_TEXT_CHARS;
      const finalText = cleaned.slice(0, MAX_TEXT_CHARS);
      setNotesText(finalText);
      if (!notesTitle) {
        setNotesTitle(file.name.replace(/\.pdf$/i, '').slice(0, 100));
      }
      setPdfMeta({
        name: file.name,
        totalPages: pdf.numPages,
        readPages: pagesToRead,
        chars: finalText.length,
        truncated,
      });
    } catch {
      setPdfMeta(null);
      setError('Could not read that PDF. Ensure it is not password-protected or corrupted.');
    } finally {
      setPdfParsing(false);
    }
  };

  const handleGenerate = async () => {
    setError('');

    if (mode === 'topic') {
      const topicValue = (customTopic || selectedPreset).trim();
      if (!topicValue) {
        setError('Pick one of the preset topics or type your own topic.');
        return;
      }

      setGenerating(true);
      setGenProgress(24);
      try {
        const quiz = await quizApi.generateFromTopic({
          topic: topicValue,
          numQuestions,
          difficulty,
        });
        setGenProgress(100);
        onClose?.();
        navigate(`/play/${quiz.quizId}`, { state: { quiz } });
      } catch (err) {
        setError(err?.message || 'Failed to generate quiz. Please try again.');
      } finally {
        setGenerating(false);
      }
      return;
    }

    const trimmedNotes = notesText.trim();
    if (!trimmedNotes) {
      setError(
        mode === 'pdf'
          ? 'Upload a readable PDF first to extract study content.'
          : 'Paste some study notes or article text first.'
      );
      return;
    }

    setGenerating(true);
    setGenProgress(24);
    try {
      const quiz = await quizApi.generateFromText({
        text: trimmedNotes.slice(0, MAX_TEXT_CHARS),
        numQuestions,
        difficulty,
        sourceType: mode === 'pdf' ? 'pdf' : 'text',
        title: notesTitle.trim() || undefined,
      });
      setGenProgress(100);
      onClose?.();
      navigate(`/play/${quiz.quizId}`, { state: { quiz } });
    } catch (err) {
      setError(err?.message || 'Failed to generate quiz. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const activeTopicLabel = customTopic.trim() || selectedPreset;

  return (
    <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#FAF5EF] p-5 sm:p-8 shadow-[0_22px_50px_rgba(15,12,10,0.12)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#0F0C0A]/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD2B8]/70 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0F0C0A]">
            <Sparkles className="h-3 w-3 text-[#F05A28]" />
            AI Quiz Studio
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F0C0A]">
            Configure Your Drill
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#7A726A]">
            Generate a server-graded deck from any topic, pasted notes, or a PDF document.
          </p>
        </div>

        {isModal && (
          <button
            type="button"
            aria-label="Close quiz creator"
            onClick={() => onClose?.()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0F0C0A]/15 bg-[#FFFFFF] text-[#0F0C0A] hover:border-[#0F0C0A] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <TapPillTabs
          layoutId={isModal ? 'creator-modal-mode' : 'creator-page-mode'}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError('');
          }}
          tabs={MODE_TABS}
        />

        {mode !== 'topic' && (
          <span className="text-xs font-semibold text-[#7A726A] tabular-nums">
            {notesText.length.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()} chars
          </span>
        )}
      </div>

      {/* Mode Content */}
      <div className="mt-5">
        <AnimatePresence mode="wait">
          {mode === 'topic' && (
            <motion.div
              key="mode-topic"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                    Curated Topics
                  </span>
                  {activeTopicLabel && (
                    <span className="rounded-full bg-[#0F0C0A] px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF5EF]">
                      Selected: {activeTopicLabel}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRESET_TOPICS.map((item) => {
                    const Icon = item.icon;
                    const active =
                      !customTopic.trim() && selectedPreset === item.label;
                    return (
                      <motion.button
                        key={item.label}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setSelectedPreset(item.label);
                          setCustomTopic('');
                          setError('');
                        }}
                        className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0F0C0A] bg-[#0F0C0A] text-[#FAF5EF] shadow-xs'
                            : 'border-[#0F0C0A]/12 bg-[#FFFFFF] text-[#0F0C0A] hover:border-[#0F0C0A]'
                        }`}
                      >
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{ color: active ? '#FFB347' : item.accent }}
                        />
                        <span className="truncate text-xs font-semibold">
                          {item.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                  Or Enter Any Custom Topic
                </label>
                <input
                  type="text"
                  value={customTopic}
                  maxLength={120}
                  onChange={(e) => {
                    setCustomTopic(e.target.value);
                    if (e.target.value.trim()) setSelectedPreset('');
                    setError('');
                  }}
                  placeholder="e.g., Distributed Consensus, Renaissance Architecture, React Server Components…"
                  className="w-full rounded-2xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#0F0C0A] placeholder:text-[#7A726A]/65 focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>
            </motion.div>
          )}

          {mode === 'notes' && (
            <motion.div
              key="mode-notes"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                  Deck Title (Optional)
                </label>
                <input
                  type="text"
                  value={notesTitle}
                  maxLength={120}
                  onChange={(e) => setNotesTitle(e.target.value)}
                  placeholder="e.g., Operating Systems Lecture 4"
                  className="w-full rounded-2xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#0F0C0A] placeholder:text-[#7A726A]/65 focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                  Study Notes / Reference Text
                </label>
                <textarea
                  rows={6}
                  maxLength={MAX_TEXT_CHARS}
                  value={notesText}
                  onChange={(e) => {
                    setNotesText(e.target.value);
                    setError('');
                  }}
                  placeholder="Paste lecture notes, documentation, or an article excerpt (up to 15,000 characters)…"
                  className="w-full resize-y rounded-2xl border border-[#0F0C0A]/15 bg-[#FFFFFF] p-4 text-sm leading-relaxed text-[#0F0C0A] placeholder:text-[#7A726A]/65 focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>
            </motion.div>
          )}

          {mode === 'pdf' && (
            <motion.div
              key="mode-pdf"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handlePdfUpload}
                className="hidden"
              />

              <button
                type="button"
                disabled={pdfParsing}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-[#0F0C0A]/25 bg-[#FFFFFF] px-6 py-8 text-center transition-colors hover:border-[#F05A28] hover:bg-[#FFD2B8]/15 cursor-pointer disabled:opacity-60"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD2B8]/70 text-[#F05A28]">
                  <FileUp className="h-5 w-5" />
                </span>
                <p className="mt-3 font-display text-sm font-bold text-[#0F0C0A]">
                  {pdfParsing ? 'Extracting text from PDF…' : 'Click to choose a PDF document'}
                </p>
                <p className="mt-1 text-xs text-[#7A726A]">
                  Max 10 MB · Up to first 10 pages · Selectable text PDFs only
                </p>
              </button>

              {pdfMeta && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#0F0C0A]/12 bg-[#FFFFFF] px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F05A28]" />
                    <span className="truncate font-bold text-[#0F0C0A]">{pdfMeta.name}</span>
                  </div>
                  <span className="text-[#7A726A] tabular-nums">
                    Read {pdfMeta.readPages}/{pdfMeta.totalPages} pages ·{' '}
                    {pdfMeta.chars.toLocaleString()} chars
                    {pdfMeta.truncated ? ' (capped at 15k)' : ''}
                  </span>
                </div>
              )}

              {notesText && (
                <textarea
                  rows={4}
                  maxLength={MAX_TEXT_CHARS}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  className="w-full resize-y rounded-2xl border border-[#0F0C0A]/12 bg-[#FFFFFF] p-3.5 text-xs leading-relaxed text-[#0F0C0A] focus:border-[#0F0C0A] focus:outline-none"
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls: Difficulty & Count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0F0C0A]/10 bg-[#FFFFFF] p-4">
        <div className="space-y-1.5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A726A]">
            Difficulty
          </span>
          <ToggleSquash
            label="Difficulty"
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTY_OPTIONS}
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A726A]">
            Question Count
          </span>
          <ToggleSquash
            label="Question count"
            value={numQuestions}
            onChange={setNumQuestions}
            options={COUNT_OPTIONS}
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F05A28]/50 bg-[#FFD2B8]/55 px-4 py-3 text-xs font-semibold text-[#0F0C0A]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F05A28]" />
          <span>{error}</span>
        </div>
      )}

      {/* Submit */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#7A726A]">
          Answers stay encrypted on the server until you submit.
        </span>

        <ButtonToProgress
          isLoading={generating}
          progress={genProgress}
          loadingLabel="Synthesizing questions…"
          disabled={pdfParsing}
          onClick={handleGenerate}
        >
          <Sparkles className="h-4 w-4 text-[#FFB347]" />
          Generate Quiz
        </ButtonToProgress>
      </div>
    </div>
  );
}

export default function CreateQuizModal({
  isModal = false,
  open = true,
  onClose,
  initialMode,
  initialTopic,
}) {
  useEffect(() => {
    if (!isModal || !open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isModal, open, onClose]);

  if (!isModal) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl py-2"
      >
        <CreatorPanel
          isModal={false}
          initialMode={initialMode}
          initialTopic={initialTopic}
        />
      </motion.section>
    );
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="creator-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onClose?.()}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F0C0A]/45 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl my-auto"
          >
            <CreatorPanel
              isModal
              onClose={onClose}
              initialMode={initialMode}
              initialTopic={initialTopic}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
