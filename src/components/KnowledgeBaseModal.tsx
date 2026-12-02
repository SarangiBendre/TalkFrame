import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  FileUp,
  Layers,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  LLMTrainingStats,
  RagDocument,
  RagSearchResult,
  TrainableIntent,
} from '../types';
import { documentParser, DocumentParseError } from '../services/documentParser';
import { ragService } from '../services/ragService';
import { personalLLM } from '../services/personalLLM';
import { toastService } from '../services/toastService';

interface KnowledgeBaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVisualizeText: (text: string, sourceLabel: string) => void;
  initialTab?: 'upload' | 'rag' | 'train';
}

const TRAINABLE_INTENTS: Array<{ value: TrainableIntent; label: string }> = [
  { value: 'hierarchy', label: 'Hierarchy / Taxonomy' },
  { value: 'sequence', label: 'Sequence / Pipeline' },
  { value: 'comparison', label: 'Comparison / Trade-off' },
  { value: 'cause-effect', label: 'Cause & Effect' },
  { value: 'attribute', label: 'Attributes / Features' },
  { value: 'definition', label: 'Definition / Concept' },
];

export const KnowledgeBaseModal: React.FC<KnowledgeBaseModalProps> = ({
  isOpen,
  onClose,
  onVisualizeText,
  initialTab = 'upload',
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'rag' | 'train'>(initialTab);
  const [documents, setDocuments] = useState<RagDocument[]>(() => ragService.getDocuments());
  const [docTexts, setDocTexts] = useState<Record<string, string>>({});
  const [llmStats, setLlmStats] = useState<LLMTrainingStats>(() => personalLLM.getStats());

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // RAG Query State
  const [ragQuery, setRagQuery] = useState('');
  const [ragHits, setRagHits] = useState<RagSearchResult[]>([]);

  // LLM Training State
  const [trainSentence, setTrainSentence] = useState('');
  const [trainIntent, setTrainIntent] = useState<TrainableIntent>('hierarchy');
  const [probeText, setProbeText] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    const unsubRag = ragService.subscribe(() => {
      setDocuments(ragService.getDocuments());
    });
    const unsubLlm = personalLLM.subscribe(() => {
      setLlmStats(personalLLM.getStats());
    });
    return () => {
      unsubRag();
      unsubLlm();
    };
  }, []);

  if (!isOpen) return null;

  const handleFilesSelected = async (files: FileList | File[] | null, autoVisualize = false) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsParsing(true);

    try {
      const list = Array.from(files);
      let lastVisualText = '';
      let lastName = '';

      for (const file of list) {
        const parsed = await documentParser.parseFile(file);
        const record = ragService.indexDocument(parsed);
        setDocTexts((prev) => ({ ...prev, [record.id]: parsed.text }));
        lastVisualText = parsed.text;
        lastName = parsed.fileName;
      }

      setSuccessMsg(
        `Indexed ${list.length} document${list.length > 1 ? 's' : ''} into RAG Knowledge Base (${ragService.getStats().chunkCount} total chunks).`
      );
      toastService.success(
        'Document Indexed',
        `Added ${lastName} to RAG Knowledge Base.`
      );

      if (autoVisualize && lastVisualText) {
        onVisualizeText(lastVisualText, lastName);
        onClose();
      }
    } catch (err) {
      const msg =
        err instanceof DocumentParseError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to parse uploaded file.';
      setErrorMsg(msg);
      toastService.error('Upload Error', msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleVisualizeDocument = (doc: RagDocument) => {
    const cachedFull = docTexts[doc.id];
    const chunks = ragService.getChunks(doc.id);
    const content = cachedFull || chunks.map((c) => c.text).join('\n');
    if (!content.trim()) {
      setErrorMsg(`No indexed text available for "${doc.fileName}".`);
      return;
    }
    onVisualizeText(content, doc.fileName);
    onClose();
  };

  const handleRunRagQuery = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const q = ragQuery.trim();
    if (!q) {
      setErrorMsg('Enter a topic or question to search uploaded documents.');
      return;
    }
    const results = ragService.retrieve(q, 5, 0.02);
    setRagHits(results);
    if (results.length === 0) {
      setErrorMsg('No matching chunks found across uploaded documents. Try uploading a file first or broadening your query.');
    }
  };

  const handleVisualizeRagHits = () => {
    if (ragHits.length === 0) return;
    const combined = `${ragQuery}\n${ragHits.map((h) => h.chunk.text).join('\n')}`;
    onVisualizeText(combined, `RAG: ${ragQuery}`);
    onClose();
  };

  const handleTrainCustomSample = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = personalLLM.trainExample(trainSentence, trainIntent, 'custom');
      setTrainSentence('');
      setSuccessMsg(
        `Personal LLM trained! Corpus now holds ${updated.totalSamples} examples across ${updated.vocabularySize} vocabulary terms.`
      );
      toastService.success('LLM Updated', `Trained new "${trainIntent}" pattern.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid training sample.');
    }
  };

  const handleTrainFromDocs = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const { addedCount, stats } = personalLLM.trainOnRagDocuments();
    if (addedCount === 0) {
      setErrorMsg(
        'Upload documents first (or add files with clear conceptual phrasing) to auto-train from RAG documents.'
      );
      return;
    }
    setSuccessMsg(
      `Mined and trained ${addedCount} new domain examples from your uploaded documents (${stats.totalSamples} total samples).`
    );
    toastService.success('Personal LLM Trained', `Learned ${addedCount} patterns from RAG docs.`);
  };

  const livePrediction = probeText.trim().length >= 5 ? personalLLM.predictIntent(probeText) : null;

  const getFormatBadgeIcon = (format: string) => {
    switch (format) {
      case 'pptx':
        return <Presentation className="w-4 h-4 text-amber-400" />;
      case 'csv':
      case 'json':
        return <FileSpreadsheet className="w-4 h-4 text-emerald-400" />;
      default:
        return <FileText className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col text-slate-100 overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 text-cyan-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">
                Document Visualizer, RAG &amp; Personal LLM
              </h2>
              <p className="text-xs text-slate-400">
                Upload PDF, Word, PowerPoint, or Notes — retrieve with RAG &amp; train your local LLM
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Knowledge Base Modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-2 bg-slate-950/70 border-b border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`py-2 px-3 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'upload'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Upload Files ({documents.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rag')}
            className={`py-2 px-3 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'rag'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>RAG Search &amp; Map</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('train')}
            className={`py-2 px-3 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'train'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Train Personal LLM</span>
          </button>
        </div>

        {/* Feedback Banner */}
        {(errorMsg || successMsg) && (
          <div className="px-5 pt-3">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && !errorMsg && (
              <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: UPLOAD & VISUALIZE */}
          {activeTab === 'upload' && (
            <div className="space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilesSelected(e.dataTransfer.files, false);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition space-y-2 ${
                  isDragging
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-700 hover:border-cyan-500/60 bg-slate-950/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.pptx,.txt,.md,.markdown,.csv,.json"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files, false);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
                  <FileUp className={`w-5 h-5 ${isParsing ? 'animate-bounce' : ''}`} />
                </div>
                <div className="text-sm font-bold text-white">
                  {isParsing
                    ? 'Parsing & indexing document chunks...'
                    : 'Drop PDF, Word (.docx), PowerPoint (.pptx), or Notes here'}
                </div>
                <p className="text-xs text-slate-400">
                  Or click to browse • Max 15 MB per file • Supported: {documentParser.getSupportedFormatsLabel()}
                </p>
              </div>

              {/* Indexed Documents List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold uppercase tracking-wider text-[11px]">
                    Indexed Knowledge Base ({documents.length} files • {ragService.getStats().chunkCount} chunks)
                  </span>
                  {documents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => ragService.clearAll()}
                      className="text-rose-400 hover:text-rose-300 text-[11px] font-medium"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {documents.length === 0 ? (
                  <div className="p-5 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-500">
                    No files indexed yet. Upload lecture slides, PDF handouts, or Word documents to visualize them and query them with RAG.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                            {getFormatBadgeIcon(doc.format)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white truncate">
                                {doc.fileName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px] uppercase">
                                {doc.format}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {doc.pageCount} {doc.format === 'pptx' ? 'slides' : 'sections'} • {doc.wordCount} words • {doc.chunkCount} RAG chunks
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleVisualizeDocument(doc)}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>Visualize</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => ragService.removeDocument(doc.id)}
                            title="Remove document"
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: RAG SEARCH & VISUALIZE */}
          {activeTab === 'rag' && (
            <div className="space-y-4">
              <form onSubmit={handleRunRagQuery} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    placeholder="Ask or search a concept across your uploaded PDF, Word, or PPT files..."
                    className="w-full text-xs py-2.5 pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold"
                >
                  Retrieve
                </button>
              </form>

              {ragHits.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-cyan-300">
                      Top {ragHits.length} Retrieved Context Chunks
                    </span>
                    <button
                      type="button"
                      onClick={handleVisualizeRagHits}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Visualize Query Results</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {ragHits.map((hit) => (
                      <div
                        key={hit.chunk.id}
                        className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-cyan-300">
                            {hit.chunk.fileName} • {hit.chunk.sectionLabel}
                          </span>
                          <span className="font-mono text-emerald-400">
                            {(hit.score * 100).toFixed(1)}% match
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {hit.chunk.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TRAIN PERSONAL LLM */}
          {activeTab === 'train' && (
            <div className="space-y-5">
              {/* Live Model Metrics */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Training Samples</div>
                  <div className="text-lg font-bold text-white mt-0.5">
                    {llmStats.totalSamples}
                    <span className="text-[11px] font-normal text-cyan-400 ml-1.5">
                      (+{llmStats.customCount} custom)
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Vocabulary Tokens</div>
                  <div className="text-lg font-bold text-white mt-0.5">
                    {llmStats.vocabularySize}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Eval Accuracy</div>
                  <div className="text-lg font-bold text-emerald-400 mt-0.5">
                    {(llmStats.accuracyEstimate * 100).toFixed(0)}%
                  </div>
                </div>
              </div>

              {/* Auto-Train on RAG Knowledge */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    <span>Fine-Tune Personal LLM from Uploaded Docs</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Automatically extracts structural patterns from your indexed PDF, Word, and PowerPoint files.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTrainFromDocs}
                  className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shrink-0 transition"
                >
                  Train on Docs
                </button>
              </div>

              {/* Add Labeled Training Sample */}
              <form
                onSubmit={handleTrainCustomSample}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Teach Custom Pattern Example
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      personalLLM.resetCustomTraining();
                      setSuccessMsg('Reset Personal LLM to built-in training corpus.');
                    }}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Custom
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={trainSentence}
                  onChange={(e) => setTrainSentence(e.target.value)}
                  placeholder='e.g. "Vector databases index embeddings and retrieve semantic neighbors"'
                  className="w-full text-xs p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-cyan-500 resize-none"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={trainIntent}
                    onChange={(e) => setTrainIntent(e.target.value as TrainableIntent)}
                    className="text-xs py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 outline-none focus:border-cyan-500"
                  >
                    {TRAINABLE_INTENTS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Train Sample</span>
                  </button>
                </div>
              </form>

              {/* Live Intent Probe */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">
                  Test Trained Model Classification Live
                </label>
                <input
                  type="text"
                  value={probeText}
                  onChange={(e) => setProbeText(e.target.value)}
                  placeholder="Type any sentence to inspect Personal LLM intent & confidence..."
                  className="w-full text-xs py-2 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                />
                {livePrediction && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-cyan-500/30 text-xs">
                    <span className="text-slate-300">
                      Predicted Intent:{' '}
                      <strong className="text-cyan-300 uppercase">
                        {livePrediction.intent}
                      </strong>
                    </span>
                    <span className="font-mono text-emerald-400">
                      {(livePrediction.confidence * 100).toFixed(1)}% confidence
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
