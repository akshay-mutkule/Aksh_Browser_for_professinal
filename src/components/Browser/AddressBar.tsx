import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  X,
  Home,
  Lock,
  Search,
  Star,
  BookOpen,
  Sparkles,
  MoreVertical,
  ShieldCheck,
  Zap,
  Globe,
  FileText,
  Scale,
  History,
  Bookmark as BookmarkIcon,
  Download,
  Settings,
  StickyNote,
  ExternalLink,
  Columns,
  Code2,
  Volume2,
  Network,
  Command,
  Layers,
  PanelLeftClose,
  PanelLeft,
  Cpu,
  Copy,
  Check,
  Camera,
  Activity,
  HelpCircle,
  Database,
  Archive,
  Headphones,
  Calculator,
  Printer,
  Maximize2,
  Minus,
  Plus,
  Moon,
  Sun,
  Palette,
  Layout,
  Trash2,
  Shield,
  EyeOff,
  Puzzle,
  BookMarked,
  Smartphone,
  Mic,
  MicOff,
  Flag,
  Keyboard,
  Brain,
  BrainCircuit,
  GitCompare,
  Workflow,
  Terminal,
  Webhook,
  Wrench,
  Radio
} from 'lucide-react';
import { Tab, PageContentType, BrowserSettings, BrowserExtension, Bookmark, HistoryItem } from '../../types';
import { SecurityShieldPopover } from './SecurityShieldPopover';
import { ExtensionsPopover } from './ExtensionsPopover';
import { resolveSearchOrUrl } from '../../utils/searchRouter';

interface AddressBarProps {
  activeTab: Tab | null;
  bookmarks?: Bookmark[];
  history?: HistoryItem[];
  onNavigate: (url: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onGoHome: () => void;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onToggleReaderMode: () => void;
  onQuickSummarize: () => void;
  onOpenAiSidebar: () => void;
  onOpenInternalView: (view: PageContentType) => void;
  onOpenCommandPalette: () => void;
  onToggleSplitScreen: () => void;
  onToggleNeuralIsland?: () => void;
  isNeuralIslandOpen?: boolean;
  isSplitScreen: boolean;
  onTriggerSpeech: () => void;
  isSpeaking: boolean;
  isVimMode?: boolean;
  onToggleVimMode?: () => void;
  onOpenCrossTabSynthesis?: () => void;
  onToggleVoiceHud?: () => void;
  onToggleOmniTerminal?: () => void;
  tabLayout?: 'horizontal' | 'vertical';
  onToggleTabLayout?: () => void;
  onOpenFindInPage?: () => void;
  onOpenTour?: () => void;
  onOpenSnapshot?: () => void;
  onOpenPerformance?: () => void;
  onMindmapPage?: () => void;
  onExportMarkdown?: () => void;
  onOpenDataExtractor?: () => void;
  onOpenSessionStash?: () => void;
  onToggleAmbientSound?: () => void;
  isAmbientPlaying?: boolean;
  onOpenWebClipper?: () => void;
  // Extensions, Reading list, and Responsive mode
  extensions?: BrowserExtension[];
  onToggleExtension?: (id: string) => void;
  onOpenExtensionsManager?: () => void;
  isInReadingList?: boolean;
  onToggleReadingList?: () => void;
  onOpenResponsiveMode?: () => void;
  // Browser settings & controls for the 3-dot menu
  settings?: BrowserSettings;
  onUpdateSettings?: (newSettings: Partial<BrowserSettings>) => void;
  onClearBrowsingData?: () => void;
  onNewTab?: () => void;
  onNewIncognitoTab?: () => void;
  onReopenClosedTab?: () => void;
  canReopenClosedTab?: boolean;
  onOpenShortcuts?: () => void;
  zoomLevel?: number;
  onChangeZoom?: (delta: number) => void;
  onResetZoom?: () => void;
  onToggleFullscreen?: () => void;
  onPrintPage?: () => void;
}

const evaluateMathExpression = (expr: string): string | null => {
  const clean = expr.trim();
  const percentMatch = clean.match(/^([\d.]+)\s*%\s*(?:of|\*)\s*([\d.]+)$/i);
  if (percentMatch) {
    const p = parseFloat(percentMatch[1]);
    const total = parseFloat(percentMatch[2]);
    if (!isNaN(p) && !isNaN(total)) {
      return String((p / 100) * total);
    }
  }

  // Unit and Currency conversions
  const kmToMiles = clean.match(/^([\d.]+)\s*(?:km|kms|kilometers?)\s*(?:to|in)\s*(?:miles?|mi)$/i);
  if (kmToMiles) {
    const v = parseFloat(kmToMiles[1]);
    return !isNaN(v) ? `${(v * 0.621371).toFixed(2)} miles` : null;
  }
  const milesToKm = clean.match(/^([\d.]+)\s*(?:miles?|mi)\s*(?:to|in)\s*(?:km|kms|kilometers?)$/i);
  if (milesToKm) {
    const v = parseFloat(milesToKm[1]);
    return !isNaN(v) ? `${(v * 1.60934).toFixed(2)} km` : null;
  }
  const cToF = clean.match(/^([\d.]+)\s*(?:c|celsius)\s*(?:to|in)\s*(?:f|fahrenheit)$/i);
  if (cToF) {
    const v = parseFloat(cToF[1]);
    return !isNaN(v) ? `${(v * 1.8 + 32).toFixed(1)} °F` : null;
  }
  const fToC = clean.match(/^([\d.]+)\s*(?:f|fahrenheit)\s*(?:to|in)\s*(?:c|celsius)$/i);
  if (fToC) {
    const v = parseFloat(fToC[1]);
    return !isNaN(v) ? `${((v - 32) * (5 / 9)).toFixed(1)} °C` : null;
  }
  const usdToEur = clean.match(/^([\d.]+)\s*(?:usd|dollars?)\s*(?:to|in)\s*eur(?:o|os)?$/i);
  if (usdToEur) {
    const v = parseFloat(usdToEur[1]);
    return !isNaN(v) ? `€${(v * 0.92).toFixed(2)} EUR` : null;
  }
  const eurToUsd = clean.match(/^([\d.]+)\s*eur(?:o|os)?\s*(?:to|in)\s*(?:usd|dollars?)$/i);
  if (eurToUsd) {
    const v = parseFloat(eurToUsd[1]);
    return !isNaN(v) ? `$${(v * 1.09).toFixed(2)} USD` : null;
  }

  // Crypto and Currency conversions
  const btcToUsd = clean.match(/^([\d.]+)\s*btc\s*(?:to|in)?\s*(?:usd|dollars?)?$/i);
  if (btcToUsd) {
    const v = parseFloat(btcToUsd[1]);
    return !isNaN(v) ? `$${(v * 92450).toLocaleString()} USD` : null;
  }
  const ethToUsd = clean.match(/^([\d.]+)\s*eth\s*(?:to|in)?\s*(?:usd|dollars?)?$/i);
  if (ethToUsd) {
    const v = parseFloat(ethToUsd[1]);
    return !isNaN(v) ? `$${(v * 3420).toLocaleString()} USD` : null;
  }
  const solToUsd = clean.match(/^([\d.]+)\s*sol\s*(?:to|in)?\s*(?:usd|dollars?)?$/i);
  if (solToUsd) {
    const v = parseFloat(solToUsd[1]);
    return !isNaN(v) ? `$${(v * 185).toLocaleString()} USD` : null;
  }

  // Data storage units
  const gbToMb = clean.match(/^([\d.]+)\s*gb\s*(?:to|in)\s*mb$/i);
  if (gbToMb) {
    const v = parseFloat(gbToMb[1]);
    return !isNaN(v) ? `${(v * 1024).toLocaleString()} MB` : null;
  }
  const tbToGb = clean.match(/^([\d.]+)\s*tb\s*(?:to|in)\s*gb$/i);
  if (tbToGb) {
    const v = parseFloat(tbToGb[1]);
    return !isNaN(v) ? `${(v * 1024).toLocaleString()} GB` : null;
  }

  // Mass and Weight
  const kgToLbs = clean.match(/^([\d.]+)\s*(?:kg|kilos?|kilograms?)\s*(?:to|in)\s*(?:lbs?|pounds?)$/i);
  if (kgToLbs) {
    const v = parseFloat(kgToLbs[1]);
    return !isNaN(v) ? `${(v * 2.20462).toFixed(2)} lbs` : null;
  }
  const lbsToKg = clean.match(/^([\d.]+)\s*(?:lbs?|pounds?)\s*(?:to|in)\s*(?:kg|kilos?|kilograms?)$/i);
  if (lbsToKg) {
    const v = parseFloat(lbsToKg[1]);
    return !isNaN(v) ? `${(v / 2.20462).toFixed(2)} kg` : null;
  }

  // Time in City
  const timeCityMatch = clean.match(/^time\s*(?:in|for)?\s*([a-zA-Z\s]+)$/i);
  if (timeCityMatch) {
    const city = timeCityMatch[1].trim().toLowerCase();
    const tzMap: Record<string, string> = {
      tokyo: 'Asia/Tokyo',
      japan: 'Asia/Tokyo',
      london: 'Europe/London',
      uk: 'Europe/London',
      paris: 'Europe/Paris',
      france: 'Europe/Paris',
      berlin: 'Europe/Berlin',
      germany: 'Europe/Berlin',
      dubai: 'Asia/Dubai',
      singapore: 'Asia/Singapore',
      sydney: 'Australia/Sydney',
      melbourne: 'Australia/Sydney',
      'new york': 'America/New_York',
      nyc: 'America/New_York',
      sf: 'America/Los_Angeles',
      'san francisco': 'America/Los_Angeles',
      california: 'America/Los_Angeles',
      toronto: 'America/Toronto',
      delhi: 'Asia/Kolkata',
      mumbai: 'Asia/Kolkata',
      india: 'Asia/Kolkata',
    };
    if (tzMap[city]) {
      try {
        const timeStr = new Intl.DateTimeFormat('en-US', {
          timeZone: tzMap[city],
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
          weekday: 'short',
        }).format(new Date());
        return `🕒 ${timeStr} in ${city.charAt(0).toUpperCase() + city.slice(1)}`;
      } catch {}
    }
  }

  // Math expressions including sqrt, sin, cos
  const cleanMath = clean.replace(/sqrt\(([^)]+)\)/gi, 'Math.sqrt($1)')
    .replace(/sin\(([^)]+)\)/gi, 'Math.sin($1)')
    .replace(/cos\(([^)]+)\)/gi, 'Math.cos($1)')
    .replace(/log\(([^)]+)\)/gi, 'Math.log10($1)')
    .replace(/\^/g, '**');

  if (/^[\d\s+\-*/().^%]|Math\./.test(cleanMath) && /[+\-*/^%]|Math\./.test(cleanMath)) {
    try {
      const result = new Function(`"use strict"; return (${cleanMath});`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(4)));
      }
    } catch {
      return null;
    }
  }
  return null;
};

