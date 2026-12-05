import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Code2,
  Activity,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Terminal,
  FileCode,
  Globe,
  AlertTriangle,
  Play,
  Copy,
  Bot,
  Database,
  Download,
  HardDrive,
  Gauge,
  Trash2,
  Plus,
  Search,
  Check,
  ChevronRight,
  BookmarkPlus,
  ExternalLink
} from 'lucide-react';
import Markdown from 'react-markdown';
import { Tab } from '../../types';
import { inspectCode, executeAgentTask, extractStructuredData, scrapeWebpage } from '../../services/api';
import { executeJsInWorker } from '../../utils/sandboxEngines';

interface DevToolsViewProps {
  activeTab: Tab | null;
  onSaveAsNote: (title: string, content: string, sourceUrl?: string) => void;
}

interface ConsoleEntry {
  id: string;
  type: 'log' | 'info' | 'warn' | 'error' | 'command' | 'result';
  text: string;
  timestamp: string;
  durationMs?: number;
}

interface ResourceEntry {
  id: string;
  name: string;
  shortName: string;
  initiatorType: string;
  transferSize: number;
  encodedBodySize: number;
  startTime: number;
  duration: number;
  protocol: string;
  status?: number;
}

interface StorageEntry {
  key: string;
  value: string;
  sizeBytes: number;
}

interface InspectedDocument {
  url: string;
  title: string;
  metaDescription: string;
  headings: string[];
  textContent: string;
  fetchedAt?: string;
  isLiveFetched: boolean;
}

