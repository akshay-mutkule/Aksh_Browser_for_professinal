import React, { useState } from 'react';
import {
  Plus,
  X,
  Volume2,
  VolumeX,
  Loader2,
  Pin,
  Globe,
  FileText,
  Sparkles,
  Scale,
  History,
  Bookmark as BookmarkIcon,
  Download,
  Settings,
  StickyNote,
  Layers,
  Bot,
  BookOpen,
  Search,
  ChevronLeft,
  ChevronRight,
  Shield,
  Zap,
  FolderOpen,
  Flag,
  Cpu,
  Moon,
  Code2,
  ShieldCheck,
  Brain,
  GitCompare,
  Workflow,
  Terminal,
  Webhook,
  Wrench,
  Radio
} from 'lucide-react';
import { Tab } from '../../types';
import { TabContextMenu } from './TabContextMenu';

interface VerticalTabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onPinTab: (id: string) => void;
  onAutoClusterTabs?: () => void;
  isClustering?: boolean;
  onToggleCollapse?: () => void;
  isCollapsed?: boolean;
  onDuplicateTab?: (id: string) => void;
  onReloadTab?: (id: string) => void;
  onMuteTab?: (id: string) => void;
  onSplitTab?: (id: string, position: 'left' | 'right') => void;
  onAssignTabGroup?: (id: string, groupName: string, groupColor: string) => void;
  onRemoveTabGroup?: (id: string) => void;
  onBookmarkTab?: (id: string) => void;
  onCloseOtherTabs?: (id: string) => void;
  onCloseTabsToRight?: (id: string) => void;
}

