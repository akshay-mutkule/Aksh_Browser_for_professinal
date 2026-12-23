import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Sparkles,
  Zap,
  Network,
  FileText,
  Scale,
  ArrowRight,
  Code,
  Laptop,
  BookOpen,
  HelpCircle,
  Play,
  Globe,
  StickyNote,
  Bookmark,
  History,
  Download,
  Settings,
  Clock,
  Plus,
  X,
  Check,
  RefreshCw,
  Radio,
  Layers,
  Flame,
  BookmarkCheck,
  Mic,
  Camera,
  Workflow,
  Terminal,
  Code2,
  Webhook,
  Brain,
  GitCompare,
  Wrench,
  Menu,
  ChevronDown,
  ChevronUp,
  Bot,
  Calculator,
  Command,
  Maximize2,
  GraduationCap,
  Newspaper
} from 'lucide-react';
import { SPEED_DIAL_SHORTCUTS } from '../../data/mockWebsites';
import { Bookmark as BookmarkType, HistoryItem, BrowserSettings } from '../../types';
import { resolveSearchOrUrl } from '../../utils/searchRouter';
import { evaluateSmartOmni } from '../../utils/smartOmni';

interface BriefingItem {
  id: string;
  tag: string;
  title: string;
  summary: string;
  query: string;
  sourceUrl?: string;
}

const DEFAULT_BRIEFINGS: BriefingItem[] = [
  {
    id: 'b-1',
    tag: 'Frontier AI',
    title: 'Autonomous Multi-Agent Orchestration & Reasoning',
    summary: 'Next-generation reasoning architectures utilizing verifiable tool chains and persistent agent memory patterns.',
    query: 'Autonomous AI agent architectures reasoning models',
    sourceUrl: 'https://en.wikipedia.org/wiki/Artificial_intelligence',
  },
  {
    id: 'b-2',
    tag: 'Web Engineering',
    title: 'Local-First Runtimes & WebGPU Accelerated Compute',
    summary: 'Direct client-side model inference and offline-first zero-latency synchronization frameworks transforming web browsers.',
    query: 'Local-first software WebGPU browser inference',
    sourceUrl: 'https://developer.mozilla.org',
  },
  {
    id: 'b-3',
    tag: 'Deep Tech',
    title: 'Quantum Advantage & Topological Error Correction',
    summary: 'Recent hardware benchmarks demonstrating quantum error mitigation in high-qubit logical processors.',
    query: 'Quantum error correction quantum computing breakthrough',
    sourceUrl: 'https://github.com',
  },
];

const THEME_SWATCHES: Array<{ id: BrowserSettings['theme']; label: string; color: string; gradient: string }> = [
  { id: 'light', label: 'Prism Light', color: '#3b82f6', gradient: 'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)' },
  { id: 'sunset', label: 'Sunset Pop', color: '#f97316', gradient: 'linear-gradient(135deg, #f59e0b, #f97316, #f43f5e)' },
  { id: 'aurora', label: 'Aurora Glow', color: '#14b8a6', gradient: 'linear-gradient(135deg, #10b981, #06b6d4, #a855f7)' },
  { id: 'cyber', label: 'Cyber Violet', color: '#c084fc', gradient: 'linear-gradient(135deg, #22d3ee, #c084fc, #f472b6)' },
  { id: 'dark', label: 'Midnight Prism', color: '#38bdf8', gradient: 'linear-gradient(135deg, #0f172a, #38bdf8, #a78bfa)' },
  { id: 'nord', label: 'Arctic Nord', color: '#88c0d0', gradient: 'linear-gradient(135deg, #88c0d0, #b48ead, #a3be8c)' },
  { id: 'solarized', label: 'Warm Solarized', color: '#cb4b16', gradient: 'linear-gradient(135deg, #268bd2, #2aa198, #cb4b16)' },
  { id: 'oled', label: 'Pure OLED', color: '#10b981', gradient: 'linear-gradient(135deg, #000000, #10b981, #06b6d4)' },
];

interface NewTabProps {
  onNavigate: (url: string) => void;
  bookmarks: BookmarkType[];
  history?: HistoryItem[];
  onOpenResearch: (query: string) => void;
  onOpenPdf: (pdfId: string) => void;
  onOpenTour?: () => void;
  onSaveAsNote?: (title: string, content: string, sourceUrl?: string) => void;
  onToggleVoiceHud?: () => void;
  onToggleOmniTerminal?: () => void;
  onOpenCrossTabSynthesis?: () => void;
  onOpenCrossExaminer?: () => void;
  onToggleZenMode?: () => void;
  currentTheme?: BrowserSettings['theme'];
  onChangeTheme?: (theme: BrowserSettings['theme']) => void;
  openTabsCount?: number;
  onOpenCommandPalette?: () => void;
}

