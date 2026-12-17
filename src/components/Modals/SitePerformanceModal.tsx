import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Activity,
  Cpu,
  Shield,
  Zap,
  Lock,
  Globe,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { Tab } from '../../types';

interface SitePerformanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: Tab | null;
  onOpenDevTools?: () => void;
}

interface TelemetryMetrics {
  heapUsedMb: string;
  heapLimitMb: string;
  ttfbMs: string;
  domNodes: number;
  payloadKb: string;
  fps: number;
  protocol: string;
  connectionType: string;
  storageEntries: number;
}

export const SitePerformanceModal: React.FC<SitePerformanceModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onOpenDevTools = () => {},
}) => {
  const [cacheCleared, setCacheCleared] = useState(false);
  const [gcTriggered, setGcTriggered] = useState(false);
  const [metrics, setMetrics] = useState<TelemetryMetrics>({
    heapUsedMb: '—',
    heapLimitMb: '—',
    ttfbMs: '—',
    domNodes: 0,
    payloadKb: '0 KB',
    fps: 60,
    protocol: 'HTTPS',
    connectionType: 'Standard',
    storageEntries: 0,
  });

  const collectTelemetry = useCallback(() => {
    if (!activeTab) return;

    const perfAny = performance as any;
    let heapUsedMb = activeTab.memoryMb ? `${activeTab.memoryMb.toFixed(1)} MB` : 'N/A';
    let heapLimitMb = 'Isolated Heap';
    if (perfAny?.memory?.usedJSHeapSize) {
      heapUsedMb = `${(perfAny.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
      heapLimitMb = `${Math.round(perfAny.memory.jsHeapSizeLimit / (1024 * 1024))} MB limit`;
    }

    let ttfbMs = 'Local';
    try {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      if (navEntries.length > 0 && navEntries[0].responseStart > 0) {
        const val = Math.max(1, Math.round(navEntries[0].responseStart - navEntries[0].requestStart));
        ttfbMs = `${val} ms`;
      }
    } catch {
      // Ignore unsupported PerformanceNavigationTiming
    }

    const domNodes = typeof document !== 'undefined' ? document.querySelectorAll('*').length : 0;
    const textBytes = new Blob([activeTab.extractedText || activeTab.metaDescription || '']).size;
    const payloadKb =
      textBytes >= 1024 ? `${(textBytes / 1024).toFixed(1)} KB` : `${textBytes} B`;

    let protocol = 'Internal';
    if (activeTab.url.startsWith('https://')) protocol = 'HTTPS · TLS';
    else if (activeTab.url.startsWith('http://')) protocol = 'HTTP (Unencrypted)';
    else if (activeTab.url.startsWith('aksh://')) protocol = 'Aksh Internal';

    const conn = (navigator as any).connection;
    const connectionType = conn?.effectiveType
      ? `${String(conn.effectiveType).toUpperCase()}${conn.downlink ? ` (${conn.downlink} Mbps)` : ''}`
      : navigator.onLine
      ? 'Online'
      : 'Offline';

    let storageEntries = 0;
    try {
      storageEntries = localStorage.length + sessionStorage.length;
    } catch {
      storageEntries = 0;
    }

    setMetrics((prev) => ({
      ...prev,
      heapUsedMb,
      heapLimitMb,
      ttfbMs,
      domNodes,
      payloadKb,
      protocol,
      connectionType,
      storageEntries,
    }));
  }, [activeTab]);

  // Measure actual rendering frame rate via requestAnimationFrame while open
  useEffect(() => {
    if (!isOpen || !activeTab) return;
    collectTelemetry();

    let frameCount = 0;
    let startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frameCount += 1;
      const elapsed = now - startTime;
      if (elapsed >= 500) {
        const measuredFps = Math.min(240, Math.round((frameCount * 1000) / elapsed));
        setMetrics((prev) => ({ ...prev, fps: measuredFps }));
        frameCount = 0;
        startTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, activeTab, collectTelemetry]);

  if (!isOpen || !activeTab) return null;

  const handleRefreshMetrics = () => {
    collectTelemetry();
    setGcTriggered(true);
    setTimeout(() => setGcTriggered(false), 2000);
  };

  const handleClearCache = async () => {
    try {
      sessionStorage.clear();
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
    collectTelemetry();
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2500);
  };

  const isSecure = activeTab.url.startsWith('https://') || activeTab.url.startsWith('aksh://');

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shadow-xs">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Site Runtime & Performance Inspector
              </h2>
              <p className="text-[11px] text-slate-500 truncate max-w-xs">
                Measured heap, DOM tree, transport protocol, and frame cadence
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Target URL Info */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Globe className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-900 truncate">{activeTab.title}</div>
                <div className="text-[10px] text-slate-400 font-mono truncate">{activeTab.url}</div>
              </div>
            </div>
            <span className={`text-[11px] font-semibold shrink-0 ${isSecure ? 'text-emerald-700' : 'text-amber-700'}`}>
              {metrics.protocol}
            </span>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Cpu className="w-3.5 h-3.5 text-blue-500" />
                <span>JS Heap / Tab</span>
              </div>
              <div className="text-lg font-bold text-slate-900">{metrics.heapUsedMb}</div>
              <div className="text-[10px] text-slate-500 font-medium">{metrics.heapLimitMb}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Activity className="w-3.5 h-3.5 text-amber-500" />
                <span>App TTFB</span>
              </div>
              <div className="text-lg font-bold text-slate-900">{metrics.ttfbMs}</div>
              <div className="text-[10px] text-slate-500 truncate">{metrics.connectionType}</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>Extracted Text</span>
              </div>
              <div className="text-lg font-bold text-slate-900">{metrics.payloadKb}</div>
              <div className="text-[10px] text-slate-500 font-medium">
                {activeTab.headings?.length || 0} indexed headings
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Layers className="w-3.5 h-3.5 text-purple-500" />
                <span>Live DOM Nodes</span>
              </div>
              <div className="text-lg font-bold text-slate-900">{metrics.domNodes.toLocaleString()}</div>
              <div className="text-[10px] text-slate-500">{metrics.storageEntries} storage keys</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Lock className="w-3.5 h-3.5 text-blue-500" />
                <span>Transport Origin</span>
              </div>
              <div className="text-xs font-bold text-slate-900 mt-1 font-mono truncate">
                {isSecure ? 'Encrypted Origin' : 'Cleartext / Local'}
              </div>
              <div className="text-[10px] text-slate-500">
                {activeTab.containerId || 'default'} container
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-bold mb-1">
                <Zap className="w-3.5 h-3.5 text-emerald-500" />
                <span>Measured Frame Rate</span>
              </div>
              <div className="text-lg font-bold text-slate-900">{metrics.fps} FPS</div>
              <div className="text-[10px] text-emerald-700 font-medium">Live rAF sample</div>
            </div>
          </div>

          {/* Quick Controls */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Runtime Actions
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={handleRefreshMetrics}
                className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-500" />
                  <span>Re-Sample Runtime Telemetry</span>
                </div>
                {gcTriggered && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </button>

              <button
                onClick={handleClearCache}
                className="p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>Clear Session & CacheStorage</span>
                </div>
                {cacheCleared && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
          <button
            onClick={() => {
              onOpenDevTools();
              onClose();
            }}
            className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>Open AI DOM Inspector & DevTools</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
