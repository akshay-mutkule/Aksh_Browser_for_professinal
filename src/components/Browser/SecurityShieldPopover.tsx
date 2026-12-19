import React, { useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Zap,
  Cpu,
  EyeOff,
  Activity,
  CheckCircle2,
  Bot,
  Database,
  Globe
} from 'lucide-react';
import { BrowserSettings } from '../../types';

interface SecurityShieldPopoverProps {
  url: string;
  isInternal: boolean;
  onClose: () => void;
  onOpenDevTools: () => void;
  settings?: BrowserSettings;
  onUpdateSettings?: (partial: Partial<BrowserSettings>) => void;
}

export const SecurityShieldPopover: React.FC<SecurityShieldPopoverProps> = ({
  url,
  isInternal,
  onClose,
  onOpenDevTools,
  settings,
  onUpdateSettings,
}) => {
  const isHttps = url.startsWith('https://');
  const isHttp = url.startsWith('http://');

  const hostname = useMemo(() => {
    try {
      if (!isInternal && (isHttps || isHttp)) {
        return new URL(url).hostname;
      }
      return url.replace(/^aksh:\/\//, '').replace(/^nexus:\/\//, '') || 'internal';
    } catch {
      return url;
    }
  }, [url, isInternal, isHttps, isHttp]);

  const diagnostics = useMemo(() => {
    let heapLabel = 'N/A';
    let heapDetail = 'Browser sandbox';
    const perfAny = performance as Performance & {
      memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
    };
    if (perfAny?.memory?.usedJSHeapSize) {
      const usedMb = perfAny.memory.usedJSHeapSize / (1024 * 1024);
      const limitMb = perfAny.memory.jsHeapSizeLimit / (1024 * 1024);
      heapLabel = `${usedMb.toFixed(1)} MB`;
      heapDetail = `${Math.round((usedMb / limitMb) * 100)}% of heap limit`;
    }

    let loadLabel = '—';
    let loadDetail = 'Client-rendered';
    const navEntries = performance.getEntriesByType?.('navigation') as PerformanceNavigationTiming[] | undefined;
    if (navEntries && navEntries[0]) {
      const t = Math.max(0, Math.round(navEntries[0].responseEnd - navEntries[0].requestStart));
      loadLabel = t > 0 ? `${t} ms` : '<1 ms';
      loadDetail = navEntries[0].nextHopProtocol ? navEntries[0].nextHopProtocol.toUpperCase() : 'Local cache';
    }

    let storageBytes = 0;
    let storageKeys = 0;
    try {
      storageKeys = localStorage.length;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        storageBytes += (k.length + v.length) * 2;
      }
    } catch {
      // Ignore storage access restrictions
    }
    const storageKb = (storageBytes / 1024).toFixed(1);

    const domNodes = typeof document !== 'undefined' ? document.querySelectorAll('*').length : 0;

    return { heapLabel, heapDetail, loadLabel, loadDetail, storageKb, storageKeys, domNodes };
  }, []);

  const protocolLabel = isInternal ? 'Local' : isHttps ? 'HTTPS' : isHttp ? 'HTTP' : 'Sandbox';
  const trackerShield = settings?.adBlockerEnabled !== false;
  const memorySaver = settings?.memorySaverEnabled !== false;
  const cookieSandbox = settings?.blockThirdPartyCookies !== false;
  const httpsOnly = settings?.httpsOnlyMode !== false;

  const updateToggle = (key: keyof BrowserSettings, value: boolean) => {
    onUpdateSettings?.({ [key]: value });
  };

  return (
    <div className="absolute left-0 top-full mt-2 w-80 bg-[var(--aksh-surface)] border border-[var(--aksh-border)] rounded-2xl shadow-2xl p-4 text-xs z-50 select-none text-[var(--aksh-text)] animate-in fade-in slide-in-from-top-2 duration-150">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--aksh-border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
              isHttp
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                : isInternal
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-500'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
            }`}
          >
            {isInternal ? (
              <ShieldCheck className="w-4 h-4" />
            ) : isHttp ? (
              <ShieldAlert className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[var(--aksh-text)] leading-tight truncate">
              {isInternal ? 'Aksh Local Protocol' : isHttps ? 'Encrypted Connection' : isHttp ? 'Unencrypted HTTP' : 'Isolated View'}
            </div>
            <div className="text-[11px] text-[var(--aksh-muted)] font-mono truncate max-w-[175px]">
              {hostname}
            </div>
          </div>
        </div>
        <span
          className={`text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 ${
            isHttp ? 'text-amber-500' : isInternal ? 'text-blue-500' : 'text-emerald-500'
          }`}
        >
          {protocolLabel}
        </span>
      </div>

      {/* Live Browser Diagnostics */}
      <div className="py-3 border-b border-[var(--aksh-border)] space-y-2">
        <div className="text-[10px] font-bold text-[var(--aksh-muted)] uppercase tracking-wider">
          Live Session Diagnostics
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] rounded-xl p-2">
            <div className="flex items-center gap-1.5 text-[var(--aksh-muted)] mb-1 text-[10px]">
              <Cpu className="w-3 h-3 text-blue-500" />
              <span>JS Heap</span>
            </div>
            <div className="font-mono font-bold text-[var(--aksh-text)] text-xs">{diagnostics.heapLabel}</div>
            <div className="text-[10px] text-[var(--aksh-muted)] truncate">{diagnostics.heapDetail}</div>
          </div>

          <div className="bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] rounded-xl p-2">
            <div className="flex items-center gap-1.5 text-[var(--aksh-muted)] mb-1 text-[10px]">
              <Activity className="w-3 h-3 text-amber-500" />
              <span>Response Time</span>
            </div>
            <div className="font-mono font-bold text-[var(--aksh-text)] text-xs">{diagnostics.loadLabel}</div>
            <div className="text-[10px] text-[var(--aksh-muted)] truncate">{diagnostics.loadDetail}</div>
          </div>

          <div className="bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] rounded-xl p-2">
            <div className="flex items-center gap-1.5 text-[var(--aksh-muted)] mb-1 text-[10px]">
              <Database className="w-3 h-3 text-emerald-500" />
              <span>Local Storage</span>
            </div>
            <div className="font-mono font-bold text-[var(--aksh-text)] text-xs">{diagnostics.storageKb} KB</div>
            <div className="text-[10px] text-[var(--aksh-muted)]">{diagnostics.storageKeys} keys stored</div>
          </div>

          <div className="bg-[var(--aksh-chrome)] border border-[var(--aksh-border)] rounded-xl p-2">
            <div className="flex items-center gap-1.5 text-[var(--aksh-muted)] mb-1 text-[10px]">
              <Globe className="w-3 h-3 text-indigo-500" />
              <span>DOM Nodes</span>
            </div>
            <div className="font-mono font-bold text-[var(--aksh-text)] text-xs">{diagnostics.domNodes.toLocaleString()}</div>
            <div className="text-[10px] text-[var(--aksh-muted)]">Active shell tree</div>
          </div>
        </div>
      </div>

      {/* Live Privacy & Shield Toggles */}
      <div className="py-3 border-b border-[var(--aksh-border)] space-y-2.5">
        <div className="text-[10px] font-bold text-[var(--aksh-muted)] uppercase tracking-wider">
          Privacy Shield Controls
        </div>

        <label className="flex items-center justify-between cursor-pointer gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <EyeOff className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-[var(--aksh-text)]">Ad &amp; Tracker Shield</div>
              <div className="text-[10px] text-[var(--aksh-muted)] truncate">Synced with global browser settings</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={trackerShield}
            onChange={(e) => updateToggle('adBlockerEnabled', e.target.checked)}
            className="rounded accent-blue-600 cursor-pointer shrink-0"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Zap className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-[var(--aksh-text)]">Memory Saver</div>
              <div className="text-[10px] text-[var(--aksh-muted)] truncate">Auto-snooze idle background tabs</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={memorySaver}
            onChange={(e) => updateToggle('memorySaverEnabled', e.target.checked)}
            className="rounded accent-emerald-600 cursor-pointer shrink-0"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-[var(--aksh-text)]">Block 3rd-Party Cookies</div>
              <div className="text-[10px] text-[var(--aksh-muted)] truncate">Cross-site tracking isolation</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={cookieSandbox}
            onChange={(e) => updateToggle('blockThirdPartyCookies', e.target.checked)}
            className="rounded accent-purple-600 cursor-pointer shrink-0"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-[var(--aksh-text)]">HTTPS-Only Mode</div>
              <div className="text-[10px] text-[var(--aksh-muted)] truncate">Upgrade insecure web requests</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={httpsOnly}
            onChange={(e) => updateToggle('httpsOnlyMode', e.target.checked)}
            className="rounded accent-amber-600 cursor-pointer shrink-0"
          />
        </label>
      </div>

      {/* Action Footer */}
      <div className="pt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onOpenDevTools();
            onClose();
          }}
          className="flex items-center gap-1.5 text-blue-500 hover:underline font-semibold text-[11px] cursor-pointer"
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Open AI DevTools</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 rounded-lg bg-[var(--aksh-chrome)] hover:bg-[var(--aksh-surface-hover)] border border-[var(--aksh-border)] text-[var(--aksh-text)] font-medium text-[11px] cursor-pointer transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};
