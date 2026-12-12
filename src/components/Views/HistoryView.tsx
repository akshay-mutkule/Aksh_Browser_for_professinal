import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  Trash2,
  Globe,
  ExternalLink,
  Clock,
  Download,
  Copy,
  Check,
  Bookmark,
  Columns,
  Sparkles,
  GitBranch,
  Layers,
  ArrowRight,
  ListFilter,
  Play,
  AlertTriangle,
  X,
} from 'lucide-react';
import { HistoryItem } from '../../types';
import { sendAIChat } from '../../services/api';

interface HistoryViewProps {
  history: HistoryItem[];
  onNavigate: (url: string) => void;
  onClearHistory: () => void;
  onDeleteItem: (id: string) => void;
  onOpenInNewTab?: (url: string, title?: string) => void;
  onOpenInSplit?: (url: string, title?: string) => void;
  onBookmarkItem?: (title: string, url: string) => void;
  onSaveAsNote?: (title: string, content: string, sourceUrl?: string) => void;
  onOpenSessionTabs?: (urls: string[]) => void;
}

interface ResearchJourneyCluster {
  id: string;
  topicTitle: string;
  category: string;
  timestamp: string;
  domains: string[];
  pages: HistoryItem[];
  localSummary: string;
}

function getDomainLabel(rawUrl: string): string {
  if (rawUrl.startsWith('aksh://')) {
    return 'aksh://' + rawUrl.slice(7).split('/')[0].split('?')[0];
  }
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onNavigate,
  onClearHistory,
  onDeleteItem,
  onOpenInNewTab,
  onOpenInSplit,
  onBookmarkItem,
  onSaveAsNote,
  onOpenSessionTabs,
}) => {
  const [viewMode, setViewMode] = useState<'timeline' | 'list'>('timeline');
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'earlier'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bookmarkedId, setBookmarkedId] = useState<string | null>(null);
  const [synthesizingJourneyId, setSynthesizingJourneyId] = useState<string | null>(null);
  const [synthesizedOutputs, setSynthesizedOutputs] = useState<Record<string, string>>({});
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [restoredJourneyId, setRestoredJourneyId] = useState<string | null>(null);

  // Dynamically cluster actual browsing history by domain/intent
  const journeys = useMemo<ResearchJourneyCluster[]>(() => {
    if (history.length === 0) return [];

    const buckets: Record<
      string,
      { label: string; category: string; items: HistoryItem[] }
    > = {};

    for (const item of history) {
      const urlLower = item.url.toLowerCase();
      const domain = getDomainLabel(item.url);

      let key: string;
      let label: string;
      let category: string;

      if (urlLower.startsWith('aksh://')) {
        key = 'workspace';
        label = 'Browser Workspaces & Utilities';
        category = 'Workspace';
      } else if (urlLower.includes('google.com/search') || urlLower.includes('duckduckgo.com')) {
        key = 'search';
        label = 'Search & Discovery Queries';
        category = 'Search';
      } else {
        key = `domain:${domain}`;
        label = domain;
        category = 'Web Session';
      }

      if (!buckets[key]) {
        buckets[key] = { label, category, items: [] };
      }
      buckets[key].items.push(item);
    }

    // Merge singleton domain buckets into a clean "Web Exploration" group so cards feel cohesive
    const singletonDomains: HistoryItem[] = [];
    const finalClusters: ResearchJourneyCluster[] = [];

    for (const [key, group] of Object.entries(buckets)) {
      if (key.startsWith('domain:') && group.items.length < 2) {
        singletonDomains.push(...group.items);
        continue;
      }

      const uniqueDomains = Array.from(new Set(group.items.map((p) => getDomainLabel(p.url))));
      const sampleTitles = group.items.slice(0, 3).map((p) => p.title).join(' · ');
      finalClusters.push({
        id: `cluster-${key}`,
        topicTitle: group.label,
        category: group.category,
        timestamp: group.items[0]?.visitedAt || 'Recent',
        domains: uniqueDomains,
        pages: group.items,
        localSummary: `${group.items.length} visited page${group.items.length === 1 ? '' : 's'} across ${uniqueDomains.join(', ')}: ${sampleTitles}`,
      });
    }

    if (singletonDomains.length > 0) {
      const uniqueDomains = Array.from(new Set(singletonDomains.map((p) => getDomainLabel(p.url))));
      finalClusters.push({
        id: 'cluster-web-general',
        topicTitle: 'General Web Exploration',
        category: 'Web Session',
        timestamp: singletonDomains[0]?.visitedAt || 'Recent',
        domains: uniqueDomains,
        pages: singletonDomains,
        localSummary: `${singletonDomains.length} visited site${singletonDomains.length === 1 ? '' : 's'}: ${uniqueDomains.join(', ')}`,
      });
    }

    return finalClusters;
  }, [history]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (timeFilter === 'today') {
        return item.visitedAt.toLowerCase().includes('today') || item.visitedAt.includes(':') || item.visitedAt.toLowerCase().includes('just now');
      }
      if (timeFilter === 'earlier') {
        return !item.visitedAt.toLowerCase().includes('today') && !item.visitedAt.includes(':') && !item.visitedAt.toLowerCase().includes('just now');
      }
      return true;
    });
  }, [history, searchTerm, timeFilter]);

  const handleCopy = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleBookmark = (id: string, title: string, url: string) => {
    onBookmarkItem?.(title, url);
    setBookmarkedId(id);
    setTimeout(() => setBookmarkedId(null), 2000);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aksh-browsing-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreJourney = (journey: ResearchJourneyCluster) => {
    if (onOpenSessionTabs) {
      onOpenSessionTabs(journey.pages.map((p) => p.url));
    } else if (onOpenInNewTab) {
      journey.pages.forEach((p) => onOpenInNewTab(p.url, p.title));
    } else {
      onNavigate(journey.pages[0]?.url || 'aksh://newtab');
    }
    setRestoredJourneyId(journey.id);
    setTimeout(() => setRestoredJourneyId(null), 2500);
  };

  const handleSynthesizeJourney = async (journey: ResearchJourneyCluster) => {
    setSynthesizingJourneyId(journey.id);
    setSynthesisError(null);
    try {
      const prompt = `Summarize this browsing session concisely:
Cluster: "${journey.topicTitle}" (${journey.category})
Visited Pages:
${journey.pages.map((p) => `- ${p.title} (${p.url})`).join('\n')}

Produce a brief structured takeaway with key themes and suggested next steps.`;

      const res = await sendAIChat(prompt, [], undefined, 'general', 'gemini-3.7-flash');
      const noteContent = res.reply || journey.localSummary;
      setSynthesizedOutputs((prev) => ({ ...prev, [journey.id]: noteContent }));

      if (onSaveAsNote) {
        onSaveAsNote(`Session Summary: ${journey.topicTitle}`, noteContent, journey.pages[0]?.url);
      }
    } catch (err: any) {
      setSynthesisError(err?.message || 'Unable to synthesize session. Check connection.');
    } finally {
      setSynthesizingJourneyId(null);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 text-slate-900 p-6 md:p-10 select-text">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Browsing History & Sessions</h1>
              <p className="text-xs text-slate-500">
                {history.length} recorded visit{history.length === 1 ? '' : 's'} &middot; Grouped by site and search activity
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Segmented Control */}
            <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl text-xs">
              <button
                onClick={() => setViewMode('timeline')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  viewMode === 'timeline'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Sessions</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>Chronological</span>
              </button>
            </div>

            <button
              onClick={handleExportJSON}
              disabled={history.length === 0}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
              title="Export history as JSON file"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              onClick={onClearHistory}
              disabled={history.length === 0}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {synthesisError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{synthesisError}</span>
            </div>
            <button onClick={() => setSynthesisError(null)} className="text-rose-500 hover:text-rose-800 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 1. DYNAMIC SESSION CLUSTERS VIEW */}
        {viewMode === 'timeline' && (
          <div className="space-y-5">
            {journeys.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {journeys.length} Active Session Group{journeys.length === 1 ? '' : 's'}
                  </span>
                  <span className="font-mono">{history.length} total entries</span>
                </div>

                <div className="space-y-5">
                  {journeys.map((journey) => (
                    <div
                      key={journey.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
                    >
                      {/* Top Bar of Journey Card */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-indigo-700">{journey.category}</span>
                            <span>&middot;</span>
                            <span>{journey.pages.length} page{journey.pages.length === 1 ? '' : 's'}</span>
                            <span>&middot;</span>
                            <span className="font-mono">{journey.timestamp}</span>
                          </div>
                          <h2 className="text-base font-bold text-slate-900 mt-0.5">
                            {journey.topicTitle}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => handleRestoreJourney(journey)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-all cursor-pointer"
                            title="Reopen all tabs from this session"
                          >
                            {restoredJourneyId === journey.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current" />
                            )}
                            <span>{restoredJourneyId === journey.id ? 'Reopened' : 'Reopen All'}</span>
                          </button>

                          <button
                            onClick={() => handleSynthesizeJourney(journey)}
                            disabled={synthesizingJourneyId === journey.id}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                            title="Synthesize all pages in this session into an AI Note"
                          >
                            <Sparkles className={`w-3.5 h-3.5 ${synthesizingJourneyId === journey.id ? 'animate-spin' : ''}`} />
                            <span>{synthesizingJourneyId === journey.id ? 'Synthesizing...' : 'Save AI Summary'}</span>
                          </button>

                          <button
                            onClick={() => onNavigate('aksh://canvas')}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                            title="Open Spatial Knowledge Canvas"
                          >
                            <Layers className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Canvas</span>
                          </button>
                        </div>
                      </div>

                      {/* Summary / AI Synthesis Output */}
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed">
                        <div className="font-semibold text-slate-900 mb-1">
                          {synthesizedOutputs[journey.id] ? 'AI Session Synthesis (Saved to Notes)' : 'Session Overview'}
                        </div>
                        <p className="whitespace-pre-wrap">
                          {synthesizedOutputs[journey.id] || journey.localSummary}
                        </p>
                      </div>

                      {/* Chronological Pages */}
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Visited Pages
                        </div>
                        <div className="relative pl-6 space-y-2.5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-indigo-200">
                          {journey.pages.map((page) => (
                            <div
                              key={page.id}
                              className="relative flex items-center justify-between p-2.5 rounded-xl bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 transition-colors cursor-pointer group"
                              onClick={() => onNavigate(page.url)}
                            >
                              <div className="absolute -left-6 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-indigo-600" />

                              <div className="min-w-0 flex-1 pr-3">
                                <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate transition-colors">
                                  {page.title}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono truncate">{page.url}</div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-400 font-mono">
                                <span>{page.visitedAt}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-2">
                <History className="w-9 h-9 mx-auto text-slate-300" />
                <p className="text-sm font-semibold text-slate-700">No browsing sessions recorded yet</p>
                <p className="text-xs text-slate-400">
                  Visit webpages or workspace tools and your clustered history will appear here automatically.
                </p>
              </div>
            )}
          </div>
        )}

        {/* 2. CLASSIC CHRONOLOGICAL LIST VIEW */}
        {viewMode === 'list' && (
          <div className="space-y-4">
            {/* Search & Filter Bar */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search through history entries..."
                  className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Segmented Time Filter Tabs */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl text-xs">
                  <button
                    onClick={() => setTimeFilter('all')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      timeFilter === 'all'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({history.length})
                  </button>
                  <button
                    onClick={() => setTimeFilter('today')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      timeFilter === 'today'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setTimeFilter('earlier')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      timeFilter === 'earlier'
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Earlier
                  </button>
                </div>

                <span className="text-[11px] text-slate-500 font-mono">
                  {filteredHistory.length} result{filteredHistory.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* History Table List */}
            <div className="space-y-2">
              {filteredHistory.length > 0 ? (
                filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-2xl bg-white hover:bg-slate-50/80 border border-slate-200 hover:border-slate-300 transition-all shadow-xs gap-3"
                  >
                    <div
                      onClick={() => onNavigate(item.url)}
                      className="flex items-center gap-3.5 flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                        <Globe className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 truncate transition-colors">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono truncate">{item.url}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 text-xs text-slate-500 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div className="flex items-center gap-1">
                        {onOpenInNewTab && (
                          <button
                            onClick={() => onOpenInNewTab(item.url, item.title)}
                            className="px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-blue-600 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Open in new tab"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>New Tab</span>
                          </button>
                        )}

                        {onOpenInSplit && (
                          <button
                            onClick={() => onOpenInSplit(item.url, item.title)}
                            className="px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-indigo-600 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Open in split view"
                          >
                            <Columns className="w-3 h-3" />
                            <span>Split</span>
                          </button>
                        )}

                        {onBookmarkItem && (
                          <button
                            onClick={() => handleBookmark(item.id, item.title, item.url)}
                            className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600 transition-colors cursor-pointer"
                            title="Bookmark this page"
                          >
                            {bookmarkedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}

                        <button
                          onClick={() => handleCopy(item.id, item.url)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                          title="Copy URL"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1 font-mono text-[11px] text-slate-400 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>{item.visitedAt}</span>
                      </div>

                      <button
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Remove from history"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-16 text-center text-slate-400 space-y-2 bg-white rounded-2xl border border-slate-200">
                  <History className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">No history entries found</p>
                  <p className="text-xs text-slate-500">Pages you visit will automatically appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
