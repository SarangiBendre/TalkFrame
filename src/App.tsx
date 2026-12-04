import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  ConceptNode,
  ConceptEdge,
  LayoutMode,
  PresentationMode,
  TranscriptSegment,
  LectureScenario,
  NodeType,
  UserProfile,
  LectureHistoryItem,
  EngineMode,
} from './types';
import { speechEngine } from './services/speechService';
import { nlpExtractor } from './services/nlpExtractor';
import { personalLLM } from './services/personalLLM';
import { ragService } from './services/ragService';
import { documentParser, DocumentParseError } from './services/documentParser';
import { geminiService } from './services/geminiService';
import { exportService } from './services/exportService';
import { persistenceService } from './services/persistenceService';
import { toastService } from './services/toastService';
import { authService } from './services/authService';
import { historyService } from './services/historyService';
import { logger } from './services/logger';
import { ConceptCanvas } from './components/ConceptCanvas';
import { PresenterHeader } from './components/PresenterHeader';
import { PresenterSidebar } from './components/PresenterSidebar';
import { SettingsModal } from './components/SettingsModal';
import { AddNodeModal } from './components/AddNodeModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { NodeInspector } from './components/NodeInspector';
import { ToastContainer } from './components/ToastContainer';
import { TeachingAssistant } from './components/TeachingAssistant';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { AdminPortal, type AdminTab } from './components/AdminPortal';
import { HistoryModal } from './components/HistoryModal';
import { KnowledgeBaseModal } from './components/KnowledgeBaseModal';
import { PageLoadingSkeleton } from './components/PageLoadingSkeleton';
import { Lock } from 'lucide-react';

