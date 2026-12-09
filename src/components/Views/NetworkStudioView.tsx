import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  Search,
  Copy,
  Check,
  Terminal,
  Send,
  Sliders,
  RefreshCw,
  Bookmark,
  Plus,
  Download,
  X
} from 'lucide-react';
import { Tab, NetworkTrafficItem, NetworkMockRule, NetworkAuditFinding } from '../../types';
import { runNetworkAudit } from '../../services/api';

interface NetworkStudioViewProps {
  activeTab: Tab | null;
  onSaveAsNote: (title: string, content: string, sourceUrl?: string) => void;
  onNavigateUrl?: (url: string) => void;
}

const DEFAULT_MOCK_RULES: NetworkMockRule[] = [
  {
    id: 'rule-1',
    name: 'Auth Session Mock',
    enabled: false,
    urlPattern: '*/api/v1/auth/session*',
    method: 'ALL',
    overrideStatus: 200,
    responseBody: JSON.stringify(
      {
        authenticated: true,
        role: 'Architect',
      },
      null,
      2
    ),
    delayMs: 40,
    injectHeaders: { 'X-Mock-Rule': 'auth-session' },
  },
  {
    id: 'rule-2',
    name: '429 Rate Limit Simulation',
    enabled: false,
    urlPattern: '*/analytics/*',
    method: 'POST',
    overrideStatus: 429,
    responseBody: JSON.stringify({ error: 'Too Many Requests', retryAfterSeconds: 60 }, null, 2),
    delayMs: 250,
    injectHeaders: { 'Retry-After': '60' },
  },
];

function mapInitiatorToType(initiator: string): NetworkTrafficItem['type'] {
  const lower = (initiator || '').toLowerCase();
  if (lower === 'fetch') return 'fetch';
  if (lower === 'xmlhttprequest') return 'xhr';
  if (lower === 'script') return 'script';
  if (lower === 'css' || lower === 'link') return 'stylesheet';
  if (lower === 'img' || lower === 'image') return 'image';
  if (lower === 'video' || lower === 'audio') return 'media';
  return 'document';
}

