import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Brain,
  Search,
  Sparkles,
  Network,
  Plus,
  Trash2,
  ExternalLink,
  Download,
  Check,
  Layers,
  BookmarkPlus,
  CheckSquare,
  Square,
  FileText,
  Link2,
  RotateCcw,
  Globe,
  BookOpen,
  Clock,
  Upload,
  X
} from 'lucide-react';
import { NeuralMemoryItem, MemoryCategory, MemorySynthesisResult, Tab } from '../../types';
import { runMemorySynthesis, scrapeWebpage } from '../../services/api';

interface NeuralVaultViewProps {
  activeTab?: Tab;
  onSaveAsNote?: (title: string, content: string, sourceUrl?: string) => void;
  onNavigateUrl?: (url: string) => void;
}

const STORAGE_KEY = 'aksh_neural_vault_memories';
const POSITIONS_KEY = 'aksh_neural_vault_positions_v1';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'across', 'their',
  'have', 'using', 'based', 'between', 'while', 'when', 'where', 'what', 'which',
  'more', 'than', 'over', 'also', 'without', 'through', 'about', 'under', 'only',
]);

function tokenizeMemory(m: NeuralMemoryItem): Set<string> {
  const raw = [
    m.title,
    m.summary,
    ...(m.tags || []),
    ...(m.entities || []),
    ...(m.keyQuotes || []),
  ]
    .join(' ')
    .toLowerCase();
  const tokens = raw.match(/[a-z0-9]{3,}/g) || [];
  return new Set(tokens.filter((t) => !STOP_WORDS.has(t)));
}

