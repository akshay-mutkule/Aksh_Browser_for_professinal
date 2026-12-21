import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Minus, Square, X, PanelRight, ShieldCheck, Zap, Globe, Cpu, HelpCircle, ChevronDown, Layers, Compass, Code, BookOpen, Mic, Terminal, Brain, Orbit, BrainCircuit } from 'lucide-react';
import { Tab, Workspace } from '../../types';
import { TabBar } from './TabBar';

interface TitleBarProps {
  tabs: Tab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onPinTab: (id: string) => void;
  isAiSidebarOpen: boolean;
  onToggleAiSidebar: () => void;
  onAutoClusterTabs?: () => void;
  isClustering?: boolean;
  tabLayout?: 'horizontal' | 'vertical';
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
  onOpenTour?: () => void;
  onGoHome?: () => void;
  workspaces?: Workspace[];
  activeWorkspaceId?: string;
  onSelectWorkspace?: (id: string) => void;
  onOpenVoiceAssistant?: () => void;
  onOpenTerminal?: () => void;
  onOpenVault?: () => void;
  onOpenTabCosmos?: () => void;
  onOpenArchitecture?: () => void;
  onOpenSynapse?: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onPinTab,
  isAiSidebarOpen,
  onToggleAiSidebar,
  onAutoClusterTabs,
  isClustering,
  tabLayout = 'horizontal',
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
  onOpenTour,
  onGoHome,
  workspaces = [],
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenVoiceAssistant,
  onOpenTerminal,
  onOpenVault,
  onOpenTabCosmos,
  onOpenArchitecture,
  onOpenSynapse,
}) => {
  const activeTab = tabs.find((t) => t.id === activeTabId);
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (workspaceRef.current && !workspaceRef.current.contains(e.target as Node)) {
        setShowWorkspaceMenu(false);
      }
    };
    if (showWorkspaceMenu) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showWorkspaceMenu]);

  const renderWorkspaceIcon = (icon?: Workspace['icon'], sizeClass = 'w-3.5 h-3.5') => {
    switch (icon) {
      case 'Compass':
        return <Compass className={`${sizeClass} text-blue-500 shrink-0`} />;
      case 'Zap':
        return <Zap className={`${sizeClass} text-amber-500 shrink-0`} />;
      case 'Code':
        return <Code className={`${sizeClass} text-emerald-500 shrink-0`} />;
      case 'BookOpen':
        return <BookOpen className={`${sizeClass} text-indigo-500 shrink-0`} />;
      default:
        return <Layers className={`${sizeClass} text-blue-500 shrink-0`} />;
    }
  };

  return (
    <div className="h-10 aksh-chrome-tint text-[var(--aksh-text)] flex items-center justify-between select-none border-b border-[var(--aksh-border)] relative z-20 px-2 transition-colors">
      {/* Brand Icon (Always visible - Click to go Home) */}
      <button
        onClick={onGoHome}
        className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[var(--aksh-surface-hover)] transition-colors shrink-0 cursor-pointer group"
        title="Aksh AI Browser - Go to Home Page (New Tab)"
      >
        <div className="w-5 h-5 rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white text-[10px] font-black shadow-sm shadow-violet-500/30 transition-transform group-hover:scale-105">
          A
        </div>
        <span className="font-display text-xs font-bold aksh-prism-text tracking-tight hidden sm:inline">
          Aksh
        </span>
      </button>

      {/* Workspace Switcher */}
      {workspaces.length > 0 && onSelectWorkspace && (
        <div className="relative shrink-0 mx-1" ref={workspaceRef}>
          <button
            onClick={() => setShowWorkspaceMenu(!showWorkspaceMenu)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] border border-[var(--aksh-border)] text-[var(--aksh-text)] shadow-2xs transition-colors cursor-pointer"
            title="Switch Workspace Space (Alt+1...4)"
          >
            {renderWorkspaceIcon(activeWorkspace?.icon)}
            <span className="hidden md:inline max-w-[100px] truncate">{activeWorkspace?.name}</span>
            <ChevronDown className="w-3 h-3 text-[var(--aksh-muted)]" />
          </button>

          {showWorkspaceMenu && (
            <div className="absolute left-0 top-full mt-1.5 w-56 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-xl shadow-xl z-50 p-1 text-xs animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2.5 py-1.5 text-[10px] font-bold text-[var(--aksh-muted)] uppercase tracking-wider border-b border-[var(--aksh-border)] mb-1">
                Spaces & Workspaces
              </div>
              {workspaces.map((ws, idx) => (
                <button
                  key={ws.id}
                  onClick={() => {
                    onSelectWorkspace(ws.id);
                    setShowWorkspaceMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    ws.id === activeWorkspaceId
                      ? 'bg-blue-500/15 text-blue-500 font-bold'
                      : 'text-[var(--aksh-text)] hover:bg-[var(--aksh-surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {renderWorkspaceIcon(ws.icon)}
                    <span>{ws.name}</span>
                  </div>
                  <span className="text-[10px] text-[var(--aksh-muted)] font-mono">Alt+{idx + 1}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Strip OR Active Tab Header in Vertical Mode */}
      {tabLayout === 'horizontal' ? (
        <TabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onSelectTab={onSelectTab}
          onCloseTab={onCloseTab}
          onNewTab={onNewTab}
          onPinTab={onPinTab}
          onAutoClusterTabs={onAutoClusterTabs}
          isClustering={isClustering}
          onDuplicateTab={onDuplicateTab}
          onReloadTab={onReloadTab}
          onMuteTab={onMuteTab}
          onSplitTab={onSplitTab}
          onAssignTabGroup={onAssignTabGroup}
          onRemoveTabGroup={onRemoveTabGroup}
          onBookmarkTab={onBookmarkTab}
          onCloseOtherTabs={onCloseOtherTabs}
          onCloseTabsToRight={onCloseTabsToRight}
          onRenameGroup={onRenameGroup}
          onChangeGroupColor={onChangeGroupColor}
          onCloseAllInGroup={onCloseAllInGroup}
          onSynthesizeGroup={onSynthesizeGroup}
          onSaveGroupAsNotes={onSaveGroupAsNotes}
          onOpenTabCosmos={onOpenTabCosmos}
        />
      ) : (
        <div className="flex-1 px-4 flex items-center justify-between text-xs text-[var(--aksh-muted)]">
          <div className="flex items-center gap-2 truncate font-medium text-[var(--aksh-text)]">
            <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="truncate max-w-sm">{activeTab?.title || 'Aksh Browser'}</span>
          </div>
          <div className="hidden lg:flex items-center gap-2.5 text-[11px] text-[var(--aksh-muted)]">
            <span className="font-mono text-[10px]">Secure Connection</span>
            <span className="opacity-40">·</span>
            <span className="text-[var(--aksh-text)] font-medium">Aksh Engine</span>
          </div>
        </div>
      )}

      {/* Right Controls & AI Side Panel Toggle */}
      <div className="flex items-center gap-1.5 px-2 sm:px-3 shrink-0">
        {onOpenTabCosmos && (
          <button
            onClick={onOpenTabCosmos}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] border border-[var(--aksh-border)] shadow-2xs transition-colors cursor-pointer"
            title="Open Tab Cosmos: 2D Spatial & Semantic Graph"
          >
            <Orbit className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden xl:inline">Cosmos</span>
          </button>
        )}

        {onOpenTour && (
          <button
            onClick={onOpenTour}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--aksh-surface)] hover:bg-amber-500/10 text-[var(--aksh-text)] border border-[var(--aksh-border)] hover:border-amber-400/50 shadow-2xs transition-colors cursor-pointer"
            title="Interactive User Guide & Feature Tour"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">Guide</span>
          </button>
        )}

        {onOpenVault && (
          <button
            onClick={onOpenVault}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] border border-[var(--aksh-border)] shadow-2xs transition-colors cursor-pointer"
            title="Open Neural Memory Vault & Second Brain (aksh://memory)"
          >
            <Brain className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden xl:inline">Vault</span>
          </button>
        )}

        {onOpenArchitecture && (
          <button
            onClick={onOpenArchitecture}
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] border border-[var(--aksh-border)] shadow-2xs transition-all cursor-pointer"
            title="System Architecture & Kernel Spec (aksh://system)"
          >
            <Cpu className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden xl:inline">Architecture</span>
          </button>
        )}

        {onOpenSynapse && (
          <button
            onClick={onOpenSynapse}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] border border-[var(--aksh-border)] shadow-2xs transition-all cursor-pointer"
            title="Open Neural Multi-Tab Synapse Matrix (!synapse)"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-purple-500" />
            <span className="hidden xl:inline">Synapse</span>
          </button>
        )}

        {onOpenTerminal && (
          <button
            onClick={onOpenTerminal}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 shadow-2xs transition-colors cursor-pointer font-mono"
            title="Open Omni AI Terminal Shell (` or Ctrl+`)"
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">CLI</span>
          </button>
        )}

        {onOpenVoiceAssistant && (
          <button
            onClick={onOpenVoiceAssistant}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--aksh-surface)] hover:bg-[var(--aksh-surface-hover)] text-[var(--aksh-text)] border border-[var(--aksh-border)] shadow-2xs transition-colors cursor-pointer"
            title="Open Hands-Free Voice Co-Pilot (Alt+V)"
          >
            <Mic className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden lg:inline">Voice</span>
          </button>
        )}

        <button
          onClick={onToggleAiSidebar}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-200 shadow-sm cursor-pointer ${
            isAiSidebarOpen
              ? 'aksh-prism-btn shadow-violet-500/30 ring-2 ring-violet-400/30'
              : 'bg-[var(--aksh-surface)] hover:bg-violet-500/10 text-[var(--aksh-text)] border border-[var(--aksh-border)] hover:border-violet-400/60'
          }`}
          title="Toggle Aksh AI Assistant (Ctrl+K)"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isAiSidebarOpen ? 'text-white' : 'text-violet-500'}`} />
          <span className="hidden md:inline">Aksh AI</span>
        </button>

        <div className="hidden sm:flex items-center text-[var(--aksh-muted)] ml-1">
          <button className="p-1.5 hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] rounded transition-colors cursor-pointer" title="Minimize">
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button className="p-1.5 hover:bg-[var(--aksh-surface-hover)] hover:text-[var(--aksh-text)] rounded transition-colors cursor-pointer" title="Restore">
            <Square className="w-3 h-3" />
          </button>
          <button className="p-1.5 hover:bg-rose-500/15 hover:text-rose-500 rounded transition-colors cursor-pointer" title="Close">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
