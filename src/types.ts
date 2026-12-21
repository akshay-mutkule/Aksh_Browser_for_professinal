export type PageContentType =
  | 'web'
  | 'newtab'
  | 'pdf'
  | 'research'
  | 'comparison'
  | 'history'
  | 'bookmarks'
  | 'downloads'
  | 'settings'
  | 'notes'
  | 'mindmap'
  | 'devtools'
  | 'extensions'
  | 'reading_list'
  | 'readme'
  | 'flags'
  | 'tasks'
  | 'scripts'
  | 'security'
  | 'agent'
  | 'canvas'
  | 'matrix'
  | 'workflows'
  | 'terminal'
  | 'sandbox'
  | 'apibuilder'
  | 'memory'
  | 'diff'
  | 'tools'
  | 'network'
  | 'system';

export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  historyStack: string[];
  historyIndex: number;
  pinned?: boolean;
  muted?: boolean;
  isSleeping?: boolean;
  workspaceId?: string;
  contentType: PageContentType;
  extractedText?: string;
  metaDescription?: string;
  headings?: string[];
  isReaderMode?: boolean;
  isBionicReading?: boolean;
  memoryMb?: number;
  containerId?: 'work' | 'personal' | 'research' | 'ghost' | 'default';
  groupName?: string;
  groupColor?: string;
  pdfData?: {
    filename: string;
    text: string;
    pageCount: number;
    currentPage: number;
  };
  productData?: {
    query: string;
    products: any[];
  };
}

export interface SplitScreenState {
  enabled: boolean;
  leftTabId: string | null;
  rightTabId: string | null;
  ratio: number; // 50 = 50%, 70 = 70/30, 30 = 30/70
}

export interface MindmapNode {
  id: string;
  label: string;
  category: 'root' | 'concept' | 'technology' | 'application' | 'challenge' | 'future';
  description: string;
}

export interface MindmapEdge {
  from: string;
  to: string;
  label: string;
}

export interface MindmapGraph {
  root: string;
  nodes: MindmapNode[];
  edges: MindmapEdge[];
}

export interface NetworkLog {
  id: string;
  url: string;
  method: 'GET' | 'POST' | 'FETCH';
  status: number;
  type: string;
  size: string;
  timeMs: number;
  timestamp: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  folder?: string;
  tags?: string[];
  createdAt?: string;
}

export interface HistoryItem {
  id: string;
  url: string;
  title: string;
  visitedAt: string;
  timestamp?: number;
  favicon?: string;
}

export interface DownloadItem {
  id: string;
  filename: string;
  size: string;
  progress: number;
  status: 'downloading' | 'completed' | 'paused' | 'failed';
  url: string;
  timestamp: string;
  speed?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  sources?: Array<{ title: string; url: string }>;
  actionType?: 'summary' | 'research' | 'comparison' | 'pdf' | 'explain' | 'chat' | 'mindmap' | 'factcheck' | 'translate';
  isLoading?: boolean;
}

export interface AINote {
  id: string;
  title: string;
  content: string;
  sourceUrl?: string;
  sourceTitle?: string;
  tags?: string[];
  createdAt: string;
}

export interface ResearchReport {
  id: string;
  query: string;
  summary: string;
  sources: Array<{ title: string; url: string }>;
  timestamp: string;
}

export interface BrowserSettings {
  // Appearance & Themes
  theme: 'dark' | 'light' | 'cyber' | 'solarized' | 'nord' | 'oled' | 'aurora' | 'sunset';
  tabLayout?: 'horizontal' | 'vertical';
  showBookmarksBar?: boolean;
  defaultNewTabPage?: 'speed_dial' | 'blank' | 'ai_research';
  compactMode?: boolean;
  smoothScrolling?: boolean;
  zoomLevel?: number;
  fontScale?: number; // 90, 100, 110, 125

  // Search & Navigation
  searchEngine: 'google' | 'duckduckgo' | 'bing' | 'ai' | 'kagi' | 'perplexity' | 'custom';
  customSearchUrl?: string;
  dnsProvider?: 'system' | 'cloudflare' | 'google' | 'quad9';
  userAgentPreset?: 'default' | 'safari' | 'firefox' | 'mobile';

