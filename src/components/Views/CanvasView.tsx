import React, { useState, useRef, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Plus,
  Trash2,
  ExternalLink,
  Download,
  StickyNote,
  Globe,
  BrainCircuit,
  Bot,
  SplitSquareVertical,
  Check,
  Search,
  Link2,
  Compass,
  Copy,
  GitMerge,
  X,
  Grid,
  Pencil,
  Maximize2
} from 'lucide-react';
import { Tab } from '../../types';
import { sendAIChat, scrapeWebpage } from '../../services/api';

export interface CanvasNode {
  id: string;
  type: 'tab' | 'note' | 'insight' | 'search' | 'agent';
  title: string;
  subtitle?: string;
  content: string;
  url?: string;
  x: number;
  y: number;
  color?: string;
  tags?: string[];
  tabId?: string;
}

export interface CanvasEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  color?: string;
}

interface CanvasViewProps {
  tabs: Tab[];
  activeTab: Tab | null;
  onNavigateTab: (tabId: string, url: string) => void;
  onOpenNewTab: (url: string) => void;
  onOpenInSplit?: (url: string) => void;
  onSaveAsNote: (title: string, content: string, sourceUrl?: string) => void;
}

const CANVAS_STORAGE_KEY = 'aksh_spatial_canvas_v1';
const GRID_STEP = 20;

const NODE_COLORS = ['#3b82f6', '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#64748b'];