function globMatchesUrl(pattern: string, url: string): boolean {
  try {
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`, 'i').test(url);
  } catch {
    return url.toLowerCase().includes(pattern.replace(/\*/g, '').toLowerCase());
  }
}

function analyzeSecurityWarnings(url: string, headers: Record<string, string>): string[] {
  const warnings: string[] = [];
  if (url.startsWith('http://')) {
    warnings.push('Unencrypted HTTP transport detected.');
  }
  if (/[?&](api_key|apikey|token|secret|password|auth)=/i.test(url)) {
    warnings.push('Sensitive credential parameter appears in URL query string.');
  }
  if (headers['access-control-allow-origin'] === '*') {
    warnings.push('Wildcard CORS header (Access-Control-Allow-Origin: *).');
  }
  return warnings;
}

function readRealResourceTraffic(): NetworkTrafficItem[] {
  try {
    const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return entries
      .slice(-120)
      .reverse()
      .map((entry, idx) => {
        const dns = Math.max(0, Math.round(entry.domainLookupEnd - entry.domainLookupStart));
        const tcp = Math.max(0, Math.round(entry.connectEnd - entry.connectStart));
        const tls =
          entry.secureConnectionStart > 0 && entry.connectEnd > entry.secureConnectionStart
            ? Math.round(entry.connectEnd - entry.secureConnectionStart)
            : 0;
        const ttfb =
          entry.responseStart > 0 && entry.requestStart > 0
            ? Math.max(0, Math.round(entry.responseStart - entry.requestStart))
            : 0;
        const download =
          entry.responseEnd > 0 && entry.responseStart > 0
            ? Math.max(0, Math.round(entry.responseEnd - entry.responseStart))
            : 0;
        const status = (entry as unknown as { responseStatus?: number }).responseStatus || 200;
        const warnings = analyzeSecurityWarnings(entry.name, {});

        return {
          id: `perf-${idx}-${Math.round(entry.startTime)}`,
          url: entry.name,
          method: 'GET',
          status,
          statusText: status >= 200 && status < 300 ? 'OK' : status === 0 ? 'Opaque / CORS' : 'Status',
          type: mapInitiatorToType(entry.initiatorType),
          sizeBytes: entry.transferSize || entry.encodedBodySize || 0,
          durationMs: Math.max(0, Math.round(entry.duration * 10) / 10),
          timestamp: new Date(performance.timeOrigin + entry.startTime).toLocaleTimeString(),
          requestHeaders: {},
          responseHeaders: {
            'x-protocol': entry.nextHopProtocol || 'http/1.1',
            'x-initiator': entry.initiatorType || 'other',
          },
          timing: { dns, tcp, tls, ttfb, download },
          securityWarnings: warnings.length > 0 ? warnings : undefined,
        };
      });
  } catch {
    return [];
  }
}

function parseHeaderLines(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  raw.split('\n').forEach((line) => {
    const colon = line.indexOf(':');
    if (colon > 0) {
      const k = line.slice(0, colon).trim();
      const v = line.slice(colon + 1).trim();
      if (k) out[k] = v;
    }
  });
  return out;
}

function runDeterministicSecurityChecks(items: NetworkTrafficItem[]): NetworkAuditFinding[] {
  const findings: NetworkAuditFinding[] = [];
  items.forEach((item, idx) => {
    if (item.url.startsWith('http://')) {
      findings.push({
        id: `det-http-${idx}`,
        severity: 'HIGH',
        title: 'Cleartext HTTP Request',
        description: 'Request transmitted over unencrypted HTTP without TLS protection.',
        recommendation: 'Switch endpoint URL to HTTPS and enable HSTS.',
        affectedUrl: item.url,
        category: 'Transport',
      });
    }
    if (/[?&](api_key|apikey|token|secret|password|auth)=/i.test(item.url)) {
      findings.push({
        id: `det-cred-${idx}`,
        severity: 'CRITICAL',
        title: 'Credential Parameter in Query String',
        description: 'Secret token or API key detected in query parameters, which may be logged in proxies or browser history.',
        recommendation: 'Pass credentials in an Authorization header or POST body.',
        affectedUrl: item.url,
        category: 'Credentials',
      });
    }
    if (item.responseHeaders['access-control-allow-origin'] === '*') {
      findings.push({
        id: `det-cors-${idx}`,
        severity: 'MEDIUM',
        title: 'Permissive Wildcard CORS Header',
        description: 'Endpoint responds with Access-Control-Allow-Origin: *, permitting any third-party origin to read responses.',
        recommendation: 'Restrict Access-Control-Allow-Origin to trusted explicit origins.',
        affectedUrl: item.url,
        category: 'CORS',
      });
    }
  });
  return findings;
}

export const NetworkStudioView: React.FC<NetworkStudioViewProps> = ({
  activeTab,
  onSaveAsNote,
}) => {
  const [activeTabMode, setActiveTabMode] = useState<'traffic' | 'mock_rules' | 'curl_studio' | 'security_audit'>('traffic');

  const [browserEntries, setBrowserEntries] = useState<NetworkTrafficItem[]>(() => readRealResourceTraffic());
  const [replayEntries, setReplayEntries] = useState<NetworkTrafficItem[]>([]);

  const trafficItems = useMemo(() => [...replayEntries, ...browserEntries], [replayEntries, browserEntries]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(() => readRealResourceTraffic()[0]?.id || null);

  const selectedRequest = useMemo(
    () => trafficItems.find((t) => t.id === selectedRequestId) || null,
    [trafficItems, selectedRequestId]
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'GET' | 'POST' | 'PUT' | 'DELETE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | '2xx' | '3xx' | '4xx' | '5xx'>('ALL');

  // Mock Rules (real rule matcher used by HTTP Replay Studio + rule tester)
  const [mockRules, setMockRules] = useState<NetworkMockRule[]>(() => {
    try {
      const saved = localStorage.getItem('aksh_network_mock_rules');
      return saved ? JSON.parse(saved) : DEFAULT_MOCK_RULES;
    } catch {
      return DEFAULT_MOCK_RULES;
    }
  });
  const [newRuleModalOpen, setNewRuleModalOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [newRuleMethod, setNewRuleMethod] = useState<'ALL' | 'GET' | 'POST' | 'PUT' | 'DELETE'>('ALL');
  const [newRuleStatus, setNewRuleStatus] = useState<number>(200);
  const [newRuleBody, setNewRuleBody] = useState('{\n  "mock": true,\n  "message": "Intercepted by local rule"\n}');
  const [newRuleDelay, setNewRuleDelay] = useState<number>(0);

  // cURL / Replay Studio
  const [curlMethod, setCurlMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'>('GET');
  const [curlUrl, setCurlUrl] = useState('/api/health');
  const [curlHeaders, setCurlHeaders] = useState('Accept: application/json');
  const [curlBody, setCurlBody] = useState('{\n  "message": "Hello from Aksh Browser"\n}');
  const [curlTargetLang, setCurlTargetLang] = useState<'curl' | 'fetch' | 'axios' | 'python' | 'go' | 'rust'>('curl');
  const [curlResponse, setCurlResponse] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    headers?: Record<string, string>;
    data?: unknown;
    error?: string;
    mockedBy?: string;
  } | null>(null);
  const [curlLoading, setCurlLoading] = useState(false);
  const [bypassMockRules, setBypassMockRules] = useState(false);

  // Security Audit
  const [isAuditing, setIsAuditing] = useState(false);
  const [aiFindings, setAiFindings] = useState<NetworkAuditFinding[]>([]);
  const [securityScore, setSecurityScore] = useState<number | null>(null);
  const [auditOverview, setAuditOverview] = useState<string>('');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('aksh_network_mock_rules', JSON.stringify(mockRules));
    } catch {
      // ignore
    }
  }, [mockRules]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const refreshResources = useCallback(() => {
    setBrowserEntries(readRealResourceTraffic());
  }, []);

  const filteredTraffic = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trafficItems.filter((item) => {
      if (q && !item.url.toLowerCase().includes(q) && !item.method.toLowerCase().includes(q) && !String(item.status).includes(q)) {
        return false;
      }
      if (methodFilter !== 'ALL' && item.method !== methodFilter) return false;
      if (statusFilter !== 'ALL') {
        const s = item.status;
        if (statusFilter === '2xx' && (s < 200 || s >= 300)) return false;
        if (statusFilter === '3xx' && (s < 300 || s >= 400)) return false;
        if (statusFilter === '4xx' && (s < 400 || s >= 500)) return false;
        if (statusFilter === '5xx' && s < 500) return false;
      }
      return true;
    });
  }, [trafficItems, searchQuery, methodFilter, statusFilter]);

  const totalBytes = useMemo(() => trafficItems.reduce((acc, i) => acc + i.sizeBytes, 0), [trafficItems]);
  const deterministicFindings = useMemo(() => runDeterministicSecurityChecks(trafficItems), [trafficItems]);

  const handleExportHarLikeJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      activeTabUrl: activeTab?.url || null,
      entries: filteredTraffic,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `network-capture-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddMockRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim() || !newRulePattern.trim()) return;
    const newRule: NetworkMockRule = {
      id: `rule-${Date.now()}`,
      name: newRuleName.trim(),
      enabled: true,
      urlPattern: newRulePattern.trim(),
      method: newRuleMethod,
      overrideStatus: Number(newRuleStatus),
      responseBody: newRuleBody,
      delayMs: Number(newRuleDelay),
      injectHeaders: { 'X-Intercepted-By': newRuleName.trim() },
    };
    setMockRules((prev) => [newRule, ...prev]);
    setNewRuleModalOpen(false);
    setNewRuleName('');
    setNewRulePattern('');
  };

  // Real HTTP request runner (honors active mock rules unless bypassed)
  const handleExecuteCurl = async () => {
    const targetUrl = curlUrl.trim();
    if (!targetUrl) return;
    setCurlLoading(true);
    setCurlResponse(null);

    const parsedHeaders = parseHeaderLines(curlHeaders);
    const start = performance.now();

    try {
      const matchingRule = !bypassMockRules
        ? mockRules.find(
            (r) => r.enabled && (r.method === 'ALL' || r.method === curlMethod) && globMatchesUrl(r.urlPattern, targetUrl)
          )
        : undefined;

      if (matchingRule) {
        if (matchingRule.delayMs > 0) {
          await new Promise((r) => setTimeout(r, matchingRule.delayMs));
        }
        const dur = Math.round(performance.now() - start);
        let parsedBody: unknown = matchingRule.responseBody;
        try {
          parsedBody = JSON.parse(matchingRule.responseBody);
        } catch {
          // keep text
        }
        const entry: NetworkTrafficItem = {
          id: `replay-${Date.now()}`,
          url: targetUrl,
          method: curlMethod,
          status: matchingRule.overrideStatus,
          statusText: 'Mocked',
          type: 'fetch',
          sizeBytes: new Blob([matchingRule.responseBody]).size,
          durationMs: dur,
          timestamp: new Date().toLocaleTimeString(),
          requestHeaders: parsedHeaders,
          responseHeaders: matchingRule.injectHeaders,
          requestBody: ['POST', 'PUT', 'PATCH'].includes(curlMethod) ? curlBody : undefined,
          responseBody: matchingRule.responseBody,
          timing: { dns: 0, tcp: 0, tls: 0, ttfb: dur, download: 0 },
          tabTitle: `Mock Rule: ${matchingRule.name}`,
        };
        setReplayEntries((prev) => [entry, ...prev]);
        setSelectedRequestId(entry.id);
        setCurlResponse({
          status: matchingRule.overrideStatus,
          statusText: `Intercepted (${matchingRule.name})`,
          durationMs: dur,
          headers: matchingRule.injectHeaders,
          data: parsedBody,
          mockedBy: matchingRule.name,
        });
        return;
      }

      const init: RequestInit = {
        method: curlMethod,
        headers: parsedHeaders,
      };
      if (['POST', 'PUT', 'PATCH'].includes(curlMethod) && curlBody.trim()) {
        init.body = curlBody;
        if (!Object.keys(parsedHeaders).some((k) => k.toLowerCase() === 'content-type')) {
          init.headers = { ...parsedHeaders, 'Content-Type': 'application/json' };
        }
      }

      const res = await fetch(targetUrl, init);
      const dur = Math.round(performance.now() - start);
      const text = await res.text();
      let parsedData: unknown = text;
      try {
        parsedData = JSON.parse(text);
      } catch {
        // leave plain text
      }
      const respHeaders = Object.fromEntries(res.headers.entries());
      const warnings = analyzeSecurityWarnings(targetUrl, respHeaders);

      const capturedItem: NetworkTrafficItem = {
        id: `replay-${Date.now()}`,
        url: targetUrl,
        method: curlMethod,
        status: res.status,
        statusText: res.statusText || 'OK',
        type: 'fetch',
        sizeBytes: new Blob([text]).size,
        durationMs: dur,
        timestamp: new Date().toLocaleTimeString(),
        requestHeaders: parsedHeaders,
        responseHeaders: respHeaders,
        requestBody: ['POST', 'PUT', 'PATCH'].includes(curlMethod) ? curlBody : undefined,
        responseBody: text,
        timing: { dns: 0, tcp: 0, tls: 0, ttfb: dur, download: 0 },
        securityWarnings: warnings.length > 0 ? warnings : undefined,
        tabTitle: 'Replay Studio',
      };

      setReplayEntries((prev) => [capturedItem, ...prev]);
      setSelectedRequestId(capturedItem.id);
      setCurlResponse({
        status: res.status,
        statusText: res.statusText,
        durationMs: dur,
        headers: respHeaders,
        data: parsedData,
      });
      refreshResources();
    } catch (err: any) {
      setCurlResponse({
        status: 0,
        statusText: 'Network / CORS Error',
        durationMs: Math.round(performance.now() - start),
        error: err?.message || 'Request blocked by CORS or network unavailable.',
      });
    } finally {
      setCurlLoading(false);
    }
  };

  const handleRunSecurityAudit = async () => {
    setIsAuditing(true);
    try {
      const sample = trafficItems.slice(0, 30);
      const res = await runNetworkAudit(sample);
      setAiFindings(res.findings || []);
      setSecurityScore(res.securityScore ?? null);
      setAuditOverview(res.overview || '');
    } catch {
      setAiFindings([]);
      setAuditOverview('AI deep audit unavailable; showing deterministic local inspection findings.');
    } finally {
      setIsAuditing(false);
    }
  };

  const generateCodeSnippet = (req: NetworkTrafficItem | null, lang: string) => {
    const url = req ? req.url : curlUrl;
    const method = req ? req.method : curlMethod;
    const headersObj = req ? req.requestHeaders : parseHeaderLines(curlHeaders);
    const body = req ? req.requestBody : ['POST', 'PUT', 'PATCH'].includes(method) ? curlBody : undefined;
    const headerEntries = Object.entries(headersObj);

    switch (lang) {
      case 'curl': {
        const hFlags = headerEntries.map(([k, v]) => `  -H "${k}: ${v}"`).join(' \\\n');
        const bFlag = body ? ` \\\n  -d '${body.replace(/\n/g, ' ')}'` : '';
        return `curl -X ${method} "${url}"${hFlags ? ` \\\n${hFlags}` : ''}${bFlag}`;
      }
      case 'fetch': {
        const hStr = headerEntries.length ? `\n  headers: ${JSON.stringify(headersObj, null, 4)},` : '';
        const bStr = body ? `\n  body: ${JSON.stringify(body)},` : '';
        return `const response = await fetch("${url}", {\n  method: "${method}",${hStr}${bStr}\n});\nconst data = await response.text();\nconsole.log(response.status, data);`;
      }
      case 'axios': {
        const hStr = headerEntries.length ? `\n  headers: ${JSON.stringify(headersObj)},` : '';
        const bStr = body ? `\n  data: ${body},` : '';
        return `import axios from 'axios';\n\nconst res = await axios({\n  method: '${method.toLowerCase()}',\n  url: '${url}',${hStr}${bStr}\n});\nconsole.log(res.data);`;
      }
      case 'python': {
        const hStr = JSON.stringify(headersObj);
        return `import requests\n\nurl = "${url}"\nheaders = ${hStr}\n${
          body
            ? `payload = ${body}\nresp = requests.${method.toLowerCase()}(url, headers=headers, json=payload)`
            : `resp = requests.${method.toLowerCase()}(url, headers=headers)`
        }\nprint(resp.status_code, resp.text)`;
      }
      case 'go':
        return `package main\n\nimport (\n  "fmt"\n  "io"\n  "net/http"\n)\n\nfunc main() {\n  req, _ := http.NewRequest("${method}", "${url}", nil)\n${headerEntries
          .map(([k, v]) => `  req.Header.Set("${k}", "${v}")`)
          .join('\n')}\n  resp, err := http.DefaultClient.Do(req)\n  if err != nil { panic(err) }\n  defer resp.Body.Close()\n  b, _ := io.ReadAll(resp.Body)\n  fmt.Println(resp.StatusCode, string(b))\n}`;
      case 'rust':
        return `use reqwest;\n\n#[tokio::main]\nasync fn main() -> Result<(), Box<dyn std::error::Error>> {\n  let client = reqwest::Client::new();\n  let res = client.${method.toLowerCase()}("${url}")${headerEntries
          .map(([k, v]) => `\n    .header("${k}", "${v}")`)
          .join('')}\n    .send()\n    .await?;\n  println!("{} {}", res.status(), res.text().await?);\n  Ok(())\n}`;
      default:
        return '';
    }
  };

  const allFindings = useMemo(() => [...deterministicFindings, ...aiFindings], [deterministicFindings, aiFindings]);

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 py-3 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-sm font-semibold text-white">Network & HTTP Studio</h1>
          <p className="text-[11px] text-slate-400">
            {trafficItems.length} captured entries ·{' '}
            {totalBytes > 1024 ? `${(totalBytes / 1024).toFixed(1)} KB` : `${totalBytes} B`} ·{' '}
            {mockRules.filter((r) => r.enabled).length} mock rule{mockRules.filter((r) => r.enabled).length === 1 ? '' : 's'} active
          </p>
        </div>

        <nav className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-lg text-xs">
          {[
            { id: 'traffic', label: 'Traffic Stream', icon: Activity },
            { id: 'curl_studio', label: 'Replay Studio', icon: Terminal },
            { id: 'mock_rules', label: 'Mock Rules', icon: Sliders },
            { id: 'security_audit', label: 'Security Audit', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTabMode === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTabMode(tab.id as typeof activeTabMode)}
                className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 font-medium cursor-pointer transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* SUB-VIEW 1: TRAFFIC STREAM */}
      {activeTabMode === 'traffic' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 py-2.5 bg-slate-900/40 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={refreshResources}
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 border border-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                onClick={() => setReplayEntries([])}
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 border border-slate-700 cursor-pointer"
                title="Clear custom replay logs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Replays</span>
              </button>
              <button
                onClick={handleExportHarLikeJson}
                className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 border border-slate-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-1 max-w-lg justify-end">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter URL, method, status..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as typeof methodFilter)}
                className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-300 cursor-pointer"
              >
                <option value="ALL">All Methods</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-300 cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="2xx">2xx</option>
                <option value="3xx">3xx</option>
                <option value="4xx">4xx</option>
                <option value="5xx">5xx</option>
              </select>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-[11px] font-medium text-slate-400 z-10">
                  <tr>
                    <th className="py-2.5 px-3">Method</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Endpoint</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Latency</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {filteredTraffic.map((item) => {
                    const isSelected = selectedRequest?.id === item.id;
                    const statusColor =
                      item.status >= 200 && item.status < 300
                        ? 'text-emerald-400'
                        : item.status >= 400
                        ? 'text-rose-400'
                        : 'text-slate-300';

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedRequestId(item.id)}
                        className={`cursor-pointer ${isSelected ? 'bg-slate-900' : 'hover:bg-slate-900/50'}`}
                      >
                        <td className="py-2 px-3 text-cyan-400 font-semibold">{item.method}</td>
                        <td className={`py-2 px-3 font-semibold ${statusColor}`}>{item.status}</td>
                        <td className="py-2 px-3 truncate max-w-xs sm:max-w-md text-slate-200 font-sans" title={item.url}>
                          <div className="flex items-center gap-1.5">
                            {item.securityWarnings && item.securityWarnings.length > 0 && (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                            <span className="truncate">{item.url}</span>
                          </div>
                        </td>
                        <td className="py-2 px-3 text-slate-400 text-[11px]">{item.type}</td>
                        <td className="py-2 px-3 text-slate-300 tabular-nums">{item.durationMs} ms</td>
                        <td className="py-2 px-3 text-slate-400 tabular-nums">
                          {item.sizeBytes > 1024 ? `${(item.sizeBytes / 1024).toFixed(1)} KB` : `${item.sizeBytes} B`}
                        </td>
                        <td className="py-2 px-3 text-slate-500 text-[11px] tabular-nums">{item.timestamp}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedRequest && (
              <aside className="w-96 lg:w-[440px] bg-slate-900 border-l border-slate-800 flex flex-col shrink-0 overflow-y-auto">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs font-mono truncate">
                    <span className="text-cyan-400 font-semibold mr-2">{selectedRequest.method}</span>
                    <span className="text-slate-200">{selectedRequest.url}</span>
                  </div>
                  <button
                    onClick={() => setSelectedRequestId(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 border-b border-slate-800 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 text-[11px]">Status</span>
                    <p className="font-mono text-slate-200 mt-0.5">
                      {selectedRequest.status} {selectedRequest.statusText}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Duration</span>
                    <p className="font-mono text-slate-200 mt-0.5">{selectedRequest.durationMs} ms</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Phase Timing (ms)</span>
                    <p className="font-mono text-slate-300 text-[11px] mt-0.5">
                      DNS {selectedRequest.timing.dns} · TCP {selectedRequest.timing.tcp} · TTFB {selectedRequest.timing.ttfb} · DL {selectedRequest.timing.download}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px]">Transferred</span>
                    <p className="font-mono text-slate-200 mt-0.5">{selectedRequest.sizeBytes} B</p>
                  </div>
                </div>

                {selectedRequest.securityWarnings && selectedRequest.securityWarnings.length > 0 && (
                  <div className="p-4 border-b border-slate-800 bg-amber-950/20 text-xs space-y-1">
                    <div className="font-semibold text-amber-300">Warnings</div>
                    {selectedRequest.securityWarnings.map((w, idx) => (
                      <p key={idx} className="text-amber-200/90 text-[11px]">{w}</p>
                    ))}
                  </div>
                )}

                <div className="p-4 border-b border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-300">Headers</span>
                    <button
                      onClick={() => handleCopy('hdrs', JSON.stringify(selectedRequest.responseHeaders, null, 2))}
                      className="text-cyan-400 hover:underline text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'hdrs' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-md border border-slate-800 font-mono text-[11px] space-y-1 max-h-40 overflow-y-auto">
                    {Object.entries(selectedRequest.responseHeaders).map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <span className="text-slate-500 shrink-0">{k}:</span>
                        <span className="text-slate-300 break-all">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedRequest.responseBody && (
                  <div className="p-4 border-b border-slate-800 text-xs space-y-2">
                    <span className="font-medium text-slate-300 block">Response Body</span>
                    <pre className="bg-slate-950 p-3 rounded-md border border-slate-800 font-mono text-[11px] text-slate-300 max-h-48 overflow-auto whitespace-pre-wrap">
                      {selectedRequest.responseBody}
                    </pre>
                  </div>
                )}

                <div className="p-4 text-xs space-y-3">
                  <pre className="bg-slate-950 p-3 rounded-md border border-slate-800 font-mono text-[11px] text-cyan-300 whitespace-pre-wrap overflow-x-auto">
                    {generateCodeSnippet(selectedRequest, 'curl')}
                  </pre>
                  <button
                    onClick={() => {
                      setCurlMethod(selectedRequest.method as typeof curlMethod);
                      setCurlUrl(selectedRequest.url);
                      if (Object.keys(selectedRequest.requestHeaders).length > 0) {
                        setCurlHeaders(
                          Object.entries(selectedRequest.requestHeaders)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join('\n')
                        );
                      }
                      if (selectedRequest.requestBody) setCurlBody(selectedRequest.requestBody);
                      setActiveTabMode('curl_studio');
                    }}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-medium cursor-pointer"
                  >
                    Open in Replay Studio
                  </button>
                </div>
              </aside>
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: REPLAY STUDIO */}
      {activeTabMode === 'curl_studio' && (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          <div className="w-full lg:w-1/2 p-6 border-b lg:border-b-0 lg:border-r border-slate-800 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Compose & Dispatch Request</h2>
              <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bypassMockRules}
                  onChange={(e) => setBypassMockRules(e.target.checked)}
                  className="accent-indigo-500"
                />
                <span>Bypass mock rules</span>
              </label>
            </div>

            <div className="flex gap-2">
              <select
                value={curlMethod}
                onChange={(e) => setCurlMethod(e.target.value as typeof curlMethod)}
                className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-xs font-mono text-cyan-400"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>

              <input
                type="text"
                value={curlUrl}
                onChange={(e) => setCurlUrl(e.target.value)}
                placeholder="/api/health or https://..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
              />

              <button
                onClick={handleExecuteCurl}
                disabled={curlLoading}
                className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{curlLoading ? 'Sending...' : 'Send'}</span>
              </button>
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1">Headers (Key: Value per line)</label>
              <textarea
                rows={3}
                value={curlHeaders}
                onChange={(e) => setCurlHeaders(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {['POST', 'PUT', 'PATCH'].includes(curlMethod) && (
              <div>
                <label className="block text-slate-400 text-xs mb-1">Request Body</label>
                <textarea
                  rows={5}
                  value={curlBody}
                  onChange={(e) => setCurlBody(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-md p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div className="pt-4 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium text-xs">Code Snippet</span>
                <div className="flex items-center gap-1">
                  {(['curl', 'fetch', 'axios', 'python', 'go', 'rust'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setCurlTargetLang(lang)}
                      className={`px-2 py-0.5 rounded text-[11px] uppercase cursor-pointer ${
                        curlTargetLang === lang ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <pre className="bg-slate-900 p-3.5 rounded-md border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre-wrap overflow-x-auto max-h-52">
                  {generateCodeSnippet(null, curlTargetLang)}
                </pre>
                <button
                  onClick={() => handleCopy('snippet', generateCodeSnippet(null, curlTargetLang))}
                  className="absolute top-2.5 right-2.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'snippet' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-1/2 p-6 overflow-y-auto bg-slate-950 space-y-4">
            <h2 className="text-sm font-semibold text-white">Response</h2>
            {curlResponse ? (
              <div className="space-y-4">
                <div className="p-3 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 font-mono">
                    <span className={curlResponse.status >= 200 && curlResponse.status < 300 ? 'text-emerald-400' : 'text-rose-400'}>
                      {curlResponse.status} {curlResponse.statusText}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300">{curlResponse.durationMs} ms</span>
                    {curlResponse.mockedBy && (
                      <>
                        <span className="text-slate-500">·</span>
                        <span className="text-indigo-400">Rule: {curlResponse.mockedBy}</span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() =>
                      handleCopy(
                        'resp',
                        typeof curlResponse.data === 'object'
                          ? JSON.stringify(curlResponse.data, null, 2)
                          : String(curlResponse.data || curlResponse.error || '')
                      )
                    }
                    className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'resp' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>Copy</span>
                  </button>
                </div>

                {curlResponse.headers && Object.keys(curlResponse.headers).length > 0 && (
                  <div className="bg-slate-900 p-3 rounded-md border border-slate-800 font-mono text-[11px] space-y-1">
                    {Object.entries(curlResponse.headers).map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <span className="text-slate-500">{k}:</span>
                        <span className="text-slate-300 break-all">{v}</span>
                      </div>
                    ))}
                  </div>
                )}

                <pre className="bg-slate-900 p-4 rounded-md border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto max-h-96 whitespace-pre-wrap">
                  {typeof curlResponse.data === 'object'
                    ? JSON.stringify(curlResponse.data, null, 2)
                    : String(curlResponse.data || curlResponse.error || '')}
                </pre>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Dispatch a request to inspect status, headers, and payload.</p>
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: MOCK RULES */}
      {activeTabMode === 'mock_rules' && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-white">Local Mock Interception Rules</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Enabled rules intercept matching URLs dispatched through Replay Studio with custom status, delay, and payload.
                </p>
              </div>
              <button
                onClick={() => setNewRuleModalOpen(true)}
                className="px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Rule</span>
              </button>
            </div>

            <div className="space-y-3">
              {mockRules.map((rule) => (
                <div key={rule.id} className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={() =>
                          setMockRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)))
                        }
                        className="accent-indigo-500 w-4 h-4 cursor-pointer"
                      />
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {rule.name} ·{' '}
                          <span className="font-mono text-slate-400 font-normal">
                            {rule.method} · HTTP {rule.overrideStatus} · +{rule.delayMs}ms
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-indigo-300 mt-0.5">{rule.urlPattern}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setMockRules((prev) => prev.filter((r) => r.id !== rule.id))}
                      className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <pre className="bg-slate-950 p-2.5 rounded border border-slate-800 text-[11px] font-mono text-slate-300 max-h-28 overflow-auto">
                    {rule.responseBody}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          {newRuleModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h3 className="font-semibold text-white text-sm">New Mock Rule</h3>
                  <button onClick={() => setNewRuleModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleAddMockRule} className="space-y-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Rule Name</label>
                    <input
                      type="text"
                      value={newRuleName}
                      onChange={(e) => setNewRuleName(e.target.value)}
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">URL Pattern (wildcards supported)</label>
                    <input
                      type="text"
                      value={newRulePattern}
                      onChange={(e) => setNewRulePattern(e.target.value)}
                      placeholder="*/api/v1/*"
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 font-mono text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">Method</label>
                      <select
                        value={newRuleMethod}
                        onChange={(e) => setNewRuleMethod(e.target.value as typeof newRuleMethod)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1.5 text-white"
                      >
                        <option value="ALL">ALL</option>
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="DELETE">DELETE</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Status</label>
                      <input
                        type="number"
                        value={newRuleStatus}
                        onChange={(e) => setNewRuleStatus(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1.5 font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Delay (ms)</label>
                      <input
                        type="number"
                        value={newRuleDelay}
                        onChange={(e) => setNewRuleDelay(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md px-2 py-1.5 font-mono text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Response Body</label>
                    <textarea
                      rows={4}
                      value={newRuleBody}
                      onChange={(e) => setNewRuleBody(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md p-2.5 font-mono text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setNewRuleModalOpen(false)}
                      className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                    >
                      Save Rule
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW 4: SECURITY AUDIT */}
      {activeTabMode === 'security_audit' && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-white">Traffic Security Inspection</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Scans captured requests for plaintext HTTP, URL credentials, and wildcard CORS headers
                  {securityScore !== null ? ` · AI Score ${securityScore}/100` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunSecurityAudit}
                  disabled={isAuditing || trafficItems.length === 0}
                  className="px-3.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                >
                  {isAuditing ? 'Analyzing...' : 'Run AI Audit'}
                </button>
                <button
                  onClick={() => {
                    const md = `# Network Security Audit\n\n${auditOverview ? `${auditOverview}\n\n` : ''}${allFindings
                      .map((f) => `### [${f.severity}] ${f.title}\n- URL: \`${f.affectedUrl}\`\n- ${f.description}\n- Fix: ${f.recommendation}`)
                      .join('\n\n')}`;
                    onSaveAsNote('Network Security Audit', md);
                  }}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save Note</span>
                </button>
              </div>
            </div>

            {auditOverview && (
              <p className="text-xs text-slate-300 bg-slate-900 border border-slate-800 rounded-lg p-4">{auditOverview}</p>
            )}

            {allFindings.length > 0 ? (
              <div className="space-y-3">
                {allFindings.map((f) => (
                  <div key={f.id} className="p-4 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        [{f.severity}] {f.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{f.category}</span>
                    </div>
                    <p className="text-slate-300">{f.description}</p>
                    <p className="font-mono text-[11px] text-cyan-300 break-all">{f.affectedUrl}</p>
                    <p className="text-emerald-300/90 pt-1">Recommendation: {f.recommendation}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-10 rounded-lg bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                No insecure URLs, plaintext credentials, or wildcard CORS issues detected across {trafficItems.length} inspected entries.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