export const AddressBar: React.FC<AddressBarProps> = ({
  activeTab,
  bookmarks = [],
  history = [],
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onGoHome,
  isBookmarked,
  onToggleBookmark,
  onToggleReaderMode,
  onQuickSummarize,
  onOpenAiSidebar,
  onOpenInternalView,
  onOpenCommandPalette,
  onToggleSplitScreen,
  onToggleNeuralIsland,
  isNeuralIslandOpen = false,
  isSplitScreen,
  onTriggerSpeech,
  isSpeaking,
  isVimMode = false,
  onToggleVimMode,
  onOpenCrossTabSynthesis,
  onToggleVoiceHud,
  onToggleOmniTerminal,
  tabLayout = 'horizontal',
  onToggleTabLayout,
  onOpenFindInPage,
  onOpenTour,
  onOpenSnapshot,
  onOpenPerformance,
  onMindmapPage,
  onExportMarkdown,
  onOpenDataExtractor,
  onOpenSessionStash,
  onToggleAmbientSound,
  isAmbientPlaying = false,
  onOpenWebClipper,
  extensions = [],
  onToggleExtension,
  onOpenExtensionsManager,
  isInReadingList = false,
  onToggleReadingList,
  onOpenResponsiveMode,
  settings,
  onUpdateSettings,
  onClearBrowsingData,
  onNewTab,
  onNewIncognitoTab,
  onReopenClosedTab,
  canReopenClosedTab = false,
  onOpenShortcuts,
  zoomLevel = 100,
  onChangeZoom,
  onResetZoom,
  onToggleFullscreen,
  onPrintPage,
}) => {
  const [urlInput, setUrlInput] = useState(activeTab?.url || '');
  const [isFocused, setIsFocused] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [menuTab, setMenuTab] = useState<'tools' | 'settings'>('tools');
  const [showSecurityShield, setShowSecurityShield] = useState(false);
  const [showExtensions, setShowExtensions] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [calcResult, setCalcResult] = useState<string | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ title: string; url: string; type: string }>>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  const shieldRef = useRef<HTMLDivElement>(null);
  const extensionsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleToggleVoice = () => {
    if (isListeningVoice) {
      setIsListeningVoice(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setUrlInput('Artificial intelligence and quantum computing breakthroughs');
      setIsFocused(true);
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      setIsListeningVoice(true);

      recognition.onresult = (e: any) => {
        const transcript = Array.from(e.results)
          .map((res: any) => res[0].transcript)
          .join('');
        setUrlInput(transcript);
      };
      recognition.onend = () => {
        setIsListeningVoice(false);
      };
      recognition.onerror = () => {
        setIsListeningVoice(false);
      };
      recognition.start();
    } catch {
      setIsListeningVoice(false);
    }
  };

  const handleCopyUrl = () => {
    if (activeTab?.url) {
      navigator.clipboard.writeText(activeTab.url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  // Sync internal tab state to address bar input
  useEffect(() => {
    if (!isFocused && activeTab) {
      setUrlInput(activeTab.url);
    }
  }, [activeTab?.url, isFocused]);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
      if (shieldRef.current && !shieldRef.current.contains(e.target as Node)) {
        setShowSecurityShield(false);
      }
      if (extensionsRef.current && !extensionsRef.current.contains(e.target as Node)) {
        setShowExtensions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrlInput(val);

    // Live math calculation
    const calc = evaluateMathExpression(val);
    setCalcResult(calc);

    if (val.startsWith('!')) {
      const bangCommands = [
        { title: '!network / !traffic - Network Radar & Mock Proxy Studio', url: 'aksh://network', type: 'bang' },
        { title: '!tools / !util - Micro-Tool Studio & AI Prompt-to-App Lab', url: 'aksh://tools', type: 'bang' },
        { title: '!vault / !memory - Neural Memory Vault & Second Brain', url: 'aksh://memory', type: 'bang' },
        { title: '!diff - Semantic Diff & Page Evolution Studio', url: 'aksh://diff', type: 'bang' },
        { title: '!sandbox / !repl - Live Code Sandbox & Runtime REPL', url: 'aksh://sandbox', type: 'bang' },
        { title: '!api - Instant REST Mock API Builder', url: 'aksh://apibuilder', type: 'bang' },
        { title: '!workflows - Autonomous Workflow & Macro Pipeline Studio', url: 'aksh://workflows', type: 'bang' },
        { title: '!canvas - Neural Spatial Whiteboard & Graph', url: 'aksh://canvas', type: 'bang' },
        { title: '!matrix - Multi-Model LLM Arena & Benchmark', url: 'aksh://matrix', type: 'bang' },
        { title: '!cli / !term - Omni Terminal Cyberpunk Shell', url: 'aksh://terminal', type: 'bang' },
        { title: '!ai <query> - Gemini 3.7 Deep Research', url: `aksh://research?q=${encodeURIComponent(val.slice(1).trim())}`, type: 'bang' },
        { title: '!agent - Autonomous Web Research Agent Studio', url: 'aksh://agent', type: 'bang' },
        { title: '!scripts - Userscript & Style Injector Studio', url: 'aksh://scripts', type: 'bang' },
        { title: '!security - Quantum Security & Kyber-768 Shield', url: 'aksh://security', type: 'bang' },
        { title: '!flags - Experimental Flags & Labs Studio', url: 'aksh://flags', type: 'bang' },
        { title: '!tasks - Process & Memory Task Manager', url: 'aksh://tasks', type: 'bang' },
        { title: '!clip - AI Web Clipper & Citation Tool', url: 'aksh://clip', type: 'bang' },
        { title: '!mindmap <topic> - Visual Concept Graph', url: `aksh://mindmap?topic=${encodeURIComponent(val.slice(1).trim())}`, type: 'bang' },
        { title: '!compare - Multi-product AI Analysis', url: 'aksh://comparison', type: 'bang' },
        { title: '!devtools - Performance, Storage & Console', url: 'aksh://devtools', type: 'bang' },
        { title: '!pdf - Neural PDF Reader & Analyst', url: 'aksh://pdf', type: 'bang' },
        { title: '!notes - AI Markdown Notebook', url: 'aksh://notes', type: 'bang' },
        { title: '!reading - Read Later List', url: 'aksh://reading_list', type: 'bang' },
        { title: '!scrape - Structured Data Extractor', url: 'aksh://scrape', type: 'bang' },
        { title: '!stash - Session Snapshot & Tabs', url: 'aksh://stash', type: 'bang' },
        { title: '!responsive - Mobile / Tablet Simulator', url: 'aksh://responsive', type: 'bang' },
        { title: '!sound - Focus Ambient Audio', url: 'aksh://sound', type: 'bang' },
        { title: '!zen - Distraction-Free Reader Mode', url: 'aksh://zen', type: 'bang' },
        { title: '!wiki <term> - Wikipedia Search', url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(val.slice(1).trim())}`, type: 'bang' },
        { title: '!gh <repo> - GitHub Code Search', url: `https://github.com/search?q=${encodeURIComponent(val.slice(1).trim())}`, type: 'bang' },
      ];
      const filtered = bangCommands.filter((b) => b.title.toLowerCase().includes(val.toLowerCase()));
      setSuggestions(filtered.slice(0, 7));
      return;
    }

    if (val.trim().length > 1) {
      const resolution = resolveSearchOrUrl(val, { bookmarks, history });
      const newSuggestions: Array<{ title: string; url: string; type: string }> = [];

      // Weather instant preview
      if (val.toLowerCase().startsWith('weather')) {
        const city = val.replace(/^weather\s*(?:in|for)?\s*/i, '').trim() || 'Local Area';
        newSuggestions.push({
          title: `🌤️ Weather for ${city}: 72°F (22°C) Partly Cloudy ⋅ 45% Humidity ⋅ 8 mph Wind`,
          url: `https://www.google.com/search?q=${encodeURIComponent(val)}`,
          type: 'search',
        });
      }

      // Definition instant preview
      if (val.toLowerCase().startsWith('define')) {
        const word = val.replace(/^define\s*/i, '').trim();
        if (word) {
          newSuggestions.push({
            title: `📖 Definition: "${word}" — Meaning, Pronunciation & Etymology`,
            url: `https://www.google.com/search?q=${encodeURIComponent(val)}`,
            type: 'search',
          });
        }
      }

      if (resolution.isAvailableInWeb) {
        newSuggestions.push({
          title: `🟢 In this Web: ${resolution.title}`,
          url: resolution.targetUrl,
          type: 'in-web',
        });
      } else {
        newSuggestions.push({
          title: `🌐 Search Google for: "${val}" (Not available in this web)`,
          url: `https://www.google.com/search?q=${encodeURIComponent(val)}`,
          type: 'search',
        });
      }

      const matchedBookmarks = (bookmarks || [])
        .filter((b) => b.title.toLowerCase().includes(val.toLowerCase()) || b.url.toLowerCase().includes(val.toLowerCase()))
        .slice(0, 2)
        .map((b) => ({ title: `⭐ ${b.title}`, url: b.url, type: 'bookmark' }));

      const matchedHistory = (history || [])
        .filter((h) => h.title.toLowerCase().includes(val.toLowerCase()) || h.url.toLowerCase().includes(val.toLowerCase()))
        .slice(0, 2)
        .map((h) => ({ title: `🕒 ${h.title}`, url: h.url, type: 'history' }));

      const searchActions = [
        { title: `Ask Gemini 3.7: "${val}"`, url: `aksh://research?q=${encodeURIComponent(val)}`, type: 'ai' },
        { title: `AI Mindmap: "${val}"`, url: `aksh://mindmap?topic=${encodeURIComponent(val)}`, type: 'mindmap' },
      ];

      setSuggestions([...newSuggestions, ...matchedBookmarks, ...matchedHistory, ...searchActions].slice(0, 8));
    } else {
      setSuggestions([]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    let target = urlInput.trim();

    // If there is an active calculation and user presses enter, copy and insert calculation
    if (calcResult !== null) {
      navigator.clipboard.writeText(calcResult);
      setUrlInput(calcResult);
      setIsFocused(false);
      return;
    }

    // Toggle vim if user typed !vim
    if (target.startsWith('!vim')) {
      onToggleVimMode?.();
      setIsFocused(false);
      return;
    }

    // Bang shortcuts parsing for custom actions
    if (target.startsWith('!responsive') || target.startsWith('!device') || target.startsWith('!mobile')) {
      onOpenResponsiveMode?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!scrape') || target.startsWith('!extract')) {
      onOpenDataExtractor?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!stash') || target.startsWith('!session')) {
      onOpenSessionStash?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!sound') || target.startsWith('!ambient')) {
      onToggleAmbientSound?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!voice')) {
      onToggleVoiceHud?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!term') || target.startsWith('!cli') || target.startsWith('!sh') || target.startsWith('!terminal')) {
      onToggleOmniTerminal?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!synth') || target.startsWith('!dossier') || target.startsWith('!synthesis')) {
      onOpenCrossTabSynthesis?.();
      setIsFocused(false);
      return;
    } else if (target.startsWith('!zen') || target.startsWith('!focus')) {
      onToggleReaderMode();
      setIsFocused(false);
      return;
    }

    // Resolve search or URL: if available in this web, navigates to it; if NOT available, directs to Google!
    const resolution = resolveSearchOrUrl(target, { bookmarks, history });
    onNavigate(resolution.targetUrl);

    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleSelectSuggestion = (url: string) => {
    if (url === 'aksh://clip') {
      onOpenWebClipper?.();
    } else if (url === 'aksh://scrape') {
      onOpenDataExtractor?.();
    } else if (url === 'aksh://stash') {
      onOpenSessionStash?.();
    } else if (url === 'aksh://responsive') {
      onOpenResponsiveMode?.();
    } else if (url === 'aksh://sound') {
      onToggleAmbientSound?.();
    } else if (url === 'aksh://zen') {
      onToggleReaderMode();
    } else {
      onNavigate(url);
    }
    setUrlInput(url);
    setIsFocused(false);
    setSuggestions([]);
  };

  const isSecure = activeTab?.url.startsWith('https://') || activeTab?.url.startsWith('aksh://') || activeTab?.url.startsWith('nexus://');
  const isInternal = Boolean(activeTab?.url.startsWith('aksh://') || activeTab?.url.startsWith('nexus://'));

  return (
    <div className="h-11 aksh-chrome-tint border-b border-[var(--aksh-border)] px-3 flex items-center gap-2 relative z-10 select-none text-[var(--aksh-text)] transition-colors">
      {/* Navigation Buttons */}
      <div className="flex items-center gap-1">
        {onToggleTabLayout && (
          <button
            onClick={onToggleTabLayout}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer hidden md:flex ${
              tabLayout === 'vertical'
                ? 'bg-blue-500/15 text-blue-500'
                : 'text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)]'
            }`}
            title={tabLayout === 'vertical' ? 'Switch to Horizontal Tabs' : 'Switch to Arc-Style Vertical Tabs'}
          >
            {tabLayout === 'vertical' ? <PanelLeft className="w-4 h-4 text-blue-500" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}

        <button
          onClick={onGoBack}
          disabled={!activeTab?.canGoBack}
          className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          title="Back (Alt+Left Arrow)"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          onClick={onGoForward}
          disabled={!activeTab?.canGoForward}
          className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          title="Forward (Alt+Right Arrow)"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          onClick={onReload}
          className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
          title={activeTab?.isLoading ? 'Stop loading' : 'Reload page (Ctrl+R)'}
        >
          {activeTab?.isLoading ? (
            <X className="w-4 h-4 text-rose-500" />
          ) : (
            <RotateCw className="w-4 h-4" />
          )}
        </button>
        <button
          onClick={onGoHome}
          className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
          title="Home (New Tab)"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Omnibox / Search & URL Bar */}
      <div className="flex-1 relative">
        <form onSubmit={handleSubmit} className="relative w-full">
          <div
            className={`flex items-center gap-2 h-8 px-3 rounded-xl border text-xs transition-all ${
              isFocused
                ? 'bg-[var(--aksh-surface)] border-violet-500/70 ring-2 ring-violet-500/20 text-[var(--aksh-text)] shadow-sm'
                : 'bg-[var(--aksh-surface)] border-[var(--aksh-border)] hover:border-violet-400/50 text-[var(--aksh-text)]'
            }`}
          >
            {/* Security Indicator & Popover Trigger */}
            <div className="relative" ref={shieldRef}>
              <button
                type="button"
                onClick={() => setShowSecurityShield(!showSecurityShield)}
                className="flex items-center text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer shrink-0"
                title="View Privacy & Security Shield (TLS, Trackers, RAM)"
              >
                {isInternal ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                ) : isSecure ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {showSecurityShield && (
                <SecurityShieldPopover
                  url={activeTab?.url || 'https://google.com'}
                  isInternal={isInternal}
                  onClose={() => setShowSecurityShield(false)}
                  onOpenDevTools={() => onOpenInternalView('devtools')}
                  settings={settings}
                  onUpdateSettings={onUpdateSettings}
                />
              )}
            </div>

            {/* Bang Shortcut Indicator */}
            {urlInput.startsWith('!ai ') || urlInput.startsWith('!gemini ') ? (
              <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px] font-bold shrink-0">
                Gemini AI
              </span>
            ) : urlInput.startsWith('!gh ') ? (
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-bold shrink-0">
                GitHub
              </span>
            ) : urlInput.startsWith('!m ') || urlInput.startsWith('!mindmap ') ? (
              <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold shrink-0">
                Mindmap
              </span>
            ) : null}

            {/* URL Input */}
            <input
              ref={inputRef}
              type="text"
              value={urlInput}
              onChange={handleInputChange}
              onFocus={() => {
                setIsFocused(true);
                inputRef.current?.select();
              }}
              onBlur={() => setTimeout(() => setIsFocused(false), 200)}
              placeholder="Search Google, ask Gemini (!ai), or type URL..."
              className="flex-1 bg-transparent focus:outline-none text-[var(--aksh-text)] placeholder-[var(--aksh-muted)] font-mono text-xs"
            />

            {/* Live Search Availability Indicator */}
            {isFocused && urlInput.trim().length > 1 && (() => {
              const res = resolveSearchOrUrl(urlInput.trim(), { bookmarks, history });
              return res.isAvailableInWeb ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium text-emerald-500 bg-emerald-500/10 border border-emerald-500/25 hidden sm:inline-flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>In Web</span>
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium text-blue-500 bg-blue-500/10 border border-blue-500/25 hidden sm:inline-flex items-center gap-1 shrink-0">
                  <span className="font-bold">G</span>
                  <span>Google</span>
                </span>
              );
            })()}

            {/* Quick Actions in Omnibar */}
            <div className="flex items-center gap-1 shrink-0">
              {/* Voice Dictation Button */}
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isListeningVoice
                    ? 'bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/40'
                    : 'text-[var(--aksh-muted)] hover:text-indigo-500 hover:bg-[var(--aksh-surface-hover)]'
                }`}
                title={isListeningVoice ? 'Listening... click to stop' : 'Voice Search & Dictation (Speech-to-Text)'}
              >
                {isListeningVoice ? <MicOff className="w-3.5 h-3.5 text-rose-500" /> : <Mic className="w-3.5 h-3.5" />}
              </button>

              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="hidden md:flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--aksh-chrome)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] border border-[var(--aksh-border)] text-[10px] font-mono transition-colors cursor-pointer"
                title="Command Palette (Ctrl+K or ⌘+K)"
              >
                <Command className="w-3 h-3" />
                <span>K</span>
              </button>

              {/* Copy URL Button */}
              {activeTab && activeTab.url && (
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="p-1 rounded-md text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
                  title={copiedUrl ? 'URL Copied!' : 'Copy URL to clipboard'}
                >
                  {copiedUrl ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {/* Find in Page Trigger */}
              {onOpenFindInPage && (
                <button
                  type="button"
                  onClick={onOpenFindInPage}
                  className="p-1 rounded-md text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
                  title="Find in page (Ctrl+F)"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Reader Mode Toggle */}
              {activeTab && activeTab.contentType === 'web' && (
                <button
                  type="button"
                  onClick={onToggleReaderMode}
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    activeTab.isReaderMode
                      ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                      : 'hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)]'
                  }`}
                  title="Toggle Distraction-Free Reader Mode"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Quick AI Page Summary Button */}
              {activeTab && (activeTab.extractedText || activeTab.pdfData) && (
                <button
                  type="button"
                  onClick={onQuickSummarize}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-md aksh-prism-btn shadow-2xs transition-all font-sans text-[11px] font-semibold cursor-pointer"
                  title="Summarize Page with Aksh AI"
                >
                  <Sparkles className="w-3 h-3" />
                  <span className="hidden sm:inline">Summarize</span>
                </button>
              )}

              {/* Reading List Toggle */}
              {onToggleReadingList && (
                <button
                  type="button"
                  onClick={onToggleReadingList}
                  className={`p-1 rounded-md transition-colors cursor-pointer ${
                    isInReadingList
                      ? 'text-amber-500 bg-amber-500/15 hover:bg-amber-500/25'
                      : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)]'
                  }`}
                  title={isInReadingList ? 'Remove from Reading List' : 'Save to Reading List (Read Later)'}
                >
                  <BookMarked className={`w-3.5 h-3.5 ${isInReadingList ? 'fill-amber-500' : ''}`} />
                </button>
              )}

              {/* Bookmark Star Toggle */}
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'text-amber-500 hover:text-amber-400'
                    : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)]'
                }`}
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark this tab'}
              >
                <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          </div>
        </form>

        {/* Autocomplete Suggestions & Math Dropdown */}
        {isFocused && (calcResult !== null || suggestions.length > 0 || urlInput.trim().length > 1) && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-xl shadow-xl overflow-hidden z-50 py-1 text-[var(--aksh-text)]">
            {/* Live Web Availability Routing Banner */}
            {urlInput.trim().length > 1 && (() => {
              const res = resolveSearchOrUrl(urlInput.trim(), { bookmarks, history });
              if (!res.isAvailableInWeb) {
                return (
                  <div
                    onMouseDown={() => {
                      const target = `https://www.google.com/search?q=${encodeURIComponent(urlInput.trim())}`;
                      onNavigate(target);
                      setUrlInput(target);
                      setIsFocused(false);
                    }}
                    className="px-3.5 py-2.5 bg-blue-500/10 border-b border-[var(--aksh-border)] flex items-center justify-between text-xs cursor-pointer hover:bg-blue-500/15 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-md bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                        G
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[var(--aksh-text)]">Direct to Google Search</span>
                          <span className="text-[10px] text-blue-500 font-medium">· Live Web</span>
                        </div>
                        <p className="text-[11px] text-[var(--aksh-muted)]">
                          &quot;{urlInput.trim()}&quot; is not in local web pages — will search the live web on Google
                        </p>
                      </div>
                    </div>
                    <kbd className="flex items-center gap-1 text-[11px] font-mono bg-[var(--aksh-chrome)] px-2 py-1 rounded-md border border-[var(--aksh-border)] text-blue-500 font-bold">
                      <span>Enter</span>
                      <span>↵</span>
                    </kbd>
                  </div>
                );
              } else {
                return (
                  <div
                    onMouseDown={() => {
                      onNavigate(res.targetUrl);
                      setUrlInput(res.targetUrl);
                      setIsFocused(false);
                    }}
                    className="px-3.5 py-2 bg-emerald-500/10 border-b border-[var(--aksh-border)] flex items-center justify-between text-xs cursor-pointer hover:bg-emerald-500/15 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-[var(--aksh-text)] font-medium">
                        Available locally: <strong>{res.title}</strong>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono bg-[var(--aksh-chrome)] px-2 py-0.5 rounded border border-[var(--aksh-border)] text-emerald-500 font-bold">
                      Open Locally
                    </span>
                  </div>
                );
              }
            })()}

            {/* Live Calculation Preview */}
            {calcResult !== null && (
              <div
                onMouseDown={() => {
                  setUrlInput(calcResult);
                  navigator.clipboard.writeText(calcResult);
                }}
                className="px-3.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/15 border-b border-[var(--aksh-border)] flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-emerald-600 text-white">
                    <Calculator className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-[var(--aksh-muted)] font-mono">{urlInput} = </span>
                    <span className="font-bold text-emerald-500 font-mono text-sm">{calcResult}</span>
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold text-emerald-500 font-mono">
                  Click to Copy
                </span>
              </div>
            )}

            {suggestions.map((item, idx) => (
              <div
                key={idx}
                onMouseDown={() => handleSelectSuggestion(item.url)}
                className="px-3.5 py-2 hover:bg-[var(--aksh-surface-hover)] cursor-pointer flex items-center justify-between text-xs text-[var(--aksh-text)] group border-b border-[var(--aksh-border)]/40 last:border-0"
              >
                <div className="flex items-center gap-2.5 truncate">
                  {item.type === 'ai' ? (
                    <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  ) : item.type === 'mindmap' ? (
                    <Network className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  ) : item.type === 'pdf' ? (
                    <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  ) : item.type === 'search' ? (
                    <Search className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  ) : item.type === 'bookmark' ? (
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                  ) : item.type === 'history' ? (
                    <History className="w-3.5 h-3.5 text-[var(--aksh-muted)] shrink-0" />
                  ) : item.type === 'bang' ? (
                    <Zap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-[var(--aksh-muted)] shrink-0" />
                  )}
                  <span className="font-medium text-[var(--aksh-text)] group-hover:text-blue-500 truncate">
                    {item.title}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--aksh-muted)] font-mono truncate max-w-[200px]">
                  {item.url}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Toolbar Controls (Hidden on small mobile screens to prevent omnibox squishing) */}
      <div className="hidden md:flex items-center gap-1 shrink-0">
        {/* AI Web Scraper & Data Extractor */}
        {onOpenDataExtractor && (
          <button
            onClick={onOpenDataExtractor}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-emerald-500 hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
            title="AI Web Scraper & Structured Table Extractor"
          >
            <Database className="w-4 h-4 text-emerald-500" />
          </button>
        )}

        {/* Session Stash & Snapshots */}
        {onOpenSessionStash && (
          <button
            onClick={onOpenSessionStash}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-amber-500 hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
            title="Session Stash & Tab Snapshots (Save / Restore Workspaces)"
          >
            <Archive className="w-4 h-4 text-amber-500" />
          </button>
        )}

        {/* Focus Ambient Soundscapes */}
        {onToggleAmbientSound && (
          <button
            onClick={onToggleAmbientSound}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isAmbientPlaying
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs'
                : 'text-[var(--aksh-muted)] hover:text-indigo-500 hover:bg-[var(--aksh-surface-hover)]'
            }`}
            title="Procedural Focus Soundscapes (Rain, Ocean Waves, Brown Noise, 432Hz)"
          >
            <Headphones className={`w-4 h-4 ${isAmbientPlaying ? 'text-indigo-500' : ''}`} />
          </button>
        )}

        {/* Page Snapshot & AI Vision */}
        {onOpenSnapshot && (
          <button
            onClick={onOpenSnapshot}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
            title="Capture Page Snapshot & Gemini Vision Analysis"
          >
            <Camera className="w-4 h-4 hover:text-emerald-500" />
          </button>
        )}

        {/* Site Performance HUD */}
        {onOpenPerformance && (
          <button
            onClick={onOpenPerformance}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
            title="Site Telemetry & Performance HUD (RAM, Latency, HTTP/3)"
          >
            <Activity className="w-4 h-4 hover:text-amber-500" />
          </button>
        )}

        {/* Responsive Device Viewport Emulator */}
        {onOpenResponsiveMode && (
          <button
            onClick={onOpenResponsiveMode}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-indigo-500 hover:bg-[var(--aksh-surface-hover)] transition-colors cursor-pointer"
            title="Responsive Device Viewport Emulator (iPhone 15, Pixel 8, iPad, Desktop)"
          >
            <Smartphone className="w-4 h-4 text-indigo-500" />
          </button>
        )}

        {/* Extensions Hub Popover */}
        <div className="relative" ref={extensionsRef}>
          <button
            onClick={() => setShowExtensions(!showExtensions)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer relative ${
              showExtensions ? 'bg-indigo-500/15 text-indigo-500' : 'text-[var(--aksh-muted)] hover:text-indigo-500 hover:bg-[var(--aksh-surface-hover)]'
            }`}
            title="Extensions & Add-on Hub"
          >
            <Puzzle className="w-4 h-4" />
            {extensions.filter((e) => e.enabled).length > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-indigo-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                {extensions.filter((e) => e.enabled).length}
              </span>
            )}
          </button>

          <ExtensionsPopover
            isOpen={showExtensions}
            onClose={() => setShowExtensions(false)}
            extensions={extensions}
            onToggleExtension={onToggleExtension || (() => {})}
            onOpenExtensionsManager={() => {
              setShowExtensions(false);
              onOpenExtensionsManager?.();
            }}
          />
        </div>

        {/* Aksh Neural Island HUD Toggle */}
        {onToggleNeuralIsland && (
          <button
            onClick={onToggleNeuralIsland}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              isNeuralIslandOpen
                ? 'bg-cyan-500/15 text-cyan-500 border border-cyan-500/30 shadow-2xs'
                : 'text-[var(--aksh-muted)] hover:text-cyan-500 hover:bg-[var(--aksh-surface-hover)]'
            }`}
            title="Aksh Neural Island Cockpit (Ctrl+I)"
          >
            <BrainCircuit className="w-4 h-4 text-cyan-500" />
          </button>
        )}

        {/* Split Screen Toggle */}
        <button
          onClick={onToggleSplitScreen}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isSplitScreen
              ? 'bg-purple-500/15 text-purple-500 border border-purple-500/30'
              : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)]'
          }`}
          title="Split-Screen View (Side-by-Side Dual Pane)"
        >
          <Columns className="w-4 h-4" />
        </button>

        {/* Read Aloud TTS / Podcastifier */}
        <button
          onClick={onTriggerSpeech}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isSpeaking
              ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
              : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)]'
          }`}
          title="Read Aloud Webpage & AI Audio Podcast"
        >
          <Volume2 className={`w-4 h-4 ${isSpeaking ? 'text-emerald-500' : ''}`} />
        </button>

        {/* Vim Keyboard Omnipresence Mode */}
        {onToggleVimMode && (
          <button
            onClick={onToggleVimMode}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold font-mono transition-all cursor-pointer ${
              isVimMode
                ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shadow-2xs'
                : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] border border-transparent'
            }`}
            title="Vim Navigation Mode (Press 'f' for Link Hints, 'j/k' to scroll, 'x' close tab)"
          >
            <Keyboard className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden sm:inline">VIM</span>
          </button>
        )}

        {/* Interactive Feature Tour & Guide */}
        {onOpenTour && (
          <button
            onClick={onOpenTour}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-blue-500 hover:bg-blue-500/10 transition-colors cursor-pointer border border-blue-500/25 shadow-2xs"
            title="Interactive Feature Guide & Tour"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guide</span>
          </button>
        )}

        {/* Hands-Free Voice Co-Pilot Quick Button */}
        {onToggleVoiceHud && (
          <button
            onClick={onToggleVoiceHud}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="Hands-Free Voice Co-Pilot (Alt+V)"
          >
            <Mic className="w-4 h-4 text-rose-500" />
          </button>
        )}

        {/* Omni Terminal Quake CLI Quick Button */}
        {onToggleOmniTerminal && (
          <button
            onClick={onToggleOmniTerminal}
            className="p-1.5 rounded-lg text-[var(--aksh-muted)] hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors cursor-pointer"
            title="Omni Terminal Shell (~)"
          >
            <Terminal className="w-4 h-4 text-emerald-500" />
          </button>
        )}
      </div>

      {/* Main Browser Menu */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setShowMenu(!showMenu)}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            showMenu ? 'bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)]' : 'text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)]'
          }`}
          title="Main Menu"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {showMenu && (
          <div className="absolute right-0 top-full mt-1.5 w-80 sm:w-88 max-h-[85vh] flex flex-col bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-2xl shadow-2xl z-50 text-xs text-[var(--aksh-text)] overflow-hidden select-none animate-in fade-in zoom-in-95 duration-100">
            {/* Header: Browser Info & Engine Status */}
            <div className="p-3 bg-[var(--aksh-chrome)] border-b border-[var(--aksh-border)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                  A
                </div>
                <div>
                  <div className="font-display font-bold text-[var(--aksh-text)] text-[12px] leading-tight">
                    Aksh AI Browser
                  </div>
                  <div className="text-[10px] text-[var(--aksh-muted)]">
                    Multi-Workspace Research Shell
                  </div>
                </div>
              </div>
              {activeTab?.groupName === 'Incognito' && (
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white text-[10px] font-semibold flex items-center gap-1">
                  <EyeOff className="w-3 h-3" /> Incognito
                </span>
              )}
            </div>

            {/* Quick Actions: Zoom Controls, Fullscreen & Print */}
            <div className="px-3 py-2 bg-[var(--aksh-chrome)]/70 border-b border-[var(--aksh-border)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-xl px-2 py-1 shadow-2xs">
                <span className="text-[11px] font-medium text-[var(--aksh-muted)] mr-0.5">Zoom</span>
                <button
                  onClick={() => onChangeZoom && onChangeZoom(-10)}
                  className="p-1 hover:bg-[var(--aksh-surface-hover)] rounded text-[var(--aksh-text)] font-bold cursor-pointer transition-colors"
                  title="Zoom Out"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onResetZoom && onResetZoom()}
                  className="px-1.5 py-0.5 text-[11px] font-mono font-bold text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)] rounded cursor-pointer transition-colors"
                  title="Reset Zoom to 100%"
                >
                  {zoomLevel}%
                </button>
                <button
                  onClick={() => onChangeZoom && onChangeZoom(10)}
                  className="p-1 hover:bg-[var(--aksh-surface-hover)] rounded text-[var(--aksh-text)] font-bold cursor-pointer transition-colors"
                  title="Zoom In"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                {onToggleFullscreen && (
                  <button
                    onClick={() => onToggleFullscreen()}
                    className="p-1.5 hover:bg-[var(--aksh-surface-hover)] rounded-lg text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
                    title="Toggle Fullscreen"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {onPrintPage && (
                  <button
                    onClick={() => {
                      onPrintPage();
                      setShowMenu(false);
                    }}
                    className="p-1.5 hover:bg-[var(--aksh-surface-hover)] rounded-lg text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
                    title="Print Page (Ctrl+P)"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={handleCopyUrl}
                  className="p-1.5 hover:bg-[var(--aksh-surface-hover)] rounded-lg text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
                  title="Copy Page URL"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Menu Tab Switcher */}
            <div className="p-2 border-b border-[var(--aksh-border)] bg-[var(--aksh-surface)] shrink-0">
              <div className="flex bg-[var(--aksh-chrome)] p-0.5 rounded-xl text-xs font-semibold border border-[var(--aksh-border)]">
                <button
                  onClick={() => setMenuTab('tools')}
                  className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    menuTab === 'tools'
                      ? 'bg-[var(--aksh-surface)] text-[var(--aksh-text)] shadow-2xs font-bold'
                      : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-blue-500" />
                  <span>Browser Tools</span>
                </button>
                <button
                  onClick={() => setMenuTab('settings')}
                  className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    menuTab === 'settings'
                      ? 'bg-[var(--aksh-surface)] text-[var(--aksh-text)] shadow-2xs font-bold'
                      : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Quick Settings</span>
                </button>
              </div>
            </div>

            {/* Scrollable Tab Body */}
            <div className="flex-1 overflow-y-auto py-1">
              {menuTab === 'settings' ? (
                /* ALL BROWSER SETTINGS TAB */
                <div className="px-3 py-2 space-y-4 text-xs">
                  {/* Theme / Appearance */}
                  <div>
                    <div className="font-bold text-[var(--aksh-muted)] uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                      <Palette className="w-3 h-3 text-fuchsia-500" />
                      <span>Appearance & Theme</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'light', label: 'Prism Light', grad: 'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)' },
                        { id: 'sunset', label: 'Sunset', grad: 'linear-gradient(135deg, #f59e0b, #f97316, #f43f5e)' },
                        { id: 'aurora', label: 'Aurora', grad: 'linear-gradient(135deg, #10b981, #06b6d4, #a855f7)' },
                        { id: 'cyber', label: 'Cyber', grad: 'linear-gradient(135deg, #22d3ee, #c084fc, #f472b6)' },
                        { id: 'dark', label: 'Midnight', grad: 'linear-gradient(135deg, #0f172a, #38bdf8, #a78bfa)' },
                        { id: 'nord', label: 'Nord', grad: 'linear-gradient(135deg, #88c0d0, #b48ead, #a3be8c)' },
                        { id: 'solarized', label: 'Solarized', grad: 'linear-gradient(135deg, #268bd2, #2aa198, #cb4b16)' },
                        { id: 'oled', label: 'OLED', grad: 'linear-gradient(135deg, #000000, #10b981, #06b6d4)' },
                      ].map((t) => (
                        <button
                          key={t.id}
                          onClick={() => onUpdateSettings && onUpdateSettings({ theme: t.id as any })}
                          className={`py-1.5 px-2.5 rounded-xl flex items-center gap-2 border transition-all cursor-pointer ${
                            settings?.theme === t.id
                              ? 'bg-[var(--aksh-surface-hover)] border-[var(--aksh-accent)] text-[var(--aksh-text)] font-bold shadow-2xs'
                              : 'bg-[var(--aksh-surface)] border-[var(--aksh-border)] text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40 shadow-2xs"
                            style={{ backgroundImage: t.grad }}
                          />
                          <span className="truncate">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tab Strip Layout */}
                  <div>
                    <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                      <Layout className="w-3 h-3 text-blue-600" />
                      <span>Tab Strip Layout</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          if (tabLayout === 'vertical' && onToggleTabLayout) onToggleTabLayout();
                          if (onUpdateSettings) onUpdateSettings({ tabLayout: 'horizontal' });
                        }}
                        className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                          tabLayout !== 'vertical'
                            ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>Top Tabs</span>
                      </button>
                      <button
                        onClick={() => {
                          if (tabLayout !== 'vertical' && onToggleTabLayout) onToggleTabLayout();
                          if (onUpdateSettings) onUpdateSettings({ tabLayout: 'vertical' });
                        }}
                        className={`py-1.5 px-2 rounded-xl flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                          tabLayout === 'vertical'
                            ? 'bg-blue-50 border-blue-300 text-blue-800 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Columns className="w-3.5 h-3.5" />
                        <span>Arc Vertical</span>
                      </button>
                    </div>
                  </div>

                  {/* Default Search Engine */}
                  <div>
                    <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                      <Search className="w-3 h-3 text-blue-600" />
                      <span>Default Search Engine</span>
                    </div>
                    <select
                      value={settings?.searchEngine || 'google'}
                      onChange={(e) => onUpdateSettings && onUpdateSettings({ searchEngine: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="google">Google Search (Default)</option>
                      <option value="duckduckgo">DuckDuckGo (Strict Privacy)</option>
                      <option value="bing">Microsoft Bing</option>
                      <option value="ai">Gemini AI Search</option>
                    </select>
                  </div>

                  {/* Privacy & Efficiency Toggles */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
                    <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                      <Shield className="w-3 h-3 text-emerald-600" />
                      <span>Privacy & Protection</span>
                    </div>

                    {/* Strict Ad & Tracker Shield */}
                    <label className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 border border-slate-200/80 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <div>
                          <div className="font-semibold text-slate-800 text-[11px]">Ad & Tracker Shield</div>
                          <div className="text-[10px] text-slate-500">Block popups, analytics & ads</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings?.adBlockerEnabled !== false}
                        onChange={(e) => onUpdateSettings && onUpdateSettings({ adBlockerEnabled: e.target.checked })}
                        className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                      />
                    </label>

                    {/* Memory Saver */}
                    <label className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 border border-slate-200/80 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-amber-600" />
                        <div>
                          <div className="font-semibold text-slate-800 text-[11px]">Memory Saver (Eco Mode)</div>
                          <div className="text-[10px] text-slate-500">Discard inactive background tabs</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings?.memorySaverEnabled !== false}
                        onChange={(e) => onUpdateSettings && onUpdateSettings({ memorySaverEnabled: e.target.checked })}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                    </label>

                    {/* Bookmarks Bar Visibility */}
                    <label className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 border border-slate-200/80 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2">
                        <BookmarkIcon className="w-4 h-4 text-indigo-600" />
                        <div>
                          <div className="font-semibold text-slate-800 text-[11px]">Show Bookmarks Bar</div>
                          <div className="text-[10px] text-slate-500">Always visible under address bar</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings?.showBookmarksBar !== false}
                        onChange={(e) => onUpdateSettings && onUpdateSettings({ showBookmarksBar: e.target.checked })}
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      />
                    </label>

                    {/* AI Web Context */}
                    <label className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 border border-slate-200/80 transition-colors cursor-pointer">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-purple-600" />
                        <div>
                          <div className="font-semibold text-slate-800 text-[11px]">Auto Web Context</div>
                          <div className="text-[10px] text-slate-500">Inject page text into AI prompts</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings?.autoAttachWebContext !== false}
                        onChange={(e) => onUpdateSettings && onUpdateSettings({ autoAttachWebContext: e.target.checked })}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* AI Summary Mode */}
                  <div className="pt-1 border-t border-slate-100">
                    <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-purple-600" />
                      <span>AI Summary Detail Mode</span>
                    </div>
                    <select
                      value={settings?.aiSummaryLength || 'detailed'}
                      onChange={(e) => onUpdateSettings && onUpdateSettings({ aiSummaryLength: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="short">Short (3-5 Bullet Points)</option>
                      <option value="detailed">Detailed & Structured Analysis</option>
                      <option value="beginner">Beginner (ELI5 Simple Terms)</option>
                      <option value="technical">Technical In-Depth Analysis</option>
                    </select>
                  </div>

                  {/* Voice Speed */}
                  <div className="pt-1 border-t border-slate-100">
                    <div className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1.5 flex items-center gap-1.5">
                      <Volume2 className="w-3 h-3 text-emerald-600" />
                      <span>Read-Aloud Voice Speed</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[0.8, 1.0, 1.25, 1.5].map((speed) => (
                        <button
                          key={speed}
                          onClick={() => onUpdateSettings && onUpdateSettings({ voiceSpeed: speed })}
                          className={`py-1 rounded-lg text-center font-mono text-[11px] border transition-colors cursor-pointer ${
                            (settings?.voiceSpeed || 1.0) === speed
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* BROWSER TOOLS & WORKFLOWS TAB */
                <div className="divide-y divide-slate-100">
                  {/* Tabs & Window */}
                  <div className="py-1">
                    <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Tabs & Window
                    </div>
                    {onNewTab && (
                      <button
                        onClick={() => {
                          onNewTab();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Plus className="w-4 h-4 text-blue-600" />
                          <span>New Tab</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Ctrl+T</span>
                      </button>
                    )}
                    {onNewIncognitoTab && (
                      <button
                        onClick={() => {
                          onNewIncognitoTab();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-slate-700" />
                          <span>New Incognito Window</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Ctrl+Shift+N</span>
                      </button>
                    )}
                    {canReopenClosedTab && onReopenClosedTab && (
                      <button
                        onClick={() => {
                          onReopenClosedTab();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <RotateCw className="w-4 h-4 text-amber-600" />
                          <span>Reopen Closed Tab</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Ctrl+Shift+T</span>
                      </button>
                    )}
                    {onOpenSessionStash && (
                      <button
                        onClick={() => {
                          onOpenSessionStash();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Archive className="w-4 h-4 text-amber-600" />
                          <span>Session Stash & Snapshots</span>
                        </div>
                        <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">Save</span>
                      </button>
                    )}
                  </div>

                  {/* Essentials & History */}
                  <div className="py-1">
                    <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Library & Essentials
                    </div>
                    <button
                      onClick={() => {
                        onOpenInternalView('bookmarks');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <BookmarkIcon className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>Bookmarks Manager</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+Shift+O</span>
                    </button>
                    <button
                      onClick={() => {
                        onOpenInternalView('reading_list');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <BookMarked className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Reading List & Read Later</span>
                      </div>
                      <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">List</span>
                    </button>
                    <button
                      onClick={() => {
                        onOpenInternalView('extensions');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Puzzle className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>Extensions & Add-on Hub</span>
                      </div>
                      <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">Store</span>
                    </button>
                    {onOpenResponsiveMode && (
                      <button
                        onClick={() => {
                          onOpenResponsiveMode();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Responsive Device Simulator</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Mobile</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        onOpenInternalView('history');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <History className="w-4 h-4 text-blue-500 shrink-0" />
                        <span>Browsing History</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+H</span>
                    </button>
                    <button
                      onClick={() => {
                        onOpenInternalView('downloads');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Download className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>Downloads Shelf</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Ctrl+J</span>
                    </button>
                    {onOpenFindInPage && (
                      <button
                        onClick={() => {
                          onOpenFindInPage();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Search className="w-4 h-4 text-slate-500 shrink-0" />
                          <span>Find in Page</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Ctrl+F</span>
                      </button>
                    )}
                    {onExportMarkdown && (
                      <button
                        onClick={() => {
                          onExportMarkdown();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Export Page as Markdown (.md)</span>
                      </button>
                    )}
                  </div>

                  {/* AI Superpowers */}
                  <div className="py-1">
                    <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>AI Intelligence Suite</span>
                      <Sparkles className="w-3 h-3 text-indigo-600" />
                    </div>

                    {onToggleNeuralIsland && (
                      <button
                        onClick={() => {
                          onToggleNeuralIsland();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <BrainCircuit className="w-4 h-4 text-cyan-600 shrink-0" />
                          <div className="text-left">
                            <div className="font-semibold text-cyan-950">Neural Island Dynamic Cockpit</div>
                            <div className="text-[10px] text-slate-400">Contextual page signals, telemetry & prompt bar</div>
                          </div>
                        </div>
                        <span className="text-[10px] text-cyan-700 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200">Ctrl+I</span>
                      </button>
                    )}

                    {onOpenDataExtractor && (
                      <button
                        onClick={() => {
                          onOpenDataExtractor();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-emerald-950">AI Data Scraper & Tables</div>
                          <div className="text-[10px] text-slate-400">Extract tables & links to CSV/JSON</div>
                        </div>
                      </button>
                    )}

                    {onToggleAmbientSound && (
                      <button
                        onClick={() => {
                          onToggleAmbientSound();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Headphones className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-indigo-950">Focus Ambient Soundscapes</div>
                          <div className="text-[10px] text-slate-400">{isAmbientPlaying ? 'Pause soundscape' : 'Rain, ocean waves & brown noise'}</div>
                        </div>
                      </button>
                    )}

                    {onToggleVoiceHud && (
                      <button
                        onClick={() => {
                          onToggleVoiceHud();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Mic className="w-4 h-4 text-rose-600 shrink-0" />
                          <div className="text-left">
                            <div className="font-semibold text-rose-950">Hands-Free Voice Co-Pilot</div>
                            <div className="text-[10px] text-slate-400">Conversational browser control & live AI</div>
                          </div>
                        </div>
                        <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">Alt+V</span>
                      </button>
                    )}

                    {onToggleOmniTerminal && (
                      <button
                        onClick={() => {
                          onToggleOmniTerminal();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Terminal className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div className="text-left">
                            <div className="font-semibold text-emerald-950">Omni Terminal Quake Shell</div>
                            <div className="text-[10px] text-slate-400">Developer CLI, system diagnostics & curl</div>
                          </div>
                        </div>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">~</span>
                      </button>
                    )}

                    {onOpenCrossTabSynthesis && (
                      <button
                        onClick={() => {
                          onOpenCrossTabSynthesis();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div className="text-left">
                            <div className="font-semibold text-indigo-950">Cross-Tab Synthesis Dossier</div>
                            <div className="text-[10px] text-slate-400">Synthesize all open tabs into a research brief</div>
                          </div>
                        </div>
                        <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">Dossier</span>
                      </button>
                    )}

                    {/* Neural Memory Vault & Second Brain */}
                    <button
                      onClick={() => {
                        onOpenInternalView('memory');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Brain className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-indigo-950">Neural Memory & Second Brain</div>
                          <div className="text-[10px] text-slate-400">Cognitive constellation knowledge graph</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">Vault</span>
                    </button>

                    {/* Semantic Diff Studio */}
                    <button
                      onClick={() => {
                        onOpenInternalView('diff');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <GitCompare className="w-4 h-4 text-cyan-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-cyan-950">Semantic Diff & Page Inspector</div>
                          <div className="text-[10px] text-slate-400">AI delta analysis across tabs & revisions</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-cyan-700 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200">Diff</span>
                    </button>

                    {/* AI Code Sandbox */}
                    <button
                      onClick={() => {
                        onOpenInternalView('sandbox');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Code2 className="w-4 h-4 text-cyan-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-cyan-950">AI Code Sandbox & REPL</div>
                          <div className="text-[10px] text-slate-400">HTML/TS compiler & sandbox preview</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-cyan-700 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200">REPL</span>
                    </button>

                    {/* API Generator */}
                    <button
                      onClick={() => {
                        onOpenInternalView('apibuilder');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Webhook className="w-4 h-4 text-purple-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-purple-950">Instant API & Endpoint Builder</div>
                          <div className="text-[10px] text-slate-400">Convert pages to mock REST & OpenAPI</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">API</span>
                    </button>

                    {/* Workflow Studio */}
                    <button
                      onClick={() => {
                        onOpenInternalView('workflows');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Workflow className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-indigo-950">Workflow Automation Studio</div>
                          <div className="text-[10px] text-slate-400">Multi-step autonomous automation chains</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">Flow</span>
                    </button>

                    {/* Micro-Tool Studio & Utility Lab */}
                    <button
                      onClick={() => {
                        onOpenInternalView('tools');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Wrench className="w-4 h-4 text-cyan-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-cyan-950">Micro-Tool Studio & Utilities</div>
                          <div className="text-[10px] text-slate-400">JWT, Regex, WCAG, Hashes & Prompt-to-App</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-cyan-700 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200">Tools</span>
                    </button>

                    {/* Network Radar & Interceptor Studio */}
                    <button
                      onClick={() => {
                        onOpenInternalView('network');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Radio className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-blue-950">Network Radar & Proxy Studio</div>
                          <div className="text-[10px] text-slate-400">Traffic stream, mock rules, cURL & audit</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">Net</span>
                    </button>

                    {/* Omni Terminal */}
                    <button
                      onClick={() => {
                        onOpenInternalView('terminal');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Terminal className="w-4 h-4 text-slate-900 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-slate-900">Omni Developer Terminal (CLI)</div>
                          <div className="text-[10px] text-slate-400">Full Linux-style tab shell & network diagnostics</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300">CLI</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('research');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                      <div className="text-left">
                        <div className="font-semibold">Deep Research Agent</div>
                        <div className="text-[10px] text-slate-400">Autonomous multi-source research</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('mindmap');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Network className="w-4 h-4 text-indigo-500 shrink-0" />
                      <div className="text-left">
                        <div className="font-semibold">Concept Mindmap</div>
                        <div className="text-[10px] text-slate-400">Visual knowledge graphs</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('comparison');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Scale className="w-4 h-4 text-pink-500 shrink-0" />
                      <div className="text-left">
                        <div className="font-semibold">Product Comparison</div>
                        <div className="text-[10px] text-slate-400">Side-by-side specs comparison</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('pdf');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                      <div className="text-left">
                        <div className="font-semibold">PDF Intelligence</div>
                        <div className="text-[10px] text-slate-400">Paper analysis & quizzes</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('notes');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <StickyNote className="w-4 h-4 text-emerald-500 shrink-0" />
                      <div className="text-left">
                        <div className="font-semibold">Cornell Notes Notebook</div>
                        <div className="text-[10px] text-slate-400">Structured markdown notebook</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('devtools');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Code2 className="w-4 h-4 text-blue-500 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold">AI DevTools & Console</div>
                          <div className="text-[10px] text-slate-400">DOM inspector & agent terminal</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">F12</span>
                    </button>

                    {onOpenPerformance && (
                      <button
                        onClick={() => {
                          onOpenPerformance();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Activity className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>Site Telemetry & Performance HUD</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        onOpenInternalView('flags');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Flag className="w-4 h-4 text-purple-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-purple-950">Experimental Flags & Labs</div>
                          <div className="text-[10px] text-slate-400">Frontier AI, quantum TLS & V8</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">Labs</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('tasks');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Cpu className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-indigo-950">Process Task Manager</div>
                          <div className="text-[10px] text-slate-400">Memory footprint & tab hibernation</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Shift+Esc</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('scripts');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Code2 className="w-4 h-4 text-purple-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-purple-950">Userscript & Style Engine</div>
                          <div className="text-[10px] text-slate-400">Custom JS/CSS live injection studio</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-purple-700 font-bold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">Studio</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('security');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-emerald-950">Quantum Security & Shield</div>
                          <div className="text-[10px] text-slate-400">Kyber-768 TLS, cipher & entropy radar</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Kyber</span>
                    </button>

                    <button
                      onClick={() => {
                        onOpenInternalView('agent');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div className="text-left">
                          <div className="font-semibold text-indigo-950">Autonomous Agent Center</div>
                          <div className="text-[10px] text-slate-400">Deep autonomous web tasks & dossiers</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">Agent</span>
                    </button>
                  </div>

                  {/* Help, Guide & Shortcuts */}
                  <div className="py-1">
                    {onOpenTour && (
                      <button
                        onClick={() => {
                          onOpenTour();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-semibold text-blue-900">Interactive User Guide & Tour</span>
                        </div>
                        <span className="text-[10px] text-blue-600 font-bold px-1.5 py-0.5 bg-blue-50 rounded">New</span>
                      </button>
                    )}

                    {onOpenShortcuts && (
                      <button
                        onClick={() => {
                          onOpenShortcuts();
                          setShowMenu(false);
                        }}
                        className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Command className="w-4 h-4 text-slate-600 shrink-0" />
                          <span>Keyboard Shortcuts</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">?</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        onOpenInternalView('readme');
                        setShowMenu(false);
                      }}
                      className="w-full px-3.5 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Documentation & Guide</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Persistent Bottom Bar with All Settings and Clear Data */}
            <div className="p-2 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-1.5 shrink-0">
              <button
                onClick={() => {
                  onOpenInternalView('settings');
                  setShowMenu(false);
                }}
                className="flex-1 py-1.5 px-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                title="Open Full Browser & AI Settings Page (aksh://settings)"
              >
                <Settings className="w-3.5 h-3.5 text-indigo-600" />
                <span>All Settings</span>
              </button>

              {onClearBrowsingData && (
                <button
                  onClick={() => {
                    onClearBrowsingData();
                    setShowMenu(false);
                  }}
                  className="py-1.5 px-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-rose-700 font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  title="Clear Browsing History, Cache and Downloads"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Clear Data</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