export const VerticalTabBar: React.FC<VerticalTabBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onPinTab,
  onAutoClusterTabs,
  isClustering = false,
  onToggleCollapse,
  isCollapsed = false,
  onDuplicateTab,
  onReloadTab,
  onMuteTab,
  onSplitTab,
  onAssignTabGroup,
  onRemoveTabGroup,
  onBookmarkTab,
  onCloseOtherTabs,
  onCloseTabsToRight,
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [activeWorkspace, setActiveWorkspace] = useState<'all' | 'research' | 'work'>('all');
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: Tab;
  } | null>(null);

  const getTabIcon = (tab: Tab) => {
    if (tab.contentType === 'pdf') return <FileText className="w-4 h-4 text-rose-500 shrink-0" />;
    if (tab.contentType === 'research') return <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'comparison') return <Scale className="w-4 h-4 text-pink-500 shrink-0" />;
    if (tab.contentType === 'history') return <History className="w-4 h-4 text-blue-500 shrink-0" />;
    if (tab.contentType === 'bookmarks') return <BookmarkIcon className="w-4 h-4 text-amber-500 shrink-0" />;
    if (tab.contentType === 'downloads') return <Download className="w-4 h-4 text-emerald-500 shrink-0" />;
    if (tab.contentType === 'settings') return <Settings className="w-4 h-4 text-slate-500 shrink-0" />;
    if (tab.contentType === 'notes') return <StickyNote className="w-4 h-4 text-amber-500 shrink-0" />;
    if (tab.contentType === 'devtools') return <Bot className="w-4 h-4 text-purple-500 shrink-0" />;
    if (tab.contentType === 'readme') return <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />;
    if (tab.contentType === 'flags') return <Flag className="w-4 h-4 text-purple-500 shrink-0" />;
    if (tab.contentType === 'tasks') return <Cpu className="w-4 h-4 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'scripts') return <Code2 className="w-4 h-4 text-purple-400 shrink-0" />;
    if (tab.contentType === 'security') return <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (tab.contentType === 'agent') return <Bot className="w-4 h-4 text-indigo-400 shrink-0" />;
    if (tab.contentType === 'memory') return <Brain className="w-4 h-4 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'diff') return <GitCompare className="w-4 h-4 text-cyan-500 shrink-0" />;
    if (tab.contentType === 'sandbox') return <Code2 className="w-4 h-4 text-cyan-500 shrink-0" />;
    if (tab.contentType === 'apibuilder') return <Webhook className="w-4 h-4 text-purple-500 shrink-0" />;
    if (tab.contentType === 'workflows') return <Workflow className="w-4 h-4 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'terminal') return <Terminal className="w-4 h-4 text-slate-800 shrink-0" />;
    if (tab.contentType === 'tools') return <Wrench className="w-4 h-4 text-cyan-400 shrink-0" />;
    if (tab.contentType === 'network') return <Radio className="w-4 h-4 text-blue-400 shrink-0" />;
    if (tab.favicon) {
      return (
        <img
          src={tab.favicon}
          alt=""
          className="w-4 h-4 rounded-xs shrink-0 object-contain"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }
    return <Globe className="w-4 h-4 text-slate-400 shrink-0" />;
  };

  const pinnedTabs = tabs.filter((t) => t.pinned);
  const unpinnedTabs = tabs.filter((t) => !t.pinned);

  const filteredTabs = unpinnedTabs.filter((t) => {
    if (searchFilter) {
      return (
        t.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        t.url.toLowerCase().includes(searchFilter.toLowerCase())
      );
    }
    if (activeWorkspace === 'research') {
      return (
        t.contentType === 'research' ||
        t.contentType === 'pdf' ||
        t.contentType === 'mindmap' ||
        t.contentType === 'notes' ||
        (t.groupName && t.groupName.toLowerCase().includes('research'))
      );
    }
    if (activeWorkspace === 'work') {
      return (
        t.contentType === 'devtools' ||
        t.contentType === 'comparison' ||
        (t.groupName && t.groupName.toLowerCase().includes('work'))
      );
    }
    return true;
  });

  if (isCollapsed) {
    return (
      <aside className="w-14 bg-[var(--aksh-chrome)] border-r border-[var(--aksh-border)] flex flex-col items-center py-2.5 z-20 shrink-0 select-none transition-colors">
        {/* Expand button */}
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-xl text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer mb-2"
          title="Expand Vertical Tabs Sidebar"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* New Tab Button */}
        <button
          onClick={onNewTab}
          className="p-2 rounded-xl aksh-prism-btn shadow-sm transition-all cursor-pointer mb-3"
          title="New Tab (Ctrl+T)"
        >
          <Plus className="w-4 h-4" />
        </button>

        <div className="w-8 h-px bg-[var(--aksh-border)] mb-2" />

        {/* Pinned & Active tab icons */}
        <div className="flex-1 w-full overflow-y-auto scrollbar-none flex flex-col items-center gap-1.5 px-1.5">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[var(--aksh-surface)] shadow-xs border border-[var(--aksh-border)] ring-2 ring-blue-500/25'
                    : 'hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)]'
                }`}
                title={tab.title}
              >
                {getTabIcon(tab)}
                {tab.pinned && (
                  <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-blue-500" />
                )}
              </button>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-64 bg-[var(--aksh-chrome)] text-[var(--aksh-text)] border-r border-[var(--aksh-border)] flex flex-col z-20 shrink-0 select-none transition-colors">
      {/* Top Header: Collapse button, Workspace title, and New Tab */}
      <div className="p-3 border-b border-[var(--aksh-border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-[10px] font-black shadow-xs">
            A
          </div>
          <span className="font-display text-xs font-bold aksh-prism-text tracking-tight">Vertical Tabs</span>
          <span className="text-[10px] font-mono text-[var(--aksh-muted)]">{tabs.length}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onNewTab}
            className="p-1 rounded-lg hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
            title="Open New Tab (Ctrl+T)"
          >
            <Plus className="w-4 h-4" />
          </button>
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-1 rounded-lg hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Pinned Tabs Shelf (if any) */}
      {pinnedTabs.length > 0 && (
        <div className="px-3 pt-2.5 pb-2 border-b border-[var(--aksh-border)]">
          <div className="text-[10px] font-bold text-[var(--aksh-muted)] uppercase tracking-wider mb-1.5">
            Pinned Apps
          </div>
          <div className="grid grid-cols-4 gap-1">
            {pinnedTabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--aksh-surface)] border border-[var(--aksh-border)] shadow-2xs ring-1 ring-blue-500/30'
                      : 'hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)]'
                  }`}
                  title={tab.title}
                >
                  {getTabIcon(tab)}
                  <span className="text-[9px] truncate w-full text-center mt-0.5 font-medium text-[var(--aksh-text)]">
                    {tab.title.slice(0, 7)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Workspaces & Filter */}
      <div className="px-3 py-2 space-y-2 border-b border-[var(--aksh-border)]">
        {/* Segmented Workspace Filter */}
        <div className="flex items-center gap-1 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] p-0.5 rounded-lg text-[11px] font-semibold text-[var(--aksh-muted)]">
          <button
            onClick={() => setActiveWorkspace('all')}
            className={`flex-1 py-1 rounded-md transition-all text-center cursor-pointer ${
              activeWorkspace === 'all' ? 'bg-blue-600 text-white shadow-2xs' : 'hover:text-[var(--aksh-text)]'
            }`}
          >
            All ({tabs.length})
          </button>
          <button
            onClick={() => setActiveWorkspace('research')}
            className={`flex-1 py-1 rounded-md transition-all text-center cursor-pointer ${
              activeWorkspace === 'research' ? 'bg-blue-600 text-white shadow-2xs' : 'hover:text-[var(--aksh-text)]'
            }`}
          >
            Research
          </button>
          <button
            onClick={() => setActiveWorkspace('work')}
            className={`flex-1 py-1 rounded-md transition-all text-center cursor-pointer ${
              activeWorkspace === 'work' ? 'bg-blue-600 text-white shadow-2xs' : 'hover:text-[var(--aksh-text)]'
            }`}
          >
            Work
          </button>
        </div>

        {/* Tab Search Filter */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--aksh-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filteredTabs.length > 0) {
                onSelectTab(filteredTabs[0].id);
              } else if (e.key === 'Escape') {
                setSearchFilter('');
              }
            }}
            placeholder="Filter open tabs... (Enter)"
            className="w-full bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-lg pl-8 pr-7 py-1 text-xs text-[var(--aksh-text)] placeholder-[var(--aksh-muted)] focus:outline-none focus:border-blue-500"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] cursor-pointer"
              title="Clear filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Tab List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredTabs.length === 0 ? (
          <div className="py-8 text-center text-[11px] text-[var(--aksh-muted)]">
            No matching tabs
          </div>
        ) : (
          filteredTabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setContextMenu({ x: e.clientX, y: e.clientY, tab });
                }}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all border ${
                  isActive
                    ? 'bg-[var(--aksh-surface)] text-[var(--aksh-text)] border-[var(--aksh-border)] shadow-xs'
                    : 'text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] border-transparent'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {tab.isLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0" />
                  ) : (
                    getTabIcon(tab)
                  )}
                  <div className="truncate min-w-0">
                    <div className={`truncate font-semibold text-[var(--aksh-text)] text-[11px] leading-tight ${tab.isSleeping ? 'opacity-60 italic' : ''}`}>
                      {tab.title || 'New Tab'}
                    </div>
                    {tab.isSleeping ? (
                      <div className="text-[9px] text-indigo-500 font-medium flex items-center gap-0.5">
                        <Moon className="w-2.5 h-2.5" /> Sleeping
                      </div>
                    ) : tab.groupName ? (
                      <div className="text-[9px] text-blue-500 font-medium truncate">
                        {tab.groupName}
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {typeof tab.muted === 'boolean' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMuteTab?.(tab.id);
                      }}
                      className="p-0.5 rounded hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] cursor-pointer"
                      title={tab.muted ? 'Unmute tab audio' : 'Mute tab audio'}
                    >
                      {tab.muted ? (
                        <VolumeX className="w-3 h-3 text-rose-500" />
                      ) : (
                        <Volume2 className="w-3 h-3 text-blue-500" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPinTab(tab.id);
                    }}
                    className="p-0.5 rounded text-[var(--aksh-muted)] hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Pin Tab"
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className="p-0.5 rounded hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Close tab (Ctrl+W)"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Smart Clustering Action */}
      {onAutoClusterTabs && (
        <div className="p-2.5 border-t border-[var(--aksh-border)] bg-[var(--aksh-surface)]/60">
          <button
            onClick={onAutoClusterTabs}
            disabled={isClustering}
            className="w-full py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 border border-blue-500/25 disabled:opacity-60"
            title="Cluster tabs automatically into semantic groups"
          >
            {isClustering ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
            ) : (
              <Layers className="w-3.5 h-3.5 text-blue-500" />
            )}
            <span>{isClustering ? 'Clustering Workspaces...' : 'Smart Group Tabs'}</span>
          </button>
        </div>
      )}
      {/* Tab Context Menu */}
      {contextMenu && (
        <TabContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          tab={contextMenu.tab}
          onClose={() => setContextMenu(null)}
          onReload={() => onReloadTab?.(contextMenu.tab.id)}
          onDuplicate={() => onDuplicateTab?.(contextMenu.tab.id)}
          onTogglePin={() => onPinTab(contextMenu.tab.id)}
          onToggleMute={() => onMuteTab?.(contextMenu.tab.id)}
          onSplit={(pos) => onSplitTab?.(contextMenu.tab.id, pos)}
          onAssignGroup={(name, color) => onAssignTabGroup?.(contextMenu.tab.id, name, color)}
          onRemoveFromGroup={() => onRemoveTabGroup?.(contextMenu.tab.id)}
          onBookmark={() => onBookmarkTab?.(contextMenu.tab.id)}
          onCloseTab={() => onCloseTab(contextMenu.tab.id)}
          onCloseOtherTabs={() => onCloseOtherTabs?.(contextMenu.tab.id)}
          onCloseTabsToRight={() => onCloseTabsToRight?.(contextMenu.tab.id)}
        />
      )}
    </aside>
  );
};
