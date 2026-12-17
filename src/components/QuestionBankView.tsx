import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Copy,
  Download,
  FileUp,
  ImagePlus,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { SatUser } from '../types/sat';
import {
  ALL_DOMAINS,
  MATH_DOMAINS,
  ParseResult,
  PracticeConfig,
  RW_DOMAINS,
  SATDifficulty,
  SATDomain,
  SATQuestion,
  SATSection,
} from '../types/sat';
import {
  buildChatbotQuestionPrompt,
  createRandomDifficultySplit,
  DifficultyMode,
  DifficultySplit,
  getNextChatbotPromptIdRange,
  rebalanceDifficultySplit,
} from '../utils/chatbotPromptBuilder';
import {
  fileToCompressedDataUrl,
  parsePDFQuestionBankLocally,
} from '../utils/pdfExtractor';
import { bakePdfVisualsForCloud } from '../utils/localDb';
import {
  generateSampleCSV,
  generateSampleSuiteText,
  parseSATBankInput,
} from '../utils/satBankParser';
import { sanitizeDocId } from '../utils/satSupabaseSync';
import { findDuplicateImportedQuestionIds } from '../utils/bankCleanup';
import { PdfCropImage, PdfRegionStack } from './PdfCropImage';
import { ChristmasSprigAccent, OwlSantaHat } from './SatChristmasDecor';