function buildInitialNodes(tabs: Tab[]): CanvasNode[] {
  const initialNodes: CanvasNode[] = [];
  const webTabs = tabs.filter(
    (t) => t.contentType === 'web' || t.contentType === 'newtab' || t.contentType === 'research'
  );

  webTabs.slice(0, 6).forEach((t, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    initialNodes.push({
      id: `node-tab-${t.id}`,
      type: 'tab',
      title: t.title || 'Untitled Tab',
      subtitle: t.url,
      content:
        t.metaDescription ||
        (t.extractedText ? `${t.extractedText.slice(0, 140)}...` : 'Open browser tab context.'),
      url: t.url,
      x: 100 + col * 340,
      y: 120 + row * 240,
      color: '#3b82f6',
      tabId: t.id,
    });
  });

  initialNodes.push({
    id: 'node-central-insight',
    type: 'insight',
    title: 'Research Synthesis Anchor',
    subtitle: 'Canvas Hub',
    content: 'Connect open tabs, notes, and live URLs here to map relationships and synthesize cross-domain hypotheses.',
    x: 440,
    y: 400,
    color: '#6366f1',
  });

  return initialNodes;
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  tabs,
  onOpenNewTab,
  onOpenInSplit,
  onSaveAsNote,
}) => {
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 40 });
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [nodes, setNodes] = useState<CanvasNode[]>(() => {
    try {
      const raw = localStorage.getItem(CANVAS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) return parsed.nodes;
      }
    } catch {
      // fall back
    }
    return buildInitialNodes(tabs);
  });

  const [edges, setEdges] = useState<CanvasEdge[]>(() => {
    try {
      const raw = localStorage.getItem(CANVAS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.edges)) return parsed.edges;
      }
    } catch {
      // fall back
    }
    const seedNodes = buildInitialNodes(tabs);
    return seedNodes.length > 1
      ? [
          {
            id: 'edge-seed-1',
            from: 'node-central-insight',
            to: seedNodes[0].id,
            label: 'Primary Source',
            color: '#6366f1',
          },
        ]
      : [];
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [edgeLabelDraft, setEdgeLabelDraft] = useState<string>('');
  const [connectingFromNodeId, setConnectingFromNodeId] = useState<string | null>(null);

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isExpandingWithAi, setIsExpandingWithAi] = useState(false);
  const [isSynthesizingBridge, setIsSynthesizingBridge] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Add node modal (manual or URL scrape)
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNodeType, setNewNodeType] = useState<CanvasNode['type']>('note');
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeContent, setNewNodeContent] = useState('');
  const [newNodeUrl, setNewNodeUrl] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Persist canvas state
  useEffect(() => {
    try {
      localStorage.setItem(CANVAS_STORAGE_KEY, JSON.stringify({ nodes, edges }));
    } catch {
      // ignore quota
    }
  }, [nodes, edges]);

  // Sync newly opened tabs onto canvas
  useEffect(() => {
    setNodes((prev) => {
      const existingTabIds = new Set(prev.filter((n) => n.tabId).map((n) => n.tabId));
      const missing = tabs.filter((t) => !existingTabIds.has(t.id) && t.contentType !== 'canvas');
      if (missing.length === 0) return prev;
      const additions: CanvasNode[] = missing.map((t, idx) => ({
        id: `node-tab-${t.id}`,
        type: 'tab',
        title: t.title || 'Untitled Tab',
        subtitle: t.url,
        content: t.metaDescription || (t.extractedText ? `${t.extractedText.slice(0, 120)}...` : 'Open browser tab.'),
        url: t.url,
        x: 120 + ((prev.length + idx) % 4) * 320,
        y: 120 + Math.floor((prev.length + idx) / 4) * 240,
        color: '#3b82f6',
        tabId: t.id,
      }));
      return [...prev, ...additions];
    });
  }, [tabs]);

  // Keyboard shortcuts (Escape / Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        setConnectingFromNodeId(null);
        setSelectedEdgeId(null);
        setEditingNodeId(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdgeId) {
          setEdges((prev) => prev.filter((ed) => ed.id !== selectedEdgeId));
          setSelectedEdgeId(null);
        } else if (selectedNodeId && !editingNodeId) {
          setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
          setEdges((prev) => prev.filter((ed) => ed.from !== selectedNodeId && ed.to !== selectedNodeId));
          setSelectedNodeId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEdgeId, selectedNodeId, editingNodeId]);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2200);
  };

  const snap = (val: number) => (snapToGrid ? Math.round(val / GRID_STEP) * GRID_STEP : Math.round(val));

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-canvas-node]')) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setIsPanning(true);
    panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStartRef.current.x, y: e.clientY - panStartRef.current.y });
    } else if (draggingNodeId) {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== draggingNodeId) return n;
          return {
            ...n,
            x: snap((e.clientX - pan.x) / scale - dragOffsetRef.current.x),
            y: snap((e.clientY - pan.y) / scale - dragOffsetRef.current.y),
          };
        })
      );
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingNodeId(null);
  };

  const handleNodeDragStart = (e: React.MouseEvent, node: CanvasNode) => {
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;
    e.stopPropagation();
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    setDraggingNodeId(node.id);
    const nodeScreenX = node.x * scale + pan.x;
    const nodeScreenY = node.y * scale + pan.y;
    dragOffsetRef.current = {
      x: (e.clientX - nodeScreenX) / scale,
      y: (e.clientY - nodeScreenY) / scale,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    const newScale = Math.min(Math.max(scale * zoomFactor, 0.3), 2.5);
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      setPan((prev) => ({
        x: mouseX - (mouseX - prev.x) * (newScale / scale),
        y: mouseY - (mouseY - prev.y) * (newScale / scale),
      }));
    }
    setScale(newScale);
  };

  const handleFitView = () => {
    if (nodes.length === 0 || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + 300));
    const maxY = Math.max(...nodes.map((n) => n.y + 180));
    const pad = 110;
    const fitScale = Math.min(
      1.15,
      Math.max(0.35, Math.min((rect.width - pad * 2) / Math.max(1, maxX - minX), (rect.height - pad * 2) / Math.max(1, maxY - minY)))
    );
    setScale(fitScale);
    setPan({
      x: Math.round((rect.width - (maxX - minX) * fitScale) / 2 - minX * fitScale),
      y: Math.round((rect.height - (maxY - minY) * fitScale) / 2 - minY * fitScale) + 20,
    });
  };

  const handleAutoLayout = () => {
    const count = nodes.length;
    if (count === 0) return;
    const centerX = 480;
    const centerY = 340;
    const radius = Math.max(260, count * 52);
    setNodes((prev) =>
      prev.map((node, i) => {
        if (node.id === 'node-central-insight') return { ...node, x: centerX, y: centerY };
        const angle = ((2 * Math.PI) / Math.max(1, count - 1)) * i;
        return {
          ...node,
          x: snap(centerX + radius * Math.cos(angle)),
          y: snap(centerY + radius * Math.sin(angle)),
        };
      })
    );
  };

  const handleResetCanvas = () => {
    const fresh = buildInitialNodes(tabs);
    setNodes(fresh);
    setEdges(
      fresh.length > 1
        ? [{ id: 'edge-seed-1', from: 'node-central-insight', to: fresh[0].id, label: 'Primary Source', color: '#6366f1' }]
        : []
    );
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setScale(1);
    setPan({ x: 40, y: 40 });
    flashNotice('Canvas reset');
  };

  const handleAiAutoConnect = async () => {
    setIsSynthesizing(true);
    try {
      const briefs = nodes.map((n) => `ID: ${n.id} | Title: ${n.title} | Snippet: ${n.content.slice(0, 120)}`).join('\n');
      const prompt = `Analyze these canvas nodes and return 3 to 6 logical relationships between them.
Return strictly a JSON array of objects with keys "from", "to", "label" (2-4 words):
${briefs}`;
      const res = await sendAIChat(prompt, [], undefined, 'general', 'gemini-3.7-flash');
      const match = (res.reply || '').match(/\[[\s\S]*\]/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        const valid: CanvasEdge[] = parsed
          .filter((item: any) => nodes.some((n) => n.id === item.from) && nodes.some((n) => n.id === item.to) && item.from !== item.to)
          .map((item: any, idx: number) => ({
            id: `ai-edge-${Date.now()}-${idx}`,
            from: item.from,
            to: item.to,
            label: item.label || 'Related',
            color: '#6366f1',
          }));
        if (valid.length > 0) {
          setEdges((prev) => [...prev, ...valid]);
          flashNotice(`Added ${valid.length} link${valid.length === 1 ? '' : 's'}`);
        }
      }
    } catch (err) {
      console.error('Auto-connect failed:', err);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleExpandSelectedNode = async () => {
    const target = nodes.find((n) => n.id === selectedNodeId);
    if (!target) return;
    setIsExpandingWithAi(true);
    try {
      const prompt = `Based on "${target.title}" (${target.content.slice(0, 220)}), generate 2 deeper sub-concepts or exploration directions.
Return strictly a JSON array of 2 objects with keys "title", "content" (1-2 sentences), "relationship" (2-3 words).`;
      const res = await sendAIChat(prompt, [], undefined, 'general', 'gemini-3.7-flash');
      const match = (res.reply || '').match(/\[[\s\S]*\]/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        const newNodes: CanvasNode[] = [];
        const newEdges: CanvasEdge[] = [];
        parsed.forEach((item: any, idx: number) => {
          const id = `ai-node-${Date.now()}-${idx}`;
          const angle = idx === 0 ? 0.6 : -0.6;
          newNodes.push({
            id,
            type: 'insight',
            title: item.title || 'Sub-concept',
            subtitle: 'Expanded Concept',
            content: item.content || '',
            x: snap(target.x + Math.cos(angle) * 340),
            y: snap(target.y + Math.sin(angle) * 240),
            color: '#10b981',
          });
          newEdges.push({
            id: `edge-exp-${Date.now()}-${idx}`,
            from: target.id,
            to: id,
            label: item.relationship || 'Expands',
            color: '#10b981',
          });
        });
        setNodes((prev) => [...prev, ...newNodes]);
        setEdges((prev) => [...prev, ...newEdges]);
      }
    } catch (err) {
      console.error('Expand node failed:', err);
    } finally {
      setIsExpandingWithAi(false);
    }
  };

  const handleSynthesizeBridge = async (edgeId: string) => {
    const edge = edges.find((e) => e.id === edgeId);
    if (!edge) return;
    const fromNode = nodes.find((n) => n.id === edge.from);
    const toNode = nodes.find((n) => n.id === edge.to);
    if (!fromNode || !toNode) return;

    setIsSynthesizingBridge(true);
    try {
      const prompt = `Synthesize a bridging hypothesis connecting these two canvas nodes:
Node 1: ${fromNode.title} — ${fromNode.content}
Node 2: ${toNode.title} — ${toNode.content}
Link label: ${edge.label || 'Connected'}
Return strictly JSON: {"title":"3-6 word title","summary":"2 succinct sentences","fromRelation":"2-3 words","toRelation":"2-3 words"}`;
      const res = await sendAIChat(prompt, [], undefined, 'technical', 'gemini-3.7-flash');
      const match = (res.reply || '').match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        const bridgeId = `bridge-${Date.now()}`;
        const bridgeNode: CanvasNode = {
          id: bridgeId,
          type: 'insight',
          title: parsed.title || 'Bridging Hypothesis',
          subtitle: 'Knowledge Bridge',
          content: parsed.summary || '',
          x: snap((fromNode.x + toNode.x) / 2),
          y: snap((fromNode.y + toNode.y) / 2 + 20),
          color: '#ec4899',
        };
        setNodes((prev) => [...prev, bridgeNode]);
        setEdges((prev) => [
          ...prev.filter((e) => e.id !== edgeId),
          { id: `be-a-${Date.now()}`, from: fromNode.id, to: bridgeId, label: parsed.fromRelation || 'Informs', color: '#ec4899' },
          { id: `be-b-${Date.now()}`, from: bridgeId, to: toNode.id, label: parsed.toRelation || 'Enables', color: '#ec4899' },
        ]);
        setSelectedEdgeId(null);
        setSelectedNodeId(bridgeId);
      }
    } catch (err) {
      console.error('Bridge synthesis failed:', err);
    } finally {
      setIsSynthesizingBridge(false);
    }
  };

  const handleExportMermaid = () => {
    const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, '_');
    const lines = ['graph LR'];
    nodes.forEach((n) => {
      lines.push(`  ${safeId(n.id)}["${n.title.replace(/"/g, "'")}"]`);
    });
    edges.forEach((e) => {
      const lbl = e.label ? `|${e.label.replace(/\|/g, '/')}|` : '';
      lines.push(`  ${safeId(e.from)} -->${lbl} ${safeId(e.to)}`);
    });
    navigator.clipboard.writeText(lines.join('\n'));
    flashNotice('Mermaid diagram copied');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ nodes, edges }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spatial-canvas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportToNote = () => {
    const title = `Spatial Canvas Dossier (${nodes.length} nodes)`;
    const body =
      `## Spatial Knowledge Canvas\n\nGenerated ${new Date().toLocaleDateString()}\n\n### Nodes (${nodes.length})\n` +
      nodes
        .map((n) => `- **${n.title}** (${n.type}): ${n.content}${n.url ? ` — ${n.url}` : ''}`)
        .join('\n') +
      `\n\n### Connections (${edges.length})\n` +
      edges
        .map((e) => {
          const f = nodes.find((n) => n.id === e.from)?.title || e.from;
          const t = nodes.find((n) => n.id === e.to)?.title || e.to;
          return `- ${f} -> [${e.label || 'linked'}] -> ${t}`;
        })
        .join('\n');
    onSaveAsNote(title, body, 'aksh://canvas');
    flashNotice('Saved to Notes');
  };

  const handleFetchUrlForModal = async () => {
    const raw = newNodeUrl.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setIsFetchingUrl(true);
    try {
      const res = await scrapeWebpage(normalized);
      setNewNodeUrl(res.url || normalized);
      if (!newNodeTitle.trim()) setNewNodeTitle(res.title || normalized);
      if (!newNodeContent.trim()) {
        setNewNodeContent(res.metaDescription || res.textContent?.slice(0, 220) || '');
      }
    } catch {
      flashNotice('Could not scrape URL metadata');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleCreateCustomNode = () => {
    if (!newNodeTitle.trim()) return;
    const id = `custom-node-${Date.now()}`;
    const node: CanvasNode = {
      id,
      type: newNodeType,
      title: newNodeTitle.trim(),
      subtitle: newNodeUrl.trim() || (newNodeType === 'note' ? 'Note' : newNodeType === 'insight' ? 'Hypothesis' : 'Reference'),
      content: newNodeContent.trim() || 'No description provided.',
      url: newNodeUrl.trim() || undefined,
      x: snap(360 - pan.x / scale + Math.random() * 80),
      y: snap(240 - pan.y / scale + Math.random() * 80),
      color: newNodeType === 'note' ? '#f59e0b' : newNodeType === 'insight' ? '#6366f1' : '#3b82f6',
    };
    setNodes((prev) => [...prev, node]);
    setSelectedNodeId(id);
    setShowAddModal(false);
    setNewNodeTitle('');
    setNewNodeContent('');
    setNewNodeUrl('');
  };

  const completeConnection = (targetId: string) => {
    if (!connectingFromNodeId || connectingFromNodeId === targetId) {
      setConnectingFromNodeId(null);
      return;
    }
    const exists = edges.some(
      (e) =>
        (e.from === connectingFromNodeId && e.to === targetId) ||
        (e.from === targetId && e.to === connectingFromNodeId)
    );
    if (!exists) {
      const newEdge: CanvasEdge = {
        id: `manual-edge-${Date.now()}`,
        from: connectingFromNodeId,
        to: targetId,
        label: 'Related',
        color: '#6366f1',
      };
      setEdges((prev) => [...prev, newEdge]);
      setSelectedEdgeId(newEdge.id);
      setEdgeLabelDraft(newEdge.label || '');
    }
    setConnectingFromNodeId(null);
  };

  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) || null;
  const editingNode = nodes.find((n) => n.id === editingNodeId) || null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-slate-950 text-slate-100 select-none flex flex-col cursor-grab active:cursor-grabbing font-sans"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Dot Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #64748b 1px, transparent 0)',
          backgroundSize: `${GRID_STEP * scale}px ${GRID_STEP * scale}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      />

      {/* Top Toolbar */}
      <header className="absolute top-3 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-3 bg-slate-900/95 border border-slate-800 px-3.5 py-2 rounded-lg pointer-events-auto">
          <BrainCircuit className="w-4 h-4 text-indigo-400" />
          <div className="text-xs">
            <span className="font-semibold text-white">Spatial Canvas</span>
            <span className="text-slate-500 mx-2">·</span>
            <span className="text-slate-400 font-mono text-[11px]">
              {nodes.length} nodes · {edges.length} links · {Math.round(scale * 100)}%
            </span>
            {statusNotice && (
              <>
                <span className="text-slate-500 mx-2">·</span>
                <span className="text-emerald-400">{statusNotice}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/95 border border-slate-800 p-1 rounded-lg pointer-events-auto flex-wrap">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Node</span>
          </button>

          <button
            onClick={handleAutoLayout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Auto Layout</span>
          </button>

          <button
            onClick={() => setSnapToGrid((s) => !s)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              snapToGrid ? 'bg-slate-700 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle snap to 20px grid"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>

          <button
            onClick={handleAiAutoConnect}
            disabled={isSynthesizing || nodes.length < 2}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-md text-xs font-medium cursor-pointer"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isSynthesizing ? 'animate-spin' : ''}`} />
            <span>{isSynthesizing ? 'Linking...' : 'Auto-Connect'}</span>
          </button>

          {selectedNodeId && (
            <button
              onClick={handleExpandSelectedNode}
              disabled={isExpandingWithAi}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-md text-xs font-medium cursor-pointer"
            >
              <BrainCircuit className={`w-3.5 h-3.5 ${isExpandingWithAi ? 'animate-spin' : ''}`} />
              <span>{isExpandingWithAi ? 'Expanding...' : 'Expand'}</span>
            </button>
          )}

          <div className="w-px h-4 bg-slate-700 mx-0.5" />

          <button
            onClick={handleExportMermaid}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium cursor-pointer"
            title="Copy Mermaid flowchart code"
          >
            Mermaid
          </button>

          <button
            onClick={handleExportJson}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md cursor-pointer"
            title="Download canvas JSON"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleExportToNote}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>Save Note</span>
          </button>

          <button
            onClick={handleResetCanvas}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 rounded-md cursor-pointer"
            title="Reset canvas to open tabs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Edge Inspector Bar */}
      {selectedEdge && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 flex flex-wrap items-center gap-2.5 text-xs pointer-events-auto"
        >
          <GitMerge className="w-3.5 h-3.5 text-indigo-400" />
          <input
            type="text"
            value={edgeLabelDraft}
            onChange={(e) => {
              setEdgeLabelDraft(e.target.value);
              setEdges((prev) =>
                prev.map((ed) => (ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed))
              );
            }}
            placeholder="Edge label..."
            className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-xs text-white w-40 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={() => handleSynthesizeBridge(selectedEdge.id)}
            disabled={isSynthesizingBridge}
            className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium cursor-pointer"
          >
            {isSynthesizingBridge ? 'Synthesizing...' : 'Synthesize Bridge'}
          </button>
          <button
            onClick={() => {
              setEdges((prev) => prev.filter((ed) => ed.id !== selectedEdge.id));
              setSelectedEdgeId(null);
            }}
            className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
            title="Delete link"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSelectedEdgeId(null)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Linking Banner */}
      {connectingFromNodeId && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-indigo-950 border border-indigo-500/60 rounded-lg px-3.5 py-2 flex items-center gap-3 text-xs text-white pointer-events-auto">
          <Link2 className="w-3.5 h-3.5 text-indigo-300" />
          <span>
            Click another node to link from{' '}
            <strong>{nodes.find((n) => n.id === connectingFromNodeId)?.title}</strong>
          </span>
          <button
            onClick={() => setConnectingFromNodeId(null)}
            className="text-indigo-300 hover:text-white underline cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Zoom Controls */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute bottom-5 left-5 z-20 flex items-center gap-0.5 bg-slate-900/95 border border-slate-800 p-1 rounded-lg pointer-events-auto"
      >
        <button
          onClick={() => setScale((s) => Math.min(s * 1.2, 2.5))}
          className="p-1.5 hover:bg-slate-800 text-slate-300 rounded cursor-pointer"
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setScale((s) => Math.max(s / 1.2, 0.3))}
          className="p-1.5 hover:bg-slate-800 text-slate-300 rounded cursor-pointer"
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitView}
          className="p-1.5 hover:bg-slate-800 text-slate-300 rounded cursor-pointer"
          title="Fit all nodes in view"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Minimap */}
      <aside
        aria-label="Canvas overview"
        className="absolute bottom-5 right-5 z-20 bg-slate-900/95 border border-slate-800 w-44 h-28 rounded-lg p-2 pointer-events-none flex flex-col justify-between"
      >
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>Overview</span>
          <span className="font-mono">{nodes.length}</span>
        </div>
        <div className="relative w-full h-20 bg-slate-950 rounded border border-slate-800 overflow-hidden">
          {nodes.map((n) => {
            const rx = Math.max(4, Math.min(152, ((n.x + 200) / 1800) * 152));
            const ry = Math.max(4, Math.min(72, ((n.y + 100) / 1200) * 72));
            return (
              <div
                key={`mini-${n.id}`}
                className="absolute w-2 h-1.5 rounded-xs"
                style={{
                  left: `${rx}px`,
                  top: `${ry}px`,
                  backgroundColor: n.id === selectedNodeId ? '#818cf8' : n.color || '#64748b',
                }}
              />
            );
          })}
        </div>
      </aside>

      {/* Transform Layer */}
      <div
        className="w-full h-full relative"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
        }}
      >
        {/* SVG Edges */}
        <svg className="absolute inset-0 w-[5000px] h-[5000px] pointer-events-none z-0 overflow-visible">
          {edges.map((edge) => {
            const fromNode = nodes.find((n) => n.id === edge.from);
            const toNode = nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const isEdgeSelected = edge.id === selectedEdgeId;
            const x1 = fromNode.x + 150;
            const y1 = fromNode.y + 72;
            const x2 = toNode.x + 150;
            const y2 = toNode.y + 72;
            const dx = Math.abs(x2 - x1) * 0.45;
            const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

            return (
              <g
                key={edge.id}
                className="pointer-events-auto cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedEdgeId(edge.id);
                  setEdgeLabelDraft(edge.label || '');
                  setSelectedNodeId(null);
                }}
              >
                <path d={d} fill="none" stroke="transparent" strokeWidth="22" />
                <path
                  d={d}
                  fill="none"
                  stroke={isEdgeSelected ? '#818cf8' : edge.color || '#475569'}
                  strokeWidth={isEdgeSelected ? 2.5 : 1.5}
                  strokeDasharray={isEdgeSelected ? 'none' : '5 4'}
                  opacity={isEdgeSelected ? 1 : 0.7}
                />
                {edge.label && (
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 - 8}
                    fill={isEdgeSelected ? '#e0e7ff' : '#94a3b8'}
                    fontSize="10"
                    textAnchor="middle"
                    className="select-none"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Nodes */}
        {nodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const isConnectingSource = connectingFromNodeId === node.id;

          return (
            <div
              key={node.id}
              data-canvas-node="true"
              style={{ transform: `translate(${node.x}px, ${node.y}px)`, width: '300px' }}
              onMouseDown={(e) => handleNodeDragStart(e, node)}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setEditingNodeId(node.id);
              }}
              onClick={(e) => {
                if (connectingFromNodeId && connectingFromNodeId !== node.id) {
                  e.stopPropagation();
                  completeConnection(node.id);
                }
              }}
              className={`absolute top-0 left-0 rounded-xl p-4 bg-slate-900 border transition-colors cursor-grab active:cursor-grabbing ${
                isConnectingSource
                  ? 'border-sky-400 ring-1 ring-sky-400'
                  : isSelected
                  ? 'border-indigo-500 ring-1 ring-indigo-500/40'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `${node.color || '#3b82f6'}22`,
                      color: node.color || '#3b82f6',
                    }}
                  >
                    {node.type === 'tab' && <Globe className="w-3.5 h-3.5" />}
                    {node.type === 'note' && <StickyNote className="w-3.5 h-3.5" />}
                    {node.type === 'insight' && <BrainCircuit className="w-3.5 h-3.5" />}
                    {node.type === 'search' && <Search className="w-3.5 h-3.5" />}
                    {node.type === 'agent' && <Bot className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold text-white truncate" title={node.title}>
                      {node.title}
                    </h3>
                    <p className="text-[10px] text-slate-500 truncate capitalize">
                      {node.type}
                      {node.subtitle ? ` · ${node.subtitle}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingNodeId(node.id);
                    }}
                    className="p-1 text-slate-500 hover:text-white rounded cursor-pointer"
                    title="Edit node"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (connectingFromNodeId) completeConnection(node.id);
                      else setConnectingFromNodeId(node.id);
                    }}
                    className={`p-1 rounded cursor-pointer ${
                      isConnectingSource ? 'text-sky-400' : 'text-slate-500 hover:text-indigo-400'
                    }`}
                    title="Link node"
                  >
                    <Link2 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setNodes((prev) => prev.filter((n) => n.id !== node.id));
                      setEdges((prev) => prev.filter((ed) => ed.from !== node.id && ed.to !== node.id));
                      if (selectedNodeId === node.id) setSelectedNodeId(null);
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 rounded cursor-pointer"
                    title="Delete node"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed mb-3 line-clamp-3">{node.content}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px]">
                {node.url ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNewTab(node.url!);
                      }}
                      className="text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open</span>
                    </button>
                    {onOpenInSplit && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenInSplit(node.url!);
                        }}
                        className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <SplitSquareVertical className="w-3 h-3" />
                        <span>Split</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-500">Double-click to edit</span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSaveAsNote(node.title, node.content, node.url);
                    flashNotice('Node saved to Notes');
                  }}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  title="Save node as note"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Node Modal */}
      {editingNode && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-md space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Edit Node</h2>
              <button onClick={() => setEditingNodeId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Title</label>
              <input
                type="text"
                value={editingNode.title}
                onChange={(e) =>
                  setNodes((prev) =>
                    prev.map((n) => (n.id === editingNode.id ? { ...n, title: e.target.value } : n))
                  )
                }
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Content</label>
              <textarea
                rows={4}
                value={editingNode.content}
                onChange={(e) =>
                  setNodes((prev) =>
                    prev.map((n) => (n.id === editingNode.id ? { ...n, content: e.target.value } : n))
                  )
                }
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Accent Color</label>
              <div className="flex items-center gap-2">
                {NODE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setNodes((prev) => prev.map((n) => (n.id === editingNode.id ? { ...n, color: c } : n)))
                    }
                    className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer ${
                      editingNode.color === c ? 'ring-2 ring-white' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {editingNode.color === c && <Check className="w-3 h-3 text-white" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setEditingNodeId(null)}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Node Modal */}
      {showAddModal && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 w-full max-w-md space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Add Canvas Node</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-md border border-slate-800">
              {[
                { id: 'note', label: 'Note' },
                { id: 'insight', label: 'Hypothesis' },
                { id: 'tab', label: 'Web URL' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNewNodeType(t.id as CanvasNode['type'])}
                  className={`flex-1 py-1 rounded font-medium cursor-pointer ${
                    newNodeType === t.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Optional URL (auto-fills metadata)</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newNodeUrl}
                  onChange={(e) => setNewNodeUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleFetchUrlForModal}
                  disabled={isFetchingUrl || !newNodeUrl.trim()}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 rounded-md border border-slate-700 cursor-pointer"
                >
                  {isFetchingUrl ? 'Fetching...' : 'Fetch'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Title</label>
              <input
                type="text"
                value={newNodeTitle}
                onChange={(e) => setNewNodeTitle(e.target.value)}
                placeholder="Node headline..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Details</label>
              <textarea
                rows={3}
                value={newNodeContent}
                onChange={(e) => setNewNodeContent(e.target.value)}
                placeholder="Notes, tradeoffs, or claims..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-md text-white focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateCustomNode}
                disabled={!newNodeTitle.trim()}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-md font-medium cursor-pointer"
              >
                Create Node
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
