import React, { useMemo, useRef, useState } from 'react';
import {
  Puzzle,
  Search,
  Check,
  Plus,
  Trash2,
  Star,
  Download,
  Code2,
  Sparkles,
  Layers,
  Moon,
  ShieldCheck,
  Languages,
  Pipette,
  KeyRound,
  Zap,
  FileText,
  Palette,
  Cpu,
  Upload,
  X,
  Copy,
  AlertTriangle,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { BrowserExtension } from '../../types';

interface ExtensionsViewProps {
  extensions: BrowserExtension[];
  storeExtensions: BrowserExtension[];
  onToggleExtension: (id: string) => void;
  onInstallExtension: (ext: BrowserExtension) => void;
  onUninstallExtension: (id: string) => void;
}

const SAMPLE_MV3_MANIFEST = `{
  "manifest_version": 3,
  "name": "JSON Tree & Schema Formatter",
  "version": "1.2.0",
  "description": "Automatically detects raw JSON responses and renders collapsible trees with JQ path copy.",
  "author": "Local Developer",
  "permissions": ["activeTab", "storage", "clipboardWrite"],
  "host_permissions": ["https://*/*"],
  "action": {
    "default_title": "Format JSON"
  }
}`;

function classifyPermissionRisk(perm: string): 'elevated' | 'host' | 'standard' {
  const lower = perm.toLowerCase();
  if (lower.includes('://') || lower.includes('<all_urls>') || lower === 'webrequest' || lower === 'cookies' || lower === 'history') {
    return lower.includes('://') || lower.includes('<all_urls>') ? 'host' : 'elevated';
  }
  if (['tabs', 'scripting', 'debugger', 'proxy', 'management', 'nativeMessaging'].some((k) => lower.includes(k.toLowerCase()))) {
    return 'elevated';
  }
  return 'standard';
}

function inferCategoryFromManifest(name: string, desc: string, perms: string[]): BrowserExtension['category'] {
  const text = `${name} ${desc} ${perms.join(' ')}`.toLowerCase();
  if (text.includes('privacy') || text.includes('block') || text.includes('tracker') || text.includes('cookie')) return 'privacy';
  if (text.includes('ai') || text.includes('llm') || text.includes('prompt') || text.includes('summary')) return 'ai';
  if (text.includes('contrast') || text.includes('font') || text.includes('reader') || text.includes('dyslex')) return 'accessibility';
  if (text.includes('json') || text.includes('dev') || text.includes('code') || text.includes('css') || text.includes('api')) return 'developer';
  return 'productivity';
}

export const ExtensionsView: React.FC<ExtensionsViewProps> = ({
  extensions,
  storeExtensions,
  onToggleExtension,
  onInstallExtension,
  onUninstallExtension,
}) => {
  const [activeTab, setActiveTab] = useState<'installed' | 'store'>('installed');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [developerMode, setDeveloperMode] = useState(false);

  // Unpacked Manifest v3 Loader state
  const [showUnpackedModal, setShowUnpackedModal] = useState(false);
  const [manifestDraft, setManifestDraft] = useState(SAMPLE_MV3_MANIFEST);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manifest Inspector state
  const [inspectedExt, setInspectedExt] = useState<BrowserExtension | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Moon':
        return <Moon className="w-5 h-5 text-indigo-600" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-emerald-600" />;
      case 'Code2':
        return <Code2 className="w-5 h-5 text-blue-600" />;
      case 'Pipette':
        return <Pipette className="w-5 h-5 text-pink-600" />;
      case 'Languages':
        return <Languages className="w-5 h-5 text-cyan-600" />;
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 text-amber-600" />;
      case 'KeyRound':
        return <KeyRound className="w-5 h-5 text-rose-600" />;
      case 'Zap':
        return <Zap className="w-5 h-5 text-amber-500" />;
      case 'Layers':
        return <Layers className="w-5 h-5 text-sky-600" />;
      case 'Palette':
        return <Palette className="w-5 h-5 text-teal-600" />;
      case 'Cpu':
        return <Cpu className="w-5 h-5 text-violet-600" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-orange-600" />;
      default:
        return <Puzzle className="w-5 h-5 text-indigo-500" />;
    }
  };

  const filteredInstalled = useMemo(() => {
    return extensions.filter((ext) => {
      const matchesSearch =
        ext.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ext.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ext.author.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'all' || ext.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [extensions, searchQuery, selectedCategory]);

  const filteredStore = useMemo(() => {
    return storeExtensions.filter((ext) => {
      const matchesSearch =
        ext.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ext.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ext.author.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'all' || ext.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [storeExtensions, searchQuery, selectedCategory]);

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'productivity', label: 'Productivity' },
    { id: 'privacy', label: 'Privacy' },
    { id: 'developer', label: 'Developer' },
    { id: 'ai', label: 'AI Tools' },
    { id: 'accessibility', label: 'Accessibility' },
  ];

  const handleManifestFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setManifestDraft(reader.result);
        setManifestError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadUnpackedSubmit = () => {
    try {
      setManifestError(null);
      const parsed = JSON.parse(manifestDraft);
      if (typeof parsed !== 'object' || parsed === null) {
        setManifestError('Manifest root must be a JSON object.');
        return;
      }
      if (parsed.manifest_version !== 3 && parsed.manifest_version !== 2) {
        setManifestError('Invalid "manifest_version": expected 3 (Manifest V3) or 2.');
        return;
      }
      if (!parsed.name || typeof parsed.name !== 'string') {
        setManifestError('Missing required string field: "name".');
        return;
      }
      if (!parsed.version || typeof parsed.version !== 'string') {
        setManifestError('Missing required string field: "version".');
        return;
      }

      const rawPerms: string[] = [
        ...(Array.isArray(parsed.permissions) ? parsed.permissions.map(String) : []),
        ...(Array.isArray(parsed.host_permissions) ? parsed.host_permissions.map(String) : []),
      ];

      const category = inferCategoryFromManifest(parsed.name, parsed.description || '', rawPerms);
      const iconByCat: Record<BrowserExtension['category'], string> = {
        developer: 'Code2',
        privacy: 'ShieldCheck',
        ai: 'Sparkles',
        accessibility: 'Layers',
        productivity: 'Puzzle',
      };

      const newExt: BrowserExtension = {
        id: `unpacked-${Date.now()}`,
        name: parsed.name.trim(),
        description:
          typeof parsed.description === 'string' && parsed.description.trim()
            ? parsed.description.trim()
            : 'Unpacked local Manifest V3 extension.',
        version: parsed.version.trim(),
        icon: iconByCat[category],
        enabled: true,
        category,
        actionLabel: parsed.action?.default_title ? String(parsed.action.default_title) : 'Unpacked MV3',
        author: typeof parsed.author === 'string' && parsed.author.trim() ? parsed.author.trim() : 'Local Unpacked',
        rating: 5.0,
        installs: 'Local',
        permissions: rawPerms.length > 0 ? rawPerms : ['activeTab'],
      };

      onInstallExtension(newExt);
      setShowUnpackedModal(false);
      setActiveTab('installed');
    } catch (err: any) {
      setManifestError(err?.message || 'Failed to parse JSON manifest.');
    }
  };

  const handleExportProfile = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      browser: 'Aksh AI Browser',
      extensions: extensions.map((e) => ({
        id: e.id,
        name: e.name,
        version: e.version,
        enabled: e.enabled,
        category: e.category,
        permissions: e.permissions,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aksh-extensions-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildMv3ManifestJson = (ext: BrowserExtension) => {
    const hostPerms = ext.permissions.filter((p) => p.includes('://') || p.includes('<all_urls>'));
    const apiPerms = ext.permissions.filter((p) => !hostPerms.includes(p));
    return JSON.stringify(
      {
        manifest_version: 3,
        name: ext.name,
        version: ext.version,
        description: ext.description,
        author: ext.author,
        permissions: apiPerms,
        ...(hostPerms.length > 0 ? { host_permissions: hostPerms } : {}),
        ...(ext.actionLabel ? { action: { default_title: ext.actionLabel } } : {}),
      },
      null,
      2
    );
  };

  const enabledCount = extensions.filter((e) => e.enabled).length;

  return (
    <div className="h-full overflow-y-auto bg-slate-50 text-slate-900 p-6 md:p-10 select-text">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Puzzle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Extensions & Add-on Hub</h1>
              <p className="text-xs text-slate-500">
                {enabledCount} of {extensions.length} active &middot; Sandboxed MV3 capability runtime
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={developerMode}
                onChange={(e) => setDeveloperMode(e.target.checked)}
                className="w-3.5 h-3.5 accent-indigo-600 rounded cursor-pointer"
              />
              <span>Developer Mode</span>
            </label>

            <button
              onClick={handleExportProfile}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Export installed extensions profile as JSON"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export</span>
            </button>

            {/* Segmented Tab Switch */}
            <div className="flex bg-slate-200/80 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setActiveTab('installed')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'installed'
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Installed ({extensions.length})
              </button>
              <button
                onClick={() => setActiveTab('store')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'store'
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Store ({storeExtensions.length})
              </button>
            </div>
          </div>
        </div>

        {/* Search & Segmented Categories */}
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search extensions by name, capability, or author..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center bg-slate-200/70 p-1 rounded-xl overflow-x-auto w-full md:w-auto scrollbar-none text-xs">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-white text-indigo-700 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Developer Mode Banner */}
        {developerMode && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Developer Mode Active:</strong> Load Manifest V3 packages, audit permission scopes, and inspect runtime manifests.
              </span>
            </div>
            <button
              onClick={() => {
                setManifestError(null);
                setShowUnpackedModal(true);
              }}
              className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-amber-900 hover:bg-amber-100 font-semibold cursor-pointer flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Load Unpacked MV3</span>
            </button>
          </div>
        )}

        {/* Installed Extensions List */}
        {activeTab === 'installed' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredInstalled.map((ext) => {
              const elevatedCount = ext.permissions.filter((p) => classifyPermissionRisk(p) !== 'standard').length;
              return (
                <div
                  key={ext.id}
                  className={`p-5 rounded-2xl border transition-all duration-150 bg-white ${
                    ext.enabled ? 'border-slate-200 shadow-xs' : 'border-slate-200/70 opacity-65 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                        {getIcon(ext.icon)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-900">{ext.name}</h3>
                          <span className="text-[11px] font-mono text-slate-400">v{ext.version}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ext.description}</p>
                      </div>
                    </div>

                    {/* Toggle Switch */}
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                      <input
                        type="checkbox"
                        checked={ext.enabled}
                        onChange={() => onToggleExtension(ext.id)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600" />
                    </label>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="capitalize font-medium text-slate-700">{ext.category}</span>
                      <span>&middot;</span>
                      <span className="truncate">By {ext.author}</span>
                      {ext.actionLabel && ext.enabled && (
                        <>
                          <span>&middot;</span>
                          <span className="text-indigo-600 font-semibold truncate">{ext.actionLabel}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setInspectedExt(ext)}
                        className="px-2 py-1 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors cursor-pointer flex items-center gap-1 font-medium"
                        title="Inspect Manifest & Permissions"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Manifest</span>
                      </button>
                      <button
                        onClick={() => onUninstallExtension(ext.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                        title="Uninstall Extension"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {developerMode && ext.permissions && ext.permissions.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-dashed border-slate-200 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                      <div className="truncate font-mono">
                        <span className="font-sans font-semibold text-slate-700">Scopes: </span>
                        {ext.permissions.join(', ')}
                      </div>
                      {elevatedCount > 0 && (
                        <span className="text-amber-700 font-semibold shrink-0">
                          {elevatedCount} elevated
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {filteredInstalled.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <Puzzle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="font-semibold">No installed extensions matched your filter.</p>
                <button
                  onClick={() => setActiveTab('store')}
                  className="mt-3 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                >
                  Explore Extension Store
                </button>
              </div>
            )}
          </div>
        )}

        {/* Extension Store / Discovery Tab */}
        {activeTab === 'store' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-indigo-950">Aksh Extension Directory</h3>
                <p className="text-xs text-indigo-800/80 mt-0.5">
                  Manifest V3 add-ons with scoped permissions and isolated worker execution.
                </p>
              </div>
              <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 shrink-0">
                <ShieldCheck className="w-4 h-4" />
                <span>Permission-Audited</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStore.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                        {getIcon(item.icon)}
                      </div>
                      <div>
                        <div className="flex items-baseline gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                          <span className="text-[11px] font-mono text-slate-400">v{item.version}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
                      <div className="flex items-center gap-1 text-amber-600 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{item.rating}</span>
                      </div>
                      <span>&middot;</span>
                      <span>{item.installs} users</span>
                      <span>&middot;</span>
                      <span className="capitalize">{item.category}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => setInspectedExt(item)}
                      className="text-[11px] text-slate-500 hover:text-indigo-700 font-medium cursor-pointer"
                    >
                      By {item.author} &middot; View permissions ({item.permissions.length})
                    </button>
                    <button
                      onClick={() => onInstallExtension(item)}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Browser</span>
                    </button>
                  </div>
                </div>
              ))}

              {filteredStore.length === 0 && (
                <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                  <p>All featured store extensions are already installed!</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Unpacked Manifest V3 Loader Modal */}
      {showUnpackedModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Load Unpacked Extension (Manifest V3)</h3>
                  <p className="text-[11px] text-slate-500">
                    Upload a <span className="font-mono">manifest.json</span> file or paste JSON below to validate and install locally.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowUnpackedModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleManifestFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose manifest.json</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManifestDraft(SAMPLE_MV3_MANIFEST);
                  setManifestError(null);
                }}
                className="text-indigo-600 hover:underline font-semibold cursor-pointer"
              >
                Reset Sample Template
              </button>
            </div>

            <textarea
              rows={12}
              value={manifestDraft}
              onChange={(e) => {
                setManifestDraft(e.target.value);
                if (manifestError) setManifestError(null);
              }}
              spellCheck={false}
              className="w-full p-3 rounded-xl border border-slate-300 bg-slate-950 text-cyan-200 font-mono text-xs leading-relaxed focus:outline-none focus:border-indigo-500"
            />

            {manifestError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{manifestError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowUnpackedModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLoadUnpackedSubmit}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                Validate & Install
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extension Manifest & Permission Auditor Modal */}
      {inspectedExt && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                  {getIcon(inspectedExt.icon)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {inspectedExt.name} <span className="font-mono text-xs font-normal text-slate-400">v{inspectedExt.version}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    By {inspectedExt.author} &middot; {inspectedExt.category}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectedExt(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Declared Permission Scopes</div>
              {inspectedExt.permissions.length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {inspectedExt.permissions.map((perm) => {
                    const risk = classifyPermissionRisk(perm);
                    return (
                      <div key={perm} className="px-3 py-2 bg-white flex items-center justify-between text-xs">
                        <span className="font-mono text-slate-800">{perm}</span>
                        <span
                          className={`font-semibold text-[11px] flex items-center gap-1 ${
                            risk === 'host'
                              ? 'text-rose-700'
                              : risk === 'elevated'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {risk === 'host' ? (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Host Access
                            </>
                          ) : risk === 'elevated' ? (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Elevated API
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Standard Scope
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">Zero elevated permissions declared.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Manifest V3 Descriptor</span>
                <button
                  onClick={() => handleCopy('manifest_json', buildMv3ManifestJson(inspectedExt))}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === 'manifest_json' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'manifest_json' ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 text-cyan-200 font-mono text-[11px] overflow-x-auto max-h-52">
                {buildMv3ManifestJson(inspectedExt)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