interface QuestionBankViewProps {
  questions: SATQuestion[];
  onImportQuestions: (newQuestions: SATQuestion[]) => void;
  onUpdateQuestion: (updated: SATQuestion) => void;
  onDeleteQuestion: (id: string) => void;
  onBulkDeleteQuestions?: (ids: string[], label: string) => Promise<void>;
  onStartPractice: (config: PracticeConfig) => void;
  user?: SatUser | null;
  isAdmin?: boolean;
  cloudDocIds?: Set<string>;
  isSyncingCloud?: boolean;
  isLoadingCloudBank?: boolean;
  cloudSyncProgress?: { loaded: number; total: number } | null;
  cloudSyncNote?: string;
  onHydrateQuestions?: (ids: string[]) => Promise<SATQuestion[]>;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onSyncLocalToCloud?: () => void;
  onOpenAssistantForQuestion?: (question: SATQuestion) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  questions,
  onImportQuestions,
  onUpdateQuestion,
  onDeleteQuestion,
  onBulkDeleteQuestions,
  onStartPractice,
  user = null,
  isAdmin = false,
  cloudDocIds,
  isSyncingCloud = false,
  isLoadingCloudBank = false,
  cloudSyncProgress = null,
  cloudSyncNote = '',
  onHydrateQuestions,
  onSignIn,
  onSignOut,
  onSyncLocalToCloud,
  onOpenAssistantForQuestion,
}) => {
  const [importMode, setImportMode] = useState<'file' | 'paste' | 'manual'>('file');
  const [pasteText, setPasteText] = useState('');
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parseProgressText, setParseProgressText] = useState<string>('');
  const [parseProgressRatio, setParseProgressRatio] = useState<{ current: number; total: number } | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [extractedFigureCount, setExtractedFigureCount] = useState<number>(0);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [isBakingVisuals, setIsBakingVisuals] = useState(false);
  const [bakeProgressText, setBakeProgressText] = useState('');
  const [importBanner, setImportBanner] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState(false);

  const nextMathIdRange = useMemo(
    () => getNextChatbotPromptIdRange('Math', questions, 100),
    [questions]
  );
  const nextRwIdRange = useMemo(
    () => getNextChatbotPromptIdRange('Reading and Writing', questions, 100),
    [questions]
  );

  // Chatbot prompt generator (Paste mode)
  const [promptDifficultyMode, setPromptDifficultyMode] = useState<DifficultyMode>('custom');
  const [promptDifficultySplit, setPromptDifficultySplit] = useState<DifficultySplit>({
    easy: 25,
    medium: 50,
    hard: 25,
  });
  const [copiedPromptSection, setCopiedPromptSection] = useState<'Math' | 'Reading and Writing' | null>(null);
  const [showPromptPreview, setShowPromptPreview] = useState<'Math' | 'Reading and Writing' | null>(null);

  // Manual Question Builder with Image Upload / Clipboard Paste
  const [manualSection, setManualSection] = useState<SATSection>('Math');
  const [manualDomain, setManualDomain] = useState<SATDomain>('Geometry and Trigonometry');
  const [manualSkill, setManualSkill] = useState('Right triangles and trigonometry');
  const [manualDifficulty, setManualDifficulty] = useState<SATDifficulty>('Medium');
  const [manualFormat, setManualFormat] = useState<'mcq' | 'spr'>('mcq');
  const [manualPassage, setManualPassage] = useState('');
  const [manualStem, setManualStem] = useState('');
  const [manualChoices, setManualChoices] = useState<[string, string, string, string]>(['', '', '', '']);
  const [manualCorrect, setManualCorrect] = useState('A');
  const [manualRationale, setManualRationale] = useState('');
  const [manualImageUrl, setManualImageUrl] = useState<string>('');
  const [manualError, setManualError] = useState<string>('');

  // Library filters
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<SATSection | 'All'>('All');
  const [domainFilter, setDomainFilter] = useState<SATDomain | 'All'>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<SATDifficulty | 'All'>('All');
  const [sourceFilter, setSourceFilter] = useState<'All' | 'imported' | 'built-in' | 'with-image'>('All');
  const [libraryPage, setLibraryPage] = useState(0);
  const [inspectedQuestionId, setInspectedQuestionId] = useState<string | null>(null);
  const [inspectorStatus, setInspectorStatus] = useState<string>('');
  const [pendingBulkCleanup, setPendingBulkCleanup] = useState<{
    ids: string[];
    label: string;
    detail: string;
  } | null>(null);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  const importedMathIds = useMemo(
    () =>
      isAdmin
        ? questions.filter((q) => q.source === 'imported' && q.section === 'Math').map((q) => q.id)
        : [],
    [questions, isAdmin]
  );
  const duplicateImportedIds = useMemo(
    () => (isAdmin ? findDuplicateImportedQuestionIds(questions) : []),
    [questions, isAdmin]
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inspectorImageInputRef = useRef<HTMLInputElement | null>(null);
  const manualImageInputRef = useRef<HTMLInputElement | null>(null);

  const inspectedQuestion = useMemo(
    () => (inspectedQuestionId ? questions.find((q) => q.id === inspectedQuestionId) || null : null),
    [questions, inspectedQuestionId]
  );

  useEffect(() => {
    if (inspectedQuestion?.needsHydration && onHydrateQuestions) {
      void onHydrateQuestions([inspectedQuestion.id]);
    }
  }, [inspectedQuestion?.id, inspectedQuestion?.needsHydration, onHydrateQuestions]);

  // Support Ctrl+V / Cmd+V (Admin only): create visual cards or attach figures
  useEffect(() => {
    if (!isAdmin) return;
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (!blob) continue;

          if (inspectedQuestion) {
            e.preventDefault();
            const dataUrl = await fileToCompressedDataUrl(blob);
            onUpdateQuestion({
              ...inspectedQuestion,
              imageUrl: dataUrl,
              imageAlt: inspectedQuestion.imageAlt || `Figure for Question ${inspectedQuestion.externalId}`,
            });
            setInspectorStatus('Image pasted from clipboard and published.');
          } else if (importMode === 'manual') {
            e.preventDefault();
            const dataUrl = await fileToCompressedDataUrl(blob);
            setManualImageUrl(dataUrl);
          } else if (importMode === 'file') {
            e.preventDefault();
            const pastedFile = new File([blob], `clipboard-sat-question-${Date.now()}.png`, {
              type: blob.type || 'image/png',
            });
            void handleFilesSelected([pastedFile]);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, inspectedQuestion, importMode, onUpdateQuestion]);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    setImportBanner('');
    setParseResult(null);
    setExtractedFigureCount(0);
    setParseProgressRatio(null);
    setIsParsingFile(true);
    setParseProgressText('Preparing files...');

    const firstFile = files[0];
    const displayName =
      files.length === 1 ? firstFile.name : `${files.length} files (${firstFile.name}, ...)`;
    setUploadedFileName(displayName);

    try {
      const imageFiles = files.filter((f) =>
        f.type.startsWith('image/') || /\.(png|jpe?g|webp|svg)$/i.test(f.name)
      );
      const isPdf =
        firstFile.name.toLowerCase().endsWith('.pdf') || firstFile.type === 'application/pdf';

      if (imageFiles.length > 0) {
        const capped = imageFiles.slice(0, 25);
        const nowIso = new Date().toISOString();
        const cards: SATQuestion[] = [];
        for (let i = 0; i < capped.length; i++) {
          const imgFile = capped[i];
          setParseProgressText(`Processing screenshot ${i + 1} of ${capped.length} locally...`);
          setParseProgressRatio({ current: i + 1, total: capped.length });
          const dataUrl = await fileToCompressedDataUrl(imgFile);
          const isLikelyRW = /rw|reading|writing|vocab|grammar|passage/i.test(imgFile.name);
          const section: SATSection = isLikelyRW ? 'Reading and Writing' : 'Math';
          const extId = `IMG${String(i + 1).padStart(2, '0')}${Math.random().toString(16).slice(2, 5).toUpperCase()}`;
          cards.push({
            id: `q-${extId}-${Date.now()}-${i}`,
            externalId: extId,
            assessment: 'SAT',
            section,
            domain: section === 'Math' ? 'Algebra' : 'Information and Ideas',
            skill: 'Visual Question Card',
            difficulty: 'Medium',
            format: 'mcq',
            imageUrl: dataUrl,
            imageAlt: imgFile.name,
            stem: `Solve the SAT question shown in "${imgFile.name}".`,
            choices: [
              { label: 'A', text: 'Choice A' },
              { label: 'B', text: 'Choice B' },
              { label: 'C', text: 'Choice C' },
              { label: 'D', text: 'Choice D' },
            ],
            correctAnswer: 'A',
            rationale:
              'Imported as a local visual screenshot card. Set the section, format, and answer key before importing or anytime in the Inspector.',
            source: 'imported',
            importedAt: nowIso,
          });
        }
        setExtractedFigureCount(cards.length);
        setParseResult({
          questions: cards,
          formatDetected: 'visual-cards',
          mappedVisualCount: cards.length,
          warnings:
            imageFiles.length > capped.length
              ? [`Processed first ${capped.length} of ${imageFiles.length} images. Set answer keys below before importing.`]
              : ['Created local visual question cards from your screenshots. Set each answer key below before importing.'],
        });
      } else if (isPdf) {
        const result = await parsePDFQuestionBankLocally(firstFile, (msg, current, total) => {
          setParseProgressText(msg);
          if (typeof current === 'number' && typeof total === 'number' && total > 0) {
            setParseProgressRatio({ current, total });
          }
        });
        setExtractedFigureCount(result.mappedVisualCount || 0);
        setParseResult(result);
      } else {
        setParseProgressText('Parsing structured question bank file locally...');
        const text = await firstFile.text();
        const result = parseSATBankInput(text, firstFile.name);
        setParseResult(result);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setParseResult({
        questions: [],
        formatDetected: 'unknown',
        warnings: [],
        error:
          msg ||
          `Could not read "${displayName}". Ensure it is a valid SAT Educator Suite PDF, screenshot (PNG/JPG/WebP), CSV, JSON, or TXT file.`,
      });
    } finally {
      setIsParsingFile(false);
      setParseProgressText('');
      setParseProgressRatio(null);
    }
  };

  const handleParsePasted = () => {
    setImportBanner('');
    setExtractedFigureCount(0);
    const result = parseSATBankInput(pasteText, 'pasted.txt');
    setParseResult(result);
  };

  const handleCopyChatbotPrompt = async (section: 'Math' | 'Reading and Writing') => {
    const idRange = section === 'Math' ? nextMathIdRange : nextRwIdRange;
    const promptText = buildChatbotQuestionPrompt(
      section,
      promptDifficultyMode,
      promptDifficultySplit,
      100,
      idRange.startNumber
    );
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(promptText);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = promptText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedPromptSection(section);
      window.setTimeout(() => {
        setCopiedPromptSection((curr) => (curr === section ? null : curr));
      }, 2200);
    } else {
      setShowPromptPreview(section);
    }
  };

  const handleUpdatePreviewQuestion = (
    questionId: string,
    patch: Partial<SATQuestion>
  ) => {
    if (!parseResult) return;
    setParseResult({
      ...parseResult,
      questions: parseResult.questions.map((q) => {
        if (q.id !== questionId) return q;
        const next: SATQuestion = { ...q, ...patch };
        if (patch.section && patch.section !== q.section) {
          next.domain = patch.section === 'Math' ? 'Algebra' : 'Information and Ideas';
        }
        if (patch.format && patch.format !== q.format) {
          if (patch.format === 'spr') {
            next.choices = [];
            if (/^[A-D]$/i.test(next.correctAnswer)) next.correctAnswer = '';
          } else {
            next.choices =
              next.choices.length === 4
                ? next.choices
                : [
                    { label: 'A', text: 'Choice A' },
                    { label: 'B', text: 'Choice B' },
                    { label: 'C', text: 'Choice C' },
                    { label: 'D', text: 'Choice D' },
                  ];
            if (!/^[A-D]$/i.test(next.correctAnswer)) next.correctAnswer = 'A';
          }
        }
        return next;
      }),
    });
  };

  const handleAttachPreviewImage = async (questionId: string, file: File) => {
    if (!parseResult) return;
    const dataUrl = await fileToCompressedDataUrl(file);
    setParseResult({
      ...parseResult,
      questions: parseResult.questions.map((q) =>
        q.id === questionId
          ? { ...q, imageUrl: dataUrl, imageAlt: q.imageAlt || `Figure for Question ${q.externalId}` }
          : q
      ),
    });
  };

  const handleRemovePreviewImage = (questionId: string) => {
    if (!parseResult) return;
    setParseResult({
      ...parseResult,
      questions: parseResult.questions.map((q) =>
        q.id === questionId ? { ...q, imageUrl: undefined } : q
      ),
    });
  };

  const handleCommitImport = async (launchImmediately: boolean) => {
    if (!parseResult || parseResult.questions.length === 0 || isBakingVisuals) return;
    let imported = parseResult.questions;

    const needsCloudBaking =
      isAdmin &&
      imported.some(
        (q) =>
          (!q.imageUrl && Boolean(q.figureRegion || q.promptRegions?.length)) ||
          q.choices.some((c) => !c.imageUrl && Boolean(c.imageRegion))
      );

    if (needsCloudBaking) {
      setIsBakingVisuals(true);
      setBakeProgressText('Preparing crisp Math & figure visuals for Public Question Bank...');
      try {
        imported = await bakePdfVisualsForCloud(imported, (cur, total) => {
          setBakeProgressText(`Baking visual ${cur} of ${total} for shared Public Bank...`);
        });
      } catch {
        // Proceed with local regions if canvas baking fails
      } finally {
        setIsBakingVisuals(false);
        setBakeProgressText('');
      }
    }

    onImportQuestions(imported);
    setImportBanner(
      `Added ${imported.length} question${imported.length === 1 ? '' : 's'} from SAT Educator Suite to your Question Bank.`
    );
    setParseResult(null);
    setPasteText('');
    setUploadedFileName('');
    setExtractedFigureCount(0);

    if (launchImmediately) {
      onStartPractice({
        title: `Imported Bank Drill (${imported.length}Q)`,
        mode: 'grind',
        section: 'Mixed',
        questionCount: imported.length,
        timerMinutes: Math.max(5, Math.round(imported.length * 1.5)),
        questionIds: imported.map((q) => q.id),
        explicitQuestions: imported,
      });
    }
  };

  const handleCreateManualQuestion = (launchNow: boolean) => {
    setManualError('');
    if (!manualStem.trim()) {
      setManualError('Please enter the question prompt stem.');
      return;
    }
    if (manualFormat === 'mcq' && manualChoices.some((c) => !c.trim())) {
      setManualError('Please fill in all four answer choices (A–D), or switch to Math Grid-In (SPR).');
      return;
    }
    if (!manualCorrect.trim()) {
      setManualError('Please specify the correct answer.');
      return;
    }

    const externalId = `USR${Math.random().toString(16).slice(2, 7).toUpperCase()}`;
    const newQ: SATQuestion = {
      id: `q-${externalId}-${Date.now()}`,
      externalId,
      assessment: 'SAT',
      section: manualSection,
      domain: manualDomain,
      skill: manualSkill.trim() || `${manualDomain} Practice`,
      difficulty: manualDifficulty,
      format: manualFormat,
      passage: manualPassage.trim() || undefined,
      imageUrl: manualImageUrl || undefined,
      imageAlt: manualImageUrl ? `Figure for Question ${externalId}` : undefined,
      stem: manualStem.trim(),
      choices:
        manualFormat === 'mcq'
          ? [
              { label: 'A', text: manualChoices[0].trim() },
              { label: 'B', text: manualChoices[1].trim() },
              { label: 'C', text: manualChoices[2].trim() },
              { label: 'D', text: manualChoices[3].trim() },
            ]
          : [],
      correctAnswer: manualFormat === 'mcq' ? manualCorrect.trim().toUpperCase().slice(0, 1) : manualCorrect.trim(),
      rationale: manualRationale.trim() || 'No rationale provided.',
      source: 'imported',
      importedAt: new Date().toISOString(),
    };

    onImportQuestions([newQ]);
    setImportBanner(`Added question ${externalId}${newQ.imageUrl ? ' (with image figure)' : ''} to your Question Bank.`);
    setManualPassage('');
    setManualStem('');
    setManualChoices(['', '', '', '']);
    setManualRationale('');
    setManualImageUrl('');

    if (launchNow) {
      onStartPractice({
        title: `Custom Question (${externalId})`,
        mode: 'grind',
        section: newQ.section,
        questionCount: 1,
        timerMinutes: 5,
        questionIds: [newQ.id],
        explicitQuestions: [newQ],
      });
    }
  };

  const downloadSampleFile = (type: 'txt' | 'csv') => {
    const content = type === 'txt' ? generateSampleSuiteText() : generateSampleCSV();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      type === 'txt' ? 'sat_educator_suite_sample.txt' : 'sat_educator_suite_sample.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (sectionFilter !== 'All' && q.section !== sectionFilter) return false;
      if (domainFilter !== 'All' && q.domain !== domainFilter) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (sourceFilter === 'imported' && q.source !== 'imported') return false;
      if (sourceFilter === 'built-in' && q.source !== 'built-in') return false;
      if (
        sourceFilter === 'with-image' &&
        !q.imageUrl &&
        !q.hasVisualAsset &&
        !q.figureRegion &&
        !(q.promptRegions && q.promptRegions.length > 0)
      ) {
        return false;
      }
      if (qLower) {
        const hay = `${q.externalId} ${q.domain} ${q.skill} ${q.stem} ${q.passage || ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [questions, searchQuery, sectionFilter, domainFilter, difficultyFilter, sourceFilter]);

  const LIBRARY_PAGE_SIZE = 50;
  const totalLibraryPages = Math.max(1, Math.ceil(filteredQuestions.length / LIBRARY_PAGE_SIZE));
  const safeLibraryPage = Math.min(libraryPage, totalLibraryPages - 1);
  const paginatedQuestions = useMemo(
    () =>
      filteredQuestions.slice(
        safeLibraryPage * LIBRARY_PAGE_SIZE,
        (safeLibraryPage + 1) * LIBRARY_PAGE_SIZE
      ),
    [filteredQuestions, safeLibraryPage]
  );

  useEffect(() => {
    if (!onHydrateQuestions) return;
    const missingVisualIds = paginatedQuestions
      .filter((q) => q.hasVisualAsset && q.needsHydration && !q.imageUrl)
      .map((q) => q.id);
    if (missingVisualIds.length > 0) {
      void onHydrateQuestions(missingVisualIds);
    }
  }, [paginatedQuestions, onHydrateQuestions]);

  useEffect(() => {
    setLibraryPage(0);
  }, [searchQuery, sectionFilter, domainFilter, difficultyFilter, sourceFilter]);

  const manualDomainOptions = manualSection === 'Math' ? MATH_DOMAINS : RW_DOMAINS;
  const unsyncedLocalCount = useMemo(() => {
    if (!user || !cloudDocIds) return 0;
    return questions.filter(
      (q) => q.source === 'imported' && !cloudDocIds.has(sanitizeDocId(q.id))
    ).length;
  }, [questions, user, cloudDocIds]);

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 sm:space-y-10">
      {/* Page Heading */}
      <div className="space-y-3 border-b border-[#E5DAC7] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="relative inline-flex shrink-0">
              <img
                src="/assets/pencily/badge-torn-circle.png"
                alt="The Pencily Question Bank badge"
                referrerPolicy="no-referrer"
                className="w-11 h-11 sm:w-14 sm:h-14 object-contain shrink-0 drop-shadow-sm"
              />
              <OwlSantaHat className="w-7 h-5 absolute -top-2 -right-1.5 rotate-12" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight sat-christmas-text">
              SAT Educator Suite Question Bank
            </h1>
            <ChristmasSprigAccent className="w-12 h-6 hidden sm:block shrink-0" />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg whitespace-nowrap">
              <Cloud className="w-3.5 h-3.5" />
              {isLoadingCloudBank && cloudSyncProgress
                ? `Public Bank: syncing ${cloudSyncProgress.loaded.toLocaleString()} / ${cloudSyncProgress.total.toLocaleString()}`
                : isLoadingCloudBank
                  ? 'Public Bank: syncing...'
                  : `Public Bank: ${cloudDocIds?.size ?? 0} live`}
            </span>

            {isAdmin ? (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] rounded-lg whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D97836]" />
                  Admin Mode
                </span>
                {unsyncedLocalCount > 0 && onSyncLocalToCloud && (
                  <button
                    type="button"
                    disabled={isSyncingCloud}
                    onClick={onSyncLocalToCloud}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#142B44] hover:bg-[#1E3E60] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isSyncingCloud ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="w-3.5 h-3.5" />
                    )}
                    Publish {unsyncedLocalCount} Local to Public DB
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => downloadSampleFile('txt')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD4C0] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Sample Suite Export (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => downloadSampleFile('csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD4C0] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Sample CSV
                </button>
              </>
            ) : (
              !user &&
              onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )
            )}
          </div>
        </div>
        {cloudSyncNote && (
          <p className="text-xs font-medium text-[#15803D]">{cloudSyncNote}</p>
        )}
      </div>

      {/* Importer Panel (Admin-Only Write Gate) */}
      {!isAdmin ? (
        <section
          aria-label="Admin Question Bank Access"
          className="relative overflow-hidden rounded-2xl border border-[#D6DFD4] bg-white/95 backdrop-blur-[2px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_10px_28px_-14px_rgba(20,83,45,0.12)]"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#14532D] via-[#991B1B] to-[#D97706]" aria-hidden="true" />
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FFFDF9] border border-[#DFD0B7] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#142B44]" />
            </div>
            <div className="space-y-1 min-w-0">
              <h2 className="text-sm font-bold text-[#142B44]">
                The Pencily SAT Question Bank
              </h2>
              <p className="text-xs text-[#5C5349] leading-relaxed max-w-2xl">
                {user
                  ? `Browse, filter, and practice all SAT questions below. Signed in as ${user.displayName || user.email} — your scores are synced.`
                  : 'Browse, filter, and practice all SAT questions below—sign in with Google to save your personal SAT scores.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Switch Account
              </button>
            )}
            {!user && onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#142B44] hover:bg-[#1E3E60] rounded-lg transition-colors whitespace-nowrap shadow-[0_2px_0_0_#0B1826]"
              >
                <LogIn className="w-3.5 h-3.5 text-[#F5BC38]" />
                Sign In with Google
              </button>
            )}
          </div>
        </section>
      ) : (
      <section aria-label="Import SAT Educator Suite Files" className="pencily-kraft-card rounded-2xl p-6 space-y-5 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap p-1 bg-[#FFFDF9] border border-[#E5DAC7] rounded-xl">
            <button
              type="button"
              onClick={() => setImportMode('file')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                importMode === 'file'
                  ? 'bg-[#142B44] text-white'
                  : 'text-[#5C5349] hover:text-[#142B44]'
              }`}
            >
              Auto-Parse PDF / Screenshots / CSV
            </button>
            <button
              type="button"
              onClick={() => setImportMode('paste')}
              className={`px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                importMode === 'paste'
                  ? 'bg-[#142B44] text-white'
                  : 'text-[#5C5349] hover:text-[#142B44]'
              }`}
            >
              Paste Question Bank Text
            </button>
            <button
              type="button"
              onClick={() => setImportMode('manual')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                importMode === 'manual'
                  ? 'bg-[#142B44] text-white'
                  : 'text-[#5C5349] hover:text-[#142B44]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Question with Image
            </button>
          </div>

          {importMode === 'paste' && (
            <button
              type="button"
              onClick={() => setPasteText(generateSampleSuiteText())}
              className="text-xs font-semibold text-[#142B44] underline decoration-[#F6C03E] decoration-2 underline-offset-4 hover:text-[#2346D9]"
            >
              Load sample Educator Suite export
            </button>
          )}
        </div>

        {importMode === 'file' && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files?.length) {
                void handleFilesSelected(Array.from(e.dataTransfer.files));
              }
            }}
            className={`border-2 border-dashed rounded-xl p-8 text-center bg-[#FFFDF9] transition-colors ${
              isDragOver ? 'border-[#142B44] bg-[#FEF6DF]/50' : 'border-[#D9CCB4]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.txt,.csv,.json,application/pdf,image/png,image/jpeg,image/webp,image/svg+xml,text/plain,text/csv,application/json"
              aria-label="Upload SAT Educator Suite PDF, screenshots, or data files"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void handleFilesSelected(Array.from(e.target.files));
                }
                e.target.value = '';
              }}
            />
            {isParsingFile ? (
              <Loader2 className="w-8 h-8 text-[#142B44] animate-spin mx-auto mb-3" />
            ) : (
              <div className="flex items-center justify-center gap-3 mx-auto mb-3">
                <img
                  src="/assets/pencily/note-lined.png"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="hidden sm:block w-10 h-12 object-contain -rotate-6 opacity-90 pointer-events-none select-none"
                />
                <div className="w-12 h-12 rounded-xl bg-[#FEF6DC] border border-[#E6C775] flex items-center justify-center shadow-xs">
                  <FileUp className="w-6 h-6 text-[#142B44]" />
                </div>
                <img
                  src="/assets/pencily/note-grid.png"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="hidden sm:block w-10 h-12 object-contain rotate-6 opacity-90 pointer-events-none select-none"
                />
              </div>
            )}
            <p className="text-sm font-bold text-[#142B44]">
              {isParsingFile
                ? parseProgressText || `Parsing ${uploadedFileName} locally...`
                : 'Drop SAT Educator Suite PDFs, screenshots (PNG/JPG), CSV, JSON, or TXT—or press Ctrl+V'}
            </p>
            {isParsingFile && parseProgressRatio && parseProgressRatio.total > 0 && (
              <div className="mt-3 max-w-md mx-auto space-y-1">
                <div className="w-full h-2 bg-[#E5DAC7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#142B44] transition-all duration-150"
                    style={{
                      width: `${Math.min(100, Math.round((parseProgressRatio.current / parseProgressRatio.total) * 100))}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] font-mono tabular-nums text-[#5C5349]">
                  {Math.min(100, Math.round((parseProgressRatio.current / parseProgressRatio.total) * 100))}% ({parseProgressRatio.current.toLocaleString()} / {parseProgressRatio.total.toLocaleString()})
                </p>
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-sm font-bold text-white bg-[#142B44] hover:bg-[#0D1E31] disabled:opacity-60 rounded-lg transition-colors"
              >
                {isParsingFile ? 'Parsing Locally…' : 'Choose PDF / Screenshots / Files'}
              </button>
              <span className="text-[11px] font-medium text-[#7A6F62]">
                Supports 2,500+ page PDFs · Scanned PDFs · PNG/JPG/WebP · CSV · JSON · TXT · Clipboard Ctrl+V
              </span>
            </div>
          </div>
        )}

        {importMode === 'paste' && (
          <div className="space-y-4">
            {/* Chatbot Prompt Copier with Difficulty Distribution Gliders */}
            <div className="pencily-card rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#142B44]">
                  Copy Prompt for Chatbots
                </h2>

                <div className="inline-flex items-center p-0.5 bg-[#FAF6EE] border border-[#E5DAC7] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPromptDifficultyMode('custom')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                      promptDifficultyMode === 'custom'
                        ? 'bg-[#142B44] text-white'
                        : 'text-[#5C5349] hover:text-[#142B44]'
                    }`}
                  >
                    Custom Gliders
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptDifficultyMode('random')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                      promptDifficultyMode === 'random'
                        ? 'bg-[#142B44] text-white'
                        : 'text-[#5C5349] hover:text-[#142B44]'
                    }`}
                  >
                    Random Mix
                  </button>
                </div>
              </div>

              {promptDifficultyMode === 'custom' && (
                <div className="space-y-2.5 pt-1">
                  {/* Stacked visual difficulty distribution bar */}
                  <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#E5DAC7]">
                    {promptDifficultySplit.easy > 0 && (
                      <div
                        className="h-full bg-[#15803D] transition-all duration-150"
                        style={{ width: `${promptDifficultySplit.easy}%` }}
                      />
                    )}
                    {promptDifficultySplit.medium > 0 && (
                      <div
                        className="h-full bg-[#D97706] transition-all duration-150"
                        style={{ width: `${promptDifficultySplit.medium}%` }}
                      />
                    )}
                    {promptDifficultySplit.hard > 0 && (
                      <div
                        className="h-full bg-[#B91C1C] transition-all duration-150"
                        style={{ width: `${promptDifficultySplit.hard}%` }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="glider-easy" className="font-semibold text-[#15803D]">
                          Easy
                        </label>
                        <span className="font-mono font-bold text-[#142B44] tabular-nums">
                          {promptDifficultySplit.easy} Qs ({promptDifficultySplit.easy}%)
                        </span>
                      </div>
                      <input
                        id="glider-easy"
                        type="range"
                        min={0}
                        max={100}
                        value={promptDifficultySplit.easy}
                        onChange={(e) =>
                          setPromptDifficultySplit((prev) =>
                            rebalanceDifficultySplit('easy', Number(e.target.value), prev)
                          )
                        }
                        className="w-full accent-[#15803D] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="glider-medium" className="font-semibold text-[#B45309]">
                          Medium
                        </label>
                        <span className="font-mono font-bold text-[#142B44] tabular-nums">
                          {promptDifficultySplit.medium} Qs ({promptDifficultySplit.medium}%)
                        </span>
                      </div>
                      <input
                        id="glider-medium"
                        type="range"
                        min={0}
                        max={100}
                        value={promptDifficultySplit.medium}
                        onChange={(e) =>
                          setPromptDifficultySplit((prev) =>
                            rebalanceDifficultySplit('medium', Number(e.target.value), prev)
                          )
                        }
                        className="w-full accent-[#D97706] cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="glider-hard" className="font-semibold text-[#B91C1C]">
                          Hard
                        </label>
                        <span className="font-mono font-bold text-[#142B44] tabular-nums">
                          {promptDifficultySplit.hard} Qs ({promptDifficultySplit.hard}%)
                        </span>
                      </div>
                      <input
                        id="glider-hard"
                        type="range"
                        min={0}
                        max={100}
                        value={promptDifficultySplit.hard}
                        onChange={(e) =>
                          setPromptDifficultySplit((prev) =>
                            rebalanceDifficultySplit('hard', Number(e.target.value), prev)
                          )
                        }
                        className="w-full accent-[#B91C1C] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[#F0E7D8]">
                <div className="flex flex-wrap items-center gap-2">
                  {promptDifficultyMode === 'custom' && (
                    <button
                      type="button"
                      onClick={() => setPromptDifficultySplit(createRandomDifficultySplit())}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#142B44] bg-[#FAF6EE] border border-[#DFD4C0] hover:border-[#142B44] rounded-lg transition-colors"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Randomize Split
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setShowPromptPreview((curr) =>
                        curr ? null : 'Math'
                      )
                    }
                    className="text-xs font-medium text-[#5C5349] hover:text-[#142B44] underline underline-offset-2"
                  >
                    {showPromptPreview ? 'Hide prompt preview' : 'Preview prompt text'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyChatbotPrompt('Math')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
                      copiedPromptSection === 'Math'
                        ? 'bg-[#15803D] border-[#15803D] text-white'
                        : 'bg-[#F6C03E] border-[#E0A924] text-[#142B44] hover:bg-[#E7B12F]'
                    }`}
                  >
                    {copiedPromptSection === 'Math' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedPromptSection === 'Math'
                      ? `Copied (${nextMathIdRange.startId}–${nextMathIdRange.endId})!`
                      : `Copy 100 Math (${nextMathIdRange.startId}–${nextMathIdRange.endId})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyChatbotPrompt('Reading and Writing')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
                      copiedPromptSection === 'Reading and Writing'
                        ? 'bg-[#15803D] border-[#15803D] text-white'
                        : 'bg-[#142B44] border-[#142B44] text-white hover:bg-[#0D1E31]'
                    }`}
                  >
                    {copiedPromptSection === 'Reading and Writing' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedPromptSection === 'Reading and Writing'
                      ? `Copied (${nextRwIdRange.startId}–${nextRwIdRange.endId})!`
                      : `Copy 100 RW (${nextRwIdRange.startId}–${nextRwIdRange.endId})`}
                  </button>
                </div>
              </div>

              {showPromptPreview && (
                <div className="pt-2 space-y-2 border-t border-[#F0E7D8]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowPromptPreview('Math')}
                        className={`px-2 py-0.5 rounded font-semibold ${
                          showPromptPreview === 'Math'
                            ? 'bg-[#142B44] text-white'
                            : 'text-[#5C5349] hover:text-[#142B44]'
                        }`}
                      >
                        Math ({nextMathIdRange.startId}–{nextMathIdRange.endId})
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPromptPreview('Reading and Writing')}
                        className={`px-2 py-0.5 rounded font-semibold ${
                          showPromptPreview === 'Reading and Writing'
                            ? 'bg-[#142B44] text-white'
                            : 'text-[#5C5349] hover:text-[#142B44]'
                        }`}
                      >
                        RW ({nextRwIdRange.startId}–{nextRwIdRange.endId})
                      </button>
                    </div>
                  </div>
                  <textarea
                    readOnly
                    rows={6}
                    aria-label="Generated chatbot prompt preview"
                    value={buildChatbotQuestionPrompt(
                      showPromptPreview,
                      promptDifficultyMode,
                      promptDifficultySplit,
                      100,
                      showPromptPreview === 'Math'
                        ? nextMathIdRange.startNumber
                        : nextRwIdRange.startNumber
                    )}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 text-xs font-mono bg-[#FAF6EE] border border-[#DFD4C0] rounded-lg text-[#142B44]"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="paste-suite-textarea" className="block text-xs font-semibold text-[#5C5349]">
                Paste copied SAT Educator Suite Question Bank text, chatbot output, CSV, or JSON
              </label>
              <textarea
                id="paste-suite-textarea"
                rows={7}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Question ID 9a4c2e11\nAssessment: SAT\nTest: Reading and Writing\nDomain: Craft and Structure\nSkill: Words in Context\nDifficulty: Medium\n...`}
                className="w-full p-3.5 text-sm font-mono bg-[#FFFDF9] border border-[#DFD4C0] rounded-lg focus:outline-none focus:border-[#142B44]"
              />
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={handleParsePasted}
                  className="px-4 py-2 text-sm font-bold text-white bg-[#142B44] hover:bg-[#0D1E31] disabled:opacity-50 rounded-lg transition-colors"
                >
                  Parse Pasted Text
                </button>
              </div>
            </div>
          </div>
        )}

        {importMode === 'manual' && (
          <div className="bg-[#FFFDF9] border border-[#E5DAC7] rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="manual-section" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Section
                </label>
                <select
                  id="manual-section"
                  value={manualSection}
                  onChange={(e) => {
                    const next = e.target.value as SATSection;
                    setManualSection(next);
                    setManualDomain(next === 'Math' ? MATH_DOMAINS[0] : RW_DOMAINS[0]);
                  }}
                  className="w-full px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                >
                  <option value="Math">Math</option>
                  <option value="Reading and Writing">Reading and Writing</option>
                </select>
              </div>
              <div>
                <label htmlFor="manual-domain" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Domain
                </label>
                <select
                  id="manual-domain"
                  value={manualDomain}
                  onChange={(e) => setManualDomain(e.target.value as SATDomain)}
                  className="w-full px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                >
                  {manualDomainOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="manual-difficulty" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Difficulty
                </label>
                <select
                  id="manual-difficulty"
                  value={manualDifficulty}
                  onChange={(e) => setManualDifficulty(e.target.value as SATDifficulty)}
                  className="w-full px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label htmlFor="manual-format" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Format
                </label>
                <select
                  id="manual-format"
                  value={manualFormat}
                  onChange={(e) => {
                    const f = e.target.value as 'mcq' | 'spr';
                    setManualFormat(f);
                    setManualCorrect(f === 'mcq' ? 'A' : '');
                  }}
                  className="w-full px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                >
                  <option value="mcq">Multiple Choice (A–D)</option>
                  <option value="spr">Math Grid-In (SPR)</option>
                </select>
              </div>
            </div>

            {/* Image Upload / Clipboard Paste Zone */}
            <div className="border border-dashed border-[#CBD5E1] rounded-lg p-4 bg-[#F7F8FB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <input
                ref={manualImageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                aria-label="Upload diagram or chart image"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = await fileToCompressedDataUrl(file);
                    setManualImageUrl(url);
                  }
                  e.target.value = '';
                }}
              />
              {manualImageUrl ? (
                <div className="flex items-center gap-4">
                  <img
                    src={manualImageUrl}
                    alt="Attached question diagram preview"
                    referrerPolicy="no-referrer"
                    className="h-20 w-32 object-contain bg-white border border-[#DDE2EC] rounded p-1"
                  />
                  <div className="text-xs text-[#525B6B] space-y-1">
                    <div className="font-semibold text-[#15803D]">Figure attached</div>
                    <button
                      type="button"
                      onClick={() => setManualImageUrl('')}
                      className="text-[#B91C1C] hover:underline font-medium"
                    >
                      Remove image
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#525B6B]">
                  <span className="font-semibold text-[#1A1D24]">Question Figure / Graph / Diagram:</span>{' '}
                  Upload an image file or press <kbd className="px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded font-mono text-[11px]">Ctrl+V</kbd> to paste a screenshot directly from College Board.
                </div>
              )}
              <button
                type="button"
                onClick={() => manualImageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1A1D24] bg-white border border-[#CBD5E1] hover:border-[#2346D9] rounded-lg shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {manualImageUrl ? 'Replace Image' : 'Upload Image'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="manual-passage" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Passage / Given Context (Optional)
                </label>
                <textarea
                  id="manual-passage"
                  rows={3}
                  value={manualPassage}
                  onChange={(e) => setManualPassage(e.target.value)}
                  placeholder="Optional reading passage or given equations..."
                  className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="manual-stem" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Question Stem
                </label>
                <textarea
                  id="manual-stem"
                  rows={3}
                  value={manualStem}
                  onChange={(e) => setManualStem(e.target.value)}
                  placeholder="What is the area of the shaded region shown in the figure?"
                  className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            {manualFormat === 'mcq' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['A', 'B', 'C', 'D'] as const).map((lbl, idx) => (
                  <div key={lbl} className="flex items-center gap-2">
                    <span className="w-6 text-xs font-mono font-bold text-[#525B6B]">{lbl}.</span>
                    <input
                      type="text"
                      aria-label={`Choice ${lbl}`}
                      value={manualChoices[idx]}
                      onChange={(e) => {
                        const next = [...manualChoices] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setManualChoices(next);
                      }}
                      placeholder={`Choice ${lbl}`}
                      className="flex-1 px-2.5 py-1.5 text-sm border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="manual-skill" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Skill
                </label>
                <input
                  id="manual-skill"
                  type="text"
                  value={manualSkill}
                  onChange={(e) => setManualSkill(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="manual-correct" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Correct Answer ({manualFormat === 'mcq' ? 'A–D' : 'number/fraction'})
                </label>
                <input
                  id="manual-correct"
                  type="text"
                  value={manualCorrect}
                  onChange={(e) => setManualCorrect(e.target.value)}
                  placeholder={manualFormat === 'mcq' ? 'B' : '3/4, 0.75'}
                  className="w-full px-2.5 py-1.5 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="manual-rationale" className="block text-xs font-semibold text-[#525B6B] mb-1">
                  Official Rationale
                </label>
                <input
                  id="manual-rationale"
                  type="text"
                  value={manualRationale}
                  onChange={(e) => setManualRationale(e.target.value)}
                  placeholder="Explain why the answer is correct..."
                  className="w-full px-2.5 py-1.5 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            {manualError && (
              <div role="alert" className="text-xs font-medium text-[#B91C1C]">
                {manualError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleCreateManualQuestion(false)}
                className="px-4 py-2 text-sm font-semibold text-[#1A1D24] border border-[#CBD5E1] hover:border-[#2346D9] rounded-lg"
              >
                Save to Question Bank
              </button>
              <button
                type="button"
                onClick={() => handleCreateManualQuestion(true)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#142B44] hover:bg-[#1E3E60] rounded-lg"
              >
                Save &amp; Practice Now
              </button>
            </div>
          </div>
        )}

        {/* Import confirmation banner */}
        {importBanner && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D] font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importBanner}</span>
          </div>
        )}

        {/* Live Parse Result Preview / Error */}
        {parseResult && (
          <div className="bg-white border border-[#E5DAC7] rounded-xl p-5 space-y-4">
            {parseResult.error ? (
              <div role="alert" className="flex items-start gap-2.5 text-sm text-[#B91C1C]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Parse Error</div>
                  <p className="text-xs mt-0.5 text-[#7F1D1D]">{parseResult.error}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E9F2] pb-3">
                  <div>
                    <div className="text-sm font-bold text-[#142B44]">
                      Parsed {parseResult.questions.length} Question
                      {parseResult.questions.length === 1 ? '' : 's'} Ready to Import
                    </div>
                    <div className="text-xs text-[#5C5349]">
                      Format detected: {parseResult.formatDetected}
                      {uploadedFileName ? ` · ${uploadedFileName}` : ''}
                      {extractedFigureCount > 0 ? ` · ${extractedFigureCount.toLocaleString()} figures & math regions mapped` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBakingVisuals}
                      onClick={() => void handleCommitImport(false)}
                      className="px-4 py-2 text-sm font-semibold text-[#142B44] border border-[#CBD5E1] hover:border-[#2346D9] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {isBakingVisuals ? 'Preparing Visuals…' : 'Add to Question Bank'}
                    </button>
                    <button
                      type="button"
                      disabled={isBakingVisuals}
                      onClick={() => void handleCommitImport(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#142B44] hover:bg-[#1E3E60] disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {isBakingVisuals ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {isBakingVisuals ? 'Baking…' : 'Import & Practice Now'}
                    </button>
                  </div>
                </div>

                {isBakingVisuals && bakeProgressText && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] rounded-lg px-3 py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{bakeProgressText}</span>
                  </div>
                )}

                {parseResult.warnings.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] space-y-1">
                    {parseResult.warnings.slice(0, 6).map((w, i) => (
                      <div key={i} className={i === 0 && w.includes('Questions Only') ? 'font-bold text-[#991B1B]' : ''}>
                        Note: {w}
                      </div>
                    ))}
                    {parseResult.warnings.length > 6 && (
                      <div className="font-semibold">
                        + {parseResult.warnings.length - 6} additional parser notes
                      </div>
                    )}
                  </div>
                )}

                {parseResult.questions.length > 50 && (
                  <div className="text-xs font-medium text-[#5C5349]">
                    Showing first 50 of {parseResult.questions.length.toLocaleString()} parsed questions in preview (all {parseResult.questions.length.toLocaleString()} will be imported).
                  </div>
                )}

                <div className="divide-y divide-[#E5E9F2] max-h-96 overflow-y-auto">
                  {parseResult.questions.slice(0, 50).map((q) => {
                    const previewRegion = q.figureRegion || q.promptRegions?.[0];
                    const isVisualCard = parseResult.formatDetected === 'visual-cards';
                    const hasDefaultedKeyWarning = parseResult.warnings.some((w) =>
                      w.includes(`Question ${q.externalId} had no`)
                    );
                    return (
                      <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1.5 flex-1">
                          <div className="text-xs text-[#5C5349] font-mono flex flex-wrap items-center gap-x-1.5 gap-y-1">
                            <span>
                              ID {q.externalId} · {q.section} · {q.domain} · {q.skill} · {q.difficulty} ·{' '}
                              {q.format === 'mcq' ? `${q.choices.length} choices` : 'Math Grid-In (SPR)'} ·
                            </span>
                            {!isVisualCard && (
                              <span className="inline-flex items-center gap-1">
                                Answer:
                                {hasDefaultedKeyWarning ? (
                                  <input
                                    type="text"
                                    aria-label={`Edit answer key for ${q.externalId}`}
                                    value={q.correctAnswer}
                                    onChange={(e) =>
                                      handleUpdatePreviewQuestion(q.id, {
                                        correctAnswer: e.target.value,
                                      })
                                    }
                                    className="w-24 px-1.5 py-0.5 text-xs font-mono font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FCA5A5] rounded"
                                  />
                                ) : (
                                  <strong className="text-[#15803D]">{q.correctAnswer || '—'}</strong>
                                )}
                              </span>
                            )}
                            {(q.figureRegion || q.promptRegions?.length || q.choices.some((c) => c.imageRegion)) && (
                              <span className="text-[#142B44] font-sans font-semibold">
                                [Auto-mapped visuals]
                              </span>
                            )}
                          </div>
                          {hasDefaultedKeyWarning && q.answerRegion && (
                            <div className="inline-flex items-center gap-2 p-1.5 bg-[#FFFBEB] border border-[#FDE68A] rounded">
                              <span className="text-[11px] font-medium text-[#92400E]">PDF Answer Line:</span>
                              <PdfCropImage
                                region={q.answerRegion}
                                scale={1.4}
                                alt={`Answer crop for ${q.externalId}`}
                                className="h-7 object-contain rounded"
                              />
                            </div>
                          )}
                          <p className="text-sm text-[#142B44] line-clamp-2">{q.stem}</p>
                          {!isVisualCard && (
                            <p className="text-xs text-[#5C5349] line-clamp-1">
                              Rationale: {q.rationale}
                            </p>
                          )}

                          {isVisualCard && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <select
                                aria-label={`Section for ${q.externalId}`}
                                value={q.section}
                                onChange={(e) =>
                                  handleUpdatePreviewQuestion(q.id, {
                                    section: e.target.value as SATSection,
                                  })
                                }
                                className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white"
                              >
                                <option value="Math">Math</option>
                                <option value="Reading and Writing">Reading and Writing</option>
                              </select>
                              <select
                                aria-label={`Format for ${q.externalId}`}
                                value={q.format}
                                onChange={(e) =>
                                  handleUpdatePreviewQuestion(q.id, {
                                    format: e.target.value as 'mcq' | 'spr',
                                  })
                                }
                                className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white"
                              >
                                <option value="mcq">MCQ (A–D)</option>
                                <option value="spr">Grid-In (SPR)</option>
                              </select>
                              {q.format === 'mcq' ? (
                                <select
                                  aria-label={`Correct answer for ${q.externalId}`}
                                  value={q.correctAnswer || 'A'}
                                  onChange={(e) =>
                                    handleUpdatePreviewQuestion(q.id, {
                                      correctAnswer: e.target.value,
                                    })
                                  }
                                  className="px-2 py-1 text-xs font-mono font-bold text-[#15803D] border border-[#CBD5E1] rounded bg-white"
                                >
                                  <option value="A">Key: A</option>
                                  <option value="B">Key: B</option>
                                  <option value="C">Key: C</option>
                                  <option value="D">Key: D</option>
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  aria-label={`Correct numeric answer for ${q.externalId}`}
                                  value={q.correctAnswer}
                                  onChange={(e) =>
                                    handleUpdatePreviewQuestion(q.id, {
                                      correctAnswer: e.target.value,
                                    })
                                  }
                                  placeholder="Key (e.g. 42)"
                                  className="w-24 px-2 py-1 text-xs font-mono border border-[#CBD5E1] rounded bg-white"
                                />
                              )}
                              <select
                                aria-label={`Difficulty for ${q.externalId}`}
                                value={q.difficulty}
                                onChange={(e) =>
                                  handleUpdatePreviewQuestion(q.id, {
                                    difficulty: e.target.value as SATDifficulty,
                                  })
                                }
                                className="px-2 py-1 text-xs border border-[#CBD5E1] rounded bg-white"
                              >
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                              </select>
                            </div>
                          )}
                        </div>

                        {/* Attach / Preview Figure per parsed question */}
                        <div className="shrink-0 flex items-center gap-2">
                          {q.imageUrl ? (
                            <div className="flex items-center gap-2">
                              <img
                                src={q.imageUrl}
                                alt={`Preview figure for ${q.externalId}`}
                                referrerPolicy="no-referrer"
                                className="h-14 w-20 object-contain border border-[#E5DAC7] rounded bg-[#F7F8FB] p-0.5"
                              />
                              {!isVisualCard && (
                                <button
                                  type="button"
                                  aria-label={`Remove figure from ${q.externalId}`}
                                  onClick={() => handleRemovePreviewImage(q.id)}
                                  className="text-xs text-[#B91C1C] hover:underline"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ) : previewRegion ? (
                            <div className="h-14 w-20 border border-[#E5DAC7] rounded bg-white p-0.5 overflow-hidden flex items-center justify-center">
                              <PdfCropImage
                                region={previewRegion}
                                scale={1.1}
                                alt={`Mapped visual for ${q.externalId}`}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          ) : (
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#142B44] border border-[#CBD5E1] hover:border-[#2346D9] rounded-md cursor-pointer whitespace-nowrap">
                              <ImagePlus className="w-3.5 h-3.5" />
                              Attach Image
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleAttachPreviewImage(q.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </section>
      )}

      {/* Question Bank Library Table */}
      <section aria-label="Saved Question Bank Library" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search question bank"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, skill, or prompt..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2346D9]"
              />
            </div>

            <select
              aria-label="Filter by section"
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as SATSection | 'All')}
              className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            >
              <option value="All">All Sections</option>
              <option value="Reading and Writing">Reading and Writing</option>
              <option value="Math">Math</option>
            </select>

            <select
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as SATDomain | 'All')}
              className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            >
              <option value="All">All Domains</option>
              {ALL_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as SATDifficulty | 'All')}
              className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(
                  e.target.value as 'All' | 'imported' | 'built-in' | 'with-image'
                )
              }
              className="px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            >
              <option value="All">All Questions</option>
              <option value="with-image">With Figure / Image</option>
              <option value="imported">Imported Only</option>
              <option value="built-in">Built-In Only</option>
            </select>
          </div>

          <button
            type="button"
            disabled={filteredQuestions.length === 0}
            onClick={() =>
              onStartPractice({
                title: `Filtered Bank Drill (${Math.min(10, filteredQuestions.length)}Q)`,
                mode: 'grind',
                section: sectionFilter === 'All' ? 'Mixed' : sectionFilter,
                questionCount: Math.min(10, filteredQuestions.length),
                timerMinutes: Math.max(5, Math.round(Math.min(10, filteredQuestions.length) * 1.5)),
                questionIds: filteredQuestions.slice(0, 10).map((q) => q.id),
                explicitQuestions: filteredQuestions.slice(0, 10),
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] disabled:bg-[#94A3B8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            Practice Filtered ({filteredQuestions.length})
          </button>
        </div>

        {/* Admin Bulk Cleanup Bar (Clear Imported Math / Deduplicate / Delete Filtered) */}
        {isAdmin && onBulkDeleteQuestions && (importedMathIds.length > 0 || duplicateImportedIds.length > 0 || filteredQuestions.some((q) => q.source === 'imported')) && (
          <div className="bg-[#FFF9F0] border border-[#E6C79C] rounded-xl px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs text-[#142B44]">
                <span className="font-bold">Admin Bulk Cleanup:</span>{' '}
                <span className="text-[#5C5349]">
                  Wipe accidental duplicate imports in one click (Reading &amp; Writing and built-in questions stay safe when clearing Math).
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {duplicateImportedIds.length > 0 && (
                  <button
                    type="button"
                    disabled={isDeletingBulk || isSyncingCloud}
                    onClick={() =>
                      setPendingBulkCleanup({
                        ids: duplicateImportedIds,
                        label: 'duplicate imported questions',
                        detail: `Removes ${duplicateImportedIds.length} extra duplicate copies while keeping the best copy of every Question ID.`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B]/40 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Duplicates ({duplicateImportedIds.length})
                  </button>
                )}

                {importedMathIds.length > 0 && (
                  <button
                    type="button"
                    disabled={isDeletingBulk || isSyncingCloud}
                    onClick={() =>
                      setPendingBulkCleanup({
                        ids: importedMathIds,
                        label: 'imported Math questions',
                        detail: `Deletes all ${importedMathIds.length} imported Math questions from both Firestore and local storage so you can re-import your Math PDF cleanly. Your Reading & Writing questions will not be touched.`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] hover:bg-[#FECACA] border border-[#EF4444]/40 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All Imported Math ({importedMathIds.length})
                  </button>
                )}

                {(searchQuery.trim() ||
                  sectionFilter !== 'All' ||
                  domainFilter !== 'All' ||
                  difficultyFilter !== 'All' ||
                  sourceFilter !== 'All') &&
                  (() => {
                    const filteredImported = filteredQuestions
                      .filter((q) => q.source === 'imported')
                      .map((q) => q.id);
                    if (filteredImported.length === 0) return null;
                    return (
                      <button
                        type="button"
                        disabled={isDeletingBulk || isSyncingCloud}
                        onClick={() =>
                          setPendingBulkCleanup({
                            ids: filteredImported,
                            label: 'filtered imported questions',
                            detail: `Deletes the ${filteredImported.length} imported questions currently matching your active filters.`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#142B44] bg-white hover:bg-[#FEF2F2] hover:text-[#991B1B] border border-[#CBD5E1] rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Filtered ({filteredImported.length})
                      </button>
                    );
                  })()}
              </div>
            </div>

            {pendingBulkCleanup && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-[#E6C79C]/80 bg-[#FEF2F2] -mx-4 -mb-3 px-4 py-3 rounded-b-xl">
                <div className="flex items-start gap-2 text-xs text-[#7F1D1D]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                  <div>
                    <p className="font-bold">
                      Confirm deleting {pendingBulkCleanup.ids.length} {pendingBulkCleanup.label}?
                    </p>
                    <p className="text-[#991B1B] mt-0.5">{pendingBulkCleanup.detail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isDeletingBulk}
                    onClick={() => setPendingBulkCleanup(null)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#142B44] bg-white border border-[#CBD5E1] hover:border-[#142B44] rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isDeletingBulk}
                    onClick={async () => {
                      const target = pendingBulkCleanup;
                      setIsDeletingBulk(true);
                      try {
                        await onBulkDeleteQuestions(target.ids, target.label);
                        setPendingBulkCleanup(null);
                      } finally {
                        setIsDeletingBulk(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg disabled:opacity-60"
                  >
                    {isDeletingBulk ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        Yes, Delete {pendingBulkCleanup.ids.length}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {filteredQuestions.length === 0 ? (
          <div className="border border-[#E5DAC7] rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#142B44]">No matching questions found</p>
            <p className="text-xs text-[#5C5349]">
              Clear your search filters or upload an SAT Educator Suite Question Bank file above.
            </p>
          </div>
        ) : (
          <div className="border border-[#E5DAC7] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DAC7] bg-[#F4EDE0] text-xs font-semibold text-[#5C5349]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Section · Domain</th>
                  <th className="py-3 px-4">Question &amp; Figure</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4">Key</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9F2] text-sm">
                {paginatedQuestions.map((q) => (
                  <tr key={q.id} className="hover:bg-[#F4EDE0]/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-[#5C5349] whitespace-nowrap">
                      {q.externalId}
                      {q.source === 'imported' && (
                        <span className="block text-[11px] text-[#142B44] font-sans font-medium">
                          Imported
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#142B44]">{q.domain}</div>
                      <div className="text-xs text-[#5C5349]">
                        {q.section} · {q.skill}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <div className="flex items-center gap-3">
                        {q.imageUrl ? (
                          <img
                            src={q.imageUrl}
                            alt={q.imageAlt || `Figure for ${q.externalId}`}
                            referrerPolicy="no-referrer"
                            className="w-12 h-10 object-contain rounded border border-[#E5DAC7] bg-white p-0.5 shrink-0"
                          />
                        ) : (q.figureRegion || q.promptRegions?.[0]) ? (
                          <PdfRegionStack
                            regions={[q.figureRegion || q.promptRegions![0]]}
                            altPrefix={q.imageAlt || `Visual for ${q.externalId}`}
                            scale={0.9}
                            wrapperClassName="w-12 h-10 rounded border border-[#E5DAC7] bg-white p-0.5 shrink-0 overflow-hidden flex items-center justify-center"
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="text-sm text-[#142B44] line-clamp-2">{q.stem}</p>
                          {(q.imageUrl ||
                            q.hasVisualAsset ||
                            q.figureRegion ||
                            (q.promptRegions && q.promptRegions.length > 0)) && (
                            <span className="text-[11px] font-medium text-[#142B44]">
                              {q.figureRegion || q.imageUrl || q.hasVisualAsset
                                ? 'Includes Figure'
                                : 'Includes Visual Math'}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#5C5349] whitespace-nowrap">
                      {q.difficulty}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#15803D] whitespace-nowrap">
                      {q.correctAnswer}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectorStatus('');
                            setInspectedQuestionId(q.id);
                          }}
                          className="text-xs font-semibold text-[#142B44] hover:underline"
                        >
                          Inspect
                        </button>
                        {isAdmin && q.source === 'imported' && (
                          <button
                            type="button"
                            aria-label={`Delete question ${q.externalId}`}
                            onClick={() => onDeleteQuestion(q.id)}
                            className="p-1 text-[#64748B] hover:text-[#B91C1C] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalLibraryPages > 1 && (
              <div className="px-4 py-3 border-t border-[#E5DAC7] bg-[#FAF6EE] flex items-center justify-between gap-4 text-xs text-[#5C5349]">
                <span className="tabular-nums">
                  Showing {(safeLibraryPage * LIBRARY_PAGE_SIZE + 1).toLocaleString()}–
                  {Math.min(
                    (safeLibraryPage + 1) * LIBRARY_PAGE_SIZE,
                    filteredQuestions.length
                  ).toLocaleString()}{' '}
                  of {filteredQuestions.length.toLocaleString()} questions
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeLibraryPage === 0}
                    onClick={() => setLibraryPage((p) => Math.max(0, p - 1))}
                    className="px-3 py-1.5 font-semibold text-[#142B44] bg-white border border-[#E5DAC7] hover:border-[#142B44] disabled:opacity-40 rounded-md transition-colors"
                  >
                    Previous
                  </button>
                  <span className="font-mono tabular-nums px-1">
                    {safeLibraryPage + 1} / {totalLibraryPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeLibraryPage >= totalLibraryPages - 1}
                    onClick={() => setLibraryPage((p) => Math.min(totalLibraryPages - 1, p + 1))}
                    className="px-3 py-1.5 font-semibold text-[#142B44] bg-white border border-[#E5DAC7] hover:border-[#142B44] disabled:opacity-40 rounded-md transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Question Detail & Image Editor Modal */}
      {inspectedQuestion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-modal-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E5DAC7] rounded-xl shadow-2xl max-w-2xl w-full max-h-[86vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5DAC7] flex items-center justify-between">
              <div>
                <h2 id="inspect-modal-title" className="text-base font-bold text-[#142B44]">
                  Question {inspectedQuestion.externalId}
                </h2>
                <p className="text-xs text-[#5C5349]">
                  {inspectedQuestion.section} · {inspectedQuestion.domain} · {inspectedQuestion.skill} · {inspectedQuestion.difficulty}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onOpenAssistantForQuestion && (
                  <button
                    type="button"
                    onClick={() => onOpenAssistantForQuestion(inspectedQuestion)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] hover:border-[#142B44] rounded-lg transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Hỏi AI Pencily / Sửa câu hỏi
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close question inspector"
                  onClick={() => setInspectedQuestionId(null)}
                  className="p-1.5 text-[#5C5349] hover:text-[#142B44]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {/* Image Display / Admin Image Management Block */}
              {(isAdmin || inspectedQuestion.imageUrl || inspectedQuestion.figureRegion) && (
                <div className="border border-[#E5DAC7] rounded-lg p-4 bg-[#F4EDE0] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#142B44]">
                      {isAdmin
                        ? 'Question Figure / Diagram (Upload or press Ctrl+V to paste)'
                        : 'Question Figure / Diagram'}
                    </span>
                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <input
                          ref={inspectorImageInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          aria-label="Attach figure image to question"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const dataUrl = await fileToCompressedDataUrl(file);
                              onUpdateQuestion({
                                ...inspectedQuestion,
                                imageUrl: dataUrl,
                                imageAlt:
                                  inspectedQuestion.imageAlt ||
                                  `Figure for Question ${inspectedQuestion.externalId}`,
                              });
                              setInspectorStatus('Image attached and published.');
                            }
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => inspectorImageInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#142B44] bg-white border border-[#CBD5E1] hover:border-[#2346D9] rounded-md"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          {inspectedQuestion.imageUrl ? 'Replace Image' : 'Attach Image'}
                        </button>
                        {inspectedQuestion.imageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateQuestion({ ...inspectedQuestion, imageUrl: undefined });
                              setInspectorStatus('Image removed.');
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-[#B91C1C] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-md"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {inspectedQuestion.imageUrl ? (
                    <img
                      src={inspectedQuestion.imageUrl}
                      alt={
                        inspectedQuestion.imageAlt ||
                        `Figure for Question ${inspectedQuestion.externalId}`
                      }
                      referrerPolicy="no-referrer"
                      className="w-full max-h-64 object-contain bg-white border border-[#E5E9F2] rounded p-2"
                    />
                  ) : inspectedQuestion.figureRegion ? (
                    <div className="bg-white border border-[#E5E9F2] rounded p-2">
                      <PdfCropImage
                        region={inspectedQuestion.figureRegion}
                        scale={2.2}
                        alt={
                          inspectedQuestion.imageAlt ||
                          `Mapped figure for Question ${inspectedQuestion.externalId}`
                        }
                        className="w-full max-h-72 object-contain"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B]">
                      No figure attached yet. Upload a PNG/JPG/SVG or press Ctrl+V with a copied diagram screenshot.
                    </p>
                  )}

                  {inspectorStatus && (
                    <div role="status" className="text-xs font-medium text-[#15803D]">
                      {inspectorStatus}
                    </div>
                  )}
                </div>
              )}

              {inspectedQuestion.passage && (
                <div className="p-4 bg-[#F4EDE0] border border-[#E5E9F2] rounded-lg font-serif text-sm leading-relaxed whitespace-pre-line text-[#142B44]">
                  {inspectedQuestion.passage}
                </div>
              )}

              {inspectedQuestion.promptRegions && inspectedQuestion.promptRegions.length > 0 ? (
                <PdfRegionStack
                  regions={inspectedQuestion.promptRegions}
                  altPrefix={`Question ${inspectedQuestion.externalId} prompt`}
                  scale={2.2}
                  wrapperClassName="bg-white border border-[#E5E9F2] rounded-lg p-3"
                  className="w-full object-contain rounded"
                  fallback={
                    inspectedQuestion.stem?.trim() ? (
                      <p className="text-sm font-medium text-[#142B44]">{inspectedQuestion.stem}</p>
                    ) : null
                  }
                />
              ) : (
                <p className="text-sm font-medium text-[#142B44]">{inspectedQuestion.stem}</p>
              )}

              {inspectedQuestion.needsHydration &&
              inspectedQuestion.format === 'mcq' &&
              inspectedQuestion.choices.length === 0 ? (
                <div className="p-4 rounded-lg border border-[#E5DAC7] bg-[#FAF6EE] text-xs text-[#5C5349] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#142B44]" />
                  <span>Loading answer choices &amp; visual figures...</span>
                </div>
              ) : inspectedQuestion.choices.length > 0 && (
                <ul className="space-y-2 text-sm">
                  {inspectedQuestion.choices.map((c) => {
                    const isKey = inspectedQuestion.correctAnswer.toUpperCase() === c.label;
                    return (
                      <li
                        key={c.label}
                        className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                          isKey
                            ? 'border-[#15803D] bg-[#F0FDF4] font-medium'
                            : 'border-[#E5E9F2]'
                        }`}
                      >
                        <span className="font-mono font-bold shrink-0">{c.label}.</span>
                        <div className="min-w-0 flex-1">
                          {c.imageUrl ? (
                            <img
                              src={c.imageUrl}
                              alt={`Choice ${c.label}`}
                              referrerPolicy="no-referrer"
                              className="max-h-24 object-contain"
                            />
                          ) : c.imageRegion ? (
                            <PdfCropImage
                              region={c.imageRegion}
                              scale={2.2}
                              alt={`Choice ${c.label}`}
                              className="max-h-24 object-contain"
                            />
                          ) : (
                            <span>{c.text}</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="pt-3 border-t border-[#E5E9F2] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#15803D]">
                    Correct Answer: {inspectedQuestion.correctAnswer || 'Unset'}
                  </div>
                  {isAdmin && inspectedQuestion.source === 'imported' && (
                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="inspector-answer-key" className="text-[#5C5349] font-medium">
                        Edit Key:
                      </label>
                      <input
                        id="inspector-answer-key"
                        type="text"
                        value={inspectedQuestion.correctAnswer}
                        onChange={(e) =>
                          onUpdateQuestion({
                            ...inspectedQuestion,
                            correctAnswer:
                              inspectedQuestion.format === 'mcq'
                                ? e.target.value.toUpperCase().slice(0, 1)
                                : e.target.value,
                          })
                        }
                        className="w-24 px-2 py-1 font-mono text-xs border border-[#CBD5E1] rounded bg-white"
                      />
                    </div>
                  )}
                </div>
                {inspectedQuestion.rationaleRegions && inspectedQuestion.rationaleRegions.length > 0 ? (
                  <div className="bg-white border border-[#E5E9F2] rounded-lg p-3">
                    <PdfRegionStack
                      regions={inspectedQuestion.rationaleRegions}
                      altPrefix={`Question ${inspectedQuestion.externalId} rationale`}
                      scale={2.0}
                      className="w-full object-contain rounded"
                    />
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-[#334155] whitespace-pre-line">
                    {inspectedQuestion.rationale}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