type PanelId =
  | 'elements'
  | 'console'
  | 'network'
  | 'storage'
  | 'performance'
  | 'security'
  | 'ai_audit'
  | 'agent'
  | 'extract';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readRealStorage(type: 'local' | 'session' | 'cookie'): StorageEntry[] {
  const entries: StorageEntry[] = [];
  try {
    if (type === 'local') {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key !== null) {
          const value = window.localStorage.getItem(key) ?? '';
          entries.push({ key, value, sizeBytes: new Blob([key, value]).size });
        }
      }
    } else if (type === 'session') {
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (key !== null) {
          const value = window.sessionStorage.getItem(key) ?? '';
          entries.push({ key, value, sizeBytes: new Blob([key, value]).size });
        }
      }
    } else {
      const raw = document.cookie || '';
      if (raw.trim()) {
        raw.split(';').forEach((pair) => {
          const idx = pair.indexOf('=');
          if (idx > -1) {
            const key = pair.slice(0, idx).trim();
            const value = decodeURIComponent(pair.slice(idx + 1).trim());
            entries.push({ key, value, sizeBytes: new Blob([key, value]).size });
          }
        });
      }
    }
  } catch {
    // Ignore restricted storage access
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

function readBrowserResources(): ResourceEntry[] {
  try {
    const raw = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return raw
      .slice(-150)
      .reverse()
      .map((entry, idx) => {
        let shortName = entry.name;
        try {
          const u = new URL(entry.name);
          shortName = u.pathname === '/' ? u.hostname : `${u.pathname.split('/').filter(Boolean).pop() || u.pathname}${u.search}`;
        } catch {
          // keep original
        }
        return {
          id: `res-${idx}-${Math.round(entry.startTime)}`,
          name: entry.name,
          shortName: shortName || entry.name,
          initiatorType: entry.initiatorType || 'other',
          transferSize: entry.transferSize || 0,
          encodedBodySize: entry.encodedBodySize || 0,
          startTime: Math.round(entry.startTime),
          duration: Math.max(0, Math.round(entry.duration * 10) / 10),
          protocol: entry.nextHopProtocol || 'http/1.1',
          status: (entry as unknown as { responseStatus?: number }).responseStatus,
        };
      });
  } catch {
    return [];
  }
}

export const DevToolsView: React.FC<DevToolsViewProps> = ({ activeTab, onSaveAsNote }) => {
  const [activePanel, setActivePanel] = useState<PanelId>('elements');

  // Inspected document state (active tab or live fetched URL)
  const [liveUrlInput, setLiveUrlInput] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [overrideDoc, setOverrideDoc] = useState<InspectedDocument | null>(null);
  const [selectedNodeKey, setSelectedNodeKey] = useState<string>('document');
  const [domSearch, setDomSearch] = useState('');

  const inspectedDoc: InspectedDocument = useMemo(() => {
    if (overrideDoc) return overrideDoc;
    return {
      url: activeTab?.url || 'aksh://newtab',
      title: activeTab?.title || 'Active Tab',
      metaDescription: activeTab?.metaDescription || '',
      headings: activeTab?.headings || [],
      textContent: activeTab?.extractedText || '',
      isLiveFetched: false,
    };
  }, [overrideDoc, activeTab]);

  const docStats = useMemo(() => {
    const text = inspectedDoc.textContent || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const urlMatches = text.match(/https?:\/\/[^\s)"'<>]+/g) || [];
    const uniqueLinks = Array.from(new Set(urlMatches)).slice(0, 40);
    return {
      words,
      chars: text.length,
      headings: inspectedDoc.headings.length,
      links: uniqueLinks,
    };
  }, [inspectedDoc]);

  // Console REPL state (real Web Worker execution)
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    {
      id: 'init-1',
      type: 'info',
      text: 'Isolated Web Worker JS runtime ready. Global `tab` object contains active document snapshot.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleFilter, setConsoleFilter] = useState<'all' | 'logs' | 'warnings' | 'errors'>('all');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isExecutingJs, setIsExecutingJs] = useState(false);
  const consoleBottomRef = useRef<HTMLDivElement>(null);

  // Network Monitor state (real PerformanceResourceTiming API)
  const [resources, setResources] = useState<ResourceEntry[]>(() => readBrowserResources());
  const [networkFilter, setNetworkFilter] = useState<'all' | 'fetch' | 'script' | 'css' | 'img'>('all');
  const [networkSearch, setNetworkSearch] = useState('');
  const [selectedResource, setSelectedResource] = useState<ResourceEntry | null>(null);
  const [isProbing, setIsProbing] = useState(false);

  // Application Storage Inspector (real localStorage / sessionStorage / cookies)
  const [storageType, setStorageType] = useState<'local' | 'session' | 'cookie'>('local');
  const [storageItems, setStorageItems] = useState<StorageEntry[]>(() => readRealStorage('local'));
  const [newStorageKey, setNewStorageKey] = useState('');
  const [newStorageVal, setNewStorageVal] = useState('');
  const [storageSearch, setStorageSearch] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingVal, setEditingVal] = useState('');

  // Performance metrics snapshot
  const [perfSnapshotAt, setPerfSnapshotAt] = useState<number>(() => Date.now());

  // AI Audit state
  const [auditResult, setAuditResult] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Agent Task state
  const [agentGoal, setAgentGoal] = useState(
    'Analyze the primary technical claims, highlight key architectural risks, and outline actionable follow-ups.'
  );
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [agentOutput, setAgentOutput] = useState('');

  // Structured Data Extractor state
  const [extractFormat, setExtractFormat] = useState<'json' | 'table' | 'csv' | 'markdown'>('json');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedOutput, setExtractedOutput] = useState('');

  const refreshStorage = useCallback((type: 'local' | 'session' | 'cookie') => {
    setStorageItems(readRealStorage(type));
  }, []);

  useEffect(() => {
    refreshStorage(storageType);
  }, [storageType, refreshStorage]);

  useEffect(() => {
    if (activePanel === 'network') {
      setResources(readBrowserResources());
    } else if (activePanel === 'storage') {
      refreshStorage(storageType);
    } else if (activePanel === 'performance') {
      setPerfSnapshotAt(Date.now());
    }
  }, [activePanel, storageType, refreshStorage]);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLiveFetchUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = liveUrlInput.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setIsFetchingUrl(true);
    setFetchError(null);
    try {
      const res = await scrapeWebpage(normalized);
      setOverrideDoc({
        url: res.url || normalized,
        title: res.title || normalized,
        metaDescription: res.metaDescription || '',
        headings: res.headings || [],
        textContent: res.textContent || '',
        fetchedAt: res.fetchedAt || new Date().toLocaleTimeString(),
        isLiveFetched: true,
      });
      setSelectedNodeKey('document');
      setResources(readBrowserResources());
    } catch (err: any) {
      setFetchError(err?.message || 'Unable to fetch URL');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  // Real isolated Web Worker console execution
  const handleExecuteConsole = async (cmdOverride?: string) => {
    const cmd = (cmdOverride ?? consoleInput).trim();
    if (!cmd || isExecutingJs) return;

    const now = new Date().toLocaleTimeString();
    if (cmd === 'clear()' || cmd === 'clear') {
      setConsoleLogs([]);
      setConsoleInput('');
      return;
    }

    setCommandHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd)].slice(0, 50));
    setHistoryIndex(-1);
    setConsoleInput('');

    const cmdEntry: ConsoleEntry = {
      id: `cmd-${Date.now()}`,
      type: 'command',
      text: cmd,
      timestamp: now,
    };
    setConsoleLogs((prev) => [...prev, cmdEntry]);
    setIsExecutingJs(true);

    try {
      const tabSnapshot = {
        title: inspectedDoc.title,
        url: inspectedDoc.url,
        metaDescription: inspectedDoc.metaDescription,
        headings: inspectedDoc.headings,
        wordCount: docStats.words,
        charCount: docStats.chars,
        links: docStats.links,
        textSample: inspectedDoc.textContent.slice(0, 4000),
      };

      const isSingleExpression =
        !cmd.includes('\n') &&
        !/^(const|let|var|function|class|if|for|while|switch|try|return|throw)\b/.test(cmd) &&
        !cmd.includes(';');

      const wrappedCode = `
        const tab = ${JSON.stringify(tabSnapshot)};
        const document = {
          title: tab.title,
          URL: tab.url,
          headings: tab.headings,
          querySelectorAll: (sel) => {
            if (sel === 'h1' || sel === 'h2' || sel === 'h3' || sel === 'h1,h2,h3') return tab.headings;
            if (sel === 'a') return tab.links;
            return [...tab.headings, ...tab.links];
          }
        };
        const location = { href: tab.url };
        ${isSingleExpression ? `return (${cmd});` : cmd}
      `;

      const res = await executeJsInWorker(wrappedCode, 3500);
      const outputEntries: ConsoleEntry[] = [];

      res.logs.forEach((entry, idx) => {
        outputEntries.push({
          id: `out-${Date.now()}-${idx}`,
          type: entry.level === 'result' ? 'result' : entry.level,
          text: entry.level === 'result' ? entry.text.replace(/^=>\s*/, '') : entry.text,
          timestamp: new Date().toLocaleTimeString(),
          durationMs: idx === res.logs.length - 1 ? res.durationMs : undefined,
        });
      });

      if (res.error) {
        outputEntries.push({
          id: `err-${Date.now()}`,
          type: 'error',
          text: res.error,
          timestamp: new Date().toLocaleTimeString(),
          durationMs: res.durationMs,
        });
      } else if (outputEntries.length === 0) {
        outputEntries.push({
          id: `undef-${Date.now()}`,
          type: 'result',
          text: 'undefined',
          timestamp: new Date().toLocaleTimeString(),
          durationMs: res.durationMs,
        });
      }

      setConsoleLogs((prev) => [...prev, ...outputEntries]);
    } catch (err: any) {
      setConsoleLogs((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          type: 'error',
          text: err?.message || 'Execution error',
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setIsExecutingJs(false);
      setTimeout(() => consoleBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    }
  };

  // Network probe
  const handleProbeHealth = async () => {
    setIsProbing(true);
    try {
      await fetch('/api/health', { cache: 'no-store' });
    } catch {
      // recorded by PerformanceResourceTiming if reachable
    } finally {
      setTimeout(() => {
        setResources(readBrowserResources());
        setIsProbing(false);
      }, 120);
    }
  };

  // Storage mutations (real browser storage)
  const handleAddStorage = () => {
    const k = newStorageKey.trim();
    if (!k) return;
    try {
      if (storageType === 'local') {
        window.localStorage.setItem(k, newStorageVal);
      } else if (storageType === 'session') {
        window.sessionStorage.setItem(k, newStorageVal);
      } else {
        document.cookie = `${k}=${encodeURIComponent(newStorageVal)}; path=/; SameSite=Lax`;
      }
      setNewStorageKey('');
      setNewStorageVal('');
      refreshStorage(storageType);
    } catch {
      // ignore quota/security errors
    }
  };

  const handleSaveEditedStorage = (key: string) => {
    try {
      if (storageType === 'local') {
        window.localStorage.setItem(key, editingVal);
      } else if (storageType === 'session') {
        window.sessionStorage.setItem(key, editingVal);
      } else {
        document.cookie = `${key}=${encodeURIComponent(editingVal)}; path=/; SameSite=Lax`;
      }
      setEditingKey(null);
      refreshStorage(storageType);
    } catch {
      // ignore
    }
  };

  const handleDeleteStorage = (key: string) => {
    try {
      if (storageType === 'local') {
        window.localStorage.removeItem(key);
      } else if (storageType === 'session') {
        window.sessionStorage.removeItem(key);
      } else {
        document.cookie = `${key}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      }
      refreshStorage(storageType);
    } catch {
      // ignore
    }
  };

  const handleRunAudit = async () => {
    setIsAuditing(true);
    try {
      const res = await inspectCode(
        inspectedDoc.url,
        inspectedDoc.title,
        inspectedDoc.headings,
        inspectedDoc.textContent.slice(0, 6000)
      );
      setAuditResult(res?.report || 'No audit details returned.');
    } catch (err: any) {
      setAuditResult(`Audit request failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleRunAgent = async () => {
    const trimmed = agentGoal.trim();
    if (!trimmed) return;
    setIsAgentRunning(true);
    try {
      const res = await executeAgentTask(trimmed, {
        url: inspectedDoc.url,
        title: inspectedDoc.title,
        textContent: inspectedDoc.textContent || inspectedDoc.metaDescription || inspectedDoc.title,
      });
      setAgentOutput(res?.result || 'No output returned.');
    } catch (err: any) {
      setAgentOutput(`Agent execution failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsAgentRunning(false);
    }
  };

  const handleRunExtract = async () => {
    setIsExtracting(true);
    try {
      const res = await extractStructuredData(
        inspectedDoc.textContent || inspectedDoc.metaDescription || inspectedDoc.title,
        inspectedDoc.title,
        inspectedDoc.url,
        extractFormat
      );
      setExtractedOutput(res?.data || 'No structured data returned.');
    } catch (err: any) {
      setExtractedOutput(`Extraction failed: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsExtracting(false);
    }
  };

  // Filtered views
  const filteredHeadings = useMemo(() => {
    const q = domSearch.trim().toLowerCase();
    return inspectedDoc.headings
      .map((h, i) => ({ text: h, idx: i }))
      .filter((item) => (!q ? true : item.text.toLowerCase().includes(q)));
  }, [inspectedDoc.headings, domSearch]);

  const filteredConsole = useMemo(() => {
    return consoleLogs.filter((log) => {
      if (consoleFilter === 'errors') return log.type === 'error';
      if (consoleFilter === 'warnings') return log.type === 'warn';
      if (consoleFilter === 'logs') return log.type === 'log' || log.type === 'info';
      return true;
    });
  }, [consoleLogs, consoleFilter]);

  const filteredResources = useMemo(() => {
    const q = networkSearch.trim().toLowerCase();
    return resources.filter((r) => {
      const type = r.initiatorType.toLowerCase();
      const matchesType =
        networkFilter === 'all' ||
        (networkFilter === 'fetch' && (type === 'fetch' || type === 'xmlhttprequest')) ||
        (networkFilter === 'script' && type === 'script') ||
        (networkFilter === 'css' && (type === 'css' || type === 'link')) ||
        (networkFilter === 'img' && (type === 'img' || type === 'image'));
      if (!matchesType) return false;
      return !q || r.name.toLowerCase().includes(q) || type.includes(q);
    });
  }, [resources, networkFilter, networkSearch]);

  const totalTransferred = useMemo(
    () => filteredResources.reduce((acc, r) => acc + (r.transferSize || r.encodedBodySize || 0), 0),
    [filteredResources]
  );

  const maxDuration = useMemo(
    () => Math.max(10, ...filteredResources.map((r) => r.duration)),
    [filteredResources]
  );

  const filteredStorage = useMemo(() => {
    const q = storageSearch.trim().toLowerCase();
    return storageItems.filter(
      (item) => !q || item.key.toLowerCase().includes(q) || item.value.toLowerCase().includes(q)
    );
  }, [storageItems, storageSearch]);

  const totalStorageBytes = useMemo(
    () => storageItems.reduce((sum, item) => sum + item.sizeBytes, 0),
    [storageItems]
  );

  // Real Performance API readings
  const perfMetrics = useMemo(() => {
    void perfSnapshotAt;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const paints = performance.getEntriesByType('paint');
    const fcp = paints.find((p) => p.name === 'first-contentful-paint');
    const fp = paints.find((p) => p.name === 'first-paint');
    const resList = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory;

    const byType = new Map<string, { count: number; bytes: number; duration: number }>();
    resList.forEach((r) => {
      const t = r.initiatorType || 'other';
      const cur = byType.get(t) || { count: 0, bytes: 0, duration: 0 };
      cur.count += 1;
      cur.bytes += r.transferSize || r.encodedBodySize || 0;
      cur.duration += r.duration || 0;
      byType.set(t, cur);
    });

    return {
      ttfb: nav ? Math.round(nav.responseStart - nav.requestStart) : null,
      domInteractive: nav ? Math.round(nav.domInteractive) : null,
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadComplete: nav ? Math.round(nav.loadEventEnd) : null,
      fp: fp ? Math.round(fp.startTime) : null,
      fcp: fcp ? Math.round(fcp.startTime) : null,
      protocol: nav?.nextHopProtocol || 'unknown',
      transferSize: nav?.transferSize || 0,
      resourceCount: resList.length,
      uptimeSec: Math.round(performance.now() / 1000),
      cores: navigator.hardwareConcurrency || null,
      deviceMemoryGb: (navigator as unknown as { deviceMemory?: number }).deviceMemory || null,
      heap: mem
        ? {
            used: mem.usedJSHeapSize,
            total: mem.totalJSHeapSize,
            limit: mem.jsHeapSizeLimit,
            pct: Math.round((mem.usedJSHeapSize / mem.jsHeapSizeLimit) * 100),
          }
        : null,
      breakdown: Array.from(byType.entries())
        .map(([type, stat]) => ({ type, ...stat }))
        .sort((a, b) => b.bytes - a.bytes),
    };
  }, [perfSnapshotAt]);

  // Security facts derived from real URL + window context
  const securityChecks = useMemo(() => {
    const targetUrl = inspectedDoc.url;
    const isHttps = targetUrl.startsWith('https://');
    const isInternal = targetUrl.startsWith('aksh://');
    let hostname = targetUrl;
    try {
      if (targetUrl.startsWith('http')) hostname = new URL(targetUrl).hostname;
    } catch {
      // keep raw
    }
    const mixedLinks = docStats.links.filter((l) => l.startsWith('http://'));
    return {
      isHttps,
      isInternal,
      hostname,
      appSecureContext: window.isSecureContext,
      mixedLinks,
      cookieCount: readRealStorage('cookie').length,
      localStorageKeys: window.localStorage.length,
    };
  }, [inspectedDoc.url, docStats.links]);

  const panelTabs: Array<{ id: PanelId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'elements', label: 'Elements', icon: FileCode },
    { id: 'console', label: `Console (${consoleLogs.length})`, icon: Terminal },
    { id: 'network', label: `Network (${resources.length})`, icon: Activity },
    { id: 'storage', label: 'Storage', icon: HardDrive },
    { id: 'performance', label: 'Performance', icon: Gauge },
    { id: 'security', label: 'Security', icon: ShieldCheck },
    { id: 'ai_audit', label: 'AI Audit', icon: Sparkles },
    { id: 'agent', label: 'Agent', icon: Bot },
    { id: 'extract', label: 'Extract', icon: Database },
  ];

  return (
    <div className="h-full bg-slate-50 text-slate-900 flex flex-col overflow-hidden font-sans">
      {/* Top Toolbar */}
      <header className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900">Developer Tools</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-500 font-mono truncate max-w-[260px]" title={inspectedDoc.url}>
                {inspectedDoc.title}
              </span>
              {inspectedDoc.isLiveFetched && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <button
                    onClick={() => setOverrideDoc(null)}
                    className="text-blue-600 hover:underline font-medium cursor-pointer"
                  >
                    Reset to active tab
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Segmented Panel Navigation */}
        <nav className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-lg overflow-x-auto max-w-full">
          {panelTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activePanel === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActivePanel(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* ELEMENTS PANEL */}
        {activePanel === 'elements' && (
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <div className="flex-1 flex flex-col bg-white border-r border-slate-200 overflow-hidden">
              {/* Live Fetch & Search Bar */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
                <form onSubmit={handleLiveFetchUrl} className="flex items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1">
                    <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={liveUrlInput}
                      onChange={(e) => setLiveUrlInput(e.target.value)}
                      placeholder="Inspect any live URL (e.g. https://example.com)..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isFetchingUrl || !liveUrlInput.trim()}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md text-xs font-medium cursor-pointer"
                  >
                    {isFetchingUrl ? 'Fetching...' : 'Inspect URL'}
                  </button>
                </form>

                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={domSearch}
                    onChange={(e) => setDomSearch(e.target.value)}
                    placeholder="Filter headings..."
                    className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {fetchError && (
                <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-700">
                  {fetchError}
                </div>
              )}

              {/* Structured Document Tree */}
              <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-1">
                <div className="text-slate-400">&lt;!DOCTYPE html&gt;</div>
                <div
                  onClick={() => setSelectedNodeKey('document')}
                  className={`px-2 py-1 rounded cursor-pointer ${
                    selectedNodeKey === 'document' ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100'
                  }`}
                >
                  <span className="text-blue-700">&lt;html</span>{' '}
                  <span className="text-slate-500">data-source=&quot;{inspectedDoc.url}&quot;</span>
                  <span className="text-blue-700">&gt;</span>
                </div>

                <div className="pl-5 space-y-1">
                  <div className="text-blue-700">&lt;head&gt;</div>
                  <div
                    onClick={() => setSelectedNodeKey('title')}
                    className={`pl-5 px-2 py-0.5 rounded cursor-pointer truncate ${
                      selectedNodeKey === 'title' ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-blue-700">&lt;title&gt;</span>
                    <span className="text-slate-900">{inspectedDoc.title}</span>
                    <span className="text-blue-700">&lt;/title&gt;</span>
                  </div>
                  {inspectedDoc.metaDescription && (
                    <div
                      onClick={() => setSelectedNodeKey('meta')}
                      className={`pl-5 px-2 py-0.5 rounded cursor-pointer truncate ${
                        selectedNodeKey === 'meta' ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-blue-700">&lt;meta</span>{' '}
                      <span className="text-amber-700">name</span>=&quot;description&quot;{' '}
                      <span className="text-amber-700">content</span>=&quot;{inspectedDoc.metaDescription.slice(0, 90)}
                      {inspectedDoc.metaDescription.length > 90 ? '...' : ''}&quot;
                      <span className="text-blue-700"> /&gt;</span>
                    </div>
                  )}
                  <div className="text-blue-700">&lt;/head&gt;</div>

                  <div className="text-blue-700 pt-1">&lt;body&gt;</div>
                  {filteredHeadings.length > 0 ? (
                    filteredHeadings.map((h) => {
                      const key = `heading-${h.idx}`;
                      return (
                        <div
                          key={key}
                          onClick={() => setSelectedNodeKey(key)}
                          className={`pl-5 px-2 py-0.5 rounded cursor-pointer truncate ${
                            selectedNodeKey === key ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-blue-700">&lt;h2</span>{' '}
                          <span className="text-slate-400">data-index=&quot;{h.idx}&quot;</span>
                          <span className="text-blue-700">&gt;</span>
                          <span className="text-slate-900 font-sans">{h.text}</span>
                          <span className="text-blue-700">&lt;/h2&gt;</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="pl-5 py-1 text-slate-400 font-sans italic">
                      No headings matched in current document snapshot.
                    </div>
                  )}

                  {docStats.links.length > 0 && (
                    <div className="pl-5 pt-2 space-y-0.5">
                      <div className="text-slate-400">&lt;!-- Extracted URLs ({docStats.links.length}) --&gt;</div>
                      {docStats.links.slice(0, 20).map((link, idx) => (
                        <div
                          key={`link-${idx}`}
                          onClick={() => setSelectedNodeKey(`link-${idx}`)}
                          className={`px-2 py-0.5 rounded cursor-pointer truncate ${
                            selectedNodeKey === `link-${idx}` ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-blue-700">&lt;a</span>{' '}
                          <span className="text-amber-700">href</span>=&quot;{link}&quot;
                          <span className="text-blue-700">&gt;</span>
                          <span className="text-slate-600">{link}</span>
                          <span className="text-blue-700">&lt;/a&gt;</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    onClick={() => setSelectedNodeKey('text')}
                    className={`pl-5 mt-2 px-2 py-1 rounded cursor-pointer ${
                      selectedNodeKey === 'text' ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-blue-700">&lt;main&gt;</span>
                    <span className="text-slate-500 font-sans ml-1">
                      {docStats.words.toLocaleString()} words · {docStats.chars.toLocaleString()} characters extracted
                    </span>
                    <span className="text-blue-700 ml-1">&lt;/main&gt;</span>
                  </div>
                  <div className="text-blue-700">&lt;/body&gt;</div>
                </div>
                <div className="text-blue-700">&lt;/html&gt;</div>
              </div>
            </div>

            {/* Right Inspector Sidebar */}
            <aside className="w-full lg:w-80 bg-slate-50 p-4 overflow-y-auto space-y-5 shrink-0">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-200">
                  Document Metrics
                </h3>
                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Headings</dt>
                    <dd className="font-mono text-slate-900">{docStats.headings}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Words</dt>
                    <dd className="font-mono text-slate-900">{docStats.words.toLocaleString()}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Payload Size</dt>
                    <dd className="font-mono text-slate-900">{formatBytes(new Blob([inspectedDoc.textContent]).size)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Detected Links</dt>
                    <dd className="font-mono text-slate-900">{docStats.links.length}</dd>
                  </div>
                  {inspectedDoc.fetchedAt && (
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Fetched</dt>
                      <dd className="font-mono text-slate-900">{inspectedDoc.fetchedAt}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-200">
                  Selected Node Details
                </h3>
                <div className="mt-3 text-xs text-slate-700 space-y-2">
                  <div className="font-mono text-[11px] text-slate-500">{selectedNodeKey}</div>
                  {selectedNodeKey === 'document' && (
                    <p className="break-all font-mono text-[11px] text-slate-800">{inspectedDoc.url}</p>
                  )}
                  {selectedNodeKey === 'title' && <p className="font-medium text-slate-900">{inspectedDoc.title}</p>}
                  {selectedNodeKey === 'meta' && <p className="leading-relaxed">{inspectedDoc.metaDescription}</p>}
                  {selectedNodeKey === 'text' && (
                    <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-700 max-h-64 overflow-y-auto p-2.5 bg-white border border-slate-200 rounded-md">
                      {inspectedDoc.textContent.slice(0, 1500) || 'No text content captured.'}
                    </pre>
                  )}
                  {selectedNodeKey.startsWith('heading-') && (
                    <p className="font-medium text-slate-900">
                      {inspectedDoc.headings[Number(selectedNodeKey.replace('heading-', ''))]}
                    </p>
                  )}
                  {selectedNodeKey.startsWith('link-') && (
                    <p className="break-all font-mono text-[11px] text-blue-700">
                      {docStats.links[Number(selectedNodeKey.replace('link-', ''))]}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <button
                  onClick={() =>
                    downloadFile(
                      `dom-snapshot-${Date.now()}.json`,
                      JSON.stringify(inspectedDoc, null, 2),
                      'application/json'
                    )
                  }
                  className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-md text-xs font-medium text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Snapshot JSON</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* CONSOLE REPL (REAL WEB WORKER) */}
        {activePanel === 'console' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-950 text-slate-100 font-mono text-xs">
            <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-200">Web Worker JS Console</span>
                <div className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded-md text-[11px]">
                  {(['all', 'logs', 'warnings', 'errors'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setConsoleFilter(filter)}
                      className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                        consoleFilter === filter ? 'bg-slate-700 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    copyText(consoleLogs.map((l) => `[${l.timestamp}] (${l.type}) ${l.text}`).join('\n'), 'console')
                  }
                  className="px-2 py-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer flex items-center gap-1"
                >
                  {copiedKey === 'console' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy Log</span>
                </button>
                <button
                  onClick={() => setConsoleLogs([])}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                  title="Clear console"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="px-4 py-1.5 bg-slate-900/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto text-[11px] shrink-0">
              <span className="text-slate-500 shrink-0">Try:</span>
              {[
                'tab.headings',
                '({ title: tab.title, words: tab.wordCount, links: tab.links.length })',
                'tab.textSample.split(/\\s+/).slice(0, 12)',
                'Array.from({length: 6}, (_, i) => 2 ** i)',
                'await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tab.url)).then(b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2,"0")).join(""))',
              ].map((snippet, i) => (
                <button
                  key={i}
                  onClick={() => handleExecuteConsole(snippet)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0 max-w-[220px] truncate"
                  title={snippet}
                >
                  {snippet}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredConsole.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="text-slate-600 select-none text-[10px] shrink-0 pt-0.5 tabular-nums">
                    {entry.timestamp}
                  </span>
                  <div className="flex-1 min-w-0">
                    {entry.type === 'command' && (
                      <div className="flex items-start gap-1.5 text-sky-300">
                        <ChevronRight className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                        <pre className="whitespace-pre-wrap break-all">{entry.text}</pre>
                      </div>
                    )}
                    {entry.type === 'result' && (
                      <pre className="whitespace-pre-wrap break-all text-emerald-400 pl-5">{entry.text}</pre>
                    )}
                    {entry.type === 'log' && (
                      <pre className="whitespace-pre-wrap break-all text-slate-200 pl-5">{entry.text}</pre>
                    )}
                    {entry.type === 'info' && (
                      <div className="text-slate-400 pl-5">{entry.text}</div>
                    )}
                    {entry.type === 'warn' && (
                      <div className="flex items-start gap-1.5 text-amber-300 pl-5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <pre className="whitespace-pre-wrap break-all">{entry.text}</pre>
                      </div>
                    )}
                    {entry.type === 'error' && (
                      <pre className="whitespace-pre-wrap break-all text-rose-400 pl-5">{entry.text}</pre>
                    )}
                  </div>
                  {entry.durationMs !== undefined && (
                    <span className="text-[10px] text-slate-600 tabular-nums shrink-0">{entry.durationMs} ms</span>
                  )}
                </div>
              ))}
              <div ref={consoleBottomRef} />
            </div>

            <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-2 shrink-0">
              <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
              <input
                type="text"
                value={consoleInput}
                onChange={(e) => setConsoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleExecuteConsole();
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (commandHistory.length === 0) return;
                    const nextIdx = Math.min(historyIndex + 1, commandHistory.length - 1);
                    setHistoryIndex(nextIdx);
                    setConsoleInput(commandHistory[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyIndex <= 0) {
                      setHistoryIndex(-1);
                      setConsoleInput('');
                    } else {
                      const nextIdx = historyIndex - 1;
                      setHistoryIndex(nextIdx);
                      setConsoleInput(commandHistory[nextIdx]);
                    }
                  }
                }}
                placeholder="Evaluate real JavaScript in isolated Web Worker (supports async/await, tab, console.log, clear())..."
                className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-600 text-xs focus:outline-none"
              />
              <button
                onClick={() => handleExecuteConsole()}
                disabled={isExecutingJs}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isExecutingJs ? 'Running' : 'Run'}</span>
              </button>
            </div>
          </div>
        )}

        {/* NETWORK PANEL (REAL PerformanceResourceTiming) */}
        {activePanel === 'network' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-white">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-0.5 bg-slate-200/70 p-0.5 rounded-md">
                  {(['all', 'fetch', 'script', 'css', 'img'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setNetworkFilter(f)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium uppercase cursor-pointer ${
                        networkFilter === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={networkSearch}
                    onChange={(e) => setNetworkSearch(e.target.value)}
                    placeholder="Filter URL..."
                    className="pl-8 pr-2.5 py-1 bg-white border border-slate-300 rounded-md text-xs focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-500 font-mono text-[11px]">
                <span>{filteredResources.length} requests</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(totalTransferred)}</span>
                <button
                  onClick={handleProbeHealth}
                  disabled={isProbing}
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-sans font-medium cursor-pointer"
                >
                  {isProbing ? 'Probing...' : 'Probe /api/health'}
                </button>
                <button
                  onClick={() => setResources(readBrowserResources())}
                  className="p-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 cursor-pointer"
                  title="Refresh resource timing buffer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    downloadFile(
                      `network-trace-${Date.now()}.json`,
                      JSON.stringify(filteredResources, null, 2),
                      'application/json'
                    )
                  }
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-sans font-medium cursor-pointer"
                >
                  Export JSON
                </button>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200 font-sans">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Resource</th>
                      <th className="py-2 px-3 font-semibold">Type</th>
                      <th className="py-2 px-3 font-semibold">Protocol</th>
                      <th className="py-2 px-3 font-semibold">Size</th>
                      <th className="py-2 px-3 font-semibold">Duration</th>
                      <th className="py-2 px-3 font-semibold w-40">Waterfall</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredResources.map((res) => (
                      <tr
                        key={res.id}
                        onClick={() => setSelectedResource(res)}
                        className={`cursor-pointer ${
                          selectedResource?.id === res.id ? 'bg-blue-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-3 truncate max-w-xs text-slate-900" title={res.name}>
                          {res.shortName}
                        </td>
                        <td className="py-2 px-3 text-slate-500">{res.initiatorType}</td>
                        <td className="py-2 px-3 text-slate-500">{res.protocol}</td>
                        <td className="py-2 px-3 tabular-nums text-slate-700">
                          {res.transferSize > 0
                            ? formatBytes(res.transferSize)
                            : res.encodedBodySize > 0
                            ? `${formatBytes(res.encodedBodySize)} (cache)`
                            : '—'}
                        </td>
                        <td className="py-2 px-3 tabular-nums text-slate-700">{res.duration} ms</td>
                        <td className="py-2 px-3">
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-slate-800 h-full rounded-full"
                              style={{ width: `${Math.max(4, Math.min(100, (res.duration / maxDuration) * 100))}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredResources.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400 font-sans">
                          No browser resource timing entries match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {selectedResource && (
                <aside className="w-80 border-l border-slate-200 bg-slate-50 p-4 overflow-y-auto space-y-3 text-xs shrink-0">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="font-semibold text-slate-900">Timing Detail</span>
                    <button
                      onClick={() => setSelectedResource(null)}
                      className="text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="font-mono text-[11px] break-all text-slate-800">{selectedResource.name}</div>
                  <dl className="space-y-1.5 pt-2 border-t border-slate-200">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Initiator</dt>
                      <dd className="font-mono">{selectedResource.initiatorType}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Protocol</dt>
                      <dd className="font-mono">{selectedResource.protocol}</dd>
                    </div>
                    {selectedResource.status !== undefined && selectedResource.status > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Status</dt>
                        <dd className="font-mono">{selectedResource.status}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Start Offset</dt>
                      <dd className="font-mono">{selectedResource.startTime} ms</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Duration</dt>
                      <dd className="font-mono">{selectedResource.duration} ms</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Transfer Size</dt>
                      <dd className="font-mono">{formatBytes(selectedResource.transferSize)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Encoded Body</dt>
                      <dd className="font-mono">{formatBytes(selectedResource.encodedBodySize)}</dd>
                    </div>
                  </dl>
                </aside>
              )}
            </div>
          </div>
        )}

        {/* STORAGE PANEL (REAL BROWSER STORAGE) */}
        {activePanel === 'storage' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-white">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-slate-200/70 p-0.5 rounded-md">
                  {(['local', 'session', 'cookie'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => {
                        setStorageType(type);
                        setEditingKey(null);
                      }}
                      className={`px-3 py-1 rounded font-medium text-xs cursor-pointer ${
                        storageType === type ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {type === 'local' ? 'Local Storage' : type === 'session' ? 'Session Storage' : 'Cookies'}
                    </button>
                  ))}
                </div>
                <span className="text-slate-500 font-mono text-[11px]">
                  {storageItems.length} keys · {formatBytes(totalStorageBytes)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={storageSearch}
                    onChange={(e) => setStorageSearch(e.target.value)}
                    placeholder="Filter key or value..."
                    className="pl-8 pr-3 py-1 rounded-md bg-white border border-slate-300 text-xs focus:outline-none focus:border-slate-900"
                  />
                </div>
                <button
                  onClick={() => refreshStorage(storageType)}
                  className="p-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 cursor-pointer"
                  title="Refresh storage"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    downloadFile(
                      `${storageType}-storage-${Date.now()}.json`,
                      JSON.stringify(Object.fromEntries(storageItems.map((i) => [i.key, i.value])), null, 2),
                      'application/json'
                    )
                  }
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium cursor-pointer"
                >
                  Export JSON
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200 font-sans">
                  <tr>
                    <th className="py-2 px-3 font-semibold w-1/4">Key</th>
                    <th className="py-2 px-3 font-semibold">Value (click to edit)</th>
                    <th className="py-2 px-3 font-semibold w-24">Size</th>
                    <th className="py-2 px-3 font-semibold w-20 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredStorage.map((item) => (
                    <tr key={item.key} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-900 truncate max-w-[240px]" title={item.key}>
                        {item.key}
                      </td>
                      <td className="py-2 px-3 max-w-md">
                        {editingKey === item.key ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingVal}
                              onChange={(e) => setEditingVal(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEditedStorage(item.key);
                                if (e.key === 'Escape') setEditingKey(null);
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-slate-400 rounded bg-white text-xs"
                            />
                            <button
                              onClick={() => handleSaveEditedStorage(item.key)}
                              className="px-2 py-1 bg-slate-900 text-white rounded text-[11px] font-sans cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => {
                              setEditingKey(item.key);
                              setEditingVal(item.value);
                            }}
                            className="truncate text-slate-600 cursor-text hover:text-slate-900"
                            title={item.value}
                          >
                            {item.value || <span className="italic text-slate-400">empty</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-slate-500 tabular-nums">{formatBytes(item.sizeBytes)}</td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => handleDeleteStorage(item.key)}
                          className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete key"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredStorage.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-400 font-sans">
                        No entries present in live {storageType} storage.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={newStorageKey}
                onChange={(e) => setNewStorageKey(e.target.value)}
                placeholder="Key..."
                className="w-1/4 px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-mono focus:outline-none focus:border-slate-900"
              />
              <input
                type="text"
                value={newStorageVal}
                onChange={(e) => setNewStorageVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddStorage();
                }}
                placeholder="Value..."
                className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-mono focus:outline-none focus:border-slate-900"
              />
              <button
                onClick={handleAddStorage}
                disabled={!newStorageKey.trim()}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Set Entry</span>
              </button>
            </div>
          </div>
        )}

        {/* PERFORMANCE PANEL (REAL BROWSER PERFORMANCE API) */}
        {activePanel === 'performance' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Runtime Performance Telemetry</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live readings from Navigation Timing, Paint Timing, and Resource Timing APIs · Protocol {perfMetrics.protocol} · Session uptime {perfMetrics.uptimeSec}s
                  </p>
                </div>
                <button
                  onClick={() => setPerfSnapshotAt(Date.now())}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Snapshot</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Time to First Byte', value: perfMetrics.ttfb !== null ? `${perfMetrics.ttfb} ms` : 'N/A' },
                  { label: 'First Paint', value: perfMetrics.fp !== null ? `${perfMetrics.fp} ms` : 'N/A' },
                  { label: 'First Contentful Paint', value: perfMetrics.fcp !== null ? `${perfMetrics.fcp} ms` : 'N/A' },
                  { label: 'DOM Content Loaded', value: perfMetrics.domContentLoaded !== null ? `${perfMetrics.domContentLoaded} ms` : 'N/A' },
                  { label: 'DOM Interactive', value: perfMetrics.domInteractive !== null ? `${perfMetrics.domInteractive} ms` : 'N/A' },
                  { label: 'Window Load End', value: perfMetrics.loadComplete !== null ? `${perfMetrics.loadComplete} ms` : 'N/A' },
                  { label: 'Resources Loaded', value: String(perfMetrics.resourceCount) },
                  {
                    label: 'Hardware Threads',
                    value: perfMetrics.cores
                      ? `${perfMetrics.cores} cores${perfMetrics.deviceMemoryGb ? ` · ${perfMetrics.deviceMemoryGb} GB` : ''}`
                      : 'Unavailable',
                  },
                ].map((m) => (
                  <div key={m.label} className="p-4 bg-white border border-slate-200 rounded-lg">
                    <div className="text-[11px] text-slate-500">{m.label}</div>
                    <div className="text-xl font-semibold text-slate-900 font-mono tabular-nums mt-1">{m.value}</div>
                  </div>
                ))}
              </div>

              {perfMetrics.heap && (
                <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">JavaScript Heap Memory</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {formatBytes(perfMetrics.heap.used)} used / {formatBytes(perfMetrics.heap.total)} allocated (limit {formatBytes(perfMetrics.heap.limit)})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-900 rounded-full" style={{ width: `${Math.max(2, perfMetrics.heap.pct)}%` }} />
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                  Resource Breakdown by Initiator
                </div>
                <table className="w-full text-left text-xs font-mono">
                  <thead className="text-slate-500 border-b border-slate-100 font-sans">
                    <tr>
                      <th className="py-2 px-4 font-medium">Initiator</th>
                      <th className="py-2 px-4 font-medium">Requests</th>
                      <th className="py-2 px-4 font-medium">Transfer Size</th>
                      <th className="py-2 px-4 font-medium">Cumulative Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {perfMetrics.breakdown.map((row) => (
                      <tr key={row.type}>
                        <td className="py-2 px-4 text-slate-900">{row.type}</td>
                        <td className="py-2 px-4 tabular-nums">{row.count}</td>
                        <td className="py-2 px-4 tabular-nums">{formatBytes(row.bytes)}</td>
                        <td className="py-2 px-4 tabular-nums">{Math.round(row.duration)} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY PANEL */}
        {activePanel === 'security' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="pb-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Transport & Origin Inspection</h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono break-all">{inspectedDoc.url}</p>
              </div>

              <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg text-xs">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">Target Scheme</div>
                    <div className="text-slate-500 mt-0.5">Checks whether the inspected document uses encrypted HTTPS transport.</div>
                  </div>
                  <span className={`font-mono font-medium ${securityChecks.isHttps || securityChecks.isInternal ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {securityChecks.isInternal ? 'Internal (aksh://)' : securityChecks.isHttps ? 'HTTPS' : 'Unencrypted HTTP'}
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">Runtime Secure Context</div>
                    <div className="text-slate-500 mt-0.5">Verified via <code className="font-mono">window.isSecureContext</code> for WebCrypto & Service Workers.</div>
                  </div>
                  <span className={`font-mono font-medium ${securityChecks.appSecureContext ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {securityChecks.appSecureContext ? 'Verified' : 'Insecure'}
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">Plaintext Links in Extracted Text</div>
                    <div className="text-slate-500 mt-0.5">Counts outbound <code className="font-mono">http://</code> links referenced in the inspected document.</div>
                  </div>
                  <span className={`font-mono font-medium ${securityChecks.mixedLinks.length === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {securityChecks.mixedLinks.length} detected
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-slate-900">Origin Storage Footprint</div>
                    <div className="text-slate-500 mt-0.5">Live count of accessible cookies and localStorage entries.</div>
                  </div>
                  <span className="font-mono text-slate-800">
                    {securityChecks.cookieCount} cookies · {securityChecks.localStorageKeys} local keys
                  </span>
                </div>
              </div>

              {securityChecks.mixedLinks.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-900">Unencrypted HTTP Links Found</div>
                  <ul className="space-y-1 font-mono text-[11px] text-amber-800">
                    {securityChecks.mixedLinks.slice(0, 15).map((l, i) => (
                      <li key={i} className="truncate">{l}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI AUDIT PANEL */}
        {activePanel === 'ai_audit' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Technical & Architecture Audit</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Analyzes structure, headings, semantics, and security signals for {inspectedDoc.title}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {auditResult && (
                    <>
                      <button
                        onClick={() => copyText(auditResult, 'audit')}
                        className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                      >
                        {copiedKey === 'audit' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copy</span>
                      </button>
                      <button
                        onClick={() => onSaveAsNote(`DevTools Audit: ${inspectedDoc.title}`, auditResult, inspectedDoc.url)}
                        className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save Note</span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={handleRunAudit}
                    disabled={isAuditing}
                    className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
                    <span>{isAuditing ? 'Auditing...' : 'Run Audit'}</span>
                  </button>
                </div>
              </div>

              {auditResult ? (
                <article className="prose prose-sm prose-slate max-w-none bg-white border border-slate-200 rounded-lg p-6">
                  <Markdown>{auditResult}</Markdown>
                </article>
              ) : (
                <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-xs text-slate-500">
                  Run an audit to inspect architecture, accessibility, SEO metadata, and potential security issues.
                </div>
              )}
            </div>
          </div>
        )}

        {/* AUTONOMOUS AGENT PANEL */}
        {activePanel === 'agent' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="pb-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-slate-900">Document Task Agent</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Execute a scoped analysis task against {inspectedDoc.url}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <textarea
                  rows={3}
                  value={agentGoal}
                  onChange={(e) => setAgentGoal(e.target.value)}
                  placeholder="Describe the analysis objective..."
                  className="w-full p-2.5 border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-slate-900 resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Context: {docStats.words.toLocaleString()} words · {docStats.headings} headings
                  </span>
                  <button
                    onClick={handleRunAgent}
                    disabled={isAgentRunning || !agentGoal.trim()}
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md text-xs font-medium cursor-pointer"
                  >
                    {isAgentRunning ? 'Executing...' : 'Run Task'}
                  </button>
                </div>
              </div>

              {agentOutput && (
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Task Output</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyText(agentOutput, 'agent')}
                        className="text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1"
                      >
                        {copiedKey === 'agent' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copy</span>
                      </button>
                      <button
                        onClick={() => onSaveAsNote(`Agent Output: ${inspectedDoc.title}`, agentOutput, inspectedDoc.url)}
                        className="text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save Note</span>
                      </button>
                    </div>
                  </div>
                  <article className="prose prose-sm prose-slate max-w-none p-6">
                    <Markdown>{agentOutput}</Markdown>
                  </article>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STRUCTURED DATA EXTRACTOR PANEL */}
        {activePanel === 'extract' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Structured Data Extractor</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Convert unstructured webpage text into portable schemas
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-200/70 p-0.5 rounded-md text-xs">
                    {(['json', 'table', 'csv', 'markdown'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setExtractFormat(fmt)}
                        className={`px-2.5 py-1 rounded uppercase text-[11px] font-medium cursor-pointer ${
                          extractFormat === fmt ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleRunExtract}
                    disabled={isExtracting}
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md text-xs font-medium cursor-pointer"
                  >
                    {isExtracting ? 'Extracting...' : 'Extract'}
                  </button>
                </div>
              </div>

              {extractedOutput ? (
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-600 uppercase">{extractFormat}</span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => copyText(extractedOutput, 'extract')}
                        className="text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1"
                      >
                        {copiedKey === 'extract' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copy</span>
                      </button>
                      <button
                        onClick={() =>
                          downloadFile(
                            `extracted-${Date.now()}.${extractFormat === 'markdown' ? 'md' : extractFormat === 'table' ? 'md' : extractFormat}`,
                            extractedOutput
                          )
                        }
                        className="text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                      <button
                        onClick={() => onSaveAsNote(`Extracted (${extractFormat}): ${inspectedDoc.title}`, extractedOutput, inspectedDoc.url)}
                        className="text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Save Note</span>
                      </button>
                    </div>
                  </div>
                  <pre className="p-4 font-mono text-xs text-slate-800 whitespace-pre-wrap overflow-x-auto max-h-[540px]">
                    {extractedOutput}
                  </pre>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-xs text-slate-500">
                  Choose an output format and click Extract to parse structured records from the inspected document.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