  // AI Intelligence & Copilot
  aiModel?: 'gemini-3.7-flash' | 'gemini-2.5-pro' | 'gemini-2.5-flash';
  aiReasoningEffort?: 'fast' | 'balanced' | 'deep';
  aiPersona?: 'default' | 'coder' | 'academic' | 'executive' | 'custom';
  customAiPersonaPrompt?: string;
  aiSummaryLength: 'short' | 'detailed' | 'beginner' | 'technical';
  autoAttachWebContext: boolean;
  aiAutoSummarizeLongPages?: boolean;
  aiStreamResponses?: boolean;
  aiTemperature?: number;

  // Privacy & Shield Protection
  adBlockerEnabled?: boolean;
  shieldAggressiveness?: 'standard' | 'aggressive' | 'off';
  fingerprintProtection?: boolean;
  httpsOnlyMode?: boolean;
  blockThirdPartyCookies?: boolean;
  clearOnExit?: boolean;
  webrtcProtection?: boolean;

  // Performance & Power
  memorySaverEnabled?: boolean;
  tabSleepTimeoutMinutes?: number; // 15, 30, 60, 120, 0 (never)
  hardwareAcceleration?: boolean;
  dataSaverMode?: boolean;

  // Audio, Voice & Accessibility
  voiceSpeed?: number;
  voicePitch?: number;
  preferredLanguage?: string;
  enableKeyboardShortcuts?: boolean;
  vimKeybindings?: boolean;
  dyslexicFont?: boolean;
  bionicReading?: boolean;

  // Experimental Flags
  experimentalFlags?: Record<string, boolean>;
}

export interface BrowserFlag {
  id: string;
  name: string;
  description: string;
  category: 'ai' | 'security' | 'performance' | 'developer' | 'ux';
  status: 'experimental' | 'frontier' | 'beta' | 'stable';
  enabled: boolean;
  impact: 'High' | 'Medium' | 'Low';
  requiresRestart?: boolean;
}

export interface ProcessTask {
  pid: number;
  name: string;
  type: 'core' | 'ai' | 'tab' | 'extension' | 'devtools' | 'worker';
  tabId?: string;
  cpuPercent: number;
  memoryMb: number;
  networkKb: number;
  status: 'running' | 'idle' | 'sleeping' | 'suspended';
  uptimeSeconds: number;
}

export interface Workspace {
  id: string;
  name: string;
  icon: 'Compass' | 'Zap' | 'Code' | 'BookOpen';
  color: string;
  badge: string;
}

export interface AgentTaskStep {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  detail?: string;
}

export interface AgentTaskRun {
  id: string;
  goal: string;
  steps: AgentTaskStep[];
  status: 'idle' | 'running' | 'completed' | 'error';
  result?: {
    summary: string;
    actionItems: string[];
    extractedInsights?: string[];
  };
}

export interface BrowserExtension {
  id: string;
  name: string;
  description: string;
  version: string;
  icon: string;
  enabled: boolean;
  category: 'productivity' | 'privacy' | 'developer' | 'ai' | 'accessibility';
  actionLabel?: string;
  author: string;
  rating: number;
  installs: string;
  permissions: string[];
}

export interface ReadingListItem {
  id: string;
  url: string;
  title: string;
  domain: string;
  readingTimeMinutes: number;
  addedAt: string;
  isRead: boolean;
  excerpt?: string;
  favicon?: string;
}

export type ResponsiveDevice = 'responsive' | 'iphone15' | 'pixel8' | 'ipad' | 'desktop';

export type AIModelId =
  | 'gemini-3.7-flash'
  | 'gemini-3.7-thinking'
  | 'gemini-2.5-flash'
  | 'gemini-2.5-pro'
  | 'claude-3.7-sonnet'
  | 'gpt-4o';

export interface PageAnnotation {
  id: string;
  url: string;
  text: string;
  color: 'yellow' | 'blue' | 'emerald' | 'rose' | 'purple';
  createdAt: string;
  anchorSnippet?: string;
}

export interface UserScript {
  id: string;
  name: string;
  description: string;
  matchPattern: string;
  scriptType: 'javascript' | 'css';
  code: string;
  enabled: boolean;
  author: string;
  version: string;
  category: 'styling' | 'privacy' | 'utility' | 'automation';
  lastRun?: string;
  runCount?: number;
}

