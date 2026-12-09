import React, { useState, useMemo } from 'react';
import {
  Search,
  Moon,
  Sun,
  Download,
  ArrowUpDown,
  X,
  Flag,
  Activity,
  Trash2,
  CheckSquare,
  Square
} from 'lucide-react';
import { Tab } from '../../types';

interface TaskManagerViewProps {
  tabs: Tab[];
  onCloseTab: (tabId: string) => void;
  onHibernateTab: (tabId: string) => void;
  onWakeTab: (tabId: string) => void;
  onHibernateAllInactive: () => void;
  onNavigateUrl?: (url: string) => void;
}

interface TabProcessRow {
  tab: Tab;
  payloadBytes: number;
  historyCount: number;
  headingCount: number;
  isSleeping: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const TaskManagerView: React.FC<TaskManagerViewProps> = ({
  tabs,
  onCloseTab,
  onHibernateTab,
  onWakeTab,
  onHibernateAllInactive,
  onNavigateUrl,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'bytes' | 'history' | 'name'>('bytes');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedTabIds, setSelectedTabIds] = useState<string[]>([]);
  const [inspectedTabId, setInspectedTabId] = useState<string | null>(null);

  // Real requestAnimationFrame loop FPS & frame-jitter profiler
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState<{
    fps: number;
    avgFrameMs: number;
    p95FrameMs: number;
  } | null>(null);

  const tabRows: TabProcessRow[] = useMemo(() => {
    return tabs.map((tab) => {
      const payloadString = [
        tab.title || '',
        tab.url || '',
        tab.metaDescription || '',
        tab.extractedText || '',
        ...(tab.headings || []),
      ].join('\n');
      return {
        tab,
        payloadBytes: new Blob([payloadString]).size,
        historyCount: tab.historyStack?.length || 1,
        headingCount: tab.headings?.length || 0,
        isSleeping: !!tab.isSleeping,
      };
    });
  }, [tabs]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabRows
      .filter((row) => {
        if (!q) return true;
        return (
          (row.tab.title || '').toLowerCase().includes(q) ||
          (row.tab.url || '').toLowerCase().includes(q) ||
          row.tab.contentType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'bytes') cmp = a.payloadBytes - b.payloadBytes;
        else if (sortBy === 'history') cmp = a.historyCount - b.historyCount;
        else cmp = (a.tab.title || '').localeCompare(b.tab.title || '');
        return sortOrder === 'desc' ? -cmp : cmp;
      });
  }, [tabRows, searchQuery, sortBy, sortOrder]);

  const totalPayloadBytes = useMemo(
    () => tabRows.reduce((acc, r) => acc + r.payloadBytes, 0),
    [tabRows]
  );
  const sleepingCount = useMemo(() => tabRows.filter((r) => r.isSleeping).length, [tabRows]);