function computeSimilarity(a: NeuralMemoryItem, b: NeuralMemoryItem): number {
  const ta = tokenizeMemory(a);
  const tb = tokenizeMemory(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let intersection = 0;
  ta.forEach((tok) => {
    if (tb.has(tok)) intersection += 1;
  });
  const union = ta.size + tb.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const DEFAULT_MEMORIES: NeuralMemoryItem[] = [
  {
    id: 'mem-1',
    title: 'Autonomous Multi-Agent Verifiable Toolchains',
    summary:
      'Dual-loop reasoning architectures separate fast heuristic planning from formal state verification to improve reliability on complex browser tasks.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Artificial_intelligence',
    sourceTitle: 'Frontier AI Reasoning Paradigms',
    category: 'research',
    tags: ['Agents', 'Multi-Agent', 'Reasoning', 'Verification'],
    keyQuotes: [
      'Dual-loop reasoning separates candidate action hypothesis from formal state verification.',
      'Browser sandboxes provide deterministic execution traces for speculative agents.',
    ],
    entities: ['MIT CSAIL', 'DeepMind'],
    confidenceScore: 0.96,
    retentionStrength: 92,
    createdAt: Date.now() - 3600000 * 24 * 2,
    lastRecalledAt: Date.now() - 3600000 * 4,
    connections: ['mem-2', 'mem-4'],
  },
  {
    id: 'mem-2',
    title: 'Local-First Client Runtimes & WebGPU Tensors',
    summary:
      'Direct client-side model execution using WebGPU shaders reduces server inference overhead and enables private offline semantic retrieval.',
    sourceUrl: 'https://developer.mozilla.org',
    sourceTitle: 'MDN Web Docs - WebGPU API',
    category: 'concept',
    tags: ['WebGPU', 'LocalFirst', 'ClientAI', 'WASM'],
    keyQuotes: [
      'WebGPU unlocks compute pipelines for matrix operations directly inside the browser tab.',
    ],
    entities: ['W3C GPUWeb', 'Mozilla'],
    confidenceScore: 0.98,
    retentionStrength: 88,
    createdAt: Date.now() - 3600000 * 24 * 3,
    lastRecalledAt: Date.now() - 3600000 * 12,
    connections: ['mem-1', 'mem-3'],
  },
  {
    id: 'mem-3',
    title: 'Post-Quantum TLS 1.3 ML-KEM Hybrid Cryptography',
    summary:
      'Hybrid X25519 + ML-KEM (Kyber) key-exchange protects HTTPS sessions against retroactive harvest-now, decrypt-later quantum attacks.',
    sourceUrl: 'https://cloudflare.com/learning/ssl/post-quantum-cryptography/',
    sourceTitle: 'Post-Quantum Cryptography Architecture',
    category: 'concept',
    tags: ['Security', 'Cryptography', 'ML-KEM', 'Quantum'],
    keyQuotes: [
      'Hybrid X25519+ML-KEM preserves classical guarantees while hardening against future quantum adversaries.',
    ],
    entities: ['NIST', 'Cloudflare', 'IETF'],
    confidenceScore: 0.94,
    retentionStrength: 81,
    createdAt: Date.now() - 3600000 * 24 * 5,
    lastRecalledAt: Date.now() - 3600000 * 18,
    connections: ['mem-2'],
  },
  {
    id: 'mem-4',
    title: 'Self-Organizing Spatial Browsing & Tab Clustering',
    summary:
      'Clustering open tabs by semantic proximity rather than linear arrival order reduces cognitive load across deep research sessions.',
    sourceUrl: 'https://github.com',
    sourceTitle: 'Spatial Browser Interfaces',
    category: 'thought',
    tags: ['SpatialUI', 'Tabs', 'UX', 'CognitiveLoad'],
    keyQuotes: [
      'Treat tabs as associative nodes in a persistent graph rather than a disposable stack.',
    ],
    entities: ['Aksh Studio'],
    confidenceScore: 0.89,
    retentionStrength: 95,
    createdAt: Date.now() - 3600000 * 16,
    lastRecalledAt: Date.now() - 3600000 * 2,
    connections: ['mem-1'],
  },
];

const CATEGORY_DOT: Record<MemoryCategory, string> = {
  research: '#60a5fa',
  concept: '#818cf8',
  thought: '#c084fc',
  article: '#fbbf24',
  entity: '#34d399',
  snippet: '#fb7185',
};

export const NeuralVaultView: React.FC<NeuralVaultViewProps> = ({
  activeTab,
  onSaveAsNote,
  onNavigateUrl,
}) => {
  const [memories, setMemories] = useState<NeuralMemoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fall through
    }
    return DEFAULT_MEMORIES;
  });

  const [customPositions, setCustomPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    try {
      const saved = localStorage.getItem(POSITIONS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeMemoryId, setActiveMemoryId] = useState<string | null>(memories[0]?.id || null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'constellation' | 'cards' | 'timeline' | 'review'>('constellation');

  // Linking mode in graph
  const [linkingFromId, setLinkingFromId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add / URL Ingest modal
  const [isAddingMemory, setIsAddingMemory] = useState(false);
  const [addTab, setAddTab] = useState<'manual' | 'url'>('manual');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('thought');
  const [newTags, setNewTags] = useState('');
  const [ingestUrl, setIngestUrl] = useState('');
  const [isIngestingUrl, setIsIngestingUrl] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);

  // AI Synthesis
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState<MemorySynthesisResult | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Spaced-recall review mode
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
    } catch {
      // ignore quota
    }
  }, [memories]);

  useEffect(() => {
    try {
      localStorage.setItem(POSITIONS_KEY, JSON.stringify(customPositions));
    } catch {
      // ignore
    }
  }, [customPositions]);

  const showNotice = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 2200);
  };

  // Filtered memories ranked by token match score when searching
  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const queryTokens = q ? (q.match(/[a-z0-9]{2,}/g) || [q]) : [];

    return memories
      .filter((m) => selectedCategory === 'all' || m.category === selectedCategory)
      .map((m) => {
        if (!q) return { item: m, score: 1 };
        const haystack = `${m.title} ${m.summary} ${m.tags.join(' ')} ${(m.entities || []).join(' ')}`.toLowerCase();
        let hits = 0;
        queryTokens.forEach((tok) => {
          if (m.title.toLowerCase().includes(tok)) hits += 3;
          else if (haystack.includes(tok)) hits += 1;
        });
        return { item: m, score: hits };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => (q ? b.score - a.score : b.item.createdAt - a.item.createdAt))
      .map((entry) => entry.item);
  }, [memories, selectedCategory, searchQuery]);

  const activeMemory = useMemo(
    () => memories.find((m) => m.id === activeMemoryId) || filteredMemories[0] || null,
    [memories, activeMemoryId, filteredMemories]
  );

  // Related memories computed via real Jaccard token similarity
  const relatedMemories = useMemo(() => {
    if (!activeMemory) return [];
    return memories
      .filter((m) => m.id !== activeMemory.id)
      .map((m) => ({
        item: m,
        similarity: computeSimilarity(activeMemory, m),
        linked: (activeMemory.connections || []).includes(m.id) || (m.connections || []).includes(activeMemory.id),
      }))
      .filter((r) => r.similarity > 0.04 || r.linked)
      .sort((a, b) => Number(b.linked) - Number(a.linked) || b.similarity - a.similarity)
      .slice(0, 5);
  }, [activeMemory, memories]);

  // Review queue ordered by lowest retention strength first
  const reviewQueue = useMemo(() => {
    return [...memories].sort((a, b) => a.retentionStrength - b.retentionStrength || a.lastRecalledAt - b.lastRecalledAt);
  }, [memories]);

  const currentReviewItem = reviewQueue[reviewIndex % Math.max(1, reviewQueue.length)] || null;

  // Spatial node coordinates (custom dragged position or deterministic ring fallback)
  const nodePositions = useMemo(() => {
    const total = filteredMemories.length;
    const cx = 360;
    const cy = 240;
    return filteredMemories.map((m, idx) => {
      const saved = customPositions[m.id];
      if (saved) return { id: m.id, x: saved.x, y: saved.y, item: m };
      const radius = total <= 4 ? 130 : idx % 2 === 0 ? 105 : 185;
      const angle = (idx / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
      return {
        id: m.id,
        x: Math.round(cx + Math.cos(angle) * radius),
        y: Math.round(cy + Math.sin(angle) * radius),
        item: m,
      };
    });
  }, [filteredMemories, customPositions]);

  // Pointer drag inside SVG viewBox (720 x 480)
  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 360, y: 240 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 720;
    const y = ((e.clientY - rect.top) / rect.height) * 480;
    return {
      x: Math.max(40, Math.min(680, Math.round(x))),
      y: Math.max(40, Math.min(440, Math.round(y))),
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    const pt = getSvgCoords(e);
    setCustomPositions((prev) => ({ ...prev, [draggingId]: pt }));
  };

  const handleSvgPointerUp = () => {
    setDraggingId(null);
  };

  const toggleConnection = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setMemories((prev) =>
      prev.map((m) => {
        if (m.id === sourceId) {
          const conns = new Set(m.connections || []);
          if (conns.has(targetId)) conns.delete(targetId);
          else conns.add(targetId);
          return { ...m, connections: Array.from(conns) };
        }
        if (m.id === targetId) {
          const conns = new Set(m.connections || []);
          if (conns.has(sourceId)) conns.delete(sourceId);
          return { ...m, connections: Array.from(conns) };
        }
        return m;
      })
    );
  };

  // Real token-similarity auto-linker
  const handleAutoLinkSimilar = () => {
    let added = 0;
    setMemories((prev) => {
      const next = prev.map((m) => ({ ...m, connections: [...(m.connections || [])] }));
      for (let i = 0; i < next.length; i++) {
        for (let j = i + 1; j < next.length; j++) {
          const sim = computeSimilarity(next[i], next[j]);
          const alreadyLinked =
            next[i].connections.includes(next[j].id) || next[j].connections.includes(next[i].id);
          if (sim >= 0.08 && !alreadyLinked) {
            next[i].connections.push(next[j].id);
            added += 1;
          }
        }
      }
      return next;
    });
    showNotice(added > 0 ? `Linked ${added} related node pair${added === 1 ? '' : 's'}` : 'Graph links already up to date');
  };

  const handleIngestCurrentTab = () => {
    if (!activeTab) return;
    const newMem: NeuralMemoryItem = {
      id: `mem-${Date.now()}`,
      title: activeTab.title || 'Captured Webpage',
      summary:
        activeTab.metaDescription ||
        activeTab.extractedText?.slice(0, 260) ||
        'Captured page from active browser session.',
      sourceUrl: activeTab.url,
      sourceTitle: activeTab.title,
      category: 'article',
      tags: [activeTab.groupName || 'Web', 'Captured'].filter(Boolean),
      keyQuotes: (activeTab.headings || []).slice(0, 3),
      entities: [],
      confidenceScore: 0.95,
      retentionStrength: 100,
      createdAt: Date.now(),
      lastRecalledAt: Date.now(),
      connections: [],
    };
    setMemories((prev) => [newMem, ...prev]);
    setActiveMemoryId(newMem.id);
    showNotice('Active tab saved to vault');
  };

  const handleIngestFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = ingestUrl.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setIsIngestingUrl(true);
    setIngestError(null);
    try {
      const res = await scrapeWebpage(normalized);
      let domain = 'Web';
      try {
        domain = new URL(res.url || normalized).hostname.replace(/^www\./, '');
      } catch {
        // keep fallback
      }
      const newMem: NeuralMemoryItem = {
        id: `mem-${Date.now()}`,
        title: res.title || domain,
        summary: res.metaDescription || res.textContent?.slice(0, 280) || 'Scraped web reference.',
        sourceUrl: res.url || normalized,
        sourceTitle: res.title || domain,
        category: 'article',
        tags: [domain, 'Ingested'],
        keyQuotes: (res.headings || []).slice(0, 3),
        entities: [],
        confidenceScore: 0.95,
        retentionStrength: 100,
        createdAt: Date.now(),
        lastRecalledAt: Date.now(),
        connections: [],
      };
      setMemories((prev) => [newMem, ...prev]);
      setActiveMemoryId(newMem.id);
      setIngestUrl('');
      setIsAddingMemory(false);
      showNotice('URL scraped and stored');
    } catch (err: any) {
      setIngestError(err?.message || 'Failed to scrape URL');
    } finally {
      setIsIngestingUrl(false);
    }
  };

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    const parsedTags = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const newMem: NeuralMemoryItem = {
      id: `mem-${Date.now()}`,
      title: newTitle.trim(),
      summary: newSummary.trim(),
      category: newCategory,
      tags: parsedTags.length > 0 ? parsedTags : ['Note'],
      confidenceScore: 0.99,
      retentionStrength: 100,
      createdAt: Date.now(),
      lastRecalledAt: Date.now(),
      connections: [],
    };
    setMemories((prev) => [newMem, ...prev]);
    setActiveMemoryId(newMem.id);
    setNewTitle('');
    setNewSummary('');
    setNewTags('');
    setIsAddingMemory(false);
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) =>
      prev
        .filter((m) => m.id !== id)
        .map((m) => ({ ...m, connections: (m.connections || []).filter((c) => c !== id) }))
    );
    setSelectedIds((prev) => prev.filter((i) => i !== id));
    if (activeMemoryId === id) setActiveMemoryId(null);
    if (linkingFromId === id) setLinkingFromId(null);
  };

  const handleRateRecall = (id: string, delta: number) => {
    setMemories((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              retentionStrength: Math.max(15, Math.min(100, m.retentionStrength + delta)),
              lastRecalledAt: Date.now(),
            }
          : m
      )
    );
    setShowAnswer(false);
    setReviewIndex((i) => i + 1);
  };

  const handleSynthesizeSelected = async () => {
    const targets = memories.filter((m) => (selectedIds.length > 0 ? selectedIds.includes(m.id) : true));
    if (targets.length === 0) return;
    setIsSynthesizing(true);
    setSynthesisResult(null);
    try {
      const res = await runMemorySynthesis(targets);
      setSynthesisResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleExportMarkdown = () => {
    const lines = [
      `# Neural Memory Vault Export`,
      `Generated: ${new Date().toISOString()} · Nodes: ${memories.length}`,
      '',
    ];
    memories.forEach((m) => {
      lines.push(`## ${m.title}`);
      lines.push(`Category: ${m.category} · Retention: ${m.retentionStrength}% · Tags: ${m.tags.join(', ')}`);
      if (m.sourceUrl) lines.push(`Source: ${m.sourceUrl}`);
      lines.push('', m.summary, '');
      if (m.keyQuotes && m.keyQuotes.length > 0) {
        m.keyQuotes.forEach((q) => lines.push(`> ${q}`));
        lines.push('');
      }
      lines.push('---', '');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neural-vault-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((m) => m && typeof m.title === 'string' && typeof m.summary === 'string');
          if (valid.length > 0) {
            setMemories((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const additions = valid.map((v, i) => ({
                ...v,
                id: existingIds.has(v.id) ? `mem-imp-${Date.now()}-${i}` : v.id || `mem-imp-${Date.now()}-${i}`,
                category: v.category || 'thought',
                tags: Array.isArray(v.tags) ? v.tags : [],
                confidenceScore: typeof v.confidenceScore === 'number' ? v.confidenceScore : 0.9,
                retentionStrength: typeof v.retentionStrength === 'number' ? v.retentionStrength : 85,
                createdAt: v.createdAt || Date.now(),
                lastRecalledAt: v.lastRecalledAt || Date.now(),
                connections: Array.isArray(v.connections) ? v.connections : [],
              }));
              return [...additions, ...prev];
            });
            showNotice(`Imported ${valid.length} memories`);
          }
        }
      } catch {
        showNotice('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Deduplicated undirected edge list for SVG rendering
  const visibleEdges = useMemo(() => {
    const posMap = new Map(nodePositions.map((n) => [n.id, n]));
    const seen = new Set<string>();
    const list: Array<{ key: string; from: typeof nodePositions[number]; to: typeof nodePositions[number] }> = [];
    nodePositions.forEach((node) => {
      (node.item.connections || []).forEach((targetId) => {
        const target = posMap.get(targetId);
        if (!target) return;
        const pairKey = [node.id, target.id].sort().join('::');
        if (seen.has(pairKey)) return;
        seen.add(pairKey);
        list.push({ key: pairKey, from: node, to: target });
      });
    });
    return list;
  }, [nodePositions]);

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 py-3 border-b border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white">Neural Memory Vault</h1>
            <p className="text-[11px] text-slate-400">
              {memories.length} memories · {visibleEdges.length} links
              {savedToast ? ` · ${savedToast}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeTab && (
            <button
              onClick={handleIngestCurrentTab}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Ingest Tab</span>
            </button>
          )}
          <button
            onClick={() => {
              setAddTab('manual');
              setIsAddingMemory(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Memory</span>
          </button>
          <button
            onClick={handleAutoLinkSimilar}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            title="Connect memories with shared terms and tags"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Auto-Link</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
            title="Import memories from JSON"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleExportMarkdown}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
            title="Export to Markdown"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Filter & View Bar */}
      <div className="px-6 py-2.5 border-b border-slate-800 bg-slate-900/40 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search titles, summaries, tags, entities..."
            className="w-full pl-9 pr-7 py-1.5 rounded-md bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-md border border-slate-800 overflow-x-auto">
          {['all', 'research', 'concept', 'thought', 'article'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize cursor-pointer ${
                selectedCategory === cat ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded-md border border-slate-800">
          {[
            { id: 'constellation', label: 'Graph', icon: Network },
            { id: 'cards', label: 'List', icon: Layers },
            { id: 'timeline', label: 'Timeline', icon: Clock },
            { id: 'review', label: 'Review', icon: BookOpen },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id as typeof viewMode)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  viewMode === v.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col border-r border-slate-800 overflow-hidden relative">
          {/* GRAPH VIEW */}
          {viewMode === 'constellation' && (
            <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-slate-950">
              {linkingFromId && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-md bg-indigo-950 border border-indigo-500/50 text-xs text-indigo-100 flex items-center gap-3">
                  <span>Click any node to toggle link</span>
                  <button
                    onClick={() => setLinkingFromId(null)}
                    className="text-indigo-300 hover:text-white underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <svg
                ref={svgRef}
                viewBox="0 0 720 480"
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                className="w-full h-full select-none touch-none"
              >
                {visibleEdges.map((edge) => {
                  const highlighted =
                    hoveredNodeId === edge.from.id ||
                    hoveredNodeId === edge.to.id ||
                    activeMemoryId === edge.from.id ||
                    activeMemoryId === edge.to.id;
                  return (
                    <line
                      key={edge.key}
                      x1={edge.from.x}
                      y1={edge.from.y}
                      x2={edge.to.x}
                      y2={edge.to.y}
                      stroke={highlighted ? '#818cf8' : '#334155'}
                      strokeWidth={highlighted ? 2 : 1}
                    />
                  );
                })}

                {nodePositions.map((node) => {
                  const isActive = activeMemory?.id === node.id;
                  const isChecked = selectedIds.includes(node.id);
                  const isLinkSource = linkingFromId === node.id;
                  const dotColor = CATEGORY_DOT[node.item.category] || '#94a3b8';
                  const r = isActive ? 17 : 13;

                  return (
                    <g
                      key={node.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (linkingFromId) {
                          if (linkingFromId !== node.id) {
                            toggleConnection(linkingFromId, node.id);
                          }
                          setLinkingFromId(null);
                          return;
                        }
                        setActiveMemoryId(node.id);
                        setDraggingId(node.id);
                      }}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      className="cursor-grab active:cursor-grabbing"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r}
                        fill={isActive ? '#312e81' : '#0f172a'}
                        stroke={isLinkSource ? '#38bdf8' : isActive || isChecked ? '#818cf8' : dotColor}
                        strokeWidth={isActive || isLinkSource ? 2.5 : 1.5}
                      />
                      <circle cx={node.x} cy={node.y} r={4} fill={dotColor} />
                      <text
                        x={node.x}
                        y={node.y + r + 14}
                        textAnchor="middle"
                        fill={isActive ? '#f8fafc' : '#94a3b8'}
                        fontSize="10"
                        fontWeight={isActive ? '600' : '400'}
                      >
                        {node.item.title.length > 26 ? `${node.item.title.slice(0, 24)}...` : node.item.title}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-2 text-xs pointer-events-none">
                <div className="flex items-center gap-2 bg-slate-900/95 border border-slate-800 px-3 py-1.5 rounded-md pointer-events-auto">
                  <button
                    onClick={() =>
                      setSelectedIds(
                        selectedIds.length === filteredMemories.length ? [] : filteredMemories.map((m) => m.id)
                      )
                    }
                    className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    {selectedIds.length === filteredMemories.length && filteredMemories.length > 0 ? (
                      <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Select all'}</span>
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      onClick={handleSynthesizeSelected}
                      disabled={isSynthesizing}
                      className="ml-2 flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{isSynthesizing ? 'Synthesizing...' : 'Synthesize'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 pointer-events-auto">
                  <button
                    onClick={() => setCustomPositions({})}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900/95 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    title="Reset node positions"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset layout</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LIST VIEW */}
          {viewMode === 'cards' && (
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80">
              <div className="px-6 py-2.5 bg-slate-900/40 flex items-center justify-between text-xs text-slate-400 sticky top-0">
                <button
                  onClick={() =>
                    setSelectedIds(
                      selectedIds.length === filteredMemories.length ? [] : filteredMemories.map((m) => m.id)
                    )
                  }
                  className="flex items-center gap-1.5 hover:text-white cursor-pointer"
                >
                  {selectedIds.length === filteredMemories.length && filteredMemories.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                  ) : (
                    <Square className="w-3.5 h-3.5" />
                  )}
                  <span>Select all ({filteredMemories.length})</span>
                </button>
                {selectedIds.length > 0 && (
                  <button
                    onClick={handleSynthesizeSelected}
                    disabled={isSynthesizing}
                    className="px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                  >
                    {isSynthesizing ? 'Synthesizing...' : `Synthesize (${selectedIds.length})`}
                  </button>
                )}
              </div>

              {filteredMemories.map((m) => {
                const isSelected = selectedIds.includes(m.id);
                const isActive = activeMemory?.id === m.id;
                return (
                  <div
                    key={m.id}
                    onClick={() => setActiveMemoryId(m.id)}
                    className={`px-6 py-4 flex items-start gap-3 cursor-pointer transition-colors ${
                      isActive ? 'bg-slate-900' : 'hover:bg-slate-900/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        setSelectedIds((prev) =>
                          prev.includes(m.id) ? prev.filter((i) => i !== m.id) : [...prev, m.id]
                        );
                      }}
                      className="mt-1 w-3.5 h-3.5 accent-indigo-500 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-white truncate">{m.title}</h3>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap capitalize">
                        <span>{m.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{m.retentionStrength}% retention</span>
                        {m.tags.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="normal-case text-slate-400">{m.tags.join(', ')}</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">{m.summary}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteMemory(m.id);
                      }}
                      className="text-slate-600 hover:text-rose-400 p-1 cursor-pointer"
                      title="Delete memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TIMELINE VIEW */}
          {viewMode === 'timeline' && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-2xl mx-auto space-y-6">
                {filteredMemories.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => setActiveMemoryId(m.id)}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      activeMemory?.id === m.id
                        ? 'bg-slate-900 border-indigo-500/60'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] text-slate-400 font-mono">
                      {new Date(m.createdAt).toLocaleString()} · {m.category}
                    </div>
                    <h3 className="text-sm font-semibold text-white mt-1">{m.title}</h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{m.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SPACED-RECALL REVIEW VIEW */}
          {viewMode === 'review' && (
            <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
              {currentReviewItem ? (
                <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Card {(reviewIndex % reviewQueue.length) + 1} of {reviewQueue.length} ·{' '}
                      <span className="capitalize">{currentReviewItem.category}</span>
                    </span>
                    <span className="font-mono">Retention {currentReviewItem.retentionStrength}%</span>
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold text-white leading-snug">{currentReviewItem.title}</h2>
                    {currentReviewItem.tags.length > 0 && (
                      <p className="text-xs text-slate-400 mt-1.5">{currentReviewItem.tags.join(' · ')}</p>
                    )}
                  </div>

                  {showAnswer ? (
                    <div className="space-y-4 pt-4 border-t border-slate-800">
                      <p className="text-sm text-slate-200 leading-relaxed">{currentReviewItem.summary}</p>
                      {currentReviewItem.keyQuotes && currentReviewItem.keyQuotes.length > 0 && (
                        <div className="space-y-1.5 text-xs text-slate-400 italic">
                          {currentReviewItem.keyQuotes.map((q, i) => (
                            <p key={i}>&ldquo;{q}&rdquo;</p>
                          ))}
                        </div>
                      )}
                      <div className="pt-3 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleRateRecall(currentReviewItem.id, -15)}
                          className="flex-1 py-2 rounded-md bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Again (-15%)
                        </button>
                        <button
                          onClick={() => handleRateRecall(currentReviewItem.id, 5)}
                          className="flex-1 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Good (+5%)
                        </button>
                        <button
                          onClick={() => handleRateRecall(currentReviewItem.id, 12)}
                          className="flex-1 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                        >
                          Easy (+12%)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-slate-800">
                      <button
                        onClick={() => setShowAnswer(true)}
                        className="w-full py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                      >
                        Reveal Summary
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Add memories to start spaced-recall review.</p>
              )}
            </div>
          )}
        </div>

        {/* Right Inspector */}
        <aside className="w-80 md:w-96 flex flex-col bg-slate-900/60 overflow-y-auto shrink-0">
          {synthesisResult && (
            <div className="p-5 border-b border-slate-800 bg-indigo-950/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-300">Cross-Memory Synthesis</span>
                <button
                  onClick={() => setSynthesisResult(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="text-sm font-semibold text-white">{synthesisResult.synthesisTitle}</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{synthesisResult.executiveSummary}</p>
              {synthesisResult.emergentPatterns.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                  {synthesisResult.emergentPatterns.map((pat, idx) => (
                    <li key={idx}>{pat}</li>
                  ))}
                </ul>
              )}
              {onSaveAsNote && (
                <button
                  onClick={() => {
                    onSaveAsNote(
                      `Synthesis: ${synthesisResult.synthesisTitle}`,
                      `${synthesisResult.executiveSummary}\n\n### Emergent Patterns\n${synthesisResult.emergentPatterns
                        .map((p) => `- ${p}`)
                        .join('\n')}`
                    );
                    showNotice('Synthesis saved to Notes');
                  }}
                  className="w-full py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                >
                  Save to Notes
                </button>
              )}
            </div>
          )}

          {activeMemory ? (
            <div className="p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="capitalize">
                    {activeMemory.category} · {activeMemory.retentionStrength}% retention
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setLinkingFromId(activeMemory.id)}
                      className="text-slate-300 hover:text-indigo-300 cursor-pointer flex items-center gap-1"
                      title="Link this node to another in Graph view"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>Link</span>
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      onClick={() => handleDeleteMemory(activeMemory.id)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Delete memory"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <h2 className="text-base font-semibold text-white leading-snug">{activeMemory.title}</h2>
                <p className="text-[11px] text-slate-500">
                  Captured {new Date(activeMemory.createdAt).toLocaleDateString()} · Last recalled{' '}
                  {new Date(activeMemory.lastRecalledAt).toLocaleDateString()}
                </p>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-slate-800">
                <div className="text-[11px] font-medium text-slate-400">Summary</div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeMemory.summary}</p>
              </div>

              {activeMemory.keyQuotes && activeMemory.keyQuotes.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400">Highlights</div>
                  <div className="space-y-2 text-xs text-slate-300 italic">
                    {activeMemory.keyQuotes.map((q, i) => (
                      <p key={i}>&ldquo;{q}&rdquo;</p>
                    ))}
                  </div>
                </div>
              )}

              {activeMemory.sourceUrl && (
                <div className="space-y-1.5 pt-3 border-t border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400">Source</div>
                  <button
                    onClick={() => onNavigateUrl && onNavigateUrl(activeMemory.sourceUrl!)}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs text-indigo-300 hover:text-indigo-200 cursor-pointer"
                  >
                    <span className="truncate">{activeMemory.sourceTitle || activeMemory.sourceUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              )}

              {(activeMemory.tags.length > 0 || (activeMemory.entities && activeMemory.entities.length > 0)) && (
                <div className="space-y-1.5 pt-3 border-t border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400">Tags & Entities</div>
                  <p className="text-xs text-slate-300">
                    {[...activeMemory.tags, ...(activeMemory.entities || [])].join(' · ')}
                  </p>
                </div>
              )}

              {relatedMemories.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <div className="text-[11px] font-medium text-slate-400">Related Nodes (Lexical Overlap)</div>
                  <div className="space-y-1.5">
                    {relatedMemories.map(({ item, similarity, linked }) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <button
                          onClick={() => setActiveMemoryId(item.id)}
                          className="text-left text-slate-200 hover:text-white truncate cursor-pointer flex-1"
                        >
                          {item.title}
                        </button>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {Math.round(similarity * 100)}%
                        </span>
                        <button
                          onClick={() => toggleConnection(activeMemory.id, item.id)}
                          className={`text-[10px] font-medium cursor-pointer shrink-0 ${
                            linked ? 'text-indigo-400 hover:text-rose-400' : 'text-slate-500 hover:text-indigo-300'
                          }`}
                        >
                          {linked ? 'Unlink' : 'Link'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                {onSaveAsNote && (
                  <button
                    onClick={() => {
                      onSaveAsNote(
                        activeMemory.title,
                        `${activeMemory.summary}\n\nSource: ${activeMemory.sourceUrl || 'Neural Vault'}`,
                        activeMemory.sourceUrl
                      );
                      showNotice('Saved to Notes');
                    }}
                    className="flex-1 py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Save as Note</span>
                  </button>
                )}
                <button
                  onClick={() =>
                    setSelectedIds((prev) =>
                      prev.includes(activeMemory.id)
                        ? prev.filter((i) => i !== activeMemory.id)
                        : [...prev, activeMemory.id]
                    )
                  }
                  className="py-1.5 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  {selectedIds.includes(activeMemory.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Selected</span>
                    </>
                  ) : (
                    <span>Select</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-500">
              Select a memory node to inspect details.
            </div>
          )}
        </aside>
      </div>

      {/* Add / URL Ingest Modal */}
      {isAddingMemory && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Add to Memory Vault</h3>
              <button onClick={() => setIsAddingMemory(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-4">
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-md border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setAddTab('manual')}
                  className={`flex-1 py-1 rounded font-medium cursor-pointer ${
                    addTab === 'manual' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Manual Entry
                </button>
                <button
                  type="button"
                  onClick={() => setAddTab('url')}
                  className={`flex-1 py-1 rounded font-medium cursor-pointer flex items-center justify-center gap-1 ${
                    addTab === 'url' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  <span>Ingest URL</span>
                </button>
              </div>
            </div>

            {addTab === 'manual' ? (
              <form onSubmit={handleCreateMemory} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. WebGPU compute shader batching"
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="thought">Thought</option>
                    <option value="concept">Concept</option>
                    <option value="research">Research</option>
                    <option value="article">Article</option>
                    <option value="snippet">Snippet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Summary</label>
                  <textarea
                    rows={3}
                    required
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    placeholder="Key takeaway, claim, or insight..."
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    placeholder="WebGPU, Performance, ML"
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingMemory(false)}
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleIngestFromUrl} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Webpage URL</label>
                  <input
                    type="text"
                    required
                    value={ingestUrl}
                    onChange={(e) => setIngestUrl(e.target.value)}
                    placeholder="https://example.com/article"
                    className="w-full px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {ingestError && <p className="text-rose-400">{ingestError}</p>}
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingMemory(false)}
                    className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isIngestingUrl}
                    className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium cursor-pointer"
                  >
                    {isIngestingUrl ? 'Scraping...' : 'Fetch & Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