export interface SecurityAuditReport {
  targetUrl: string;
  protocol: string;
  tlsVersion: string;
  cipherSuite: string;
  postQuantumStatus: 'enabled' | 'draft' | 'legacy';
  certificate: {
    issuer: string;
    subject: string;
    validFrom: string;
    validTo: string;
    keyAlgorithm: string;
    fingerprintSha256: string;
  };
  csp: {
    status: 'enforced' | 'report-only' | 'none';
    directivesCount: number;
    upgradeInsecureRequests: boolean;
  };
  shieldStats: {
    trackersBlocked: number;
    fingerprintsDeflected: number;
    cookiesIsolated: number;
    cryptominersKilled: number;
    webrtcLeaksShielded: boolean;
  };
  score: number; // 0 to 100
}

export type WorkflowStepType =
  | 'scrape_url'
  | 'extract_entities'
  | 'ai_synthesize'
  | 'compare_tables'
  | 'mindmap_generate'
  | 'export_note'
  | 'security_audit';

export interface WorkflowStep {
  id: string;
  type: WorkflowStepType;
  title: string;
  description: string;
  config: Record<string, any>;
  status?: 'idle' | 'running' | 'completed' | 'failed';
  output?: any;
  durationMs?: number;
}

export interface WorkflowRecipe {
  id: string;
  title: string;
  description: string;
  category: 'intelligence' | 'research' | 'security' | 'productivity';
  icon: string;
  tags: string[];
  steps: WorkflowStep[];
  lastRun?: string;
  scheduleInterval?: 'manual' | 'hourly' | 'daily';
}

export type MemoryCategory = 'concept' | 'entity' | 'research' | 'article' | 'thought' | 'snippet';

export interface NeuralMemoryItem {
  id: string;
  title: string;
  summary: string;
  sourceUrl?: string;
  sourceTitle?: string;
  category: MemoryCategory;
  tags: string[];
  keyQuotes?: string[];
  entities?: string[];
  confidenceScore: number; // 0 to 1
  retentionStrength: number; // 0 to 100
  createdAt: number;
  lastRecalledAt: number;
  connections?: string[]; // IDs of related memories
}

export interface SemanticDiffResult {
  leftTitle: string;
  rightTitle: string;
  changeLevel: 'Major Shift' | 'Moderate Revision' | 'Minor Polish';
  executiveSummary: string;
  additions: string[];
  removals: string[];
  modifications: Array<{ aspect: string; before: string; after: string }>;
  tacticalVerdict: string;
}

export interface MemorySynthesisResult {
  synthesisTitle: string;
  executiveSummary: string;
  emergentPatterns: string[];
  suggestedInquiries: string[];
  tags: string[];
}

export interface GeneratedMicroTool {
  id: string;
  title: string;
  description: string;
  category: 'developer' | 'calculator' | 'converter' | 'generator' | 'design' | 'custom';
  code: string;
  icon?: string;
  createdAt: number;
}

export interface NetworkTrafficItem {
  id: string;
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  status: number;
  statusText: string;
  type: 'fetch' | 'xhr' | 'document' | 'script' | 'stylesheet' | 'image' | 'media' | 'websocket';
  sizeBytes: number;
  durationMs: number;
  timestamp: string;
  requestHeaders: Record<string, string>;
  responseHeaders: Record<string, string>;
  requestBody?: string;
  responseBody?: string;
  timing: {
    dns: number;
    tcp: number;
    tls: number;
    ttfb: number;
    download: number;
  };
  securityWarnings?: string[];
  tabId?: string;
  tabTitle?: string;
}

export interface NetworkMockRule {
  id: string;
  name: string;
  enabled: boolean;
  urlPattern: string;
  method: 'ALL' | 'GET' | 'POST' | 'PUT' | 'DELETE';
  overrideStatus: number;
  responseBody: string;
  delayMs: number;
  injectHeaders: Record<string, string>;
}

export interface NetworkAuditFinding {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  description: string;
  recommendation: string;
  affectedUrl: string;
  category: 'Credentials' | 'CORS' | 'Transport' | 'Tracking' | 'Headers';
}

