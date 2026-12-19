import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Columns,
  X,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
  Globe,
  FileText,
  StickyNote,
  Copy,
  Check,
  Scale,
  ArrowRight,
  ArrowLeftRight,
  Compass,
  BrainCircuit,
  Wrench,
  Palette,
  Workflow,
  Code2,
  Webhook,
  Network
} from 'lucide-react';
import { Tab, PageContentType } from '../../types';
import { synthesizeCrossTabs } from '../../services/api';

interface SplitScreenContainerProps {
  leftTab: Tab | null;
  rightTab: Tab | null;
  allTabs: Tab[];
  ratio: number; // 50, 70, 30
  onRatioChange: (ratio: number) => void;
  onSelectRightTab: (tabId: string) => void;
  onCloseSplitScreen: () => void;
  renderTabContent: (tab: Tab | null) => React.ReactNode;
  onSaveAsNote?: (title: string, content: string, sourceUrl?: string) => void;
  onSwapPanes?: () => void;
  onOpenCompanion?: (view: string) => void;
}

export const SplitScreenContainer: React.FC<SplitScreenContainerProps> = ({
  leftTab,
  rightTab,
  allTabs,
  ratio,
  onRatioChange,
  onSelectRightTab,
  onCloseSplitScreen,
  renderTabContent,
  onSaveAsNote,
  onSwapPanes,
  onOpenCompanion,
}) => {
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesisResult, setSynthesisResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [mobileActivePane, setMobileActivePane] = useState<'left' | 'right'>('left');
  const [isDragging, setIsDragging] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(20, Math.min(80, Math.round(rawPct)));
      onRatioChange(clamped);
    },
    [onRatioChange]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  const handleCrossTabSynthesis = async () => {
    if (!leftTab || !rightTab) return;
    setIsSynthesizing(true);
    setSynthesisResult(null);

    try {
      const res = await synthesizeCrossTabs([
        {
          id: leftTab.id,
          title: leftTab.title,
          url: leftTab.url,
          extractedText: leftTab.extractedText || leftTab.pdfData?.text || leftTab.metaDescription,
        },
        {
          id: rightTab.id,
          title: rightTab.title,
          url: rightTab.url,
          extractedText: rightTab.extractedText || rightTab.pdfData?.text || rightTab.metaDescription,
        },
      ]);
      setSynthesisResult(res.synthesis);
    } catch (err: any) {
      setSynthesisResult(`### ❌ Synthesis Error\nCould not perform comparative synthesis: ${err.message || 'Server error'}`);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCopy = () => {
    if (!synthesisResult) return;
    navigator.clipboard.writeText(synthesisResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[var(--aksh-bg)] relative">
      {/* Mobile Header Switcher (Visible only on screens < md) */}
      <div className="md:hidden h-10 px-3 bg-[var(--aksh-chrome)] border-b border-[var(--aksh-border)] flex items-center justify-between text-xs shrink-0 shadow-2xs z-20">
        <div className="flex items-center gap-1 bg-[var(--aksh-surface)] p-0.5 rounded-xl border border-[var(--aksh-border)]">
          <button
            onClick={() => setMobileActivePane('left')}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
              mobileActivePane === 'left'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)]'
            }`}
          >
            Pane 1: {leftTab?.title?.slice(0, 10) || 'Left'}
          </button>
          <button
            onClick={() => setMobileActivePane('right')}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
              mobileActivePane === 'right'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pane 2: {rightTab?.title?.slice(0, 10) || 'Right'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCrossTabSynthesis}
            disabled={isSynthesizing || !leftTab || !rightTab}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            title="Compare and synthesize both tabs side-by-side using Gemini"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-[11px]">{isSynthesizing ? '...' : 'AI Compare'}</span>
          </button>

          <button
            onClick={onCloseSplitScreen}
            className="p-1 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
            title="Exit Split-Screen Mode"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Active Pane Content (< md) */}
      <div className="flex-1 md:hidden flex flex-col overflow-hidden">
        {renderTabContent(mobileActivePane === 'left' ? leftTab : rightTab)}
      </div>

      {/* Desktop Side-by-Side Dual Pane Container (Hidden on < md, flex on md+) */}
      <div ref={splitContainerRef} className="hidden md:flex flex-1 h-full overflow-hidden">
        {/* Left Viewport Pane */}
        <div
          style={{ width: `${ratio}%` }}
          className={`h-full border-r border-[var(--aksh-border)] flex flex-col overflow-hidden relative ${isDragging ? 'pointer-events-none' : ''}`}
        >
          <div className="h-8 px-3.5 bg-[var(--aksh-chrome)] border-b border-[var(--aksh-border)] flex items-center justify-between text-xs text-[var(--aksh-muted)] shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
              <span className="font-bold text-[var(--aksh-text)] truncate">{leftTab?.title || 'Primary Pane'}</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--aksh-muted)]">Left · {ratio}%</span>
          </div>
          <div className="flex-1 overflow-hidden">{renderTabContent(leftTab)}</div>
        </div>

        {/* Interactive Draggable Center Resizer */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-valuenow={ratio}
          aria-valuemin={20}
          aria-valuemax={80}
          onPointerDown={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDoubleClick={() => onRatioChange(50)}
          title="Drag to resize panes (Double-click to reset 50/50)"
          className={`w-2 transition-colors flex flex-col items-center justify-center cursor-col-resize z-20 group shrink-0 border-x border-[var(--aksh-border)] ${
            isDragging ? 'bg-blue-600' : 'bg-[var(--aksh-chrome)] hover:bg-blue-500/80'
          }`}
        >
          <div className={`w-0.5 h-10 rounded-full transition-colors ${isDragging ? 'bg-white' : 'bg-[var(--aksh-muted)]/50 group-hover:bg-white'}`} />
        </div>

        {/* Right Viewport Pane */}
        <div
          style={{ width: `${100 - ratio}%` }}
          className={`h-full flex flex-col overflow-hidden relative ${isDragging ? 'pointer-events-none' : ''}`}
        >
          {/* Right Pane Control Header */}
          <div className="h-8 px-3 bg-[var(--aksh-chrome)] border-b border-[var(--aksh-border)] flex items-center justify-between gap-2 text-xs text-[var(--aksh-muted)] shrink-0">
            <div className="flex items-center gap-2 truncate min-w-0">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
              <select
                value={rightTab?.id || ''}
                onChange={(e) => onSelectRightTab(e.target.value)}
                className="bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-lg px-2 py-0.5 text-xs text-[var(--aksh-text)] focus:outline-none focus:border-blue-500 cursor-pointer truncate max-w-[160px] font-medium"
              >
                {allTabs
                  .filter((t) => t.id !== leftTab?.id)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.contentType.toUpperCase()})
                    </option>
                  ))}
              </select>

              {/* Quick Companion Shortcuts */}
              {onOpenCompanion && (
                <div className="hidden lg:flex items-center gap-1 pl-2 border-l border-[var(--aksh-border)] text-[11px]">
                  {[
                    { id: 'canvas', label: 'Canvas', icon: Palette, title: 'Open Spatial Knowledge Canvas' },
                    { id: 'matrix', label: 'Matrix', icon: Scale, title: 'Open Multi-Model Matrix' },
                    { id: 'workflows', label: 'Pipeline', icon: Workflow, title: 'Open Workflow Automation Studio' },
                    { id: 'sandbox', label: 'Sandbox', icon: Code2, title: 'Open Code Sandbox' },
                    { id: 'apibuilder', label: 'API', icon: Webhook, title: 'Open API Builder' },
                    { id: 'notes', label: 'Notes', icon: StickyNote, title: 'Open AI Notes' },
                    { id: 'mindmap', label: 'Map', icon: Network, title: 'Open Concept Mindmap' },
                    { id: 'research', label: 'Research', icon: Zap, title: 'Open Deep Research' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => onOpenCompanion(item.id)}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] font-medium cursor-pointer transition-colors"
                        title={item.title}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span className="hidden 2xl:inline">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Swap Panes Button */}
              {onSwapPanes && (
                <button
                  onClick={onSwapPanes}
                  className="p-1 rounded-lg hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
                  title="Swap Left and Right Panes"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
              )}

              {/* AI Cross-Tab Comparative Synthesis Trigger */}
              <button
                onClick={handleCrossTabSynthesis}
                disabled={isSynthesizing || !leftTab || !rightTab}
                className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-500 border border-indigo-500/25 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                title="Compare and synthesize both tabs side-by-side using Gemini"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isSynthesizing ? 'Synthesizing...' : 'Compare'}</span>
              </button>

              {/* Quick Ratio Toggles */}
              <div className="flex items-center gap-0.5 bg-[var(--aksh-surface)] p-0.5 rounded-lg border border-[var(--aksh-border)]">
                {[30, 50, 70].map((val) => (
                  <button
                    key={val}
                    onClick={() => onRatioChange(val)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                      ratio === val
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-[var(--aksh-muted)] hover:text-[var(--aksh-text)]'
                    }`}
                    title={`${val}% Left / ${100 - val}% Right`}
                  >
                    {val}/{100 - val}
                  </button>
                ))}
              </div>

              {/* Close Split Screen */}
              <button
                onClick={onCloseSplitScreen}
                className="p-1 rounded-lg hover:bg-rose-500/15 text-[var(--aksh-muted)] hover:text-rose-500 transition-colors cursor-pointer"
                title="Exit Split-Screen Mode"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Pane Viewport */}
          <div className="flex-1 overflow-hidden">{renderTabContent(rightTab)}</div>
        </div>
      </div>

      {/* Floating AI Cross-Tab Comparative Synthesis Modal Overlay */}
      {synthesisResult && (
        <div className="absolute inset-x-8 bottom-6 top-16 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-2xl shadow-2xl z-30 flex flex-col overflow-hidden backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
          <div className="p-4 bg-[var(--aksh-chrome)] border-b border-[var(--aksh-border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-500 font-bold">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--aksh-text)]">AI Cross-Tab Comparative Synthesis</h3>
                <p className="text-xs text-[var(--aksh-muted)]">Dual-source intelligence comparison</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--aksh-surface)] border border-[var(--aksh-border)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {onSaveAsNote && (
                <button
                  onClick={() => {
                    onSaveAsNote(
                      `Dual Synthesis: ${leftTab?.title} vs ${rightTab?.title}`,
                      synthesisResult,
                      leftTab?.url
                    );
                    setSynthesisResult(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-500/25 hover:bg-blue-500/25 text-blue-500 text-xs font-semibold cursor-pointer"
                >
                  <StickyNote className="w-3.5 h-3.5" />
                  <span>Save to Notes</span>
                </button>
              )}

              <button
                onClick={() => setSynthesisResult(null)}
                className="p-1.5 rounded-xl hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 text-sm text-[var(--aksh-text)] space-y-4 select-text leading-relaxed whitespace-pre-wrap">
            {synthesisResult}
          </div>
        </div>
      )}
    </div>
  );
};

