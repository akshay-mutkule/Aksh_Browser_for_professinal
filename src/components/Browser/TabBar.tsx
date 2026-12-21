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
  Radio,
  Orbit
} from 'lucide-react';
import { Tab, PageContentType } from '../../types';
import { TabContextMenu } from './TabContextMenu';
import { TabGroupPopover } from './TabGroupPopover';

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onPinTab: (id: string) => void;
  onAutoClusterTabs?: () => void;
  isClustering?: boolean;
  onDuplicateTab?: (id: string) => void;
  onReloadTab?: (id: string) => void;
  onMuteTab?: (id: string) => void;
  onSplitTab?: (id: string, position: 'left' | 'right') => void;
  onAssignTabGroup?: (id: string, groupName: string, groupColor: string) => void;
  onRemoveTabGroup?: (id: string) => void;
  onBookmarkTab?: (id: string) => void;
  onCloseOtherTabs?: (id: string) => void;
  onCloseTabsToRight?: (id: string) => void;
  onRenameGroup?: (oldName: string, newName: string) => void;
  onChangeGroupColor?: (groupName: string, color: string) => void;
  onCloseAllInGroup?: (groupName: string) => void;
  onSynthesizeGroup?: (groupName: string, tabs: Tab[]) => void;
  onSaveGroupAsNotes?: (groupName: string, tabs: Tab[]) => void;
  onOpenTabCosmos?: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onPinTab,
  onAutoClusterTabs,
  isClustering = false,
  onDuplicateTab,
  onReloadTab,
  onMuteTab,
  onSplitTab,
  onAssignTabGroup,
  onRemoveTabGroup,
  onBookmarkTab,
  onCloseOtherTabs,
  onCloseTabsToRight,
  onRenameGroup,
  onChangeGroupColor,
  onCloseAllInGroup,
  onSynthesizeGroup,
  onSaveGroupAsNotes,
  onOpenTabCosmos,
}) => {
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: Tab;
  } | null>(null);

  const [activeGroupPopover, setActiveGroupPopover] = useState<{
    name: string;
    color: string;
    position: { x: number; y: number };
    tabs: Tab[];
  } | null>(null);
  const getTabIcon = (tab: Tab) => {
    if (tab.contentType === 'pdf') return <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
    if (tab.contentType === 'research') return <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'comparison') return <Scale className="w-3.5 h-3.5 text-pink-500 shrink-0" />;
    if (tab.contentType === 'history') return <History className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
    if (tab.contentType === 'bookmarks') return <BookmarkIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    if (tab.contentType === 'downloads') return <Download className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
    if (tab.contentType === 'settings') return <Settings className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
    if (tab.contentType === 'notes') return <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    if (tab.contentType === 'devtools') return <Bot className="w-3.5 h-3.5 text-purple-500 shrink-0" />;
    if (tab.contentType === 'readme') return <BookOpen className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
    if (tab.contentType === 'flags') return <Flag className="w-3.5 h-3.5 text-purple-500 shrink-0" />;
    if (tab.contentType === 'tasks') return <Cpu className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'scripts') return <Code2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
    if (tab.contentType === 'security') return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    if (tab.contentType === 'agent') return <Bot className="w-3.5 h-3.5 text-indigo-400 shrink-0" />;
    if (tab.contentType === 'memory') return <Brain className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'diff') return <GitCompare className="w-3.5 h-3.5 text-cyan-500 shrink-0" />;
    if (tab.contentType === 'sandbox') return <Code2 className="w-3.5 h-3.5 text-cyan-500 shrink-0" />;
    if (tab.contentType === 'apibuilder') return <Webhook className="w-3.5 h-3.5 text-purple-500 shrink-0" />;
    if (tab.contentType === 'workflows') return <Workflow className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
    if (tab.contentType === 'terminal') return <Terminal className="w-3.5 h-3.5 text-slate-800 shrink-0" />;
    if (tab.contentType === 'tools') return <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
    if (tab.contentType === 'network') return <Radio className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    if (tab.favicon) {
      return (
        <img
          src={tab.favicon}
          alt=""
          className="w-3.5 h-3.5 rounded-xs shrink-0 object-contain"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }
    return <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  };

  return (
    <div className="flex items-center gap-1 overflow-x-auto scrollbar-none px-2 pt-1.5 flex-1 max-w-[calc(100%-140px)]">
      {tabs.map((tab, idx) => {
        const isActive = tab.id === activeTabId;
        const prevTab = tabs[idx - 1];
        const isNewGroup = tab.groupName && (!prevTab || prevTab.groupName !== tab.groupName);

        return (
          <React.Fragment key={tab.id}>
            {/* Tab Group Chip */}
            {isNewGroup && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const groupTabs = tabs.filter((t) => t.groupName === tab.groupName);
                  setActiveGroupPopover({
                    name: tab.groupName!,
                    color: tab.groupColor || '#3b82f6',
                    position: { x: rect.left, y: rect.bottom },
                    tabs: groupTabs,
                  });
                }}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold text-[var(--aksh-text)] bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] border border-[var(--aksh-border)] shadow-2xs shrink-0 select-none mr-0.5 cursor-pointer transition-colors"
                style={{ borderLeftColor: tab.groupColor || '#3b82f6', borderLeftWidth: 3 }}
                title={`Manage "${tab.groupName}" tab group (Color, Rename, AI Synthesize)`}
              >
                <span>{tab.groupName}</span>
                <span className="text-[10px] text-[var(--aksh-muted)] font-mono">
                  · {tabs.filter((t) => t.groupName === tab.groupName).length}
                </span>
              </button>
            )}

            <div
              id={`tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setContextMenu({ x: e.clientX, y: e.clientY, tab });
              }}
              className={`group relative flex items-center gap-2 h-9 px-3 min-w-[120px] max-w-[220px] rounded-t-xl text-xs font-medium cursor-pointer transition-all border-t border-x overflow-hidden ${
                isActive
                  ? 'bg-[var(--aksh-bg)] text-[var(--aksh-text)] border-[var(--aksh-border)] shadow-xs'
                  : 'bg-[var(--aksh-surface)]/45 text-[var(--aksh-muted)] hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] border-transparent'
              } ${tab.pinned ? 'min-w-[44px] max-w-[44px] justify-center px-2' : ''}`}
            >
              {/* Colorful active tab indicator strip */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-[2.5px] aksh-prism-bar"
                />
              )}

              {/* Loading Spinner or Favicon */}
              {tab.isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                getTabIcon(tab)
              )}

              {/* Tab Title (hidden if pinned) */}
              {!tab.pinned && (
                <span className={`truncate flex-1 text-left select-none font-semibold ${tab.isSleeping ? 'opacity-60 italic' : ''}`}>
                  {tab.title || 'New Tab'}
                </span>
              )}

              {/* Sleeping Tab Indicator */}
              {tab.isSleeping && (
                <span className="text-[9px] px-1 rounded-xs bg-[var(--aksh-surface)] border border-[var(--aksh-border)] text-[var(--aksh-muted)] font-mono shrink-0" title="Tab sleeping to save RAM">
                  Zzz
                </span>
              )}

              {/* Pinned Indicator or Audio or Close Button */}
              <div className="flex items-center gap-0.5 shrink-0">
                {tab.pinned && (
                  <Pin className="w-2.5 h-2.5 text-blue-500" />
                )}
                {typeof tab.muted === 'boolean' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMuteTab?.(tab.id);
                    }}
                    className="p-0.5 rounded-md hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer"
                    title={tab.muted ? 'Unmute tab audio' : 'Mute tab audio'}
                  >
                    {tab.muted ? (
                      <VolumeX className="w-3 h-3 text-rose-500" />
                    ) : (
                      <Volume2 className="w-3 h-3 text-blue-500" />
                    )}
                  </button>
                )}
                {!tab.pinned && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(tab.id);
                    }}
                    className={`p-0.5 rounded-md hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors cursor-pointer ${
                      isActive ? 'opacity-90' : 'opacity-0 group-hover:opacity-100'
                    }`}
                    title="Close tab (Ctrl+W)"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* New Tab Button */}
      <button
        onClick={onNewTab}
        className="p-1.5 rounded-lg hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors shrink-0 cursor-pointer"
        title="Open new tab (Ctrl+T)"
      >
        <Plus className="w-4 h-4" />
      </button>

      {/* AI Smart Tab Cluster Button */}
      {onAutoClusterTabs && tabs.length > 1 && (
        <button
          onClick={onAutoClusterTabs}
          disabled={isClustering}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
            isClustering
              ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
              : 'hover:bg-blue-500/10 text-blue-500 border border-transparent hover:border-blue-500/20'
          }`}
          title="Cluster tabs into semantic workspaces with Gemini"
        >
          {isClustering ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-blue-500" />
          )}
          <span className="hidden xl:inline">{isClustering ? 'Organizing...' : 'Smart Group'}</span>
        </button>
      )}

      {/* Tab Cosmos 2D Semantic Graph Button */}
      {onOpenTabCosmos && (
        <button
          onClick={onOpenTabCosmos}
          className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-indigo-500 hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/20 transition-all shrink-0 cursor-pointer"
          title="Open Tab Cosmos: 2D Spatial & Semantic Graph"
        >
          <Orbit className="w-3.5 h-3.5 text-indigo-500" />
          <span className="hidden xl:inline">Cosmos</span>
        </button>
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

      {/* Tab Group Management Popover */}
      {activeGroupPopover && (
        <TabGroupPopover
          groupName={activeGroupPopover.name}
          groupColor={activeGroupPopover.color}
          tabsInGroup={tabs.filter((t) => t.groupName === activeGroupPopover.name)}
          position={activeGroupPopover.position}
          onClose={() => setActiveGroupPopover(null)}
          onRenameGroup={(oldName, newName) => {
            onRenameGroup?.(oldName, newName);
            setActiveGroupPopover((prev) => (prev ? { ...prev, name: newName } : null));
          }}
          onChangeColor={(gName, color) => {
            onChangeGroupColor?.(gName, color);
            setActiveGroupPopover((prev) => (prev ? { ...prev, color } : null));
          }}
          onCloseAllInGroup={(gName) => {
            onCloseAllInGroup?.(gName);
            setActiveGroupPopover(null);
          }}
          onSynthesizeGroup={(gName, gTabs) => {
            onSynthesizeGroup?.(gName, gTabs);
          }}
          onSaveGroupAsNotes={(gName, gTabs) => {
            onSaveGroupAsNotes?.(gName, gTabs);
          }}
        />
      )}
    </div>
  );
};