export const NewTab: React.FC<NewTabProps> = ({
  onNavigate,
  bookmarks,
  history = [],
  onOpenResearch,
  onOpenTour,
  onSaveAsNote,
  onToggleVoiceHud,
  onToggleOmniTerminal,
  onOpenCrossTabSynthesis,
  onOpenCrossExaminer,
  onToggleZenMode,
  currentTheme = 'light',
  onChangeTheme,
  openTabsCount = 1,
  onOpenCommandPalette,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [searchMode, setSearchMode] = useState<'google' | 'ai' | 'agent' | 'scholar' | 'news'>('google');
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDateLabel, setCurrentDateLabel] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Welcome');
  const [copiedResult, setCopiedResult] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const smartOmniResult = useMemo(() => {
    return evaluateSmartOmni(searchInput);
  }, [searchInput]);

  const [customShortcuts, setCustomShortcuts] = useState<Array<{ id: string; title: string; url: string; icon: string }>>(() => {
    try {
      const saved = localStorage.getItem('aksh_custom_speeddials');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showAddShortcut, setShowAddShortcut] = useState(false);
  const [newShortcutTitle, setNewShortcutTitle] = useState('');
  const [newShortcutUrl, setNewShortcutUrl] = useState('');

  // Persistent Recent Searches
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aksh_recent_searches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Aksh Lens Visual Studio Modal State
  const [showLensModal, setShowLensModal] = useState(false);
  const [lensQuery, setLensQuery] = useState('');
  const [lensImageUrl, setLensImageUrl] = useState('');
  const [lensPreviewName, setLensPreviewName] = useState('');
  const [lensAnalysis, setLensAnalysis] = useState<string | null>(null);
  const [isAnalyzingLens, setIsAnalyzingLens] = useState(false);

  const recordSearch = (queryText: string) => {
    const clean = queryText.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem('aksh_recent_searches', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const removeRecentSearch = (queryText: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== queryText);
      try {
        localStorage.setItem('aksh_recent_searches', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleAnalyzeLens = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const subject = lensQuery.trim() || lensPreviewName.trim() || lensImageUrl.trim();
    if (!subject) return;
    setIsAnalyzingLens(true);
    setLensAnalysis(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Act as Aksh Lens visual research assistant. Briefly identify key entities, likely context, and 3 smart follow-up search queries for this visual target: "${subject}".${lensImageUrl ? ` Reference image URL: ${lensImageUrl}` : ''}`,
          conversationHistory: [],
          mode: 'general',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLensAnalysis(data.reply || 'No visual analysis returned.');
      } else {
        setLensAnalysis('Visual analysis is temporarily unavailable. Try opening a web search instead.');
      }
    } catch {
      setLensAnalysis('Could not connect to Aksh AI analysis service.');
    } finally {
      setIsAnalyzingLens(false);
    }
  };

  // Keep home page serene and uncluttered by default
  const [showExtendedDrawer, setShowExtendedDrawer] = useState(false);
  const [drawerCategory, setDrawerCategory] = useState<'all' | 'apps' | 'radar' | 'scratchpad' | 'trending'>('all');
  const [drawerFilter, setDrawerFilter] = useState('');

  const [scratchpadText, setScratchpadText] = useState(() => {
    return localStorage.getItem('aksh_quick_scratchpad') || '';
  });
  const [scratchpadSaved, setScratchpadSaved] = useState(false);

  const [briefings, setBriefings] = useState<BriefingItem[]>(() => {
    try {
      const saved = localStorage.getItem('aksh_ai_daily_briefings');
      return saved ? JSON.parse(saved) : DEFAULT_BRIEFINGS;
    } catch {
      return DEFAULT_BRIEFINGS;
    }
  });
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState(false);
  const [briefingSaved, setBriefingSaved] = useState(false);

  // Focus search input when pressing '/' anywhere outside inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement)?.isContentEditable)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRefreshBriefing = async () => {
    setIsGeneratingBriefing(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message:
            'Generate 3 timely, high-impact technology & research intelligence briefing cards for today. Format strictly as JSON array of objects with keys: "id" (string), "tag" (2 words max e.g. "Frontier AI", "Biotech"), "title" (concise headline), "summary" (1-2 sentences), "query" (suggested search query). Output only JSON.',
          conversationHistory: [],
          mode: 'general',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const clean = (data.reply || '').replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(clean);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBriefings(parsed);
          localStorage.setItem('aksh_ai_daily_briefings', JSON.stringify(parsed));
        }
      }
    } catch {
      const rotated = [...briefings.slice(1), briefings[0]];
      setBriefings(rotated);
    } finally {
      setIsGeneratingBriefing(false);
    }
  };

  const handleSaveBriefingToNotes = () => {
    if (!onSaveAsNote || briefings.length === 0) return;
    const title = `AI Daily Intelligence Briefing - ${new Date().toLocaleDateString()}`;
    let md = `# ${title}\n\n`;
    briefings.forEach((b, i) => {
      md += `### ${i + 1}. [${b.tag}] ${b.title}\n`;
      md += `${b.summary}\n\n`;
      md += `Suggested query: \`${b.query}\`\n\n`;
    });
    onSaveAsNote(title, md, 'aksh://newtab');
    setBriefingSaved(true);
    setTimeout(() => setBriefingSaved(false), 2500);
  };

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setCurrentDateLabel(
        now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
      );
      const hour = now.getHours();
      if (hour < 12) setGreeting('Good morning');
      else if (hour < 18) setGreeting('Good afternoon');
      else setGreeting('Good evening');
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleSaveScratchpad = () => {
    if (!scratchpadText.trim()) return;
    localStorage.setItem('aksh_quick_scratchpad', scratchpadText);
    if (onSaveAsNote) {
      onSaveAsNote('Quick Scratchpad Note', scratchpadText, 'aksh://newtab');
      setScratchpadSaved(true);
      setTimeout(() => setScratchpadSaved(false), 2500);
    }
  };

  const handleAddCustomShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShortcutTitle.trim() || !newShortcutUrl.trim()) return;
    let url = newShortcutUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('aksh://')) {
      url = 'https://' + url;
    }
    const newItem = {
      id: `shortcut-${Date.now()}`,
      title: newShortcutTitle.trim(),
      url,
      icon: 'Globe',
    };
    const updated = [...customShortcuts, newItem];
    setCustomShortcuts(updated);
    try {
      localStorage.setItem('aksh_custom_speeddials', JSON.stringify(updated));
    } catch {}
    setNewShortcutTitle('');
    setNewShortcutUrl('');
    setShowAddShortcut(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    recordSearch(q);

    if (smartOmniResult) {
      if (smartOmniResult.targetUrl === 'action:voice') {
        if (onToggleVoiceHud) onToggleVoiceHud();
        else handleTriggerVoiceSearch();
        return;
      }
      if (smartOmniResult.targetUrl === 'action:synth') {
        if (onOpenCrossTabSynthesis) onOpenCrossTabSynthesis();
        return;
      }
      if (smartOmniResult.type === 'bang' && smartOmniResult.targetUrl) {
        onNavigate(smartOmniResult.targetUrl);
        return;
      }
    }

    if (searchMode === 'agent' || q.startsWith('!agent ') || q.startsWith('!swarm ') || q.startsWith('!auto ')) {
      const cleanQ = q.replace(/^!(agent|swarm|auto)\s+/, '');
      onNavigate(cleanQ ? `aksh://agent?goal=${encodeURIComponent(cleanQ)}` : 'aksh://agent');
      return;
    }

    if (searchMode === 'ai' || q.startsWith('!ai ') || q.startsWith('!gemini ')) {
      const cleanQ = q.replace(/^!(ai|gemini)\s+/, '');
      onNavigate(`aksh://research?q=${encodeURIComponent(cleanQ)}`);
      return;
    }

    if (searchMode === 'scholar') {
      onNavigate(`https://scholar.google.com/scholar?q=${encodeURIComponent(q)}`);
      return;
    }

    if (searchMode === 'news') {
      onNavigate(`https://news.google.com/search?q=${encodeURIComponent(q)}`);
      return;
    }

    if (q.startsWith('!mindmap ') || q.startsWith('!m ')) {
      onNavigate(`aksh://mindmap?topic=${encodeURIComponent(q.replace(/^!(mindmap|m)\s+/, ''))}`);
      return;
    }

    if (q.startsWith('!code') || q.startsWith('!sandbox') || q.startsWith('!repl')) {
      onNavigate('aksh://sandbox');
      return;
    }

    if (q.startsWith('!term') || q.startsWith('!cli') || q.startsWith('!sh')) {
      if (onToggleOmniTerminal) {
        onToggleOmniTerminal();
        return;
      }
      onNavigate('aksh://terminal');
      return;
    }

    if (q.startsWith('!vault') || q.startsWith('!memory')) {
      const cleanQ = q.replace(/^!(vault|memory)\s*/, '');
      onNavigate(cleanQ ? `aksh://memory?q=${encodeURIComponent(cleanQ)}` : 'aksh://memory');
      return;
    }

    if (q.startsWith('!diff')) {
      onNavigate('aksh://diff');
      return;
    }

    if (q.startsWith('!tools') || q.startsWith('!toolbox')) {
      onNavigate('aksh://tools');
      return;
    }

    if (q.startsWith('!network') || q.startsWith('!radar')) {
      onNavigate('aksh://network');
      return;
    }

    if (q.startsWith('!api')) {
      onNavigate('aksh://apibuilder');
      return;
    }

    if (q.startsWith('!matrix') || q.startsWith('!models')) {
      onNavigate('aksh://matrix');
      return;
    }

    if (q.startsWith('!system') || q.startsWith('!arch') || q.startsWith('!kernel')) {
      onNavigate('aksh://system');
      return;
    }

    if (q.startsWith('!crossexam') || q.startsWith('!consensus')) {
      if (onOpenCrossExaminer) onOpenCrossExaminer();
      return;
    }

    if (q.startsWith('!synth') || q.startsWith('!synapse') || q.startsWith('!dossier')) {
      if (onOpenCrossTabSynthesis) onOpenCrossTabSynthesis();
      return;
    }

    if (q.startsWith('!zen')) {
      if (onToggleZenMode) onToggleZenMode();
      return;
    }

    const resolution = resolveSearchOrUrl(q, { bookmarks, history });
    onNavigate(resolution.targetUrl);
  };

  const handleTriggerVoiceSearch = () => {
    if (onToggleVoiceHud) {
      onToggleVoiceHud();
      return;
    }
    setVoiceError(null);
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Speech recognition is unavailable in this browser context.');
      setTimeout(() => setVoiceError(null), 3500);
      return;
    }

    try {
      setIsListeningVoice(true);
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (evt: any) => {
        const text = evt.results[0][0].transcript;
        setSearchInput(text);
        setIsListeningVoice(false);
        onNavigate(`https://www.google.com/search?q=${encodeURIComponent(text)}`);
      };
      rec.onerror = () => {
        setIsListeningVoice(false);
        setVoiceError('Microphone capture was interrupted or denied.');
        setTimeout(() => setVoiceError(null), 3500);
      };
      rec.onend = () => setIsListeningVoice(false);
      rec.start();
    } catch {
      setIsListeningVoice(false);
      setVoiceError('Could not initialize microphone dictation.');
      setTimeout(() => setVoiceError(null), 3500);
    }
  };

  const getShortcutIcon = (iconName: string) => {
    switch (iconName) {
      case 'Zap':
        return <Zap className="w-5 h-5 text-white" />;
      case 'Network':
        return <Network className="w-5 h-5 text-white" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-white" />;
      case 'Scale':
        return <Scale className="w-5 h-5 text-white" />;
      case 'StickyNote':
        return <StickyNote className="w-5 h-5 text-white" />;
      case 'Bookmark':
        return <Bookmark className="w-5 h-5 text-white" />;
      case 'History':
        return <History className="w-5 h-5 text-white" />;
      case 'Download':
        return <Download className="w-5 h-5 text-white" />;
      case 'Settings':
        return <Settings className="w-5 h-5 text-white" />;
      case 'Play':
        return <Play className="w-5 h-5 text-white" />;
      case 'Globe':
        return <Globe className="w-5 h-5 text-white" />;
      case 'Code':
        return <Code className="w-5 h-5 text-white" />;
      case 'Laptop':
        return <Laptop className="w-5 h-5 text-white" />;
      case 'BookOpen':
        return <BookOpen className="w-5 h-5 text-white" />;
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 text-white" />;
      case 'Workflow':
        return <Workflow className="w-5 h-5 text-white" />;
      case 'Terminal':
        return <Terminal className="w-5 h-5 text-white" />;
      case 'Code2':
        return <Code2 className="w-5 h-5 text-white" />;
      case 'Webhook':
        return <Webhook className="w-5 h-5 text-white" />;
      case 'Brain':
        return <Brain className="w-5 h-5 text-white" />;
      case 'GitCompare':
        return <GitCompare className="w-5 h-5 text-white" />;
      case 'Wrench':
        return <Wrench className="w-5 h-5 text-white" />;
      case 'Radio':
        return <Radio className="w-5 h-5 text-white" />;
      default:
        return <Search className="w-5 h-5 text-white" />;
    }
  };

  const getShortcutGradient = (iconName: string) => {
    switch (iconName) {
      case 'Zap':
        return 'linear-gradient(135deg, #f59e0b, #f97316)';
      case 'Network':
        return 'linear-gradient(135deg, #6366f1, #8b5cf6)';
      case 'FileText':
        return 'linear-gradient(135deg, #f43f5e, #ec4899)';
      case 'Scale':
        return 'linear-gradient(135deg, #ec4899, #d946ef)';
      case 'StickyNote':
        return 'linear-gradient(135deg, #10b981, #14b8a6)';
      case 'Bookmark':
        return 'linear-gradient(135deg, #06b6d4, #3b82f6)';
      case 'History':
        return 'linear-gradient(135deg, #8b5cf6, #a855f7)';
      case 'Download':
        return 'linear-gradient(135deg, #14b8a6, #0ea5e9)';
      case 'Settings':
        return 'linear-gradient(135deg, #64748b, #475569)';
      case 'Play':
        return 'linear-gradient(135deg, #ef4444, #f97316)';
      case 'Globe':
        return 'linear-gradient(135deg, #0ea5e9, #6366f1)';
      case 'Code':
      case 'Code2':
        return 'linear-gradient(135deg, #06b6d4, #6366f1)';
      case 'Laptop':
        return 'linear-gradient(135deg, #3b82f6, #2563eb)';
      case 'BookOpen':
        return 'linear-gradient(135deg, #f59e0b, #ea580c)';
      case 'Sparkles':
        return 'linear-gradient(135deg, #8b5cf6, #ec4899)';
      case 'Workflow':
        return 'linear-gradient(135deg, #6366f1, #06b6d4)';
      case 'Terminal':
        return 'linear-gradient(135deg, #0ea5e9, #10b981)';
      case 'Webhook':
        return 'linear-gradient(135deg, #a855f7, #f43f5e)';
      case 'Brain':
        return 'linear-gradient(135deg, #6366f1, #ec4899)';
      case 'GitCompare':
        return 'linear-gradient(135deg, #06b6d4, #14b8a6)';
      case 'Wrench':
        return 'linear-gradient(135deg, #10b981, #22c55e)';
      case 'Radio':
        return 'linear-gradient(135deg, #3b82f6, #06b6d4)';
      default:
        return 'linear-gradient(135deg, #3b82f6, #8b5cf6)';
    }
  };

  const trendingPrompts = [
    'Quantum Computing Roadmap 2026',
    'React 19 vs Next.js 15 Features',
    'AI Agents & Model Context Protocol',
    'Transformer Self-Attention Explained',
  ];

  const allShortcuts = [...SPEED_DIAL_SHORTCUTS, ...customShortcuts];

  const PRIMARY_DEFAULT_IDS = [
    'app-search',
    'app-research',
    'app-memory',
    'app-notes',
    'app-sandbox',
    'app-bookmarks',
    'app-history',
    'app-devtools',
  ];

  const primaryShortcuts = useMemo(() => {
    const list: typeof allShortcuts = [];
    customShortcuts.forEach((cs) => list.push(cs));
    for (const s of SPEED_DIAL_SHORTCUTS) {
      if (PRIMARY_DEFAULT_IDS.includes(s.id) && !list.some((item) => item.url === s.url)) {
        list.push(s);
      }
    }
    return list.slice(0, 8);
  }, [customShortcuts]);

  const isDarkSurface =
    currentTheme === 'dark' || currentTheme === 'oled' || currentTheme === 'nord' || currentTheme === 'cyber' || currentTheme === 'aurora';

  const modeHero = {
    google: { title: 'Aksh Search', sub: 'Instant web routing, smart math & local knowledge' },
    ai: { title: 'Gemini Deep Research', sub: 'Multimodal synthesis with verifiable source citations' },
    agent: { title: 'Autonomous Swarm', sub: 'Goal-driven multi-step web reasoning agents' },
    scholar: { title: 'Academic Scholar', sub: 'Peer-reviewed papers, preprints & citations' },
    news: { title: 'Global Wire', sub: 'Real-time technical & world developments' },
  }[searchMode];

  return (
    <div
      className="h-full overflow-y-auto aksh-ambient-backdrop flex flex-col items-center justify-between px-4 sm:px-8 py-5 select-none transition-colors"
      style={{ color: 'var(--aksh-text)' }}
    >
      {/* Top Serene Utility Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between gap-4 text-xs pt-1">
        <div className="flex items-center gap-2 font-medium" style={{ color: 'var(--aksh-muted)' }}>
          {currentDateLabel && <span>{currentDateLabel}</span>}
          {currentTime && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-semibold" style={{ color: 'var(--aksh-text)' }}>
                {currentTime}
              </span>
            </>
          )}
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{greeting}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Theme Switcher Swatches */}
          {onChangeTheme && (
            <div
              className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg border"
              style={{
                backgroundColor: 'var(--aksh-surface)',
                borderColor: 'var(--aksh-border)',
              }}
              title="Switch Browser Theme"
            >
              {THEME_SWATCHES.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onChangeTheme(swatch.id)}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer shadow-xs ${
                    currentTheme === swatch.id
                      ? 'scale-125 ring-2 ring-violet-500 border-white'
                      : 'border-white/50 hover:scale-110 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundImage: swatch.gradient }}
                  title={swatch.label}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('aksh://tasks')}
            className="hover:underline font-medium cursor-pointer tabular-nums"
            style={{ color: 'var(--aksh-muted)' }}
            title="Inspect open browser tabs and memory"
          >
            {openTabsCount} {openTabsCount === 1 ? 'tab' : 'tabs'}
          </button>

          {onToggleZenMode && (
            <button
              type="button"
              onClick={onToggleZenMode}
              className="hidden md:flex items-center gap-1 font-medium cursor-pointer transition-opacity hover:opacity-80"
              style={{ color: 'var(--aksh-muted)' }}
              title="Toggle Zen Focus Mode (Alt+Z)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Zen</span>
            </button>
          )}

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-mono font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--aksh-surface)',
                borderColor: 'var(--aksh-border)',
                color: 'var(--aksh-muted)',
              }}
              title="Open Universal Command Palette (Ctrl+K)"
            >
              <Command className="w-3 h-3" />
              <span>K</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Centered Hero, Omnisearch & Speed Dial */}
      <div className="w-full max-w-3xl flex flex-col items-center space-y-6 my-auto py-6">
        {/* Expressive Architectural Brand Header */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col items-center space-y-1.5 text-center select-none"
        >
          {searchMode === 'google' ? (
            <div className="font-display text-6xl sm:text-7xl font-bold tracking-tight flex items-center justify-center drop-shadow-sm">
              <span className="text-[#3b82f6]">A</span>
              <span className="text-[#8b5cf6]">k</span>
              <span className="text-[#ec4899]">s</span>
              <span className="text-[#f59e0b]">h</span>
            </div>
          ) : (
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight aksh-prism-text">
              {modeHero.title}
            </h1>
          )}
          <p className="text-xs font-medium tracking-normal" style={{ color: 'var(--aksh-muted)' }}>
            {modeHero.sub}
          </p>
        </motion.div>

        {/* 5-Mode Segmented Switcher */}
        <div
          className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl border text-xs font-medium shadow-2xs"
          style={{
            backgroundColor: isDarkSurface ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.65)',
            borderColor: 'var(--aksh-border)',
            color: 'var(--aksh-muted)',
          }}
        >
          {[
            { id: 'google' as const, label: 'Web', icon: Globe, activeBg: 'linear-gradient(135deg, #2563eb, #0ea5e9)' },
            { id: 'ai' as const, label: 'Gemini AI', icon: Sparkles, activeBg: 'linear-gradient(135deg, #7c3aed, #ec4899)' },
            { id: 'agent' as const, label: 'Agents', icon: Bot, activeBg: 'linear-gradient(135deg, #c026d3, #f43f5e)' },
            { id: 'scholar' as const, label: 'Scholar', icon: GraduationCap, activeBg: 'linear-gradient(135deg, #059669, #14b8a6)' },
            { id: 'news' as const, label: 'News', icon: Newspaper, activeBg: 'linear-gradient(135deg, #f97316, #f59e0b)' },
          ].map((m) => {
            const Icon = m.icon;
            const active = searchMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSearchMode(m.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  active ? 'shadow-sm font-semibold text-white' : 'hover:opacity-90'
                }`}
                style={
                  active
                    ? { backgroundImage: m.activeBg }
                    : { color: 'var(--aksh-muted)' }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* High-Craft Precision Omnisearch Bar */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="w-full"
        >
          <form
            onSubmit={handleSearch}
            className="w-full relative flex items-center rounded-2xl px-4 py-2.5 shadow-md transition-all border focus-within:ring-4 focus-within:ring-violet-500/20 focus-within:border-violet-500/70"
            style={{
              backgroundColor: 'var(--aksh-surface)',
              borderColor: 'var(--aksh-border)',
            }}
          >
            <div className="pr-2.5 shrink-0" style={{ color: 'var(--aksh-muted)' }}>
              <Search className="w-4 h-4" />
            </div>

            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                searchMode === 'agent'
                  ? 'Assign a goal to Autonomous Agent Swarm...'
                  : searchMode === 'ai'
                  ? 'Ask Gemini 3.7 anything or start deep research...'
                  : searchMode === 'scholar'
                  ? 'Search academic papers, DOIs, and authors...'
                  : searchMode === 'news'
                  ? 'Search global headlines and briefings...'
                  : 'Search Aksh, calculate math, run !bangs, or enter a URL...'
              }
              className="w-full bg-transparent text-sm focus:outline-none py-1 placeholder:opacity-60"
              style={{ color: 'var(--aksh-text)' }}
              autoFocus
            />

            <div className="flex items-center gap-1 shrink-0">
              {!searchInput && (
                <kbd
                  className="hidden sm:inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono mr-1"
                  style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-muted)' }}
                  title="Press / to focus search"
                >
                  /
                </kbd>
              )}

              <button
                type="button"
                onClick={handleTriggerVoiceSearch}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isListeningVoice
                    ? 'bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/40'
                    : 'hover:bg-slate-500/10'
                }`}
                style={!isListeningVoice ? { color: 'var(--aksh-accent)' } : undefined}
                title="Search with Voice"
              >
                <Mic className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowLensModal(true)}
                className="p-2 rounded-xl hover:bg-slate-500/10 transition-colors cursor-pointer"
                style={{ color: 'var(--aksh-accent-2)' }}
                title="Aksh Lens Visual Search"
              >
                <Camera className="w-4 h-4" />
              </button>

              <button
                type="submit"
                className="w-9 h-9 rounded-xl aksh-prism-btn flex items-center justify-center cursor-pointer shadow-sm shadow-violet-500/25 shrink-0 ml-1"
                title="Search"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {voiceError && (
            <div className="mt-2 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs text-center">
              {voiceError}
            </div>
          )}

          {/* Persistent Recent Searches Strip */}
          {searchInput.trim().length === 0 && recentSearches.length > 0 && (
            <div className="flex items-center justify-center flex-wrap gap-x-3 gap-y-1.5 pt-2.5 text-[11px]" style={{ color: 'var(--aksh-muted)' }}>
              <span className="inline-flex items-center gap-1 font-medium opacity-75">
                <Clock className="w-3 h-3" />
                Recent:
              </span>
              {recentSearches.map((item) => (
                <span key={item} className="inline-flex items-center gap-1 group">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput(item);
                      recordSearch(item);
                      onNavigate(resolveSearchOrUrl(item, { bookmarks, history }).targetUrl);
                    }}
                    className="hover:underline hover:text-[var(--aksh-accent)] transition-colors cursor-pointer max-w-[160px] truncate font-medium"
                    style={{ color: 'var(--aksh-text)' }}
                    title={`Search again: ${item}`}
                  >
                    {item}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentSearch(item)}
                    className="opacity-0 group-hover:opacity-70 hover:!opacity-100 cursor-pointer"
                    title="Remove from recent searches"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() => {
                  setRecentSearches([]);
                  try {
                    localStorage.removeItem('aksh_recent_searches');
                  } catch {}
                }}
                className="opacity-60 hover:opacity-100 hover:text-rose-500 transition-colors cursor-pointer ml-1"
              >
                Clear
              </button>
            </div>
          )}

          {/* Live Search Routing & Smart Omni Evaluator */}
          {searchInput.trim().length > 1 && (() => {
            if (smartOmniResult && smartOmniResult.type === 'bang') {
              return (
                <div className="mt-2.5 px-4 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/30 text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-150">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{smartOmniResult.title}</span>
                        <span className="text-[11px] font-medium text-violet-500">· Bang Shortcut</span>
                      </div>
                      <p className="opacity-75 truncate text-[11px]">{smartOmniResult.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (smartOmniResult.targetUrl === 'action:voice') {
                        if (onToggleVoiceHud) onToggleVoiceHud();
                        else handleTriggerVoiceSearch();
                      } else if (smartOmniResult.targetUrl === 'action:synth') {
                        if (onOpenCrossTabSynthesis) onOpenCrossTabSynthesis();
                      } else if (smartOmniResult.targetUrl) {
                        onNavigate(smartOmniResult.targetUrl);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors cursor-pointer shrink-0 ml-3"
                  >
                    Execute
                  </button>
                </div>
              );
            }

            if (
              smartOmniResult &&
              (smartOmniResult.type === 'math' ||
                smartOmniResult.type === 'unit' ||
                smartOmniResult.type === 'currency' ||
                smartOmniResult.type === 'timezone')
            ) {
              return (
                <div className="mt-2.5 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-150">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      {smartOmniResult.type === 'timezone' ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : smartOmniResult.type === 'unit' ? (
                        <Scale className="w-3.5 h-3.5" />
                      ) : (
                        <Calculator className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{smartOmniResult.title}:</span>
                        <span className="font-bold text-emerald-600 text-sm font-mono tabular-nums">{smartOmniResult.value}</span>
                      </div>
                      {smartOmniResult.description && (
                        <span className="opacity-75 text-[11px]">{smartOmniResult.description}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-3">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(smartOmniResult.value);
                        setCopiedResult(true);
                        setTimeout(() => setCopiedResult(false), 2000);
                      }}
                      className="px-3 py-1 rounded-lg text-xs font-semibold border border-emerald-500/30 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                    >
                      {copiedResult ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSearch}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                    >
                      Search Web
                    </button>
                  </div>
                </div>
              );
            }

            if (searchMode === 'agent') {
              return (
                <div className="mt-2.5 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/30 text-xs flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <Bot className="w-4 h-4 text-violet-500 shrink-0" />
                    <span className="font-bold">Agent Swarm:</span>
                    <span className="opacity-80 truncate max-w-xs">
                      Orchestrate multi-step workflow for &quot;{searchInput.trim()}&quot;
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSearch}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors cursor-pointer shrink-0 ml-2"
                  >
                    Deploy Agents
                  </button>
                </div>
              );
            }

            const res = resolveSearchOrUrl(searchInput, { bookmarks, history });
            return (
              <div
                className="mt-2.5 px-4 py-2 rounded-xl border text-xs flex items-center justify-between shadow-xs"
                style={{
                  backgroundColor: 'var(--aksh-surface)',
                  borderColor: 'var(--aksh-border)',
                }}
              >
                <div className="flex items-center gap-2.5 truncate">
                  {res.isAvailableInWeb ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="font-semibold text-emerald-600">Available locally:</span>
                      <span className="font-medium truncate max-w-xs">{res.title}</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="font-semibold text-blue-600">Live Web:</span>
                      <span className="opacity-75 truncate max-w-xs">
                        Search for &quot;{searchInput.trim()}&quot;
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSearch}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shrink-0 ml-2"
                >
                  {res.isAvailableInWeb ? 'Open Page' : 'Search'}
                </button>
              </div>
            );
          })()}

          {/* Contextual Suggestions when AI or Agent Mode selected */}
          {searchInput.trim().length === 0 && (searchMode === 'ai' || searchMode === 'agent') && (
            <div className="flex items-center justify-center gap-2 flex-wrap pt-2.5 text-xs animate-in fade-in duration-150">
              {searchMode === 'agent'
                ? [
                    'Audit web security & privacy leaks',
                    'Synthesize quantum error papers',
                    'Competitive analysis of AI browsers',
                  ].map((goal, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onNavigate(`aksh://agent?goal=${encodeURIComponent(goal)}`)}
                      className="px-3 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer hover:border-violet-400"
                      style={{
                        backgroundColor: 'var(--aksh-surface)',
                        borderColor: 'var(--aksh-border)',
                        color: 'var(--aksh-text)',
                      }}
                    >
                      {goal}
                    </button>
                  ))
                : [
                    'Quantum computing roadmap 2026',
                    'Transformer self-attention explained',
                    'Model Context Protocol MCP guide',
                  ].map((topic, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onNavigate(`aksh://research?q=${encodeURIComponent(topic)}`)}
                      className="px-3 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer hover:border-blue-400"
                      style={{
                        backgroundColor: 'var(--aksh-surface)',
                        borderColor: 'var(--aksh-border)',
                        color: 'var(--aksh-text)',
                      }}
                    >
                      {topic}
                    </button>
                  ))}
            </div>
          )}
        </motion.div>

        {/* Refined 8-Tile Speed Dial Dock */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="w-full flex flex-col items-center space-y-2.5"
        >
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 sm:gap-4 justify-items-center">
            {primaryShortcuts.map((item) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.url)}
                className="flex flex-col items-center gap-2 group w-18 cursor-pointer"
                title={`${item.title} (${item.url})`}
              >
                <div
                  className="w-12 h-12 rounded-2xl transition-all flex items-center justify-center shadow-md shadow-black/10 group-hover:-translate-y-1 group-hover:scale-105 group-hover:shadow-lg"
                  style={{
                    backgroundImage: getShortcutGradient(item.icon),
                  }}
                >
                  {getShortcutIcon(item.icon)}
                </div>
                <span
                  className="text-[11px] truncate w-full text-center font-semibold transition-colors group-hover:text-[var(--aksh-accent)]"
                  style={{ color: 'var(--aksh-text)' }}
                >
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Toggle More Apps & Tools Drawer */}
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setShowExtendedDrawer(!showExtendedDrawer)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs text-xs font-medium"
            style={
              showExtendedDrawer
                ? {
                    backgroundColor: 'var(--aksh-text)',
                    color: 'var(--aksh-bg)',
                    borderColor: 'var(--aksh-text)',
                  }
                : {
                    backgroundColor: 'var(--aksh-surface)',
                    color: 'var(--aksh-muted)',
                    borderColor: 'var(--aksh-border)',
                  }
            }
            title="Open extra browser apps, feeds & scratchpad drawer"
          >
            <Menu className="w-3.5 h-3.5" />
            <span>{showExtendedDrawer ? 'Close Workspace Drawer' : 'More Apps & Tools'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                showExtendedDrawer ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => setShowAddShortcut(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer hover:border-blue-400/60"
            style={{
              backgroundColor: 'var(--aksh-surface)',
              color: 'var(--aksh-muted)',
              borderColor: 'var(--aksh-border)',
            }}
            title="Pin a custom website to your Speed Dial"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Tile</span>
          </button>
        </div>

        {/* Collapsible Workspace Drawer */}
        <AnimatePresence>
          {showExtendedDrawer && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full space-y-5 pt-2 overflow-hidden"
            >
              {/* Segmented Drawer Category Control */}
              <div className="flex justify-center">
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border text-xs"
                  style={{
                    backgroundColor: 'var(--aksh-surface)',
                    borderColor: 'var(--aksh-border)',
                  }}
                >
                  {[
                    { id: 'all' as const, label: `All (${allShortcuts.length})` },
                    { id: 'apps' as const, label: 'Apps & Tools' },
                    { id: 'radar' as const, label: 'AI Daily Radar' },
                    { id: 'scratchpad' as const, label: 'Scratchpad & History' },
                    { id: 'trending' as const, label: 'Topics' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDrawerCategory(tab.id)}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer font-medium ${
                        drawerCategory === tab.id ? 'bg-blue-600 text-white shadow-2xs' : ''
                      }`}
                      style={drawerCategory !== tab.id ? { color: 'var(--aksh-muted)' } : undefined}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. Topics */}
              {(drawerCategory === 'all' || drawerCategory === 'trending') && (
                <div className="w-full flex items-center gap-2 overflow-x-auto pb-1 text-xs justify-center flex-wrap">
                  <span className="text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--aksh-muted)' }}>
                    <Sparkles className="w-3 h-3 text-indigo-500" />
                    Suggested Research:
                  </span>
                  {trendingPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => onNavigate(`aksh://research?q=${encodeURIComponent(prompt)}`)}
                      className="px-2.5 py-1 rounded-lg border transition-colors cursor-pointer text-[11px] whitespace-nowrap hover:border-blue-400"
                      style={{
                        backgroundColor: 'var(--aksh-surface)',
                        borderColor: 'var(--aksh-border)',
                        color: 'var(--aksh-text)',
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {/* 2. Full Application Suite Grid */}
              {(drawerCategory === 'all' || drawerCategory === 'apps') && (
                <div
                  className="w-full p-4 rounded-2xl border shadow-xs space-y-3"
                  style={{
                    backgroundColor: 'var(--aksh-surface)',
                    borderColor: 'var(--aksh-border)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-bold px-1 gap-2 flex-wrap">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-blue-500" />
                      <span>All Applications & Developer Tools ({allShortcuts.length})</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={drawerFilter}
                        onChange={(e) => setDrawerFilter(e.target.value)}
                        placeholder="Filter tools..."
                        className="px-2.5 py-1 rounded-lg border text-xs focus:outline-none focus:border-blue-500 w-32 sm:w-40 font-normal bg-transparent"
                        style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3 justify-items-center">
                    {allShortcuts
                      .filter(
                        (item) =>
                          !drawerFilter.trim() ||
                          item.title.toLowerCase().includes(drawerFilter.toLowerCase()) ||
                          item.url.toLowerCase().includes(drawerFilter.toLowerCase())
                      )
                      .map((item) => (
                        <button
                          key={item.id}
                          onClick={() => onNavigate(item.url)}
                          className="flex flex-col items-center gap-1.5 group w-20 cursor-pointer"
                          title={`${item.title} (${item.url})`}
                        >
                          <div
                            className="w-11 h-11 rounded-xl transition-all flex items-center justify-center shadow-sm group-hover:-translate-y-0.5 group-hover:scale-105 group-hover:shadow-md"
                            style={{
                              backgroundImage: getShortcutGradient(item.icon),
                            }}
                          >
                            {getShortcutIcon(item.icon)}
                          </div>
                          <span className="text-[11px] truncate w-full text-center font-medium" style={{ color: 'var(--aksh-text)' }}>
                            {item.title}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* 3. Recent History & Instant Scratchpad */}
              {(drawerCategory === 'all' || drawerCategory === 'scratchpad') && (
                <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div
                    className="p-4 rounded-2xl border shadow-xs space-y-2.5"
                    style={{
                      backgroundColor: 'var(--aksh-surface)',
                      borderColor: 'var(--aksh-border)',
                    }}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-purple-500" />
                        <span>Jump Back In</span>
                      </span>
                      <button
                        onClick={() => onNavigate('aksh://history')}
                        className="text-[11px] text-blue-500 hover:underline font-normal cursor-pointer"
                      >
                        View all
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {history && history.length > 0 ? (
                        history.slice(0, 3).map((h) => (
                          <button
                            key={h.id}
                            onClick={() => onNavigate(h.url)}
                            className="w-full text-left p-2 rounded-xl hover:bg-slate-500/10 flex items-center justify-between transition-colors group cursor-pointer"
                          >
                            <div className="truncate pr-2">
                              <p className="font-medium truncate">{h.title || h.url}</p>
                              <p className="text-[10px] opacity-60 font-mono truncate">{h.url}</p>
                            </div>
                            <ArrowRight className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
                          </button>
                        ))
                      ) : (
                        <div className="py-4 text-center opacity-60 italic text-[11px]">
                          Recently visited pages will appear here.
                        </div>
                      )}
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-2xl border shadow-xs space-y-2 flex flex-col justify-between"
                    style={{
                      backgroundColor: 'var(--aksh-surface)',
                      borderColor: 'var(--aksh-border)',
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-bold">
                        <span className="flex items-center gap-1.5">
                          <StickyNote className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Quick Scratchpad</span>
                        </span>
                        {scratchpadSaved && (
                          <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Saved
                          </span>
                        )}
                      </div>
                      <textarea
                        value={scratchpadText}
                        onChange={(e) => {
                          setScratchpadText(e.target.value);
                          localStorage.setItem('aksh_quick_scratchpad', e.target.value);
                        }}
                        placeholder="Jot down a quick thought, link, or note..."
                        rows={3}
                        className="w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 resize-none font-sans bg-transparent"
                        style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] opacity-60">Auto-saved to device</span>
                      <button
                        onClick={handleSaveScratchpad}
                        disabled={!scratchpadText.trim()}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-40"
                      >
                        Save to AI Notes
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. AI Daily Intelligence Radar */}
              {(drawerCategory === 'all' || drawerCategory === 'radar') && (
                <div
                  className="w-full border rounded-2xl p-4 shadow-xs space-y-3"
                  style={{
                    backgroundColor: 'var(--aksh-surface)',
                    borderColor: 'var(--aksh-border)',
                  }}
                >
                  <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--aksh-border)' }}>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-purple-500/15 text-purple-500 flex items-center justify-center font-bold">
                        <Flame className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold">AI Daily Intelligence Radar</h4>
                        <p className="text-[10px] opacity-60">Curated frontier research & technology insights</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onSaveAsNote && (
                        <button
                          onClick={handleSaveBriefingToNotes}
                          className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer hover:border-emerald-500"
                          style={{ borderColor: 'var(--aksh-border)' }}
                          title="Save Daily Briefing to AI Notes"
                        >
                          {briefingSaved ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-500" />
                              <span className="text-emerald-500">Saved</span>
                            </>
                          ) : (
                            <>
                              <BookmarkCheck className="w-3 h-3" />
                              <span>Save Briefing</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        onClick={handleRefreshBriefing}
                        disabled={isGeneratingBriefing}
                        className="p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors cursor-pointer disabled:opacity-50"
                        title="Generate Fresh Daily Intelligence"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingBriefing ? 'animate-spin text-purple-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {briefings.map((b, idx) => {
                      const accents = [
                        { color: 'text-sky-500', hoverBorder: 'hover:border-sky-400/70', btnHover: 'hover:bg-sky-500/10' },
                        { color: 'text-fuchsia-500', hoverBorder: 'hover:border-fuchsia-400/70', btnHover: 'hover:bg-fuchsia-500/10' },
                        { color: 'text-amber-500', hoverBorder: 'hover:border-amber-400/70', btnHover: 'hover:bg-amber-500/10' },
                      ];
                      const accent = accents[idx % accents.length];
                      return (
                        <div
                          key={b.id}
                          className={`p-3 rounded-xl border transition-all flex flex-col justify-between space-y-2 group ${accent.hoverBorder}`}
                          style={{
                            backgroundColor: 'var(--aksh-canvas)',
                            borderColor: 'var(--aksh-border)',
                          }}
                        >
                          <div className="space-y-1">
                            <span className={`text-[11px] font-semibold ${accent.color}`}>{b.tag}</span>
                            <h5 className="text-xs font-bold line-clamp-2 leading-snug">{b.title}</h5>
                            <p className="text-[11px] opacity-75 line-clamp-2 leading-relaxed">{b.summary}</p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              onClick={() => onOpenResearch(b.query)}
                              className={`flex-1 py-1 px-2 rounded-lg border text-[10px] font-semibold ${accent.color} flex items-center justify-center gap-1 transition-colors cursor-pointer ${accent.btnHover}`}
                              style={{ borderColor: 'var(--aksh-border)' }}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Deep Research</span>
                            </button>
                            {b.sourceUrl && (
                              <button
                                onClick={() => onNavigate(b.sourceUrl!)}
                                className="p-1 rounded-lg border opacity-75 hover:opacity-100 text-[10px] transition-colors cursor-pointer"
                                style={{ borderColor: 'var(--aksh-border)' }}
                                title="Open Source"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowExtendedDrawer(false);
                    try {
                      localStorage.setItem('aksh_show_extended_hometab', 'false');
                    } catch {}
                  }}
                  className="text-xs opacity-60 hover:opacity-100 flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-opacity cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Collapse drawer</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle Bottom Footer Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between text-[11px] pb-1" style={{ color: 'var(--aksh-muted)' }}>
        <button
          type="button"
          onClick={() => onNavigate('aksh://readme')}
          className="hover:underline cursor-pointer"
        >
          Architecture Guide
        </button>

        {onOpenTour && (
          <button
            type="button"
            onClick={onOpenTour}
            className="flex items-center gap-1.5 hover:underline cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Interactive Browser Guide</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('aksh://settings')}
          className="hover:underline cursor-pointer"
        >
          Preferences
        </button>
      </div>

      {/* Add Shortcut Modal */}
      <AnimatePresence>
        {showAddShortcut && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-3xl p-6 shadow-2xl border w-full max-w-sm space-y-4"
              style={{
                backgroundColor: 'var(--aksh-surface)',
                borderColor: 'var(--aksh-border)',
                color: 'var(--aksh-text)',
              }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Add Speed Dial Shortcut</h3>
                <button
                  onClick={() => setShowAddShortcut(false)}
                  className="p-1 opacity-60 hover:opacity-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddCustomShortcut} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold">Name</label>
                  <input
                    type="text"
                    value={newShortcutTitle}
                    onChange={(e) => setNewShortcutTitle(e.target.value)}
                    placeholder="e.g. Hacker News"
                    required
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-blue-500 bg-transparent"
                    style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold">URL</label>
                  <input
                    type="text"
                    value={newShortcutUrl}
                    onChange={(e) => setNewShortcutUrl(e.target.value)}
                    placeholder="e.g. news.ycombinator.com"
                    required
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-blue-500 bg-transparent"
                    style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddShortcut(false)}
                    className="px-3 py-1.5 opacity-75 hover:opacity-100 rounded-xl font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer"
                  >
                    Add Shortcut
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Aksh Lens Visual Studio Modal */}
      <AnimatePresence>
        {showLensModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="rounded-3xl p-6 shadow-2xl border w-full max-w-lg space-y-4 overflow-hidden relative"
              style={{
                backgroundColor: 'var(--aksh-surface)',
                borderColor: 'var(--aksh-border)',
                color: 'var(--aksh-text)',
              }}
            >
              <div className="h-1 w-full absolute top-0 left-0 right-0 aksh-prism-bar" aria-hidden="true" />
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl aksh-prism-btn flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm">Aksh Lens Visual Studio</h3>
                    <p className="text-[11px]" style={{ color: 'var(--aksh-muted)' }}>
                      Upload a screenshot, paste an image link, or describe what you see
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLensModal(false)}
                  className="p-1.5 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label
                className="block border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-colors hover:border-violet-400"
                style={{ borderColor: 'var(--aksh-border)', backgroundColor: 'var(--aksh-canvas)' }}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setLensPreviewName(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
                      if (!lensQuery) setLensQuery(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
                    }
                  }}
                />
                <Camera className="w-5 h-5 mx-auto mb-1 text-violet-500" />
                <p className="text-xs font-semibold">
                  {lensPreviewName ? `Selected: ${lensPreviewName}` : 'Choose an image file to inspect'}
                </p>
                <p className="text-[11px] opacity-65 mt-0.5">PNG, JPG, WebP, or screenshot</p>
              </label>

              <form onSubmit={handleAnalyzeLens} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold">What should Aksh Lens look up?</label>
                  <input
                    type="text"
                    value={lensQuery}
                    onChange={(e) => setLensQuery(e.target.value)}
                    placeholder="e.g. RISC-V chip die layout, brutalist concrete museum..."
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-violet-500 bg-transparent"
                    style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold">Image URL (optional)</label>
                  <input
                    type="url"
                    value={lensImageUrl}
                    onChange={(e) => setLensImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-violet-500 bg-transparent font-mono text-[11px]"
                    style={{ borderColor: 'var(--aksh-border)', color: 'var(--aksh-text)' }}
                  />
                </div>

                {lensAnalysis && (
                  <div
                    className="p-3 rounded-xl border text-xs leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap"
                    style={{ backgroundColor: 'var(--aksh-canvas)', borderColor: 'var(--aksh-border)' }}
                  >
                    {lensAnalysis}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const q = lensQuery.trim() || lensPreviewName.trim();
                      if (!q) return;
                      recordSearch(q);
                      setShowLensModal(false);
                      onNavigate(`https://www.google.com/search?q=${encodeURIComponent(q)}`);
                    }}
                    disabled={!lensQuery.trim() && !lensPreviewName.trim()}
                    className="px-3 py-1.5 rounded-xl border font-semibold cursor-pointer disabled:opacity-40 transition-colors hover:bg-[var(--aksh-surface-hover)]"
                    style={{ borderColor: 'var(--aksh-border)' }}
                  >
                    Search Web
                  </button>
                  <button
                    type="submit"
                    disabled={isAnalyzingLens || (!lensQuery.trim() && !lensPreviewName.trim() && !lensImageUrl.trim())}
                    className="px-4 py-1.5 rounded-xl aksh-prism-btn font-semibold cursor-pointer disabled:opacity-40 shadow-sm"
                  >
                    {isAnalyzingLens ? 'Analyzing...' : 'Analyze with Aksh AI'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