  const perfMem = (
    performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }
  ).memory;

  const resourceCount = useMemo(() => {
    try {
      return performance.getEntriesByType('resource').length;
    } catch {
      return 0;
    }
  }, [tabs.length]);

  const runFrameBenchmark = () => {
    if (isBenchmarking) return;
    setIsBenchmarking(true);
    const frameDeltas: number[] = [];
    let last = performance.now();
    let count = 0;
    const step = (now: number) => {
      frameDeltas.push(now - last);
      last = now;
      count += 1;
      if (count < 45) {
        requestAnimationFrame(step);
      } else {
        const sorted = [...frameDeltas].sort((a, b) => a - b);
        const avg = frameDeltas.reduce((s, v) => s + v, 0) / frameDeltas.length;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
        setBenchmarkResult({
          fps: Math.round(1000 / Math.max(1, avg)),
          avgFrameMs: Math.round(avg * 10) / 10,
          p95FrameMs: Math.round(p95 * 10) / 10,
        });
        setIsBenchmarking(false);
      }
    };
    requestAnimationFrame(step);
  };

  const handleBulkSleep = () => {
    selectedTabIds.forEach((id) => onHibernateTab(id));
    setSelectedTabIds([]);
  };

  const handleBulkWake = () => {
    selectedTabIds.forEach((id) => onWakeTab(id));
    setSelectedTabIds([]);
  };

  const handleBulkClose = () => {
    selectedTabIds.forEach((id) => onCloseTab(id));
    setSelectedTabIds([]);
  };

  const handleExportSnapshot = () => {
    const data = {
      capturedAt: new Date().toISOString(),
      jsHeapUsedBytes: perfMem?.usedJSHeapSize || null,
      jsHeapLimitBytes: perfMem?.jsHeapSizeLimit || null,
      resourceEntriesCount: resourceCount,
      benchmark: benchmarkResult,
      tabs: tabRows.map((r) => ({
        id: r.tab.id,
        title: r.tab.title,
        url: r.tab.url,
        contentType: r.tab.contentType,
        sleeping: r.isSleeping,
        payloadBytes: r.payloadBytes,
        historyEntries: r.historyCount,
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `browser-tasks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inspectedRow = tabRows.find((r) => r.tab.id === inspectedTabId) || null;

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(col);
      setSortOrder(col === 'name' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-y-auto font-sans">
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-5 shrink-0">
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Browser Task &amp; Memory Profiler</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tabs.length} open tabs · {sleepingCount} sleeping · {formatBytes(totalPayloadBytes)} cached state
                {perfMem ? ` · JS Heap ${formatBytes(perfMem.usedJSHeapSize)}` : ''}
                {benchmarkResult ? ` · ${benchmarkResult.fps} FPS (${benchmarkResult.avgFrameMs}ms avg)` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={runFrameBenchmark}
                disabled={isBenchmarking}
                className="px-3 py-1.5 rounded-md bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>{isBenchmarking ? 'Sampling 45 frames...' : 'Measure Frame Rate'}</span>
              </button>
              <button
                onClick={onHibernateAllInactive}
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Sleep Inactive</span>
              </button>
              <button
                onClick={handleExportSnapshot}
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              {onNavigateUrl && (
                <button
                  onClick={() => onNavigateUrl('aksh://flags')}
                  className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Flags</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Extracted Tab State</div>
              <div className="text-lg font-semibold font-mono mt-0.5">{formatBytes(totalPayloadBytes)}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">JS Heap Used</div>
              <div className="text-lg font-semibold font-mono mt-0.5">
                {perfMem ? formatBytes(perfMem.usedJSHeapSize) : `${resourceCount} resources`}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Sleeping Tabs</div>
              <div className="text-lg font-semibold font-mono mt-0.5">
                {sleepingCount} / {tabs.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Main-Thread Render</div>
              <div className="text-lg font-semibold font-mono mt-0.5">
                {benchmarkResult ? `${benchmarkResult.fps} FPS · p95 ${benchmarkResult.p95FrameMs}ms` : 'Not sampled'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Bulk Action Toolbar */}
      <div className="max-w-6xl mx-auto w-full px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter tabs by title, URL, or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-xs focus:outline-none focus:border-slate-900 dark:focus:border-indigo-500"
            />
          </div>

          {selectedTabIds.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">{selectedTabIds.length} selected:</span>
              <button onClick={handleBulkSleep} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 cursor-pointer">
                Sleep
              </button>
              <button onClick={handleBulkWake} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 cursor-pointer">
                Wake
              </button>
              <button onClick={handleBulkClose} className="px-2 py-1 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 cursor-pointer">
                Close
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'bytes', label: 'Payload Size' },
            { id: 'history', label: 'History Depth' },
            { id: 'name', label: 'Title' },
          ].map((col) => (
            <button
              key={col.id}
              onClick={() => toggleSort(col.id as typeof sortBy)}
              className={`px-2.5 py-1 rounded-md border flex items-center gap-1 cursor-pointer ${
                sortBy === col.id
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white border-slate-900 dark:border-indigo-600'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{col.label}</span>
              <ArrowUpDown className="w-3 h-3" />
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="max-w-6xl mx-auto w-full px-6 pb-8 space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-medium">
                <tr>
                  <th className="py-2.5 px-3 w-8">
                    <button
                      onClick={() =>
                        setSelectedTabIds(
                          selectedTabIds.length === filteredRows.length
                            ? []
                            : filteredRows.map((r) => r.tab.id)
                        )
                      }
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {selectedTabIds.length === filteredRows.length && filteredRows.length > 0 ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Tab</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3 text-right">History</th>
                  <th className="py-2.5 px-3 text-right">Cached Payload</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.map(({ tab, payloadBytes, historyCount, isSleeping }) => {
                  const isChecked = selectedTabIds.includes(tab.id);
                  return (
                    <tr
                      key={tab.id}
                      onClick={() => setInspectedTabId(inspectedTabId === tab.id ? null : tab.id)}
                      className={`cursor-pointer ${
                        inspectedTabId === tab.id
                          ? 'bg-slate-100 dark:bg-slate-800/70'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedTabIds((prev) =>
                              prev.includes(tab.id) ? prev.filter((i) => i !== tab.id) : [...prev, tab.id]
                            )
                          }
                          className="accent-indigo-600 w-3.5 h-3.5 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 max-w-sm">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{tab.title || tab.url}</div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">{tab.url}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{tab.contentType}</td>
                      <td className="py-2.5 px-3">
                        <span className={isSleeping ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          {isSleeping ? 'Sleeping' : 'Active'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">{historyCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatBytes(payloadBytes)}</td>
                      <td className="py-2.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          {isSleeping ? (
                            <button
                              onClick={() => onWakeTab(tab.id)}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Sun className="w-3 h-3" />
                              <span>Wake</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => onHibernateTab(tab.id)}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Moon className="w-3 h-3" />
                              <span>Sleep</span>
                            </button>
                          )}
                          <button
                            onClick={() => onCloseTab(tab.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Close tab"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {inspectedRow && (
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-white">
                Tab State Detail: {inspectedRow.tab.title}
              </span>
              <button onClick={() => setInspectedTabId(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-500 font-mono break-all">{inspectedRow.tab.url}</p>
            <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
              <span>Payload: {formatBytes(inspectedRow.payloadBytes)}</span>
              <span>Headings cached: {inspectedRow.headingCount}</span>
              <span>History stack depth: {inspectedRow.historyCount}</span>
              <span>Pinned: {inspectedRow.tab.pinned ? 'Yes' : 'No'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
