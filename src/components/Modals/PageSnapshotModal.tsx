import React, { useState } from 'react';
import {
  X,
  Camera,
  Download,
  Copy,
  Check,
  Sparkles,
  FileText,
  AlertCircle
} from 'lucide-react';
import { Tab } from '../../types';
import { sendAIChat } from '../../services/api';

interface PageSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: Tab | null;
  onAnalyzeWithAiVision?: (analysisPrompt: string) => void;
}

export const PageSnapshotModal: React.FC<PageSnapshotModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onAnalyzeWithAiVision,
}) => {
  const [copied, setCopied] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [visionAnalysis, setVisionAnalysis] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  if (!isOpen || !activeTab) return null;

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 720;
  const capturedBody = activeTab.extractedText || activeTab.metaDescription || '';

  const handleCopySnapshot = async () => {
    const snippet = `# ${activeTab.title}\nSource: ${activeTab.url}\n\n${capturedBody.slice(0, 4000)}`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSnapshot = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 1200, 700);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1200, 76);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText((activeTab.title || 'Webpage Snapshot').slice(0, 72), 40, 38);

      ctx.fillStyle = '#64748b';
      ctx.font = '13px monospace';
      ctx.fillText(activeTab.url.slice(0, 110), 40, 62);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(40, 96, 1120, 568, 16);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.font = '16px system-ui, sans-serif';
      const maxWidth = 1040;
      const words = (capturedBody || 'No extractable text captured on this internal tab.').slice(0, 2200).split(/\s+/);
      let line = '';
      let y = 136;

      for (let i = 0; i < words.length; i++) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(testLine).width > maxWidth) {
          ctx.fillText(line, 70, y);
          line = words[i];
          y += 24;
          if (y > 635) break;
        } else {
          line = testLine;
        }
      }
      if (line && y <= 635) {
        ctx.fillText(line, 70, y);
      }

      const link = document.createElement('a');
      link.download = `${(activeTab.title || 'snapshot').slice(0, 30).replace(/[^a-zA-Z0-9]/g, '_')}-snapshot.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  const handleRunAiVision = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const prompt = `Inspect and summarize the structure, primary thesis, key facts, and recommended follow-up questions for this captured webpage.\n\nTitle: ${activeTab.title}\nURL: ${activeTab.url}\n\nCaptured Text:\n${capturedBody.slice(0, 6000)}`;
      const res = await sendAIChat(
        prompt,
        [],
        { url: activeTab.url, title: activeTab.title, textContent: capturedBody.slice(0, 6000) },
        'general'
      );
      setVisionAnalysis(res.reply);
    } catch (err: any) {
      setAnalysisError(err?.message || 'Unable to reach AI analysis endpoint.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = `# ${activeTab.title}\n\n**Source URL:** ${activeTab.url}\n**Captured Date:** ${new Date().toLocaleString()}\n\n---\n\n## Webpage Content Excerpt\n\n${capturedBody || 'No excerpt available.'}\n`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeTab.title || 'page').slice(0, 25).replace(/[^a-zA-Z0-9]/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200 select-none">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shadow-xs">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Page Snapshot & Structural Inspector</h2>
              <p className="text-[11px] text-slate-500 truncate max-w-sm">
                Render PNG card, copy captured excerpt, or run AI page analysis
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

        {/* Snapshot Preview Container */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden shadow-xs">
            <div className="px-4 py-2 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="font-semibold text-slate-800 truncate ml-1">{activeTab.title}</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400 truncate max-w-[200px]">
                {activeTab.url}
              </span>
            </div>

            <div className="p-4 max-h-56 overflow-y-auto text-xs text-slate-700 leading-relaxed font-sans bg-white select-text">
              {capturedBody ? (
                <p className="whitespace-pre-line">
                  {capturedBody.slice(0, 700)}
                  {capturedBody.length > 700 ? '...' : ''}
                </p>
              ) : (
                <div className="py-8 text-center text-slate-400">
                  <p className="font-semibold">No Plaintext Excerpt Available</p>
                  <p className="text-[11px]">This internal view does not expose readable article body text.</p>
                </div>
              )}
            </div>
          </div>

          {analysisError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          {/* AI Analysis Section */}
          {visionAnalysis && (
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 space-y-2 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-700 font-bold">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Gemini Structural Analysis</span>
                </div>
                {onAnalyzeWithAiVision && (
                  <button
                    onClick={() => {
                      onAnalyzeWithAiVision(`Continue discussing: ${activeTab.title}`);
                      onClose();
                    }}
                    className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Open in Sidebar →
                  </button>
                )}
              </div>
              <div className="leading-relaxed whitespace-pre-line select-text">
                {visionAnalysis}
              </div>
            </div>
          )}

          {/* Actions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              onClick={handleRunAiVision}
              disabled={isAnalyzing}
              className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              <span>{isAnalyzing ? 'Analyzing Page Content...' : 'Analyze Snapshot with AI'}</span>
            </button>

            <button
              onClick={handleDownloadSnapshot}
              className="p-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>Download Card (PNG)</span>
            </button>

            <button
              onClick={handleExportMarkdown}
              className="p-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
            >
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Export as Markdown (.md)</span>
            </button>

            <button
              onClick={handleCopySnapshot}
              className="p-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600" />
                  <span>Copy Page Snippet</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500">
          <span>
            Viewport: {viewportWidth} × {viewportHeight} · {capturedBody.length.toLocaleString()} chars captured
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
