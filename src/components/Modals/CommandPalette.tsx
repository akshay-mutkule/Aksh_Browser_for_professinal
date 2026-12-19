import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Zap,
  Sparkles,
  Columns,
  Code2,
  Volume2,
  FileText,
  Scale,
  StickyNote,
  Bookmark,
  History,
  Download,
  Settings,
  ArrowRight,
  Globe,
  Network,
  Maximize2,
  Trash2,
  Cpu,
  Layers,
  Radio,
  Table,
  Bot,
  BookOpen,
  Camera,
  Activity,
  HelpCircle,
  Database,
  Archive,
  Headphones,
  Scissors,
  Copy,
  Check,
  BookmarkPlus,
  Calculator,
  RefreshCw,
  CornerDownLeft,
  GraduationCap,
  ShieldAlert,
  Flag,
  ShieldCheck,
  Workflow,
  Terminal,
  Webhook,
  Brain,
  GitCompare,
  Wrench,
  BrainCircuit,
  Orbit
} from 'lucide-react';
import Markdown from 'react-markdown';
import { Tab, PageContentType } from '../../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  tabs: Tab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onNavigateTab: (tabId: string, url: string) => void;
  onOpenNewTab: (url?: string) => void;
  onToggleSplitScreen: () => void;
  onOpenAiSidebar: () => void;
  onToggleReaderMode: () => void;
  onTriggerSpeech: () => void;
  onOpenInternalView: (view: PageContentType) => void;
  onAutoClusterTabs?: () => void;
  onOpenTour?: () => void;
  onOpenSnapshot?: () => void;
  onOpenPerformance?: () => void;
  onMindmapPage?: () => void;
  onExportMarkdown?: () => void;
  onOpenDataExtractor?: () => void;
  onOpenSessionStash?: () => void;
  onToggleAmbientSound?: () => void;
  onOpenWebClipper?: () => void;
  onOpenQuiz?: () => void;
  onOpenCredibility?: () => void;
  onOpenDiff?: () => void;
  onToggleNeuralIsland?: () => void;
  onSaveAsNote?: (title: string, content: string) => void;
  onOpenTabCosmos?: () => void;
  onOpenAudioStudio?: () => void;
  onOpenTimeMachine?: () => void;
  onOpenCrossExaminer?: () => void;
  onToggleZenMode?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  tabs,
  activeTabId,
  onSelectTab,
  onNavigateTab,
  onOpenNewTab,
  onToggleSplitScreen,
  onOpenAiSidebar,
  onToggleReaderMode,
  onTriggerSpeech,
  onOpenInternalView,
  onAutoClusterTabs,
  onOpenTour,
  onOpenSnapshot,
  onOpenPerformance,
  onMindmapPage,
  onExportMarkdown,
  onOpenDataExtractor,
  onOpenSessionStash,
  onToggleAmbientSound,
  onOpenWebClipper,
  onOpenQuiz,
  onOpenCredibility,
  onOpenDiff,
  onToggleNeuralIsland,
  onSaveAsNote,
  onOpenTabCosmos,
  onOpenAudioStudio,
  onOpenTimeMachine,
  onOpenCrossExaminer,
  onToggleZenMode,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [aiAnswer, setAiAnswer] = useState<{ query: string; text: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setAiAnswer(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Safe arithmetic evaluator
  const getMathResult = (expr: string): string | null => {
    const clean = expr.trim().replace(/^=/, '').trim();
    if (!clean || clean.length < 3) return null;
    // Allow digits, spaces, +, -, *, /, %, (, ), ., ^
    if (!/^[\d\s+\-*/%.()^]+$/.test(clean)) return null;
    // Must contain at least one math operator
    if (!/[+\-*/%.^]/.test(clean)) return null;
    try {
      // Replace ^ with ** for exponentiation
      const sanitized = clean.replace(/\^/g, '**');
      // eslint-disable-next-line no-new-func
      const res = Function(`'use strict'; return (${sanitized})`)();
      if (typeof res === 'number' && !isNaN(res) && isFinite(res)) {
        return res.toLocaleString(undefined, { maximumFractionDigits: 6 });
      }
    } catch {
      return null;
    }
    return null;
  };

  const mathResult = getMathResult(query);

  const handleAskAi = async (userPrompt: string) => {
    const cleanPrompt = userPrompt.replace(/^(!ai|\?)\s*/i, '').trim();
    if (!cleanPrompt) return;
    setIsAiLoading(true);
    setAiAnswer({ query: cleanPrompt, text: '' });
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleanPrompt,
          conversationHistory: [],
          mode: 'general',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnswer({ query: cleanPrompt, text: data.reply || 'No answer returned.' });
      } else {
        setAiAnswer({ query: cleanPrompt, text: 'Unable to reach Aksh AI service.' });
      }
    } catch {
      setAiAnswer({ query: cleanPrompt, text: 'Error contacting AI engine.' });
    } finally {
      setIsAiLoading(false);
    }
  };

  const activeTab = tabs.find((t) => t.id === activeTabId);

  // Define commands
  const allCommands = [
    // Help & Discovery
    {
      id: 'browser-tour',
      title: 'Interactive User Guide & Feature Tour',
      subtitle: 'Learn how to master all AI tools, split screen, and research workflows',
      category: 'Getting Started',
      icon: HelpCircle,
      iconColor: 'text-blue-600',
      action: () => {
        if (onOpenTour) onOpenTour();
        onClose();
      },
    },
    // Advanced Tools
    {
      id: 'ai-web-clipper',
      title: 'AI Web Clipper (Clip to Notes)',
      subtitle: 'Summarize key takeaways, extract academic citations, and save to notes',
      category: 'AI Intelligence',
      icon: Scissors,
      iconColor: 'text-blue-600',
      action: () => {
        if (onOpenWebClipper) onOpenWebClipper();
        onClose();
      },
    },
    {
      id: 'ai-data-extractor',
      title: 'AI Web Scraper & Structured Table Extractor',
      subtitle: 'Extract data tables, resource links, and AI custom schemas to CSV/JSON',
      category: 'Page Tools',
      icon: Database,
      iconColor: 'text-emerald-600',
      action: () => {
        if (onOpenDataExtractor) onOpenDataExtractor();
        onClose();
      },
    },
    {
      id: 'session-stash',
      title: 'Session Stash & Tab Snapshots',
      subtitle: 'Save active tabs as named memory snapshots and restore complete workspaces',
      category: 'Productivity',
      icon: Archive,
      iconColor: 'text-amber-600',
      action: () => {
        if (onOpenSessionStash) onOpenSessionStash();
        onClose();
      },
    },
    {
      id: 'ambient-soundscapes',
      title: 'Focus Ambient Soundscapes',
      subtitle: 'Synthesize gentle rain, ocean waves, brown noise, or 432Hz alpha tones',
      category: 'Productivity',
      icon: Headphones,
      iconColor: 'text-indigo-600',
      action: () => {
        if (onToggleAmbientSound) onToggleAmbientSound();
        onClose();
      },
    },
    {
      id: 'tab-cosmos',
      title: 'Tab Cosmos: 2D Spatial & Semantic Graph',
      subtitle: 'Explore active tabs in an interactive 2D orbital cosmos with memory weights and semantic clusters',
      category: 'Productivity',
      icon: Orbit,
      iconColor: 'text-indigo-500',
      action: () => {
        if (onOpenTabCosmos) onOpenTabCosmos();
        onClose();
      },
    },
    {
      id: 'audio-studio',
      title: 'Dual-Speaker AI Podcast Studio (Alex & Sam)',
      subtitle: 'Turn webpage into an alternating conversational debrief podcast with visual equalizer waveforms',
      category: 'AI Assistant',
      icon: Radio,
      iconColor: 'text-rose-500',
      action: () => {
        if (onOpenAudioStudio) onOpenAudioStudio();
        onClose();
      },
    },
    {
      id: 'time-machine',
      title: 'Semantic Time Machine & Temporal Web Archive',
      subtitle: 'Time-travel on active webpage across historical epochs with side-by-side split slider and semantic drift diffs',
      category: 'Page Tools',
      icon: History,
      iconColor: 'text-indigo-500',
      action: () => {
        if (onOpenTimeMachine) onOpenTimeMachine();
        onClose();
      },
    },
    {
      id: 'system-architecture',
      title: 'System Architecture & Kernel Spec (aksh://system)',
      subtitle: 'High-level architectural blueprint, runtime kernel telemetry, zero-trust security & AI dataflow',
      category: 'Developer',
      icon: Cpu,
      iconColor: 'text-indigo-400',
      action: () => {
        onOpenInternalView('system');
        onClose();
      },
    },
    {
      id: 'neural-crossexam',
      title: 'Neural Cognitive Cross-Examiner (Dual Consensus)',
      subtitle: 'Audit webpage thesis by pitting Strategic Synthesizer against Adversarial Risk Auditor with real-time consensus scoring',
      category: 'AI Superpowers',
      icon: Scale,
      iconColor: 'text-purple-400',
      action: () => {
        if (onOpenCrossExaminer) onOpenCrossExaminer();
        onClose();
      },
    },
    {
      id: 'zen-focus-mode',
      title: 'Zen Hyper-Focus Mode & Ambient Reactor (Alt+Z)',
      subtitle: 'Toggle distraction-free canvas reading, 40Hz Gamma soundscapes, and Pomodoro focus timer',
      category: 'Appearance',
      icon: Maximize2,
      iconColor: 'text-emerald-400',
      action: () => {
        if (onToggleZenMode) onToggleZenMode();
        onClose();
      },
    },
    // Page Tools
    {
      id: 'page-snapshot',
      title: 'Page Snapshot & Gemini AI Vision',
      subtitle: 'Capture high-res viewport and analyze visual diagrams & layout',
      category: 'Page Tools',
      icon: Camera,
      iconColor: 'text-emerald-600',
      action: () => {
        if (onOpenSnapshot) onOpenSnapshot();
        onClose();
      },
    },
    {
      id: 'site-performance',
      title: 'Site Telemetry & Performance HUD',
      subtitle: 'Monitor tab memory, page latency, HTTP/3, and tracker blocks',
      category: 'Developer',
      icon: Activity,
      iconColor: 'text-amber-600',
      action: () => {
        if (onOpenPerformance) onOpenPerformance();
        onClose();
      },
    },
    {
      id: 'page-mindmap',
      title: 'Convert Current Page to Visual Mindmap',
      subtitle: 'Generate hierarchical concept graph nodes from active webpage text',
      category: 'AI Intelligence',
      icon: Network,
      iconColor: 'text-cyan-600',
      action: () => {
        if (onMindmapPage) {
          onMindmapPage();
        } else {
          const topic = activeTab?.title || 'Web Research';
          onOpenNewTab(`aksh://mindmap?topic=${encodeURIComponent(topic)}`);
        }
        onClose();
      },
    },
    {
      id: 'page-quiz',
      title: 'Generate Active Recall Comprehension Quiz (!quiz)',
      subtitle: 'Create interactive multiple-choice test based on active webpage',
      category: 'AI Intelligence',
      icon: GraduationCap,
      iconColor: 'text-emerald-600',
      action: () => {
        if (onOpenQuiz) onOpenQuiz();
        onClose();
      },
    },
    {
      id: 'page-credibility',
      title: 'Audit Page Credibility & Media Bias (!credibility, !bias)',
      subtitle: 'Analyze source reliability, editorial tone, and epistemic signals',
      category: 'AI Intelligence',
      icon: ShieldAlert,
      iconColor: 'text-blue-600',
      action: () => {
        if (onOpenCredibility) onOpenCredibility();
        onClose();
      },
    },
    {
      id: 'page-markdown',
      title: 'Export Active Page as Markdown Dossier',
      subtitle: 'Download structured .md summary document with citations',
      category: 'Productivity',
      icon: FileText,
      iconColor: 'text-rose-600',
      action: () => {
        if (onExportMarkdown) onExportMarkdown();
        onClose();
      },
    },
    // AI Tools
    {
      id: 'neural-island',
      title: 'Toggle Neural Island Dynamic HUD (Ctrl+I)',
      subtitle: 'Dynamic intelligence cockpit with real-time page signals, copilot & actions',
      category: 'AI Intelligence',
      icon: BrainCircuit,
      iconColor: 'text-cyan-500',
      action: () => {
        if (onToggleNeuralIsland) onToggleNeuralIsland();
        onClose();
      },
    },
    {
      id: 'ai-sidebar',
      title: 'Open Aksh AI Co-Pilot',
      subtitle: 'Context-aware chat and synthesis with Gemini 3.7 Flash',
      category: 'AI Intelligence',
      icon: Sparkles,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenAiSidebar();
        onClose();
      },
    },
    {
      id: 'ai-research',
      title: 'Launch AI Deep Research Mode',
      subtitle: 'Multi-source autonomous query synthesis with live web citations',
      category: 'AI Intelligence',
      icon: Zap,
      iconColor: 'text-amber-600',
      action: () => {
        onOpenNewTab('aksh://research');
        onClose();
      },
    },
    {
      id: 'ai-mindmap',
      title: 'Generate Concept Mindmap & Knowledge Graph',
      subtitle: 'Convert current topic into an interactive visual graph',
      category: 'AI Intelligence',
      icon: Network,
      iconColor: 'text-cyan-600',
      action: () => {
        const topic = activeTab?.title || 'Artificial Intelligence 2026';
        onOpenNewTab(`aksh://mindmap?topic=${encodeURIComponent(topic)}`);
        onClose();
      },
    },
    {
      id: 'ai-devtools-agent',
      title: 'Launch Autonomous Web Agent & DOM Inspector',
      subtitle: 'AI DOM exploration, goal execution & security audit in DevTools',
      category: 'Developer',
      icon: Bot,
      iconColor: 'text-purple-600',
      action: () => {
        onOpenNewTab('aksh://devtools');
        onClose();
      },
    },
    {
      id: 'view-flags',
      title: 'Open Experimental Browser Flags & Labs (aksh://flags)',
      subtitle: 'Enable neural pre-fetching, post-quantum TLS 1.3, V8 tuning & UI labs',
      category: 'Advanced & System',
      icon: Flag,
      iconColor: 'text-purple-600',
      action: () => {
        onOpenInternalView('flags');
        onClose();
      },
    },
    {
      id: 'view-tasks',
      title: 'Open Process & Memory Task Manager (aksh://tasks)',
      subtitle: 'Monitor live RAM footprint, CPU load & hibernate background tabs (Shift+Esc)',
      category: 'Advanced & System',
      icon: Cpu,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenInternalView('tasks');
        onClose();
      },
    },
    {
      id: 'view-scripts',
      title: 'Userscript & Style Injector Engine (aksh://scripts)',
      subtitle: 'Manage, edit & inject live JS/CSS scripts and styles into pages',
      category: 'Advanced & System',
      icon: Code2,
      iconColor: 'text-purple-600',
      action: () => {
        onOpenInternalView('scripts');
        onClose();
      },
    },
    {
      id: 'view-security',
      title: 'Quantum Security & Shield Inspector (aksh://security)',
      subtitle: 'Kyber-768 post-quantum TLS ciphers, fingerprint shields & CSP audit',
      category: 'Advanced & System',
      icon: ShieldCheck,
      iconColor: 'text-emerald-600',
      action: () => {
        onOpenInternalView('security');
        onClose();
      },
    },
    {
      id: 'view-agent',
      title: 'Autonomous Web Research Agent Studio (aksh://agent)',
      subtitle: 'Deep multi-phase autonomous agent command center with reasoning scratchpad',
      category: 'AI Assistant',
      icon: Bot,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenInternalView('agent');
        onClose();
      },
    },
    {
      id: 'view-canvas',
      title: 'Neural Spatial Knowledge Canvas (aksh://canvas)',
      subtitle: 'Interactive 2D spatial canvas mapping tabs, AI insights, and connected research nodes',
      category: 'AI Assistant',
      icon: Network,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenInternalView('canvas');
        onClose();
      },
    },
    {
      id: 'view-matrix',
      title: 'Multi-Model Intelligence & Benchmarking Matrix (aksh://matrix)',
      subtitle: 'Parallel side-by-side prompt execution across Gemini 3.7, 2.5 Pro, and 2.5 Flash',
      category: 'AI Assistant',
      icon: Scale,
      iconColor: 'text-blue-600',
      action: () => {
        onOpenInternalView('matrix');
        onClose();
      },
    },
    {
      id: 'view-workflows',
      title: 'Autonomous Workflow & Macro Studio (aksh://workflows)',
      subtitle: 'Multi-step web automation, scheduled intelligence pipelines & Gemini agent execution',
      category: 'Automation',
      icon: Workflow,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenInternalView('workflows');
        onClose();
      },
    },
    {
      id: 'view-terminal',
      title: 'Omni Neural Terminal & Browser CLI (` or aksh://terminal)',
      subtitle: 'Drop-down cyberpunk Quake/Warp shell for direct browser control, crawling & benchmark execution',
      category: 'Automation',
      icon: Terminal,
      iconColor: 'text-cyan-500',
      action: () => {
        onOpenInternalView('terminal');
        onClose();
      },
    },
    {
      id: 'view-sandbox',
      title: 'AI Live Code Sandbox & Compiler (aksh://sandbox)',
      subtitle: 'In-browser multi-language live code sandbox with Gemini Code Doctor and Big-O analyzer',
      category: 'Developer & Code',
      icon: Code2,
      iconColor: 'text-cyan-400',
      action: () => {
        onOpenInternalView('sandbox');
        onClose();
      },
    },
    {
      id: 'view-apibuilder',
      title: 'Instant API & Endpoint Generator (aksh://apibuilder)',
      subtitle: 'Transform any web page into a mock REST API, TypeScript SDK types & OpenAPI schema',
      category: 'Developer & Code',
      icon: Webhook,
      iconColor: 'text-purple-400',
      action: () => {
        onOpenInternalView('apibuilder');
        onClose();
      },
    },
    {
      id: 'view-memory',
      title: 'Neural Memory Vault & Second Brain (aksh://memory)',
      subtitle: 'Continuous associative knowledge graph, semantic recall & cross-session synthesis',
      category: 'AI Intelligence',
      icon: Brain,
      iconColor: 'text-indigo-400',
      action: () => {
        onOpenInternalView('memory');
        onClose();
      },
    },
    {
      id: 'view-diff',
      title: 'Semantic Diff & Page Evolution Studio (aksh://diff)',
      subtitle: 'Analyze architectural shifts, pricing revisions & specification deltas with AI',
      category: 'AI Intelligence',
      icon: GitCompare,
      iconColor: 'text-cyan-400',
      action: () => {
        onOpenInternalView('diff');
        onClose();
      },
    },
    {
      id: 'view-tools',
      title: 'Micro-Tool Studio & Utility Lab (aksh://tools)',
      subtitle: 'JWT, Regex, Hashes, WCAG contrast, epoch conversions & Gemini prompt-to-app generator',
      category: 'Developer & Code',
      icon: Wrench,
      iconColor: 'text-cyan-400',
      action: () => {
        onOpenInternalView('tools');
        onClose();
      },
    },
    {
      id: 'view-network',
      title: 'Network Radar & Proxy Interceptor Studio (aksh://network)',
      subtitle: 'Live traffic stream, mock response rules, simulated latency throttles & AI privacy audit',
      category: 'Developer & Code',
      icon: Radio,
      iconColor: 'text-blue-400',
      action: () => {
        onOpenInternalView('network');
        onClose();
      },
    },
    {
      id: 'modal-diff-active',
      title: 'Compare Active Tab With Another Tab (Delta Inspector)',
      subtitle: 'Quick modal diff comparison between current page and any open tab',
      category: 'AI Intelligence',
      icon: GitCompare,
      iconColor: 'text-cyan-500',
      action: () => {
        if (onOpenDiff) onOpenDiff();
        onClose();
      },
    },
    {
      id: 'ai-organize-tabs',
      title: 'AI Smart Tab Workspaces & Auto-Grouping',
      subtitle: 'Cluster open tabs into semantic workspaces with custom labels',
      category: 'Workspace',
      icon: Layers,
      iconColor: 'text-blue-600',
      action: () => {
        if (onAutoClusterTabs) {
          onAutoClusterTabs();
        }
        onClose();
      },
    },
    {
      id: 'ai-tts',
      title: 'Read Aloud Webpage (Text-to-Speech)',
      subtitle: 'Listen to the active page content with speech synthesis',
      category: 'Audio & Accessibility',
      icon: Volume2,
      iconColor: 'text-emerald-600',
      action: () => {
        onTriggerSpeech();
        onClose();
      },
    },
    {
      id: 'ai-devtools',
      title: 'Open AI DevTools & DOM Security Inspector',
      subtitle: 'Live network requests, DOM tree, security audit & code intelligence',
      category: 'Developer',
      icon: Code2,
      iconColor: 'text-blue-600',
      action: () => {
        onOpenNewTab('aksh://devtools');
        onClose();
      },
    },
    {
      id: 'split-screen',
      title: 'Toggle Split-Screen Multitasking (Dual-Pane)',
      subtitle: 'Browse two tabs side-by-side with cross-tab AI comparison',
      category: 'Workspace',
      icon: Columns,
      iconColor: 'text-purple-600',
      action: () => {
        onToggleSplitScreen();
        onClose();
      },
    },
    {
      id: 'reader-mode',
      title: 'Toggle Distraction-Free Reader Mode',
      subtitle: 'Clean article layout stripping ads and clutter',
      category: 'Browser',
      icon: FileText,
      iconColor: 'text-slate-600',
      action: () => {
        onToggleReaderMode();
        onClose();
      },
    },
    {
      id: 'product-compare',
      title: 'AI Product Comparison & Decision Matrix',
      subtitle: 'Compare hardware specifications & benchmark ratings',
      category: 'AI Intelligence',
      icon: Scale,
      iconColor: 'text-pink-600',
      action: () => {
        onOpenNewTab('aksh://comparison');
        onClose();
      },
    },
    {
      id: 'notes-kb',
      title: 'Open AI Notes & Knowledge Base',
      subtitle: 'Cornell notes, saved dossiers & markdown exporter',
      category: 'Knowledge',
      icon: StickyNote,
      iconColor: 'text-amber-600',
      action: () => {
        onOpenNewTab('aksh://notes');
        onClose();
      },
    },
    {
      id: 'view-bookmarks',
      title: 'Open Bookmarks Manager',
      subtitle: 'Organized folders, tags and saved links',
      category: 'Browser',
      icon: Bookmark,
      iconColor: 'text-amber-600',
      action: () => {
        onOpenNewTab('aksh://bookmarks');
        onClose();
      },
    },
    {
      id: 'view-history',
      title: 'Open Browsing History',
      subtitle: 'Chronological timeline of visited URLs',
      category: 'Browser',
      icon: History,
      iconColor: 'text-blue-600',
      action: () => {
        onOpenNewTab('aksh://history');
        onClose();
      },
    },
    {
      id: 'view-downloads',
      title: 'Open Downloads Manager',
      subtitle: 'Active and completed file downloads',
      category: 'Browser',
      icon: Download,
      iconColor: 'text-emerald-600',
      action: () => {
        onOpenNewTab('aksh://downloads');
        onClose();
      },
    },
    {
      id: 'view-settings',
      title: 'Open Advanced Browser & AI Settings (!settings, !pref)',
      subtitle: 'Themes, Gemini 3.7 models, privacy shields, memory saver & backups',
      category: 'System',
      icon: Settings,
      iconColor: 'text-indigo-600',
      action: () => {
        onOpenNewTab('aksh://settings');
        onClose();
      },
    },
    {
      id: 'view-readme',
      title: 'Open System Documentation & README',
      subtitle: 'Interactive architectural manual, API specs & feature guide',
      category: 'Help & Docs',
      icon: BookOpen,
      iconColor: 'text-blue-600',
      action: () => {
        onOpenNewTab('aksh://readme');
        onClose();
      },
    },
  ];

  // Also include open tabs in search results
  const tabCommands = tabs.map((t) => ({
    id: `tab-${t.id}`,
    title: t.title,
    subtitle: t.url,
    category: 'Open Tabs',
    icon: Globe,
    iconColor: 'text-blue-600',
    action: () => {
      onSelectTab(t.id);
      onClose();
    },
  }));

  const allItems = [...allCommands, ...tabCommands];

  // Dynamic AI & Bang commands when user types
  const dynamicCommands = [];
  const trimmed = query.trim();

  if (trimmed) {
    if (trimmed.startsWith('!research ')) {
      const topic = trimmed.replace(/^!research\s+/i, '');
      dynamicCommands.push({
        id: 'bang-research',
        title: `Deep Research: "${topic}"`,
        subtitle: 'Multi-source autonomous synthesis with search grounding',
        category: 'AI Quick Bang',
        icon: Zap,
        iconColor: 'text-amber-600',
        action: () => {
          onNavigateTab(activeTabId, `aksh://research?q=${encodeURIComponent(topic)}`);
          onClose();
        },
      });
    } else if (trimmed.startsWith('!mindmap ')) {
      const topic = trimmed.replace(/^!mindmap\s+/i, '');
      dynamicCommands.push({
        id: 'bang-mindmap',
        title: `Generate Mindmap: "${topic}"`,
        subtitle: 'Interactive topological knowledge graph & sub-concept branching',
        category: 'AI Quick Bang',
        icon: Network,
        iconColor: 'text-cyan-600',
        action: () => {
          onNavigateTab(activeTabId, `aksh://mindmap?topic=${encodeURIComponent(topic)}`);
          onClose();
        },
      });
    } else if (trimmed.startsWith('!compare ')) {
      const items = trimmed.replace(/^!compare\s+/i, '');
      dynamicCommands.push({
        id: 'bang-compare',
        title: `Compare Products/Tech: "${items}"`,
        subtitle: 'Head-to-head specifications matrix & buyer verdict',
        category: 'AI Quick Bang',
        icon: Scale,
        iconColor: 'text-pink-600',
        action: () => {
          onNavigateTab(activeTabId, `aksh://comparison`);
          onClose();
        },
      });
    } else {
      // General Instant AI Ask item
      dynamicCommands.push({
        id: 'ask-gemini-instant',
        title: `Ask Aksh AI: "${trimmed.replace(/^(!ai|\?)\s*/i, '')}"`,
        subtitle: 'Instant Gemini 3.7 streaming answer with markdown synthesis',
        category: 'AI Intelligence',
        icon: Sparkles,
        iconColor: 'text-blue-600',
        action: () => handleAskAi(trimmed),
      });

      // Direct to Google Search option
      dynamicCommands.push({
        id: 'direct-to-google',
        title: `Search on Google: "${trimmed}"`,
        subtitle: 'Direct query to live Google Search index',
        category: 'Web Search',
        icon: Globe,
        iconColor: 'text-blue-600',
        action: () => {
          onNavigateTab(activeTabId, `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`);
          onClose();
        },
      });
    }
  }

  const baseFiltered = trimmed
    ? allItems.filter(
        (item) =>
          item.title.toLowerCase().includes(trimmed.toLowerCase()) ||
          item.subtitle.toLowerCase().includes(trimmed.toLowerCase()) ||
          item.category.toLowerCase().includes(trimmed.toLowerCase())
      )
    : allItems;

  const filteredItems = [...dynamicCommands, ...baseFiltered];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      } else if (query.trim()) {
        // Direct navigate or search
        onOpenNewTab(
          query.startsWith('http') || query.startsWith('aksh://')
            ? query
            : `https://www.google.com/search?q=${encodeURIComponent(query)}`
        );
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-start justify-center pt-20 px-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -10 }}
        transition={{ duration: 0.15 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh] text-[var(--aksh-text)]"
      >
        {/* Search Header */}
        <div className="p-3.5 border-b border-[var(--aksh-border)] flex items-center gap-3 bg-[var(--aksh-chrome)]">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-500 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, ask Aksh AI, or use !research, !mindmap, !compare..."
            className="w-full bg-transparent text-[var(--aksh-text)] placeholder-[var(--aksh-muted)] text-sm font-medium focus:outline-none"
          />
          <kbd className="px-2 py-0.5 rounded-lg bg-[var(--aksh-surface)] border border-[var(--aksh-border)] text-[10px] text-[var(--aksh-muted)] font-mono font-bold">
            ESC
          </kbd>
        </div>

        {/* Live Math Calculator Result Card */}
        {mathResult && (
          <div className="mx-3.5 mt-2.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-[var(--aksh-text)] text-xs">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-500" />
              <span className="text-[var(--aksh-muted)] font-mono">{query.trim()} =</span>
              <span className="font-mono font-extrabold text-sm text-emerald-500">{mathResult}</span>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(mathResult);
                setAiCopied(true);
                setTimeout(() => setAiCopied(false), 2000);
              }}
              className="px-2 py-1 rounded-md bg-[var(--aksh-surface)] border border-[var(--aksh-border)] text-[10px] font-bold text-emerald-500 hover:bg-[var(--aksh-surface-hover)] cursor-pointer"
            >
              {aiCopied ? 'Copied!' : 'Copy Result'}
            </button>
          </div>
        )}

        {/* Live AI Quick Answer Card */}
        {aiAnswer && (
          <div className="mx-3.5 mt-2.5 p-3.5 rounded-xl bg-slate-900 text-white space-y-2.5 shadow-lg border border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 truncate pr-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="text-xs font-bold text-blue-300 shrink-0">Aksh AI Answer</span>
                <span className="text-[10px] text-slate-400 font-mono truncate">"{aiAnswer.query}"</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(aiAnswer.text);
                    setAiCopied(true);
                    setTimeout(() => setAiCopied(false), 2000);
                  }}
                  className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Copy Answer"
                >
                  {aiCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                {onSaveAsNote && (
                  <button
                    onClick={() => {
                      onSaveAsNote(`AI Q&A: ${aiAnswer.query}`, aiAnswer.text);
                      setAiSaved(true);
                      setTimeout(() => setAiSaved(false), 2500);
                    }}
                    className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Save to AI Notes"
                  >
                    {aiSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={() => {
                    onOpenAiSidebar();
                    onClose();
                  }}
                  className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                >
                  Ask in Sidebar →
                </button>
              </div>
            </div>
            <div className="text-xs text-slate-200 leading-relaxed max-h-48 overflow-y-auto pr-1">
              {isAiLoading ? (
                <div className="flex items-center gap-2 py-4 justify-center text-blue-300">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                  <span className="text-xs font-medium">Synthesizing instant response...</span>
                </div>
              ) : (
                <div className="markdown-body text-slate-200 text-xs">
                  <Markdown>{aiAnswer.text}</Markdown>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 select-none">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Search className="w-8 h-8 text-[var(--aksh-muted)] mx-auto" />
              <p className="text-sm font-bold text-[var(--aksh-text)]">No matching commands found</p>
              <p className="text-xs text-[var(--aksh-muted)]">
                Press <kbd className="px-1.5 py-0.5 bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] rounded font-mono text-[var(--aksh-text)] font-bold">Enter</kbd> to search Google or navigate to "{query}"
              </p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const ItemIcon = item.icon;
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    if (isSelected && el) {
                      el.scrollIntoView({ block: 'nearest' });
                    }
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`p-2.5 rounded-xl cursor-pointer flex items-center justify-between transition-all ${
                    isSelected
                      ? 'bg-blue-500/12 border border-blue-500/30 text-[var(--aksh-text)]'
                      : 'hover:bg-[var(--aksh-surface-hover)] border border-transparent text-[var(--aksh-text)]'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <div
                      className={`w-7 h-7 rounded-lg bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] flex items-center justify-center shrink-0 ${item.iconColor}`}
                    >
                      <ItemIcon className="w-3.5 h-3.5" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-bold text-[var(--aksh-text)] truncate flex items-center gap-2">
                        <span>{item.title}</span>
                        {item.category && (
                          <span className="text-[10px] text-[var(--aksh-muted)] font-mono font-normal">
                            · {item.category}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--aksh-muted)] truncate font-normal">{item.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-3">
                    {isSelected && (
                      <span className="text-[11px] font-bold text-blue-500 flex items-center gap-1">
                        <span>Execute</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-3.5 py-2.5 bg-[var(--aksh-chrome)] border-t border-[var(--aksh-border)] flex items-center justify-between text-[11px] text-[var(--aksh-muted)]">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded text-[var(--aksh-text)] font-mono font-bold">↑↓</kbd> to navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded text-[var(--aksh-text)] font-mono font-bold">↵</kbd> to select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded text-[var(--aksh-text)] font-mono font-bold">esc</kbd> to dismiss
            </span>
          </div>
          <div className="font-mono text-[var(--aksh-muted)] font-medium">{filteredItems.length} commands</div>
        </div>
      </motion.div>
    </div>
  );
};