export function App() {
  // Auth & Roles State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => authService.getCurrentUser());
  const [activeView, setActiveView] = useState<'landing' | 'auth' | 'studio' | 'admin'>(() => {
    const initialUser = authService.getCurrentUser();
    if (!initialUser) return 'landing';
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return 'admin';
    }
    return initialUser.role === 'admin' ? 'admin' : 'studio';
  });
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin/analytics')) {
      return 'analytics';
    }
    return 'overview';
  });
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [transitionState, setTransitionState] = useState<{
    active: boolean;
    variant: 'studio' | 'admin' | 'auth' | 'landing';
    label: string;
  } | null>(null);
  const [isProcessingConcept, setIsProcessingConcept] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  // Graph State
  const [nodes, setNodes] = useState<ConceptNode[]>([]);
  const [edges, setEdges] = useState<ConceptEdge[]>([]);
  const [history, setHistory] = useState<{ nodes: ConceptNode[]; edges: ConceptEdge[] }[]>([]);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  // Speech & Transcript State
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [transcriptHistory, setTranscriptHistory] = useState<TranscriptSegment[]>([]);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [frequencies, setFrequencies] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [isPausedAutoDrawing, setIsPausedAutoDrawing] = useState<boolean>(false);

  // Presentation & Layout Controls
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('auto');
  const [presentationMode, setPresentationMode] = useState<PresentationMode>('side-by-side');
  const [theme, setTheme] = useState<'dark' | 'light' | 'chroma'>('dark');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('talkframe_sidebar_open');
        if (stored === 'false') return false;
        if (stored === 'true') return true;
      } catch {
        // Ignore storage read errors
      }
    }
    return true;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('talkframe_sidebar_open', String(isSidebarOpen));
      } catch {
        // Ignore storage write errors
      }
    }
  }, [isSidebarOpen]);
  const [backgroundColor, setBackgroundColor] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('talkframe_canvas_bg') || '#070b14';
    }
    return '#070b14';
  });
  const [gridStyle, setGridStyle] = useState<'dots' | 'grid' | 'none'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('talkframe_canvas_grid') as any) || 'dots';
    }
    return 'dots';
  });

  // Simulator & Preset State
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>('databases');
  const simTimeoutRef = useRef<any>(null);

  // Engine & Modals
  const [engineMode, setEngineMode] = useState<EngineMode>(
    geminiService.hasApiKey() ? 'gemini' : 'personal-llm'
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAddNodeOpen, setIsAddNodeOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState<boolean>(false);
  const [isKnowledgeBaseOpen, setIsKnowledgeBaseOpen] = useState<boolean>(false);
  const [ragDocCount, setRagDocCount] = useState<number>(() => ragService.getDocuments().length);
  const [targetParentIdForAdd, setTargetParentIdForAdd] = useState<string | undefined>(undefined);

  // Synchronize ref states for asynchronous speech callbacks
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const isPausedRef = useRef(isPausedAutoDrawing);
  isPausedRef.current = isPausedAutoDrawing;
  const engineModeRef = useRef(engineMode);
  engineModeRef.current = engineMode;

  // Session Recovery on Mount (Fault Tolerance)
  useEffect(() => {
    const saved = persistenceService.loadSavedSession();
    if (saved && (saved.nodes.length > 0 || saved.transcriptHistory.length > 0)) {
      setNodes(saved.nodes);
      setEdges(saved.edges);
      setTranscriptHistory(saved.transcriptHistory);
      if (saved.layoutMode) {
        setLayoutMode(saved.layoutMode);
      }
      if (saved.backgroundColor) {
        setBackgroundColor(saved.backgroundColor);
      }
      if (saved.gridStyle) {
        setGridStyle(saved.gridStyle);
      }
    }
  }, []);

  // Continuous Auto-Save to Persistent Storage
  useEffect(() => {
    if (nodes.length > 0 || transcriptHistory.length > 0) {
      persistenceService.queueAutoSave(
        nodes,
        edges,
        transcriptHistory,
        layoutMode,
        backgroundColor,
        gridStyle
      );
    }
  }, [nodes, edges, transcriptHistory, layoutMode, backgroundColor, gridStyle]);

  // Subscribe to Authentication, verify JWT session, and subscribe to RAG updates
  useEffect(() => {
    authService.verifyAndRefreshSession();
    const unsubAuth = authService.subscribe((user) => {
      setCurrentUser(user);
      if (!user) {
        setActiveView('landing');
      }
    });
    const unsubRag = ragService.subscribe(() => {
      setRagDocCount(ragService.getDocuments().length);
    });
    return () => {
      unsubAuth();
      unsubRag();
    };
  }, []);

  /**
   * Process a confirmed spoken sentence into graph concepts
   */
  const processSentence = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      // If educator paused auto-drawing, log the transcript but don't mutate graph
      if (isPausedRef.current) {
        setTranscriptHistory((prev) => [
          {
            id: `ts-${Date.now()}`,
            text: text.trim(),
            timestamp: Date.now(),
            extractedCount: 0,
            patternType: 'paused',
            isConfirmed: true,
          },
          ...prev,
        ]);
        return;
      }

      // Save previous state for Undo
      setHistory((prev) => [...prev.slice(-15), { nodes: nodesRef.current, edges: edgesRef.current }]);
      setIsProcessingConcept(true);

      let result: any = null;

      try {
        // Use Gemini AI if configured and requested
        if (engineModeRef.current === 'gemini' && geminiService.hasApiKey()) {
          try {
            result = await geminiService.extractWithGemini(text, nodesRef.current, edgesRef.current);
          } catch (e) {
            console.warn('Gemini extraction failed, falling back to Personal LLM:', e);
          }
        }

        // Primary trained local engine: Personal MindLinks LLM + RAG
        if (!result && engineModeRef.current !== 'local') {
          result = personalLLM.generateVisualization(text, nodesRef.current, edgesRef.current, {
            useRag: true,
          });
        }

        // Deterministic rule-only fallback
        if (!result) {
          result = nlpExtractor.extract(text, nodesRef.current, edgesRef.current);
        }
      } finally {
        setIsProcessingConcept(false);
      }

      if (result && (result.nodes.length > 0 || result.edges.length > 0)) {
        // Merge nodes avoiding duplicate labels/IDs
        setNodes((currentNodes) => {
          const merged = [...currentNodes];
          result.nodes.forEach((newNode: ConceptNode) => {
            const existingIdx = merged.findIndex(
              (n) => n.id === newNode.id || n.label.toLowerCase() === newNode.label.toLowerCase()
            );
            if (existingIdx >= 0) {
              // Update existing
              merged[existingIdx] = { ...merged[existingIdx], ...newNode };
            } else {
              merged.push(newNode);
            }
          });
          return merged;
        });

        // Merge edges avoiding duplicate source-target links
        setEdges((currentEdges) => {
          const merged = [...currentEdges];
          result.edges.forEach((newEdge: ConceptEdge) => {
            const hasEdge = merged.some(
              (e) =>
                (e.source === newEdge.source && e.target === newEdge.target) ||
                (e.source === newEdge.target && e.target === newEdge.source && e.relationType === 'comparison')
            );
            if (!hasEdge) {
              merged.push(newEdge);
            }
          });
          return merged;
        });

        // Record in transcript log
        setTranscriptHistory((prev) => [
          {
            id: `ts-${Date.now()}`,
            text: text.trim(),
            timestamp: Date.now(),
            extractedCount: result.nodes.length,
            patternType: result.detectedPattern,
            isConfirmed: true,
          },
          ...prev,
        ]);
      } else {
        // Log sentence even if no structural concepts were detected
        setTranscriptHistory((prev) => [
          {
            id: `ts-${Date.now()}`,
            text: text.trim(),
            timestamp: Date.now(),
            extractedCount: 0,
            patternType: 'general',
            isConfirmed: true,
          },
          ...prev,
        ]);
      }
    },
    []
  );

  // Initialize Speech Engine Callbacks
  useEffect(() => {
    speechEngine.setCallbacks({
      onInterim: (text) => setInterimTranscript(text),
      onSegmentConfirmed: (text) => {
        setInterimTranscript('');
        processSentence(text);
      },
      onAudioLevel: (level, freqs) => {
        setAudioLevel(level);
        setFrequencies(freqs);
      },
      onStatusChange: (listening) => setIsListening(listening),
      onError: (msg) => {
        console.warn('Speech Engine Warning:', msg);
      },
    });

    return () => {
      speechEngine.stop();
      if (simTimeoutRef.current) clearTimeout(simTimeoutRef.current);
    };
  }, [processSentence]);

  // Keyboard shortcut listener (Ctrl+Z to Undo, Space to pause draw, Esc to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }

      if (e.key === ' ' && isListening) {
        e.preventDefault();
        setIsPausedAutoDrawing((p) => !p);
      }

      if (e.key === 'Escape') {
        setFocusedNodeId(null);
        setIsSettingsOpen(false);
        setIsAddNodeOpen(false);
        setIsShortcutsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, isListening]);

  // Mic Toggle
  const handleToggleMic = async () => {
    if (isSimulating) {
      handleStopSimulation();
    }

    if (isListening) {
      speechEngine.stop();
    } else {
      await speechEngine.startMicrophone();
    }
  };

  // Undo Last Node or Edit
  const handleUndo = () => {
    if (history.length === 0) return;
    const previousState = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setNodes(previousState.nodes);
    setEdges(previousState.edges);
    toastService.info('Undone', 'Restored previous diagram state.');
  };

  // Clear All
  const handleClearCanvas = () => {
    if (nodes.length === 0) return;
    setHistory((prev) => [...prev, { nodes, edges }]);
    setNodes([]);
    setEdges([]);
    setFocusedNodeId(null);
    nlpExtractor.resetMemory();
    persistenceService.clearSession();
    toastService.info('Canvas Cleared', 'Press Ctrl+Z if you need to undo.');
  };

  // Node modifications from canvas
  const handleDeleteNode = (nodeId: string) => {
    setHistory((prev) => [...prev, { nodes, edges }]);
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId));
    if (focusedNodeId === nodeId) setFocusedNodeId(null);
  };

  const handleUpdateNodeLabel = (nodeId: string, newLabel: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, label: newLabel } : n))
    );
  };

  const handleOpenAddChild = (parentId: string) => {
    setTargetParentIdForAdd(parentId);
    setIsAddNodeOpen(true);
  };

  const handleAddManualNode = (customNode: {
    label: string;
    type: NodeType;
    parentId?: string;
    edgeLabel?: string;
  }) => {
    setHistory((prev) => [...prev, { nodes, edges }]);

    const newNodeId = `manual-${Date.now()}`;
    const newNode: ConceptNode = {
      id: newNodeId,
      label: customNode.label,
      type: customNode.type,
      depth: customNode.parentId ? 1 : 0,
      createdAt: Date.now(),
      color: getNodeColor(customNode.type),
    };

    setNodes((prev) => [...prev, newNode]);

    if (customNode.parentId) {
      setEdges((prev) => [
        ...prev,
        {
          id: `edge-${customNode.parentId}-${newNodeId}`,
          source: customNode.parentId!,
          target: newNodeId,
          relationType: 'parent-child',
          label: customNode.edgeLabel || 'relates to',
        },
      ]);
    }

    setTargetParentIdForAdd(undefined);
  };

  // Simulation Engine (Streams lecture sentence-by-sentence with realistic pauses)
  const handleStartSimulation = (scenario: LectureScenario) => {
    handleStopSimulation();
    speechEngine.stop();

    setIsSimulating(true);
    setActiveScenarioId(scenario.id);
    if (scenario.defaultLayout) {
      setLayoutMode(scenario.defaultLayout);
    }

    let sentenceIdx = 0;

    const playNextSentence = () => {
      if (sentenceIdx >= scenario.sentences.length) {
        setIsSimulating(false);
        setInterimTranscript('');
        setAudioLevel(0);
        setFrequencies([0, 0, 0, 0, 0, 0, 0, 0]);
        return;
      }

      const item = scenario.sentences[sentenceIdx];
      const words = item.text.split(' ');
      let wordIdx = 0;

      // Stream words one-by-one to simulate real-time typing
      const streamWords = () => {
        if (wordIdx <= words.length) {
          const currentChunk = words.slice(0, wordIdx).join(' ');
          setInterimTranscript(currentChunk);

          // Simulate audio equalizer activity
          const simVolume = 45 + Math.random() * 35;
          setAudioLevel(simVolume);
          setFrequencies([
            simVolume * 0.9,
            simVolume * 1.1,
            simVolume * 0.7,
            simVolume * 1.2,
            simVolume * 0.8,
            simVolume * 1.0,
            simVolume * 0.6,
            simVolume * 0.85,
          ]);

          wordIdx++;
          simTimeoutRef.current = setTimeout(streamWords, 85);
        } else {
          // Pause and confirm sentence
          setInterimTranscript('');
          setAudioLevel(0);
          setFrequencies([0, 0, 0, 0, 0, 0, 0, 0]);
          processSentence(item.text);

          sentenceIdx++;
          simTimeoutRef.current = setTimeout(playNextSentence, item.pauseAfterMs || 1400);
        }
      };

      streamWords();
    };

    playNextSentence();
  };

  const handleStopSimulation = () => {
    if (simTimeoutRef.current) {
      clearTimeout(simTimeoutRef.current);
      simTimeoutRef.current = null;
    }
    setIsSimulating(false);
    setInterimTranscript('');
    setAudioLevel(0);
    setFrequencies([0, 0, 0, 0, 0, 0, 0, 0]);
  };

  // Reposition node interactively when dragged by user
  const handleUpdateNodePosition = useCallback((nodeId: string, x: number, y: number) => {
    setNodes((prev) =>
      prev.map((node) => (node.id === nodeId ? { ...node, x, y } : node))
    );
  }, []);

  // Quick manual add/generate concept handler
  const handleManualAddConcept = useCallback((text: string, mode: 'add' | 'generate' = 'generate') => {
    if (!text.trim()) return;
    const trimmed = text.trim();
    if (mode === 'generate') {
      setIsProcessingConcept(true);
      setInterimTranscript(trimmed);
      setTimeout(() => {
        setInterimTranscript('');
        processSentence(trimmed);
      }, 420);
    } else {
      const newNode: ConceptNode = {
        id: `node-${Date.now()}`,
        label: trimmed,
        type: 'entity',
        depth: 1,
        createdAt: Date.now(),
        color: '#06b6d4',
      };
      setNodes((prev) => [...prev, newNode]);
      logger.info('Canvas', `Manual concept added by ${currentUser?.email || 'user'}`, { label: trimmed });
      toastService.success('Concept Added', `Added "${trimmed}" to canvas.`);
    }
  }, [processSentence, currentUser]);

  // Visualize text directly from Document Upload or RAG search
  const handleVisualizeDocumentText = useCallback(
    (docText: string, sourceLabel: string) => {
      if (!docText.trim()) return;
      setHistory((prev) => [...prev.slice(-15), { nodes: nodesRef.current, edges: edgesRef.current }]);
      const result = personalLLM.generateVisualization(
        docText,
        nodesRef.current,
        edgesRef.current,
        { useRag: true, queryHint: sourceLabel, standalone: true }
      );

      if (result.nodes.length > 0 || result.edges.length > 0) {
        setNodes((currentNodes) => {
          const merged = [...currentNodes];
          result.nodes.forEach((newNode) => {
            const idx = merged.findIndex(
              (n) => n.id === newNode.id || n.label.toLowerCase() === newNode.label.toLowerCase()
            );
            if (idx >= 0) merged[idx] = { ...merged[idx], ...newNode };
            else merged.push(newNode);
          });
          return merged;
        });

        setEdges((currentEdges) => {
          const merged = [...currentEdges];
          result.edges.forEach((newEdge) => {
            const exists = merged.some(
              (e) => e.source === newEdge.source && e.target === newEdge.target
            );
            if (!exists) merged.push(newEdge);
          });
          return merged;
        });

        toastService.success(
          'Document Visualized',
          `Mapped ${result.nodes.length} concepts from "${sourceLabel}".`
        );
      } else {
        toastService.info('No New Concepts', `Could not isolate distinct concepts from "${sourceLabel}".`);
      }
    },
    []
  );

  // Direct Canvas File Drop (PDF, Word, PPTX, TXT, MD)
  const handleStudioFileDrop = useCallback(
    async (e: React.DragEvent<HTMLElement>) => {
      if (!e.dataTransfer?.files || e.dataTransfer.files.length === 0) return;
      e.preventDefault();
      try {
        for (const file of Array.from(e.dataTransfer.files)) {
          const parsed = await documentParser.parseFile(file);
          ragService.indexDocument(parsed);
          personalLLM.trainOnRagDocuments();
          handleVisualizeDocumentText(parsed.text, parsed.fileName);
        }
      } catch (err) {
        const msg =
          err instanceof DocumentParseError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Could not read dropped file.';
        toastService.error('Document Upload Failed', msg);
      }
    },
    [handleVisualizeDocumentText]
  );

  // Restore past session from Lecture History
  const handleRestoreSession = useCallback((session: LectureHistoryItem) => {
    setNodes(session.nodes);
    setEdges(session.edges);
    setTranscriptHistory(session.transcriptHistory);
    if (session.layoutMode) setLayoutMode(session.layoutMode);
    if (session.backgroundColor) setBackgroundColor(session.backgroundColor);
    if (session.gridStyle) setGridStyle(session.gridStyle);
    logger.info('HistoryService', `Restored lecture "${session.title}"`, {
      user: currentUser?.email,
      nodeCount: session.nodes.length,
    });
    toastService.success(
      'Lecture Restored',
      `Restored "${session.title}" (${session.nodes.length} concepts).`
    );
  }, [currentUser]);

  // Save current lecture to History
  const handleSaveCurrentSession = useCallback((title: string) => {
    const saved = historyService.saveSession({
      title,
      nodes,
      edges,
      transcriptHistory,
      layoutMode,
      backgroundColor,
      gridStyle,
      authorRole: currentUser?.role || 'user',
      authorName: currentUser?.name || 'Educator',
    });
    logger.info('HistoryService', `Saved lecture "${saved.title}"`, {
      author: currentUser?.email,
      nodeCount: nodes.length,
    });
    toastService.success('Lecture Saved', `Saved "${saved.title}" to history.`);
    return saved;
  }, [nodes, edges, transcriptHistory, layoutMode, backgroundColor, gridStyle, currentUser]);

  // Smooth Skeleton View Transition Helper
  const navigateToView = useCallback(
    (target: 'landing' | 'auth' | 'studio' | 'admin', label?: string) => {
      setTransitionState({
        active: true,
        variant: target,
        label:
          label ||
          (target === 'admin'
            ? 'Loading Admin Portal...'
            : target === 'studio'
              ? 'Preparing Teaching Studio...'
              : 'Loading MindLinks.ai...'),
      });
      setActiveView(target);
      if (typeof window !== 'undefined') {
        if (target === 'admin') {
          if (!window.location.pathname.startsWith('/admin')) {
            window.history.replaceState({}, '', '/admin');
          }
        } else if (window.location.pathname.startsWith('/admin')) {
          window.history.replaceState({}, '', '/');
        }
      }
      setTimeout(() => {
        setTransitionState(null);
      }, 360);
    },
    []
  );

  // 0. Branded Skeleton Loading Overlay during Page Transitions
  if (transitionState?.active) {
    return (
      <>
        <PageLoadingSkeleton variant={transitionState.variant} label={transitionState.label} />
        <ToastContainer />
      </>
    );
  }

  // 1. Public Platform Landing Page
  if (activeView === 'landing' || (!currentUser && activeView !== 'auth')) {
    return (
      <div className="w-screen h-screen max-w-[100vw] flex flex-col overflow-hidden font-sans bg-[#070b14]">
        <LandingPage
          onLoginClick={() => {
            setAuthMode('login');
            navigateToView('auth', 'Opening Sign In...');
          }}
          onGetStartedClick={() => {
            setAuthMode('signup');
            navigateToView('auth', 'Preparing Sign Up...');
          }}
          isSignedIn={!!currentUser}
          onContinueWorkspace={() => {
            if (currentUser?.role === 'admin') {
              navigateToView('admin', 'Loading Admin Portal...');
            } else {
              navigateToView('studio', 'Opening Teaching Studio...');
            }
          }}
        />
        <ToastContainer />
      </div>
    );
  }

  // 2. Unified Login & Sign Up Page (Same login entry for Users and Admins)
  if (!currentUser || activeView === 'auth') {
    return (
      <div className="w-screen h-screen max-w-[100vw] flex flex-col overflow-hidden font-sans bg-[#070b14]">
        <AuthPage
          initialMode={authMode}
          onSuccess={(user, targetView) => {
            setCurrentUser(user);
            navigateToView(
              targetView,
              targetView === 'admin' ? 'Entering Admin Portal...' : 'Launching Teaching Studio...'
            );
            toastService.success(
              targetView === 'admin' ? 'Admin Portal Ready' : 'User Studio Ready',
              targetView === 'admin' ? 'Signed in with Administrator access.' : 'Signed in to your private workspace.'
            );
          }}
          onBackToLanding={() => navigateToView('landing', 'Returning Home...')}
          onCancelToWorkspace={
            currentUser
              ? () => navigateToView(currentUser.role === 'admin' ? 'admin' : 'studio')
              : undefined
          }
        />
        <ToastContainer />
      </div>
    );
  }

  // 3. Dedicated Full-Screen Admin Portal (Role-Based Access Control enforced)
  if (activeView === 'admin') {
    if (currentUser.role !== 'admin') {
      logger.warn('RBAC', `Blocked unauthorized Admin Portal access attempt by ${currentUser.email}`);
      return (
        <div className="w-screen h-screen max-w-[100vw] flex items-center justify-center p-6 bg-[#070b14] text-slate-100">
          <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-rose-500/40 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-rose-400" />
            </div>
            <h2 className="text-lg font-black text-white">Access Restricted</h2>
            <p className="text-xs text-slate-400">
              You do not have permission to view this section. Please return to your workspace.
            </p>
            <button
              type="button"
              onClick={() => setActiveView('studio')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold"
            >
              Return to User Studio
            </button>
          </div>
          <ToastContainer />
        </div>
      );
    }

    return (
      <div className="w-screen h-screen max-w-[100vw] flex flex-col overflow-hidden font-sans bg-[#070b14]">
        <AdminPortal
          currentUser={currentUser}
          initialTab={adminInitialTab}
          engineMode={engineMode}
          layoutMode={layoutMode}
          gridStyle={gridStyle}
          onChangeEngineMode={(mode) => {
            setEngineMode(mode);
            logger.info('AdminPolicy', `AI extraction engine switched to ${mode}`, { admin: currentUser.email });
          }}
          onChangeLayoutMode={(mode) => setLayoutMode(mode)}
          onChangeGridStyle={(style) => {
            setGridStyle(style);
            if (typeof window !== 'undefined') {
              localStorage.setItem('talkframe_canvas_grid', style);
            }
          }}
          onOpenLanding={() => navigateToView('landing', 'Loading Platform Home...')}
          onOpenStudio={() => {
            logger.info('AdminPortal', `Admin ${currentUser.email} opened User Teaching Canvas`);
            navigateToView('studio', 'Loading Teaching Canvas...');
          }}
          onRestoreSessionToStudio={(session) => {
            handleRestoreSession(session);
            navigateToView('studio', `Restoring "${session.title}"...`);
          }}
          onSignOut={() => {
            setAdminInitialTab('overview');
            authService.signOutWithJwt();
            navigateToView('landing', 'Signing out...');
          }}
        />
        <ToastContainer />
      </div>
    );
  }

  return (
    <div
      className={`w-screen h-screen max-w-[100vw] flex flex-col overflow-x-hidden overflow-y-hidden font-sans select-none ${
        theme === 'chroma' ? 'bg-[#00ff00]' : 'bg-[#070b14]'
      }`}
    >
      {/* Top Navigation Bar */}
      <PresenterHeader
        currentUser={currentUser}
        isListening={isListening || isSimulating}
        audioLevel={audioLevel}
        frequencies={frequencies}
        isPausedAutoDrawing={isPausedAutoDrawing}
        layoutMode={layoutMode}
        presentationMode={presentationMode}
        theme={theme}
        backgroundColor={backgroundColor}
        gridStyle={gridStyle}
        canUndo={history.length > 0}
        nodeCount={nodes.length}
        onToggleMic={handleToggleMic}
        onTogglePauseAutoDrawing={() => {
          setIsPausedAutoDrawing((p) => {
            const next = !p;
            if (next) {
              toastService.warning('Auto-Draw Paused', 'Speak freely without adding diagram nodes.');
            } else {
              toastService.success('Auto-Draw Resumed', 'Listening and diagramming active.');
            }
            return next;
          });
        }}
        onUndo={handleUndo}
        onClearCanvas={handleClearCanvas}
        onChangeLayoutMode={(m) => setLayoutMode(m)}
        onChangePresentationMode={(pm) => setPresentationMode(pm)}
        onChangeTheme={(th) => setTheme(th)}
        onChangeBackgroundColor={(col) => {
          setBackgroundColor(col);
          if (typeof window !== 'undefined') {
            localStorage.setItem('talkframe_canvas_bg', col);
          }
        }}
        onChangeGridStyle={(style) => {
          setGridStyle(style);
          if (typeof window !== 'undefined') {
            localStorage.setItem('talkframe_canvas_grid', style);
          }
        }}
        onExportPNG={() => exportService.exportAsPNG(nodes, edges, layoutMode, 'mindlinks-ai-concept-map')}
        onExportSVG={() => exportService.exportAsSVG(nodes, edges, layoutMode, 'mindlinks-ai-concept-map')}
        onExportJSON={() => exportService.exportAsJSON(nodes, edges, layoutMode, 'mindlinks-ai-concept-map')}
        onExportNotes={() =>
          exportService.exportLectureNotes(
            'MindLinks.ai Live Lecture Concept Map',
            nodes,
            edges,
            transcriptHistory
          )
        }
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenManualAdd={() => {
          setTargetParentIdForAdd(undefined);
          setIsAddNodeOpen(true);
        }}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
        ragDocCount={ragDocCount}
        onOpenAuth={() => {
          setAuthMode('login');
          navigateToView('auth', 'Opening Account Switcher...');
        }}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAdminPortal={
          currentUser.role === 'admin' ? () => navigateToView('admin', 'Loading Admin Portal...') : undefined
        }
        onOpenLanding={() => navigateToView('landing', 'Loading Platform Home...')}
        onSignOut={() => {
          authService.signOutWithJwt();
          navigateToView('landing', 'Signing out...');
        }}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden relative max-w-full">
        {/* Presenter Teleprompter & Transcript Sidebar */}
        {presentationMode === 'side-by-side' && (
          <PresenterSidebar
            transcriptHistory={transcriptHistory}
            interimTranscript={interimTranscript}
            isListening={isListening}
            isSimulating={isSimulating}
            activeScenarioId={activeScenarioId}
            isOpen={isSidebarOpen}
            onToggleOpen={() => setIsSidebarOpen((o) => !o)}
            onStartSimulation={handleStartSimulation}
            onStopSimulation={handleStopSimulation}
            onSubmitManualText={(text) => {
              setInterimTranscript(text);
              setTimeout(() => {
                setInterimTranscript('');
                processSentence(text);
              }, 400);
            }}
            onSelectScenario={(sc) => setActiveScenarioId(sc.id)}
            onOpenHistory={() => setIsHistoryOpen(true)}
          />
        )}

        {/* Live Visual Canvas (Supports dragging PDF, DOCX, PPTX, TXT directly onto board) */}
        <main
          className="flex-1 h-full relative overflow-hidden"
          onDragOver={(e) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault();
            }
          }}
          onDrop={handleStudioFileDrop}
        >
          <ConceptCanvas
            nodes={nodes}
            edges={edges}
            layoutMode={layoutMode}
            theme={theme}
            backgroundColor={backgroundColor}
            gridStyle={gridStyle}
            onChangeBackgroundColor={(col) => {
              setBackgroundColor(col);
              if (typeof window !== 'undefined') {
                localStorage.setItem('talkframe_canvas_bg', col);
              }
            }}
            onChangeGridStyle={(style) => {
              setGridStyle(style);
              if (typeof window !== 'undefined') {
                localStorage.setItem('talkframe_canvas_grid', style);
              }
            }}
            focusedNodeId={focusedNodeId}
            interimTranscript={interimTranscript}
            isListening={isListening || isSimulating}
            isProcessingConcept={isProcessingConcept}
            onFocusNode={(id) => setFocusedNodeId(id)}
            onDeleteNode={handleDeleteNode}
            onUpdateNodeLabel={handleUpdateNodeLabel}
            onUpdateNodePosition={handleUpdateNodePosition}
            onManualAddConcept={handleManualAddConcept}
            onAddChildNode={handleOpenAddChild}
            onClearCanvas={handleClearCanvas}
            onOpenAssistant={() => setIsAssistantOpen(true)}
          />

          {/* Interactive Node Inspector Drawer */}
          <NodeInspector
            nodeId={focusedNodeId}
            nodes={nodes}
            edges={edges}
            onClose={() => setFocusedNodeId(null)}
            onAddChild={handleOpenAddChild}
            onDeleteNode={handleDeleteNode}
          />
        </main>
      </div>

      {/* Studio Settings Modal (Role-Gated User vs Admin) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        userRole={currentUser.role}
        onSwitchRole={(role) => authService.switchRole(role)}
        engineMode={engineMode}
        onChangeEngineMode={(mode) => setEngineMode(mode)}
        layoutMode={layoutMode}
        onChangeLayoutMode={(mode) => setLayoutMode(mode)}
        gridStyle={gridStyle}
        onChangeGridStyle={(style) => setGridStyle(style)}
        onClearCanvas={handleClearCanvas}
      />

      {/* User Sign In / Registration Modal & Role Switcher */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          setIsAuthOpen(false);
        }}
      />

      {/* Lecture History & Archive Modal */}
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onRestoreSession={handleRestoreSession}
        currentNodes={nodes}
        currentEdges={edges}
        currentTranscripts={transcriptHistory}
        currentLayout={layoutMode}
        onSaveCurrentSession={handleSaveCurrentSession}
      />

      {/* AI Teaching Assistant Drawer */}
      <TeachingAssistant
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        onGenerateFromText={(text) => {
          setInterimTranscript(text);
          setTimeout(() => {
            setInterimTranscript('');
            processSentence(text);
          }, 350);
        }}
        onClearCanvas={handleClearCanvas}
        onFitView={() => {
          toastService.info('Fit View', 'Canvas centered on screen');
        }}
        onChangeLayout={(mode) => setLayoutMode(mode)}
        onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
        canvasNodes={nodes}
        nodeCount={nodes.length}
      />

      {/* Document Upload & AI RAG Workspace Modal */}
      <KnowledgeBaseModal
        isOpen={isKnowledgeBaseOpen}
        onClose={() => setIsKnowledgeBaseOpen(false)}
        onVisualizeText={handleVisualizeDocumentText}
      />

      {/* Manual Concept Node Insertion Modal */}
      <AddNodeModal
        isOpen={isAddNodeOpen}
        onClose={() => {
          setIsAddNodeOpen(false);
          setTargetParentIdForAdd(undefined);
        }}
        existingNodes={nodes}
        defaultParentId={targetParentIdForAdd}
        onAddNode={handleAddManualNode}
      />

      {/* Keyboard Shortcuts & Presenter Guide Modal */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* Production Toast Notifications */}
      <ToastContainer />
    </div>
  );
}

function getNodeColor(type: NodeType): string {
  switch (type) {
    case 'root':
      return '#6366f1';
    case 'category':
      return '#3b82f6';
    case 'step':
      return '#10b981';
    case 'comparison':
      return '#06b6d4';
    case 'cause':
      return '#f43f5e';
    case 'effect':
      return '#fbbf24';
    case 'property':
      return '#38bdf8';
    default:
      return '#a855f7';
  }
}

export default App;
