import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Mic,
  Maximize2,
  Eraser,
  Copy,
  Check,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  Wand2,
  Layout,
  FileUp,
} from 'lucide-react';
import type { ConceptNode, LayoutMode } from '../types';
import { personalLLM } from '../services/personalLLM';

interface TeachingAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateFromText: (text: string) => void;
  onClearCanvas: () => void;
  onFitView: () => void;
  onChangeLayout: (layout: LayoutMode) => void;
  onOpenKnowledgeBase?: () => void;
  canvasNodes?: ConceptNode[];
  nodeCount: number;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  quickPrompts?: string[];
  actionLabel?: string;
  actionPayload?: string;
}

export const TeachingAssistant: React.FC<TeachingAssistantProps> = ({
  isOpen,
  onClose,
  onGenerateFromText,
  onClearCanvas,
  onFitView,
  onChangeLayout,
  onOpenKnowledgeBase,
  canvasNodes = [],
  nodeCount,
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'formulas' | 'generator'>('chat');
  const [inputQuestion, setInputQuestion] = useState<string>('');
  const [generatorText, setGeneratorText] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'assistant',
      text: "Hi! I'm your MindLinks AI Assistant. Ask me any question, compare concepts, explain topics from uploaded PDFs/Word/PPTs, or tell me what diagram to generate.",
      quickPrompts: [
        'Compare SQL vs NoSQL',
        'Explain RAG architecture',
        'How should I speak for best diagrams?',
      ],
    },
  ]);

  if (!isOpen) return null;

  const handleSendQuestion = (questionText?: string) => {
    const q = (questionText || inputQuestion).trim();
    if (!q) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInputQuestion('');

    // Compute RAG-grounded or copilot reply
    setTimeout(() => {
      let replyText = '';
      let quickPrompts: string[] | undefined;
      let actionLabel: string | undefined;
      let actionPayload: string | undefined;

      const lower = q.toLowerCase();

      if (lower.includes('speak') || lower.includes('best') || lower.includes('pattern') || lower.includes('voice')) {
        replyText =
          "To get crisp, structured diagrams in real time, use natural relational trigger words:\n\n" +
          "• **Taxonomies:** \"There are 2 main types of X, Y and Z\"\n" +
          "• **Sequences:** \"First we do A, then B, and finally C\"\n" +
          "• **Comparisons:** \"Relational is structured versus document is flexible\"\n" +
          "• **Cause & Effect:** \"Heavy load causes high latency, which leads to timeouts\"";
        quickPrompts = ['Show speech formulas', 'Try an example on canvas'];
      } else if (lower.includes('obs') || lower.includes('stream') || lower.includes('green screen') || lower.includes('chroma')) {
        replyText =
          "To stream MindLinks with OBS Studio:\n\n" +
          "1. Open **Settings** or **More Options (⋮)** in the top bar and toggle **OBS Chroma Green Mode**.\n" +
          "2. In OBS, add a **Window Capture** source pointing to your browser.\n" +
          "3. Right-click the source in OBS ➔ **Filters** ➔ Add **Chroma Key** (Key Color: Green).\n" +
          "Your webcam will show cleanly behind all floating concept boxes!";
        quickPrompts = ['How to pause while lecturing', 'How to export high-res PNG'];
      } else if (lower.includes('pause') || lower.includes('off-the-cuff')) {
        replyText =
          "Click **'Pause Draw'** (or hit `Space`) in the top bar! This keeps recording your speech transcript for students, but pauses graph additions so you can answer off-topic questions or tell anecdotes without altering the diagram.";
      } else if (lower.includes('suggest') || lower.includes('structure') || lower.includes('lesson')) {
        replyText =
          "Here are 3 high-impact lecture templates:\n\n" +
          "1. **Microservices vs Monolith Architecture** (Comparison)\n" +
          "2. **Machine Learning Data Pipeline** (Flowchart)\n" +
          "3. **Database Paradigms: SQL vs NoSQL vs Graph** (Taxonomy)\n\n" +
          "You can also use the **Generator** tab above or upload PDF, Word, and PowerPoint files for RAG visualization!";
        quickPrompts = ['Generate Database concept map', 'Generate ML pipeline'];
      } else if (lower.includes('generate database') || lower === 'database' || lower === 'sql') {
        replyText =
          "I've generated a Database Architecture concept framework for your canvas!";
        onGenerateFromText(
          "There are 2 main types of database: relational databases and non-relational databases. Relational databases use SQL schema, whereas non-relational databases use flexible document stores."
        );
      } else if (lower.includes('generate ml') || lower === 'ml pipeline') {
        replyText = "Generated an End-to-End Machine Learning Pipeline diagram for you!";
        onGenerateFromText(
          "First we ingest raw data, then we preprocess features, then we train neural network weights, and finally we evaluate accuracy."
        );
      } else {
        const aiReply = personalLLM.chatWithAssistant(q, canvasNodes);
        replyText = aiReply.answer;
        if (aiReply.autoVisualize && aiReply.visualizableText) {
          onGenerateFromText(aiReply.visualizableText);
          replyText = `${aiReply.answer}\n\n✅ Generated the diagram directly onto your canvas!`;
        } else if (aiReply.visualizableText) {
          actionLabel = 'Visualize on Canvas';
          actionPayload = aiReply.visualizableText;
        }
        quickPrompts = [
          'Compare REST vs GraphQL',
          'Explain CI/CD pipeline',
        ];
      }

      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'assistant',
        text: replyText,
        quickPrompts,
        actionLabel,
        actionPayload,
      };

      setMessages((prev) => [...prev, botMsg]);
    }, 300);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleGenerateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatorText.trim()) return;
    onGenerateFromText(generatorText.trim());
    setGeneratorText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs select-none animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-slate-950/95 border-l border-slate-800 shadow-2xl flex flex-col text-slate-100 animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Assistant Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <span>Teaching Assistant</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  AI
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">Live lecture copilot & diagram guidance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-slate-900 border-b border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('chat')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'chat'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Ask Q&A</span>
          </button>
          <button
            onClick={() => setActiveTab('formulas')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'formulas'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Speech Tips</span>
          </button>
          <button
            onClick={() => setActiveTab('generator')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'generator'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Generator</span>
          </button>
        </div>

        {/* Quick Canvas Action Bar */}
        <div className="px-3 py-2 bg-slate-900/60 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
          <span className="text-[11px] text-slate-400 font-mono">
            Canvas: <strong className="text-white">{nodeCount}</strong> nodes
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onChangeLayout('auto')}
              title="Auto-Layout"
              className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-medium flex items-center gap-1 transition"
            >
              <Layout className="w-3 h-3 text-cyan-400" />
              <span>Layout</span>
            </button>
            {onOpenKnowledgeBase && (
              <button
                onClick={() => {
                  onClose();
                  onOpenKnowledgeBase();
                }}
                title="Upload Docs & RAG"
                className="px-2 py-1 rounded-md bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/50 text-[11px] font-medium flex items-center gap-1 transition"
              >
                <FileUp className="w-3 h-3 text-emerald-400" />
                <span>Docs</span>
              </button>
            )}
            <button
              onClick={onFitView}
              title="Fit View"
              className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-medium flex items-center gap-1 transition"
            >
              <Maximize2 className="w-3 h-3 text-cyan-400" />
              <span>Fit</span>
            </button>
            <button
              onClick={onClearCanvas}
              title="Erase Page"
              className="px-2 py-1 rounded-md bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-900/50 text-[11px] font-medium flex items-center gap-1 transition"
            >
              <Eraser className="w-3 h-3 text-rose-400" />
              <span>Erase</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Interactive Chat Copilot */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 shadow-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.text}</p>
                  </div>

                  {/* Action button for RAG visualization */}
                  {m.actionLabel && m.actionPayload && (
                    <button
                      type="button"
                      onClick={() => {
                        onGenerateFromText(m.actionPayload!);
                        onClose();
                      }}
                      className="mt-2 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>{m.actionLabel}</span>
                    </button>
                  )}

                  {/* Suggestion pills if assistant */}
                  {m.quickPrompts && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {m.quickPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          onClick={() => handleSendQuestion(prompt)}
                          className="text-[10px] py-1 px-2.5 rounded-full bg-slate-900/80 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 transition text-left flex items-center gap-1"
                        >
                          <span>{prompt}</span>
                          <ChevronRight className="w-2.5 h-2.5 opacity-60" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion();
              }}
              className="p-3 border-t border-slate-800 bg-slate-950 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                placeholder="Ask assistant anything about MindLinks.ai..."
                className="flex-1 text-xs py-2 px-3 bg-slate-900 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 transition"
              />
              <button
                type="submit"
                disabled={!inputQuestion.trim()}
                className="p-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-white disabled:opacity-30 transition shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Speech Tips & Cheat-Sheet */}
        {activeTab === 'formulas' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
              <h4 className="font-bold text-white text-xs mb-1 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Natural Speech Formulas</span>
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                MindLinks analyzes pause boundaries and sentence clauses. Use these spoken patterns for instant, beautiful diagrams:
              </p>
            </div>

            {[
              {
                id: 'f1',
                title: 'Hierarchy & Taxonomy',
                pattern: 'There are [N] types/categories of [Topic]: [A], [B], and [C].',
                example: 'There are 2 main types of database: relational and non-relational.',
              },
              {
                id: 'f2',
                title: 'Sequential Workflow',
                pattern: 'First we [Step 1], then we [Step 2], and finally [Step 3].',
                example: 'First we fetch raw data, then preprocess tokens, and finally train the model.',
              },
              {
                id: 'f3',
                title: 'Contrast & Comparison',
                pattern: '[Entity A] has [Feature A], versus [Entity B] has [Feature B].',
                example: 'Relational is structured schema versus document is flexible schema.',
              },
              {
                id: 'f4',
                title: 'Cause & Effect Link',
                pattern: '[Cause] causes [Effect], which leads to [Consequence].',
                example: 'High temperature causes evaporation, which leads to cloud formation.',
              },
            ].map((formula) => (
              <div
                key={formula.id}
                className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300 text-xs">{formula.title}</span>
                  <button
                    onClick={() => handleCopy(formula.example, formula.id)}
                    className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    {copiedId === formula.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2 rounded bg-slate-950 font-mono text-[11px] text-slate-300 border border-slate-800/80">
                  {formula.pattern}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 italic">"{formula.example}"</span>
                  <button
                    onClick={() => {
                      onGenerateFromText(formula.example);
                      onClose();
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 font-semibold shrink-0 transition"
                  >
                    <span>Draw Now</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Text-to-Diagram Generator */}
        {activeTab === 'generator' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Instant Concept Generator</span>
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Type or paste any lesson notes, lecture points, or paragraphs below. MindLinks will extract key concepts and automatically layout the visual diagram.
              </p>
            </div>

            <form onSubmit={handleGenerateSubmit} className="space-y-3">
              <textarea
                value={generatorText}
                onChange={(e) => setGeneratorText(e.target.value)}
                placeholder="e.g. In web architecture, there are 3 tiers: presentation layer, application business logic, and database storage..."
                rows={5}
                className="w-full text-xs p-3 bg-slate-900 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 transition leading-relaxed resize-none"
              />

              <button
                type="submit"
                disabled={!generatorText.trim()}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 disabled:opacity-40 transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Diagram on Canvas</span>
              </button>
            </form>

            {/* Quick Inspiration Templates */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1-Click Lecture Templates
              </span>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    title: 'System Architecture: Monolith vs Microservices',
                    text: 'Monolith architecture has a single unified codebase, versus microservices architecture uses independent distributed services.',
                  },
                  {
                    title: 'Web Request Lifecycle (3 Steps)',
                    text: 'First browser sends HTTP request, then server routes business logic, and finally database queries records.',
                  },
                  {
                    title: 'Climate Science Cause & Effect',
                    text: 'Deforestation causes increased atmospheric carbon, which leads to climate warming.',
                  },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      onGenerateFromText(item.text);
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 text-left transition space-y-1"
                  >
                    <div className="font-bold text-xs text-white flex items-center justify-between">
                      <span>{item.title}</span>
                      <ChevronRight className="w-3 h-3 text-cyan-400" />
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1 italic">"{item.text}"</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
