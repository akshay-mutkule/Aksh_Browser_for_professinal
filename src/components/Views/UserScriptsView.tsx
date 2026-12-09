import React, { useState, useMemo, useRef } from 'react';
import {
  Code2,
  Plus,
  Play,
  Trash2,
  Copy,
  Check,
  Download,
  Upload,
  RotateCcw,
  Search,
  Terminal,
  X
} from 'lucide-react';
import { UserScript, Tab } from '../../types';
import { executeJsInWorker } from '../../utils/sandboxEngines';

interface UserScriptsViewProps {
  userScripts: UserScript[];
  onToggleScript: (scriptId: string) => void;
  onUpdateScript: (script: UserScript) => void;
  onCreateScript: (script: Omit<UserScript, 'id'>) => void;
  onDeleteScript: (scriptId: string) => void;
  onResetDefaults: () => void;
  activeTab: Tab | null;
  onExecuteScriptInTab?: (script: UserScript) => void;
}

function matchUrlPattern(pattern: string, url: string): boolean {
  const p = pattern.trim();
  if (!p) return false;
  if (p === '*://*/*' || p === '*') return true;
  try {
    if (p.startsWith('/') && p.endsWith('/') && p.length > 2) {
      return new RegExp(p.slice(1, -1), 'i').test(url);
    }
    const escaped = p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`, 'i').test(url);
  } catch {
    return url.toLowerCase().includes(p.replace(/\*/g, '').toLowerCase());
  }
}

export const UserScriptsView: React.FC<UserScriptsViewProps> = ({
  userScripts,
  onToggleScript,
  onUpdateScript,
  onCreateScript,
  onDeleteScript,
  onResetDefaults,
  activeTab,
  onExecuteScriptInTab,
}) => {
  const [selectedScriptId, setSelectedScriptId] = useState<string>(userScripts[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'styling' | 'privacy' | 'utility' | 'automation'>('all');
  const [copied, setCopied] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editedCode, setEditedCode] = useState('');
  const [editedPattern, setEditedPattern] = useState('');

  // Sandbox runner output
  const [isRunningSandbox, setIsRunningSandbox] = useState(false);
  const [sandboxLogs, setSandboxLogs] = useState<Array<{ level: string; text: string }>>([]);
  const [sandboxMeta, setSandboxMeta] = useState<string | null>(null);
  const [testUrl, setTestUrl] = useState(activeTab?.url || 'https://example.com');

  // New script modal
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPattern, setNewPattern] = useState('*://*/*');
  const [newType, setNewType] = useState<'javascript' | 'css'>('javascript');
  const [newCategory, setNewCategory] = useState<'styling' | 'privacy' | 'utility' | 'automation'>('utility');
  const [newCode, setNewCode] = useState('console.log("Loaded on", document.URL);\nreturn document.headings.length;');

  const importInputRef = useRef<HTMLInputElement>(null);

  const selectedScript = userScripts.find((s) => s.id === selectedScriptId) || userScripts[0] || null;

  const filteredScripts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return userScripts.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.matchPattern.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || s.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [userScripts, searchQuery, categoryFilter]);

  const activeCode = isEditing ? editedCode : selectedScript?.code || '';
  const lineCount = activeCode.split('\n').length;

  const matchesTestUrl = selectedScript
    ? matchUrlPattern(isEditing ? editedPattern : selectedScript.matchPattern, testUrl)
    : false;

  const handleStartEdit = () => {
    if (!selectedScript) return;
    setEditedCode(selectedScript.code);
    setEditedPattern(selectedScript.matchPattern);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!selectedScript) return;
    onUpdateScript({
      ...selectedScript,
      code: editedCode,
      matchPattern: editedPattern.trim() || selectedScript.matchPattern,
    });
    setIsEditing(false);
  };

  const handleCopyCode = () => {
    if (!selectedScript) return;
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRunSelected = async () => {
    if (!selectedScript) return;
    const scriptToRun: UserScript = isEditing
      ? { ...selectedScript, code: editedCode, matchPattern: editedPattern }
      : selectedScript;

    if (scriptToRun.scriptType === 'css') {
      if (onExecuteScriptInTab) onExecuteScriptInTab(scriptToRun);
      setSandboxLogs([{ level: 'info', text: `Injected stylesheet <style id="injected-${scriptToRun.id}"> into document head.` }]);
      setSandboxMeta('CSS applied');
      onUpdateScript({
        ...scriptToRun,
        runCount: (scriptToRun.runCount || 0) + 1,
        lastRun: new Date().toLocaleTimeString(),
      });
      return;
    }

    setIsRunningSandbox(true);
    setSandboxLogs([]);
    setSandboxMeta(null);

    try {
      const docContext = {
        URL: activeTab?.url || testUrl,
        title: activeTab?.title || 'Document',
        headings: activeTab?.headings || [],
        textSample: (activeTab?.extractedText || '').slice(0, 4000),
      };
      const wrapped = `
        const document = {
          URL: ${JSON.stringify(docContext.URL)},
          title: ${JSON.stringify(docContext.title)},
          headings: ${JSON.stringify(docContext.headings)},
          body: { innerText: ${JSON.stringify(docContext.textSample)} },
          querySelectorAll: (sel) => sel.includes('h') ? ${JSON.stringify(docContext.headings)} : []
        };
        const window = { location: { href: document.URL } };
        ${scriptToRun.code}
      `;
      const res = await executeJsInWorker(wrapped, 3000);
      const logs: Array<{ level: string; text: string }> = [...res.logs];
      if (res.error) logs.push({ level: 'error', text: res.error });
      if (logs.length === 0) logs.push({ level: 'info', text: 'Script completed with no console output.' });
      setSandboxLogs(logs);
      setSandboxMeta(`Executed in ${res.durationMs} ms (Web Worker sandbox)`);
      onUpdateScript({
        ...scriptToRun,
        runCount: (scriptToRun.runCount || 0) + 1,
        lastRun: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsRunningSandbox(false);
    }
  };

  const handleRemoveInjectedCss = () => {
    if (!selectedScript) return;
    const el = document.getElementById(`injected-${selectedScript.id}`);
    if (el) {
      el.remove();
      setSandboxLogs([{ level: 'info', text: `Removed stylesheet <style id="injected-${selectedScript.id}">.` }]);
      setSandboxMeta('CSS reverted');
    } else {
      setSandboxLogs([{ level: 'info', text: 'No active injected stylesheet found for this script.' }]);
    }
  };

  const handleExportUserJs = () => {
    if (!selectedScript) return;
    const content =
      selectedScript.scriptType === 'javascript'
        ? `// ==UserScript==\n// @name         ${selectedScript.name}\n// @version      ${selectedScript.version}\n// @description  ${selectedScript.description}\n// @author       ${selectedScript.author}\n// @match        ${selectedScript.matchPattern}\n// ==/UserScript==\n\n${selectedScript.code}`
        : `/* ==UserStyle==\n@name        ${selectedScript.name}\n@version     ${selectedScript.version}\n@match       ${selectedScript.matchPattern}\n==/UserStyle== */\n\n${selectedScript.code}`;
    const ext = selectedScript.scriptType === 'javascript' ? 'user.js' : 'user.css';
    const slug = selectedScript.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'script'}.${ext}`;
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
        const list = Array.isArray(parsed) ? parsed : [parsed];
        list.forEach((item) => {
          if (item && typeof item.name === 'string' && typeof item.code === 'string') {
            onCreateScript({
              name: item.name,
              description: item.description || 'Imported script',
              matchPattern: item.matchPattern || '*://*/*',
              scriptType: item.scriptType === 'css' ? 'css' : 'javascript',
              category: item.category || 'utility',
              author: item.author || 'Imported',
              version: item.version || '1.0.0',
              enabled: true,
              runCount: 0,
              code: item.code,
            });
          }
        });
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateScript({
      name: newTitle.trim(),
      description: newDescription.trim() || 'Custom user script.',
      matchPattern: newPattern.trim() || '*://*/*',
      scriptType: newType,
      category: newCategory,
      author: 'Local',
      version: '1.0.0',
      enabled: true,
      runCount: 0,
      code: newCode,
    });
    setIsCreatingNew(false);
    setNewTitle('');
    setNewDescription('');
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 py-3 border-b border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-sm font-semibold text-white">Userscripts & Stylesheets</h1>
          <p className="text-[11px] text-slate-400">
            {userScripts.length} scripts · {userScripts.filter((s) => s.enabled).length} enabled
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreatingNew(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Script</span>
          </button>
          <input ref={importInputRef} type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          <button
            onClick={() => importInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 cursor-pointer"
            title="Import scripts from JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <button
            onClick={() => {
              const blob = new Blob([JSON.stringify(userScripts, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `userscripts-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={onResetDefaults}
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 cursor-pointer"
            title="Reset default scripts"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Script Sidebar */}
        <aside className="w-72 md:w-80 border-r border-slate-800 bg-slate-900/40 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-800 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter scripts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-md border border-slate-800 text-[11px] overflow-x-auto">
              {(['all', 'styling', 'privacy', 'utility', 'automation'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-1 rounded capitalize cursor-pointer ${
                    categoryFilter === cat ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredScripts.map((script) => {
              const isSelected = script.id === selectedScript?.id;
              return (
                <div
                  key={script.id}
                  onClick={() => {
                    setSelectedScriptId(script.id);
                    setIsEditing(false);
                    setSandboxLogs([]);
                    setSandboxMeta(null);
                  }}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    isSelected ? 'bg-slate-900' : 'hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-white truncate">{script.name}</h3>
                    <input
                      type="checkbox"
                      checked={script.enabled}
                      onChange={(e) => {
                        e.stopPropagation();
                        onToggleScript(script.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="accent-indigo-500 w-3.5 h-3.5 cursor-pointer shrink-0"
                      title={script.enabled ? 'Enabled' : 'Disabled'}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">{script.description}</p>
                  <div className="text-[10px] text-slate-500 font-mono mt-1.5 truncate">
                    {script.scriptType.toUpperCase()} · {script.matchPattern}
                  </div>
                </div>
              );
            })}
            {filteredScripts.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">No scripts match your filter.</div>
            )}
          </div>
        </aside>

        {/* Right Editor & Sandbox */}
        <main className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
          {selectedScript ? (
            <>
              <div className="px-6 py-3 border-b border-slate-800 bg-slate-900/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{selectedScript.name}</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2 flex-wrap">
                    <span className="uppercase">{selectedScript.scriptType}</span>
                    <span>·</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editedPattern}
                        onChange={(e) => setEditedPattern(e.target.value)}
                        className="px-2 py-0.5 bg-slate-950 border border-slate-700 rounded text-slate-200 w-56"
                      />
                    ) : (
                      <span>{selectedScript.matchPattern}</span>
                    )}
                    <span>·</span>
                    <span>{selectedScript.runCount || 0} runs</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleRunSelected}
                    disabled={isRunningSandbox}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {selectedScript.scriptType === 'css'
                        ? 'Apply CSS'
                        : isRunningSandbox
                        ? 'Running...'
                        : 'Test in Sandbox'}
                    </span>
                  </button>

                  {selectedScript.scriptType === 'css' && (
                    <button
                      onClick={handleRemoveInjectedCss}
                      className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 cursor-pointer"
                    >
                      Revert CSS
                    </button>
                  )}

                  {isEditing ? (
                    <button
                      onClick={handleSaveEdit}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleStartEdit}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  <button
                    onClick={handleExportUserJs}
                    className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 cursor-pointer"
                    title="Export as .user.js / .user.css"
                  >
                    .{selectedScript.scriptType === 'javascript' ? 'user.js' : 'user.css'}
                  </button>

                  <button
                    onClick={handleCopyCode}
                    className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                    title="Copy code"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={() => onDeleteScript(selectedScript.id)}
                    className="p-1.5 rounded-md bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border border-slate-700 cursor-pointer"
                    title="Delete script"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* URL Pattern Match Tester Strip */}
              <div className="px-6 py-2 bg-slate-900/20 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-400 shrink-0">Match test URL:</span>
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  className="flex-1 min-w-[200px] px-2.5 py-1 bg-slate-900 border border-slate-800 rounded font-mono text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500"
                />
                <span className={`font-mono text-[11px] ${matchesTestUrl ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {matchesTestUrl ? 'Matches pattern' : 'Does not match'}
                </span>
              </div>

              {/* Editor Area with Line Numbers */}
              <div className="flex-1 flex overflow-auto font-mono text-xs bg-slate-950">
                <div className="py-4 px-3 bg-slate-900/40 border-r border-slate-800 text-right text-slate-600 select-none shrink-0 leading-relaxed">
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                {isEditing ? (
                  <textarea
                    value={editedCode}
                    onChange={(e) => setEditedCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const target = e.currentTarget;
                        const start = target.selectionStart;
                        const end = target.selectionEnd;
                        const next = `${editedCode.slice(0, start)}  ${editedCode.slice(end)}`;
                        setEditedCode(next);
                        requestAnimationFrame(() => {
                          target.selectionStart = target.selectionEnd = start + 2;
                        });
                      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                        e.preventDefault();
                        handleSaveEdit();
                      }
                    }}
                    className="flex-1 p-4 bg-transparent text-slate-200 focus:outline-none resize-none leading-relaxed"
                    spellCheck={false}
                  />
                ) : (
                  <pre className="flex-1 p-4 text-slate-200 whitespace-pre-wrap leading-relaxed">{selectedScript.code}</pre>
                )}
              </div>

              {/* Sandbox Output Console */}
              {sandboxLogs.length > 0 && (
                <div className="border-t border-slate-800 bg-slate-900/80 p-4 max-h-48 overflow-y-auto font-mono text-xs space-y-1 shrink-0">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-sans">
                    <span className="flex items-center gap-1.5 font-medium text-slate-200">
                      <Terminal className="w-3.5 h-3.5" />
                      Execution Output
                    </span>
                    <div className="flex items-center gap-3">
                      {sandboxMeta && <span className="font-mono">{sandboxMeta}</span>}
                      <button onClick={() => setSandboxLogs([])} className="text-slate-400 hover:text-white cursor-pointer">
                        Clear
                      </button>
                    </div>
                  </div>
                  {sandboxLogs.map((l, i) => (
                    <div
                      key={i}
                      className={
                        l.level === 'error'
                          ? 'text-rose-400'
                          : l.level === 'warn'
                          ? 'text-amber-300'
                          : l.level === 'result'
                          ? 'text-emerald-400'
                          : 'text-slate-200'
                      }
                    >
                      {l.text}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              Select a script or create a new one.
            </div>
          )}
        </main>
      </div>

      {/* Create Script Modal */}
      {isCreatingNew && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">Create User Script</h3>
              <button onClick={() => setIsCreatingNew(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Script Name</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'javascript' | 'css')}
                    className="w-full px-3 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="css">CSS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}
                    className="w-full px-3 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="utility">Utility</option>
                    <option value="styling">Styling</option>
                    <option value="privacy">Privacy</option>
                    <option value="automation">Automation</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">URL Match Pattern (Glob or /regex/)</label>
                <input
                  type="text"
                  value={newPattern}
                  onChange={(e) => setNewPattern(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md bg-slate-950 border border-slate-700 font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Description</label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Code</label>
                <textarea
                  rows={5}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full p-3 rounded-md bg-slate-950 border border-slate-700 font-mono text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                >
                  Save Script
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
