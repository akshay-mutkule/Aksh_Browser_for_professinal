import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Globe,
  Shield,
  Sparkles,
  Search,
  Keyboard,
  Cpu,
  Palette,
  Volume2,
  ShieldCheck,
  Download,
  Upload,
  HardDrive,
  Check,
  AlertTriangle,
  Settings,
  Compass,
  Zap,
  CheckCircle2,
  X
} from 'lucide-react';
import { BrowserSettings } from '../../types';

interface SettingsViewProps {
  settings: BrowserSettings;
  onUpdateSettings: (newSettings: Partial<BrowserSettings>) => void;
  onClearAllLocalData: () => void;
  historyCount?: number;
  bookmarksCount?: number;
  notesCount?: number;
  readingListCount?: number;
  tabsCount?: number;
  onExportAllData?: () => void;
  onImportAllData?: (jsonData: any) => void;
  onClearHistory?: () => void;
}

type SettingsSection =
  | 'appearance'
  | 'ai'
  | 'privacy'
  | 'performance'
  | 'network'
  | 'accessibility'
  | 'shortcuts'
  | 'data';

const SETTINGS_SEARCH_INDEX: Array<{
  section: SettingsSection;
  sectionLabel: string;
  title: string;
  keywords: string;
}> = [
  { section: 'appearance', sectionLabel: 'Appearance', title: 'Color Palette Theme', keywords: 'theme dark light cyber solarized nord oled palette' },
  { section: 'appearance', sectionLabel: 'Appearance', title: 'Tab Layout Format & Bookmarks Bar', keywords: 'tab vertical horizontal arc compact bookmarks toolbar new tab' },
  { section: 'appearance', sectionLabel: 'Appearance', title: 'Interface Zoom Level', keywords: 'zoom scale typography font size 80 100 125 150' },
  { section: 'ai', sectionLabel: 'AI Engine', title: 'Active Gemini Foundation Model', keywords: 'gemini 3.7 flash 2.5 pro model reasoning' },
  { section: 'ai', sectionLabel: 'AI Engine', title: 'AI Persona & Custom Instructions', keywords: 'persona coder academic executive system prompt instructions' },
  { section: 'ai', sectionLabel: 'AI Engine', title: 'Summarization, Context Injection & Temperature', keywords: 'summary stream temperature creativity context injection' },
  { section: 'privacy', sectionLabel: 'Privacy', title: 'Aksh Shield Engine', keywords: 'shield tracker blocker standard aggressive' },
  { section: 'privacy', sectionLabel: 'Privacy', title: 'Fingerprinting, HTTPS-Only & Cookies', keywords: 'canvas audio fingerprint https third-party cookies webrtc ip leak clear on exit' },
  { section: 'performance', sectionLabel: 'Performance', title: 'Memory Saver & Tab Sleep Threshold', keywords: 'memory eco ram sleep hibernate timeout' },
  { section: 'performance', sectionLabel: 'Performance', title: 'Hardware Acceleration & Data Saver', keywords: 'gpu acceleration data saver low bandwidth' },
  { section: 'network', sectionLabel: 'Networking', title: 'Default Search Provider', keywords: 'search google duckduckgo bing kagi perplexity gemini' },
  { section: 'network', sectionLabel: 'Networking', title: 'Encrypted DNS (DoH) & User-Agent', keywords: 'dns cloudflare quad9 google doh user agent safari firefox mobile' },
  { section: 'accessibility', sectionLabel: 'Accessibility', title: 'Narration Rate & Dyslexic Font', keywords: 'speech voice speed dyslexic readability language translation' },
  { section: 'shortcuts', sectionLabel: 'Shortcuts', title: 'Vim Keybindings & System Hotkeys', keywords: 'vim keyboard shortcut hotkey ctrl cmd' },
  { section: 'data', sectionLabel: 'Data & Backup', title: 'Storage Diagnostics, JSON Backup & Factory Reset', keywords: 'backup export import restore clear history factory reset storage' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onClearAllLocalData,
  historyCount = 0,
  bookmarksCount = 0,
  notesCount = 0,
  readingListCount = 0,
  tabsCount = 1,
  onExportAllData,
  onImportAllData,
  onClearHistory,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('appearance');
  const [searchQuery, setSearchQuery] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [shortcutFilter, setShortcutFilter] = useState('');

  const navItems: { id: SettingsSection; label: string; icon: React.FC<{ className?: string }>; meta?: string }[] = [
    { id: 'appearance', label: 'Appearance & Themes', icon: Palette },
    { id: 'ai', label: 'AI Engine & Reasoning', icon: Sparkles, meta: settings.aiModel === 'gemini-2.5-pro' ? 'Pro' : 'Flash' },
    { id: 'privacy', label: 'Privacy & Security Shields', icon: ShieldCheck, meta: settings.shieldAggressiveness === 'off' ? 'Off' : 'Active' },
    { id: 'performance', label: 'Performance & Power', icon: Cpu },
    { id: 'network', label: 'Search & Networking', icon: Search },
    { id: 'accessibility', label: 'Audio & Accessibility', icon: Volume2 },
    { id: 'shortcuts', label: 'Keyboard & Vim Keys', icon: Keyboard },
    { id: 'data', label: 'Data, Backup & Reset', icon: HardDrive },
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (!parsed || typeof parsed !== 'object') {
          setImportError('Backup file must contain a valid JSON object.');
          return;
        }
        if (onImportAllData) {
          onImportAllData(parsed);
          setImportSuccess(true);
          setTimeout(() => setImportSuccess(false), 3000);
        }
      } catch (err: any) {
        setImportError(err?.message || 'Failed to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activePrivacyChecks = [
    (settings.shieldAggressiveness || 'standard') !== 'off',
    settings.fingerprintProtection !== false,
    settings.httpsOnlyMode !== false,
    settings.blockThirdPartyCookies !== false,
    settings.webrtcProtection !== false,
  ].filter(Boolean).length;

  const localStorageKb = (() => {
    try {
      let totalChars = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          totalChars += key.length + (localStorage.getItem(key)?.length || 0);
        }
      }
      return Math.max(1, Math.round((totalChars * 2) / 1024));
    } catch {
      return 0;
    }
  })();

  const searchMatches = searchQuery.trim()
    ? SETTINGS_SEARCH_INDEX.filter((item) => {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.sectionLabel.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
        );
      })
    : [];

  const handleDefaultExport = () => {
    if (onExportAllData) {
      onExportAllData();
      return;
    }
    const backup = {
      version: '2.0',
      timestamp: new Date().toISOString(),
      settings,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aksh-settings-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Shortcuts catalog
  const shortcutsList = [
    { key: 'Ctrl + K / Cmd + K', action: 'Open Universal Command Palette & Search' },
    { key: 'Ctrl + J / Cmd + J', action: 'Toggle Aksh Gemini AI Co-Pilot Sidebar' },
    { key: 'Ctrl + T / Cmd + T', action: 'Open New Browser Tab' },
    { key: 'Ctrl + W / Cmd + W', action: 'Close Active Browser Tab' },
    { key: 'Ctrl + R / Cmd + R', action: 'Reload Active Webpage' },
    { key: 'Ctrl + L / Cmd + L', action: 'Focus Address Bar / Omnibox' },
    { key: 'Ctrl + F / Cmd + F', action: 'In-Page Text Find with Match Highlighter' },
    { key: 'Ctrl + H / Cmd + H', action: 'Open Browsing History Studio' },
    { key: 'Ctrl + B / Cmd + B', action: 'Open Bookmarks Manager' },
    { key: 'Ctrl + M / Cmd + M', action: 'Generate AI Knowledge Mindmap from Active Page' },
    { key: 'F12 / Ctrl+Shift+I', action: 'Toggle Inspect & Network Developer Tools' },
    { key: '?', action: 'Show Interactive Keyboard Shortcuts Modal' },
    { key: 'Escape', action: 'Dismiss Modals, Menus, or Selection AI HUD' },
  ];

  const filteredShortcuts = shortcutsList.filter(
    (s) =>
      s.key.toLowerCase().includes(shortcutFilter.toLowerCase()) ||
      s.action.toLowerCase().includes(shortcutFilter.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col md:flex-row bg-slate-50 text-slate-900 select-text overflow-hidden">
      {/* Settings Left Navigation Sidebar */}
      <div className="w-full md:w-64 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Browser Settings</h2>
              <p className="text-[11px] text-slate-500">System Preferences & AI</p>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Section Links */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id);
                  setSearchQuery('');
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-900 font-bold shadow-2xs border border-indigo-200/60'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.meta && (
                  <span className={`text-[10px] font-medium ${isActive ? 'text-indigo-700' : 'text-slate-400'}`}>
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Version Footer */}
        <div className="p-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Aksh AI Engine</span>
          <span className="font-mono text-slate-500">{localStorageKb} KB local</span>
        </div>
      </div>

      {/* Settings Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6 md:p-10">
        <div className="max-w-3xl mx-auto space-y-8 pb-16">
          {searchQuery.trim() && (
            <div className="p-4 rounded-2xl bg-white border border-indigo-200 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Matching Settings ({searchMatches.length})
                </span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
              {searchMatches.length === 0 ? (
                <p className="text-xs text-slate-500">No settings matched &quot;{searchQuery}&quot;.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {searchMatches.map((m) => (
                    <button
                      key={`${m.section}-${m.title}`}
                      onClick={() => {
                        setActiveSection(m.section);
                        setSearchQuery('');
                      }}
                      className="w-full py-2 flex items-center justify-between text-left hover:bg-slate-50 px-2 rounded-lg cursor-pointer transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-800">{m.title}</span>
                      <span className="text-[11px] text-indigo-600 font-medium">{m.sectionLabel} →</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= APPEARANCE & THEMES ================= */}
          {activeSection === 'appearance' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Palette className="w-5 h-5 text-indigo-600" />
                  <span>Appearance & Themes</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Customize the browser layout, color palette, tab density, and typography.
                </p>
              </div>

              {/* Theme Palette Chooser */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Color Palette Theme</h3>
                    <p className="text-xs text-slate-500">Select visual styling for chrome, tabs, and navigation</p>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-slate-500 uppercase">
                    {settings.theme}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {[
                    { id: 'light', label: 'Prism Light', desc: 'Crisp white with aurora wash', bg: 'bg-white text-slate-900', border: 'border-indigo-200', grad: 'linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899, #f59e0b)' },
                    { id: 'sunset', label: 'Sunset Pop', desc: 'Warm coral, amber & rose', bg: 'bg-orange-50 text-rose-950', border: 'border-orange-200', grad: 'linear-gradient(90deg, #f59e0b, #f97316, #f43f5e, #a855f7)' },
                    { id: 'aurora', label: 'Aurora Glow', desc: 'Teal, sky & violet night', bg: 'bg-[#082029] text-cyan-50', border: 'border-teal-600/60', grad: 'linear-gradient(90deg, #10b981, #06b6d4, #3b82f6, #a855f7)' },
                    { id: 'cyber', label: 'Cyber Violet', desc: 'Electric cyan & purple', bg: 'bg-[#14092d] text-purple-100', border: 'border-purple-500/70', grad: 'linear-gradient(90deg, #22d3ee, #818cf8, #c084fc, #f472b6)' },
                    { id: 'dark', label: 'Midnight Prism', desc: 'Deep navy & luminous sky', bg: 'bg-[#0f152c] text-slate-100', border: 'border-slate-700', grad: 'linear-gradient(90deg, #38bdf8, #a78bfa, #f472b6, #fbbf24)' },
                    { id: 'solarized', label: 'Warm Solarized', desc: 'Amber paper & teal ink', bg: 'bg-[#fdf6e3] text-[#073642]', border: 'border-amber-300', grad: 'linear-gradient(90deg, #268bd2, #2aa198, #b58900, #cb4b16)' },
                    { id: 'nord', label: 'Arctic Nord', desc: 'Frost blue, plum & sage', bg: 'bg-[#2e3440] text-[#eceff4]', border: 'border-sky-700/60', grad: 'linear-gradient(90deg, #88c0d0, #b48ead, #ebcb8b, #a3be8c)' },
                    { id: 'oled', label: 'Pure OLED', desc: 'True black & vivid emerald', bg: 'bg-black text-emerald-300', border: 'border-neutral-800', grad: 'linear-gradient(90deg, #10b981, #06b6d4, #8b5cf6, #f43f5e)' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onUpdateSettings({ theme: t.id as any })}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-24 overflow-hidden relative ${t.bg} ${t.border} ${
                        settings.theme === t.id
                          ? 'ring-2 ring-violet-500 shadow-md font-bold scale-[1.02]'
                          : 'hover:opacity-100 opacity-90'
                      }`}
                    >
                      <span
                        className="absolute top-0 left-0 right-0 h-1.5"
                        style={{ backgroundImage: t.grad }}
                        aria-hidden="true"
                      />
                      <div className="flex items-center justify-between w-full pt-1">
                        <span className="text-xs font-bold">{t.label}</span>
                        {settings.theme === t.id && <CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" />}
                      </div>
                      <span className="text-[10px] opacity-75">{t.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Strip Layout & UI Density */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Tab Strip Placement & Density</h3>

                <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Tab Layout Format</div>
                    <div className="text-slate-500">Traditional top tab strip vs. modern Arc-style vertical sidebar</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onUpdateSettings({ tabLayout: 'horizontal' })}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        settings.tabLayout !== 'vertical'
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-bold shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Top Horizontal
                    </button>
                    <button
                      onClick={() => onUpdateSettings({ tabLayout: 'vertical' })}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        settings.tabLayout === 'vertical'
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-bold shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Arc Vertical
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Bookmarks Toolbar</div>
                    <div className="text-slate-500">Show persistent bookmarks bar beneath the Omnibox</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showBookmarksBar !== false}
                    onChange={(e) => onUpdateSettings({ showBookmarksBar: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Compact Density Mode</div>
                    <div className="text-slate-500">Reduces padding across toolbars to maximize screen space</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.compactMode}
                    onChange={(e) => onUpdateSettings({ compactMode: e.target.checked })}
                    className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between py-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Default New Tab Experience</div>
                    <div className="text-slate-500">Page displayed when opening a fresh browser tab</div>
                  </div>
                  <select
                    value={settings.defaultNewTabPage || 'speed_dial'}
                    onChange={(e) => onUpdateSettings({ defaultNewTabPage: e.target.value as any })}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
                  >
                    <option value="speed_dial">Speed Dial & Quick Access</option>
                    <option value="ai_research">AI Deep Research Hub</option>
                    <option value="blank">Minimal Blank Zen</option>
                  </select>
                </div>
              </div>

              {/* Font Scale & UI Zoom */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Global Zoom & Typography Scale</h3>

                <div className="flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Interface Zoom Level</div>
                    <div className="text-slate-500">Current display zoom: {settings.zoomLevel || 100}%</div>
                  </div>
                  <div className="flex gap-1.5">
                    {[80, 90, 100, 110, 125, 150].map((z) => (
                      <button
                        key={z}
                        onClick={() => onUpdateSettings({ zoomLevel: z })}
                        className={`px-2.5 py-1 rounded-xl text-xs font-mono border transition-colors cursor-pointer ${
                          (settings.zoomLevel || 100) === z
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {z}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= AI INTELLIGENCE & REASONING ================= */}
          {activeSection === 'ai' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <span>AI Engine & Reasoning Co-Pilot</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Configure the Gemini multimodal reasoning backend, personas, summarization, and temperature.
                </p>
              </div>

              {/* Foundation Model Selection */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Active Gemini Foundation Model</h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'gemini-3.7-flash',
                      name: 'Gemini 3.7 Flash',
                      badge: 'Recommended',
                      desc: 'Hybrid adaptive reasoning engine with instant web synthesis & deep thought mode.',
                    },
                    {
                      id: 'gemini-2.5-pro',
                      name: 'Gemini 2.5 Pro',
                      badge: 'Maximum Depth',
                      desc: 'Heavy-duty complex analytical reasoning, multi-document synthesis & long context.',
                    },
                    {
                      id: 'gemini-2.5-flash',
                      name: 'Gemini 2.5 Flash',
                      badge: 'Ultra Fast',
                      desc: 'Lowest latency, ideal for rapid inline Q&A and instant text conversions.',
                    },
                  ].map((m) => {
                    const isSelected = (settings.aiModel || 'gemini-3.7-flash') === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => onUpdateSettings({ aiModel: m.id as any })}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{m.name}</span>
                            <span className="text-[10px] font-semibold text-indigo-600">
                              {m.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">{m.desc}</p>
                        </div>
                        {isSelected && (
                          <div className="flex items-center gap-1 text-[11px] text-indigo-700 font-bold">
                            <Check className="w-3.5 h-3.5" />
                            <span>Active Reasoning Model</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Persona & System Stance */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">AI Assistant Persona & Tone</h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  {[
                    { id: 'default', label: 'Polymath General', desc: 'Balanced, helpful & articulate' },
                    { id: 'coder', label: 'Senior Architect', desc: 'Code-first, trade-offs, architecture' },
                    { id: 'academic', label: 'Peer Reviewer', desc: 'Rigorous citations & methodology' },
                    { id: 'executive', label: 'Executive Brief', desc: 'High-level ROI, bullets & decisions' },
                  ].map((p) => {
                    const isSelected = (settings.aiPersona || 'default') === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => onUpdateSettings({ aiPersona: p.id as any })}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer space-y-1 ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold text-xs">{p.label}</div>
                        <div className="text-[10px] opacity-75">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Persona Textarea */}
                <div className="pt-2">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Custom System Instructions (Optional Override)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Always format responses with actionable engineering steps and mention security implications..."
                    value={settings.customAiPersonaPrompt || ''}
                    onChange={(e) => onUpdateSettings({ customAiPersonaPrompt: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Synthesis & Context Pipeline */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Context Injection & Summarization</h3>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Default Summarization Format</div>
                      <div className="text-slate-500">Length and structural density for web pages and PDFs</div>
                    </div>
                    <select
                      value={settings.aiSummaryLength}
                      onChange={(e) => onUpdateSettings({ aiSummaryLength: e.target.value as any })}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
                    >
                      <option value="short">Short (3-5 Bullet TL;DR)</option>
                      <option value="detailed">Detailed & Structured Analysis</option>
                      <option value="beginner">Beginner ELI5 Mode</option>
                      <option value="technical">Technical In-Depth with Code</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Automatic Web Context Injection</div>
                      <div className="text-slate-500">Inject visible web page DOM context into sidebar questions automatically</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.autoAttachWebContext}
                      onChange={(e) => onUpdateSettings({ autoAttachWebContext: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Proactive Long-Page Summaries</div>
                      <div className="text-slate-500">Automatically prepare executive bullet notes for articles over 1,500 words</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!settings.aiAutoSummarizeLongPages}
                      onChange={(e) => onUpdateSettings({ aiAutoSummarizeLongPages: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">Stream Token Responses</div>
                      <div className="text-slate-500">Render AI tokens in real-time as they are synthesized</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.aiStreamResponses !== false}
                      onChange={(e) => onUpdateSettings({ aiStreamResponses: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Temperature Slider */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Temperature & Creativity</h3>
                    <p className="text-xs text-slate-500">Current value: {settings.aiTemperature ?? 0.3}</p>
                  </div>
                  <span className="text-xs font-mono font-bold text-indigo-600">
                    {(settings.aiTemperature ?? 0.3) < 0.3
                      ? 'Deterministic & Precise'
                      : (settings.aiTemperature ?? 0.3) <= 0.7
                      ? 'Balanced'
                      : 'Creative & Speculative'}
                  </span>
                </div>

                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={settings.aiTemperature ?? 0.3}
                  onChange={(e) => onUpdateSettings({ aiTemperature: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>0.0 (Factual / Code)</span>
                  <span>0.5 (Balanced)</span>
                  <span>1.0 (Creative Fiction)</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= PRIVACY & SHIELDS ================= */}
          {activeSection === 'privacy' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Privacy, Security & Shield Protection</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enforce browser-level tracker blocking, canvas fingerprint resistance, and HTTPS enforcement.
                </p>
              </div>

              {/* Shield Protection Level */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Aksh Shield Engine</h3>
                    <p className="text-xs text-slate-500">Block telemetry beacons, intrusive banners, and cross-site cookies</p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" />
                    <span>{settings.shieldAggressiveness === 'off' ? 'Disabled' : 'Active Shield'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[
                    { id: 'standard', label: 'Standard Shield', desc: 'Blocks known trackers & ads without breaking sites' },
                    { id: 'aggressive', label: 'Aggressive Shield', desc: 'Strict third-party blocking, script audits & cookie isolation' },
                    { id: 'off', label: 'Disabled', desc: 'Allow all network requests & scripts' },
                  ].map((s) => {
                    const isSelected = (settings.shieldAggressiveness || 'standard') === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => onUpdateSettings({ shieldAggressiveness: s.id as any })}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold shadow-2xs ring-2 ring-emerald-300/30'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold">{s.label}</div>
                        <div className="text-[10px] opacity-75">{s.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Advanced Privacy Toggles */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Advanced Anti-Tracking Controls</h3>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Canvas & Audio Fingerprinting Resistance</div>
                      <div className="text-slate-500">Injects minute, imperceptible noise to defeat browser canvas hardware fingerprinting</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.fingerprintProtection !== false}
                      onChange={(e) => onUpdateSettings({ fingerprintProtection: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">HTTPS-Only Enforcement</div>
                      <div className="text-slate-500">Automatically upgrades all insecure HTTP links to encrypted HTTPS connections</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.httpsOnlyMode !== false}
                      onChange={(e) => onUpdateSettings({ httpsOnlyMode: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Block Third-Party Cookies</div>
                      <div className="text-slate-500">Prevent advertising networks from tracking browsing activity across distinct origins</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.blockThirdPartyCookies !== false}
                      onChange={(e) => onUpdateSettings({ blockThirdPartyCookies: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">WebRTC Local IP Leak Protection</div>
                      <div className="text-slate-500">Hides internal LAN IP addresses during peer-to-peer WebRTC video or data calls</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.webrtcProtection !== false}
                      onChange={(e) => onUpdateSettings({ webrtcProtection: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">Clear Cache & Cookies on Close</div>
                      <div className="text-slate-500">Automatically erase ephemeral session tokens and web storage when the browser terminates</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!settings.clearOnExit}
                      onChange={(e) => onUpdateSettings({ clearOnExit: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Live Privacy & Storage Posture */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 grid grid-cols-3 gap-4 text-center shadow-xs">
                <div>
                  <div className="text-2xl font-black text-emerald-700">{activePrivacyChecks} / 5</div>
                  <div className="text-[10px] uppercase font-bold text-slate-500 mt-0.5">Protections Enabled</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-slate-900 capitalize">
                    {settings.dnsProvider || 'System'}
                  </div>
                  <div className="text-[10px] uppercase font-bold text-slate-500 mt-0.5">DNS Resolver</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-slate-900">{localStorageKb} KB</div>
                  <div className="text-[10px] uppercase font-bold text-slate-500 mt-0.5">Local Profile Data</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= PERFORMANCE & POWER ================= */}
          {activeSection === 'performance' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-amber-600" />
                  <span>Performance, Memory & Battery Saver</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Optimize RAM consumption, sleep background tabs, and manage GPU hardware acceleration.
                </p>
              </div>

              {/* Memory Saver Mode */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Memory Saver (Eco Mode)</h3>
                    <p className="text-xs text-slate-500">Automatically hibernate inactive background tabs to liberate RAM for active tasks</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.memorySaverEnabled !== false}
                    onChange={(e) => onUpdateSettings({ memorySaverEnabled: e.target.checked })}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Tab Inactivity Sleep Threshold</div>
                    <div className="text-slate-500">Hibernate tabs after period of non-interaction</div>
                  </div>
                  <div className="flex gap-1.5">
                    {[
                      { val: 15, label: '15m' },
                      { val: 30, label: '30m' },
                      { val: 60, label: '1h' },
                      { val: 120, label: '2h' },
                      { val: 0, label: 'Never' },
                    ].map((t) => (
                      <button
                        key={t.val}
                        onClick={() => onUpdateSettings({ tabSleepTimeoutMinutes: t.val })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          (settings.tabSleepTimeoutMinutes ?? 30) === t.val
                            ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hardware Acceleration & Data Saver */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">GPU & Network Acceleration</h3>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Hardware Acceleration Pipeline</div>
                      <div className="text-slate-500">Use GPU acceleration for smooth compositing, CSS transforms, and video rendering</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.hardwareAcceleration !== false}
                      onChange={(e) => onUpdateSettings({ hardwareAcceleration: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">Low-Bandwidth Data Saver Mode</div>
                      <div className="text-slate-500">Defer heavy images and videos on metered cellular connections</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!settings.dataSaverMode}
                      onChange={(e) => onUpdateSettings({ dataSaverMode: e.target.checked })}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= SEARCH & NETWORKING ================= */}
          {activeSection === 'network' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-600" />
                  <span>Search Engine & Networking</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Manage search providers, DNS-over-HTTPS (DoH) resolution, and custom omnibox templates.
                </p>
              </div>

              {/* Search Provider */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Default Search Provider</h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {[
                    { id: 'google', label: 'Google Search', icon: Globe },
                    { id: 'duckduckgo', label: 'DuckDuckGo (Privacy)', icon: Shield },
                    { id: 'bing', label: 'Microsoft Bing', icon: Compass },
                    { id: 'ai', label: 'Gemini AI Deep Search', icon: Sparkles },
                    { id: 'kagi', label: 'Kagi Premium Search', icon: Search },
                    { id: 'perplexity', label: 'Perplexity AI', icon: Zap },
                  ].map((engine) => {
                    const isSelected = settings.searchEngine === engine.id;
                    const EngineIcon = engine.icon;
                    return (
                      <button
                        key={engine.id}
                        onClick={() => onUpdateSettings({ searchEngine: engine.id as any })}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-blue-50 border-blue-300 text-blue-900 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <EngineIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span className="text-xs">{engine.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DNS-over-HTTPS & User-Agent */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Encrypted DNS (DoH) Resolver</h3>

                <div className="flex items-center justify-between text-xs py-2 border-b border-slate-100">
                  <div>
                    <div className="font-semibold text-slate-900">DNS Provider</div>
                    <div className="text-slate-500">Encrypts domain resolution requests to prevent ISP eavesdropping</div>
                  </div>
                  <select
                    value={settings.dnsProvider || 'system'}
                    onChange={(e) => onUpdateSettings({ dnsProvider: e.target.value as any })}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
                  >
                    <option value="system">System Default</option>
                    <option value="cloudflare">Cloudflare (1.1.1.1)</option>
                    <option value="google">Google Public DNS (8.8.8.8)</option>
                    <option value="quad9">Quad9 Secure (9.9.9.9)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between text-xs py-2">
                  <div>
                    <div className="font-semibold text-slate-900">User-Agent Identity Spoofing</div>
                    <div className="text-slate-500">Report custom browser client string to test site responsiveness</div>
                  </div>
                  <select
                    value={settings.userAgentPreset || 'default'}
                    onChange={(e) => onUpdateSettings({ userAgentPreset: e.target.value as any })}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
                  >
                    <option value="default">Default (Aksh Chromium 128)</option>
                    <option value="safari">Apple Safari (macOS)</option>
                    <option value="firefox">Mozilla Firefox (Linux)</option>
                    <option value="mobile">Apple iPhone (iOS Safari)</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= AUDIO & ACCESSIBILITY ================= */}
          {activeSection === 'accessibility' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-purple-600" />
                  <span>Audio, Speech & Accessibility</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Adjust text-to-speech narration speed, pitch, and accessible readability features.
                </p>
              </div>

              {/* Speech Narration Rate */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">AI Speech Read-Aloud Speed</h3>

                <div className="flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">Narration Playback Rate</div>
                    <div className="text-slate-500">Speed multiplier for in-page voice reading</div>
                  </div>
                  <div className="flex gap-1.5">
                    {[0.75, 1.0, 1.25, 1.5, 2.0].map((s) => (
                      <button
                        key={s}
                        onClick={() => onUpdateSettings({ voiceSpeed: s })}
                        className={`px-3 py-1.5 rounded-xl font-mono text-xs border transition-colors cursor-pointer ${
                          (settings.voiceSpeed || 1.0) === s
                            ? 'bg-purple-50 border-purple-300 text-purple-800 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dyslexic & Readability Options */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Readability & Visual Accessibility</h3>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <div>
                      <div className="font-semibold text-slate-900">Dyslexic-Friendly Typography</div>
                      <div className="text-slate-500">Increases letter-spacing and weighted character bases to reduce reading fatigue</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!settings.dyslexicFont}
                      onChange={(e) => onUpdateSettings({ dyslexicFont: e.target.checked })}
                      className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">Preferred Language Output</div>
                      <div className="text-slate-500">AI responses and translations default language</div>
                    </div>
                    <select
                      value={settings.preferredLanguage || 'en'}
                      onChange={(e) => onUpdateSettings({ preferredLanguage: e.target.value })}
                      className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500 shadow-2xs cursor-pointer"
                    >
                      <option value="en">English (US)</option>
                      <option value="es">Español</option>
                      <option value="fr">Français</option>
                      <option value="de">Deutsch</option>
                      <option value="ja">日本語 (Japanese)</option>
                      <option value="zh">中文 (Chinese)</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= SHORTCUTS & VIM ================= */}
          {activeSection === 'shortcuts' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-amber-600" />
                  <span>Keyboard Shortcuts & Vim Keybindings</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Master lightning-fast browser control with hotkeys and modal navigation.
                </p>
              </div>

              {/* Vim Navigation Mode Toggle */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Vim-Style Navigation Mode</h3>
                    <p className="text-xs text-slate-500">
                      Use <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">j</kbd> /{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">k</kbd> to scroll,{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">t</kbd> for new tab,{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border text-[10px] font-mono">d</kbd> to close tab
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.vimKeybindings}
                    onChange={(e) => onUpdateSettings({ vimKeybindings: e.target.checked })}
                    className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Searchable Hotkeys Table */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-sm font-bold text-slate-900">System Hotkey Reference</h3>
                  <input
                    type="text"
                    placeholder="Search shortcuts..."
                    value={shortcutFilter}
                    onChange={(e) => setShortcutFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-48 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {filteredShortcuts.map((s, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium">{s.action}</span>
                      <kbd className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 font-mono text-[11px] text-slate-800 font-bold shadow-2xs">
                        {s.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= DATA, BACKUP & RESET ================= */}
          {activeSection === 'data' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <HardDrive className="w-5 h-5 text-rose-600" />
                  <span>Data Diagnostics, Backup & Factory Reset</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Export complete snapshots of your browser workspace, restore backups, or selectively purge data.
                </p>
              </div>

              {/* Live Storage Metrics Card */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Active Storage Diagnostics</h3>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xl font-extrabold text-slate-900">{tabsCount}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">Open Tabs</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xl font-extrabold text-slate-900">{bookmarksCount}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">Bookmarks</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xl font-extrabold text-slate-900">{notesCount}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">AI Notes</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xl font-extrabold text-slate-900">{historyCount}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">History Items</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="text-xl font-extrabold text-slate-900">{readingListCount}</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">Reading List</div>
                  </div>
                </div>
              </div>

              {/* JSON Backup & Restore Studio */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">Workspace Backup & Restore</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Export */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4">
                    <div className="space-y-1">
                      <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-indigo-600" />
                        <span>Export Full Browser Snapshot</span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Generates a portable JSON archive containing bookmarks, AI notes, reading list, history, and all custom preferences.
                      </p>
                    </div>

                    <button
                      onClick={handleDefaultExport}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download JSON Backup</span>
                    </button>
                  </div>

                  {/* Import */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4">
                    <div className="space-y-1">
                      <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <span>Restore from JSON Archive</span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Load a previously exported .json configuration to instantly restore your tabs, notes, and custom settings.
                      </p>
                    </div>

                    {importError && (
                      <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                        {importError}
                      </div>
                    )}

                    <label className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{importSuccess ? 'Restored Successfully!' : 'Select Backup File'}</span>
                      <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Granular Purge & Factory Reset */}
              <div className="p-6 rounded-3xl bg-white border border-rose-200 space-y-5 shadow-xs">
                <h3 className="text-sm font-bold text-rose-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Purge Data & Factory Reset</span>
                </h3>

                <div className="space-y-3 text-xs">
                  {onClearHistory && (
                    <div className="flex items-center justify-between py-2 border-b border-slate-100">
                      <div>
                        <div className="font-semibold text-slate-900">Clear Browsing History</div>
                        <div className="text-slate-500">Removes all past visited URLs and navigation timestamps</div>
                      </div>
                      <button
                        onClick={onClearHistory}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer border border-slate-200"
                      >
                        Clear History ({historyCount})
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-rose-700">Factory Reset Browser State</div>
                      <div className="text-slate-500">Deletes all saved tabs, AI notes, history records, and resets preferences to default</div>
                    </div>

                    {showResetConfirm ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            onClearAllLocalData();
                            setShowResetConfirm(false);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-all shadow-xs cursor-pointer text-xs"
                        >
                          Yes, Reset All
                        </button>
                        <button
                          onClick={() => setShowResetConfirm(false)}
                          className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold cursor-pointer text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowResetConfirm(true)}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200 transition-colors cursor-pointer"
                      >
                        Factory Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
