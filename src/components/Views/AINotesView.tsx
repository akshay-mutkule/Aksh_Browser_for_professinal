import React, { useEffect, useMemo, useState } from 'react';
import {
  StickyNote,
  Search,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Download,
  Sparkles,
  Plus,
  Edit3,
  Clock,
  X,
  Columns2,
  Loader2,
  ArrowUpRight,
  AlertTriangle,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { AINote } from '../../types';
import { sendAIChat } from '../../services/api';

interface AINotesViewProps {
  notes: AINote[];
  onDeleteNote: (id: string) => void;
  onUpdateNote?: (id: string, updatedNote: Partial<AINote>) => void;
  onCreateNote?: (note: Omit<AINote, 'id' | 'createdAt'>) => void;
  onNavigateUrl?: (url: string) => void;
}

function tokenizeWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3)
  );
}

export const AINotesView: React.FC<AINotesViewProps> = ({
  notes,
  onDeleteNote,
  onUpdateNote,
  onCreateNote,
  onNavigateUrl,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id || null);
  const [copied, setCopied] = useState(false);

  // Edit note state
  const [isEditing, setIsEditing] = useState(false);
  const [splitPreview, setSplitPreview] = useState(true);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');

  // Create new note modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');

  // AI Note Synthesis state
  const [aiBusyMode, setAiBusyMode] = useState<'summary' | 'actions' | 'polish' | null>(null);
  const [aiDraftResult, setAiDraftResult] = useState<{ mode: string; text: string } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Keep selectedNoteId valid when notes list changes
  useEffect(() => {
    if (notes.length === 0) {
      setSelectedNoteId(null);
      return;
    }
    if (!selectedNoteId || !notes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    notes.forEach((n) => {
      n.tags?.forEach((t) => tagsSet.add(t));
    });
    return Array.from(tagsSet);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.tags && n.tags.some((t) => t.toLowerCase().includes(q)));

      const matchesTag = !selectedTag || (n.tags && n.tags.includes(selectedTag));
      return matchesSearch && matchesTag;
    });
  }, [notes, searchTerm, selectedTag]);

  // Related notes via shared tags + lexical Jaccard similarity
  const relatedNotes = useMemo(() => {
    if (!selectedNote) return [];
    const baseTags = new Set(selectedNote.tags || []);
    const baseWords = tokenizeWords(`${selectedNote.title} ${selectedNote.content}`);
    return notes
      .filter((n) => n.id !== selectedNote.id)
      .map((other) => {
        const sharedTags = (other.tags || []).filter((t) => baseTags.has(t));
        const otherWords = tokenizeWords(`${other.title} ${other.content}`);
        let overlap = 0;
        baseWords.forEach((w) => {
          if (otherWords.has(w)) overlap++;
        });
        const union = baseWords.size + otherWords.size - overlap;
        const jaccard = union > 0 ? overlap / union : 0;
        const score = sharedTags.length * 0.4 + jaccard;
        return { note: other, sharedTags, score };
      })
      .filter((item) => item.sharedTags.length > 0 || item.score >= 0.08)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [notes, selectedNote]);

  const handleCopy = () => {
    if (selectedNote) {
      navigator.clipboard.writeText(selectedNote.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportSingle = () => {
    if (!selectedNote) return;
    const blob = new Blob(
      [
        `# ${selectedNote.title}\n*Saved: ${selectedNote.createdAt} | Source: ${selectedNote.sourceUrl || 'Aksh Browser'}*\n\n${selectedNote.content}`,
      ],
      { type: 'text/markdown' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedNote.title.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAll = () => {
    const markdownBundle = notes
      .map(
        (n) =>
          `# ${n.title}\n*Saved: ${n.createdAt} | Source: ${n.sourceUrl || 'AI Query'} | Tags: ${(n.tags || []).join(', ')}*\n\n${n.content}\n\n---\n`
      )
      .join('\n');
    const blob = new Blob([markdownBundle], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aksh-ai-knowledge-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const startEditing = () => {
    if (!selectedNote) return;
    setEditTitle(selectedNote.title);
    setEditContent(selectedNote.content);
    setEditTags((selectedNote.tags || []).join(', '));
    setIsEditing(true);
  };

  const saveEdit = () => {
    if (!selectedNote || !onUpdateNote) return;
    const parsedTags = editTags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onUpdateNote(selectedNote.id, {
      title: editTitle.trim() || 'Untitled Note',
      content: editContent,
      tags: parsedTags,
    });
    setIsEditing(false);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim() || !onCreateNote) return;

    const parsedTags = newTags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onCreateNote({
      title: newTitle.trim(),
      content: newContent,
      tags: parsedTags,
      sourceUrl: newSourceUrl.trim() || undefined,
    });

    setNewTitle('');
    setNewContent('');
    setNewTags('');
    setNewSourceUrl('');
    setShowCreateModal(false);
  };

  const handleRunAiAction = async (mode: 'summary' | 'actions' | 'polish') => {
    if (!selectedNote || aiBusyMode) return;
    setAiBusyMode(mode);
    setAiError(null);
    setAiDraftResult(null);

    const prompts: Record<'summary' | 'actions' | 'polish', string> = {
      summary: `Provide a crisp 3-5 bullet executive summary in Markdown of the following note titled "${selectedNote.title}". Focus only on concrete facts and key takeaways:\n\n${selectedNote.content}`,
      actions: `Extract a clean Markdown checklist (- [ ] ...) of concrete next steps, open questions, and action items from this note titled "${selectedNote.title}":\n\n${selectedNote.content}`,
      polish: `Rewrite and structure the following Markdown note titled "${selectedNote.title}" for clarity, clear headings, and concise prose while preserving all factual details:\n\n${selectedNote.content}`,
    };

    try {
      const res = await sendAIChat(
        prompts[mode],
        [],
        selectedNote.sourceUrl ? { url: selectedNote.sourceUrl, title: selectedNote.title } : undefined,
        'general'
      );
      setAiDraftResult({
        mode: mode === 'summary' ? 'Executive Summary' : mode === 'actions' ? 'Action Checklist' : 'Polished Draft',
        text: res.reply,
      });
    } catch (err: any) {
      setAiError(err.message || 'AI request failed. Check connection.');
    } finally {
      setAiBusyMode(null);
    }
  };

  const wordCount = selectedNote ? selectedNote.content.split(/\s+/).filter(Boolean).length : 0;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="h-full flex flex-col md:flex-row bg-slate-50 text-slate-900 overflow-hidden select-text relative">
      {/* Left List of Notes */}
      <div className="w-full md:w-84 border-r border-slate-200 flex flex-col bg-white shrink-0">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                <StickyNote className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">AI Knowledge Notes</h2>
                <span className="text-[11px] text-slate-500 font-medium">{notes.length} saved</span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowCreateModal(true)}
                className="p-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer"
                title="Create a new note"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                onClick={handleExportAll}
                disabled={notes.length === 0}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-40"
                title="Export all notes to Markdown"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, tag, or text..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Clean Underline / Minimal Tag Filter Bar */}
          {allTags.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none text-[11px]">
              <button
                onClick={() => setSelectedTag(null)}
                className={`py-0.5 border-b-2 transition-colors cursor-pointer shrink-0 ${
                  selectedTag === null
                    ? 'border-amber-600 text-amber-800 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`py-0.5 border-b-2 transition-colors cursor-pointer shrink-0 font-mono ${
                    selectedTag === tag
                      ? 'border-amber-600 text-amber-800 font-bold'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notes list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              onClick={() => {
                setSelectedNoteId(note.id);
                setIsEditing(false);
                setAiDraftResult(null);
                setAiError(null);
              }}
              className={`p-3 rounded-xl cursor-pointer transition-all border text-xs ${
                selectedNote?.id === note.id
                  ? 'bg-amber-50/70 border-amber-300 text-slate-900 ring-1 ring-amber-500/20'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="font-bold text-xs truncate text-slate-900 mb-1">{note.title}</div>
              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                {note.content.replace(/[#*`_>]/g, '')}
              </p>

              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 gap-2">
                <span className="shrink-0">{note.createdAt}</span>
                {note.tags && note.tags.length > 0 && (
                  <span className="truncate font-mono text-amber-700 font-medium">
                    {note.tags.slice(0, 2).map((t) => `#${t}`).join(' · ')}
                  </span>
                )}
              </div>
            </div>
          ))}

          {filteredNotes.length === 0 && (
            <div className="py-12 text-center text-slate-400 text-xs p-4 space-y-2">
              <StickyNote className="w-8 h-8 mx-auto text-slate-300" />
              <p>No matching notes found.</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="text-amber-600 hover:underline font-semibold cursor-pointer"
              >
                + Create new note
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Note Detail Viewer & Editor */}
      <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden">
        {selectedNote ? (
          <>
            {/* Note Top Bar */}
            <div className="h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-3 truncate min-w-0 flex-1 mr-4">
                <span className="font-bold text-sm text-slate-900 truncate">
                  {selectedNote.title}
                </span>
                <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400 font-mono shrink-0">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {selectedNote.createdAt}
                  </span>
                  <span>&middot;</span>
                  <span>{wordCount} words</span>
                  <span>&middot;</span>
                  <span>{readTime} min read</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isEditing && (
                  <div className="hidden lg:flex items-center gap-1 mr-1 pr-2 border-r border-slate-200">
                    <button
                      onClick={() => handleRunAiAction('summary')}
                      disabled={!!aiBusyMode}
                      className="px-2 py-1 rounded-lg text-slate-600 hover:text-amber-800 hover:bg-amber-50 font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Generate AI Summary"
                    >
                      {aiBusyMode === 'summary' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-amber-600" />}
                      <span>Summarize</span>
                    </button>
                    <button
                      onClick={() => handleRunAiAction('actions')}
                      disabled={!!aiBusyMode}
                      className="px-2 py-1 rounded-lg text-slate-600 hover:text-amber-800 hover:bg-amber-50 font-medium cursor-pointer disabled:opacity-50"
                      title="Extract Action Checklist"
                    >
                      {aiBusyMode === 'actions' ? 'Extracting...' : 'Actions'}
                    </button>
                    <button
                      onClick={() => handleRunAiAction('polish')}
                      disabled={!!aiBusyMode}
                      className="px-2 py-1 rounded-lg text-slate-600 hover:text-amber-800 hover:bg-amber-50 font-medium cursor-pointer disabled:opacity-50"
                      title="Refine Markdown Structure"
                    >
                      {aiBusyMode === 'polish' ? 'Polishing...' : 'Polish'}
                    </button>
                  </div>
                )}

                {selectedNote.sourceUrl && onNavigateUrl && (
                  <button
                    onClick={() => onNavigateUrl(selectedNote.sourceUrl!)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-blue-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Source</span>
                  </button>
                )}

                {isEditing && (
                  <button
                    onClick={() => setSplitPreview(!splitPreview)}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                      splitPreview
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                    title="Toggle live side-by-side Markdown preview"
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Preview</span>
                  </button>
                )}

                <button
                  onClick={() => (isEditing ? saveEdit() : startEditing())}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isEditing
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                  }`}
                  title={isEditing ? 'Save edits (Ctrl+S)' : 'Edit note'}
                >
                  {isEditing ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </>
                  )}
                </button>

                {isEditing && (
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                <button
                  onClick={handleExportSingle}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                  title="Export note as Markdown file"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                  title="Copy Note Content"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={() => {
                    onDeleteNote(selectedNote.id);
                    setSelectedNoteId(null);
                  }}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 border border-slate-200 transition-colors cursor-pointer"
                  title="Delete Note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Note Content Body or Editor */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4">
              {isEditing ? (
                <div
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                      e.preventDefault();
                      saveEdit();
                    } else if (e.key === 'Escape') {
                      setIsEditing(false);
                    }
                  }}
                  className="max-w-6xl mx-auto space-y-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Note Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full text-sm font-bold px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Tags (comma-separated)</label>
                      <input
                        type="text"
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="research, ai, architecture"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className={`grid gap-4 ${splitPreview ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Markdown Source (Ctrl+S to save)</label>
                      <textarea
                        rows={18}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full text-xs font-mono p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 leading-relaxed"
                      />
                    </div>
                    {splitPreview && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600">Live Preview</label>
                        <div className="h-[378px] overflow-y-auto p-4 border border-slate-200 rounded-xl bg-slate-50/70 markdown-body text-sm text-slate-800 leading-relaxed">
                          <Markdown>{editContent || '*Start typing Markdown to preview...*'}</Markdown>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="max-w-4xl mx-auto space-y-4">
                  {/* Inline Typographic Tags Metadata */}
                  {selectedNote.tags && selectedNote.tags.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap text-xs font-mono text-amber-800">
                      {selectedNote.tags.map((t, i) => (
                        <React.Fragment key={t}>
                          {i > 0 && <span className="text-slate-300">&middot;</span>}
                          <button
                            onClick={() => setSelectedTag(selectedTag === t ? null : t)}
                            className="hover:underline font-semibold cursor-pointer"
                          >
                            #{t}
                          </button>
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  {aiError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{aiError}</span>
                      </div>
                      <button onClick={() => setAiError(null)} className="text-rose-500 hover:text-rose-800 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {aiDraftResult && (
                    <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>AI {aiDraftResult.mode}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          {onUpdateNote && (
                            <>
                              <button
                                onClick={() => {
                                  onUpdateNote(selectedNote.id, {
                                    content: `${selectedNote.content}\n\n---\n### ${aiDraftResult.mode}\n${aiDraftResult.text}`,
                                  });
                                  setAiDraftResult(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100 cursor-pointer"
                              >
                                Append to Note
                              </button>
                              <button
                                onClick={() => {
                                  onUpdateNote(selectedNote.id, { content: aiDraftResult.text });
                                  setAiDraftResult(null);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer"
                              >
                                Replace Body
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setAiDraftResult(null)}
                            className="p-1 text-amber-700 hover:text-amber-950 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="markdown-body text-xs text-slate-800 leading-relaxed bg-white p-3.5 rounded-xl border border-amber-100">
                        <Markdown>{aiDraftResult.text}</Markdown>
                      </div>
                    </div>
                  )}

                  <div className="p-6 md:p-8 rounded-2xl bg-white border border-slate-200 shadow-xs">
                    <div className="markdown-body max-w-none text-slate-800 text-sm leading-relaxed">
                      <Markdown>{selectedNote.content}</Markdown>
                    </div>
                  </div>

                  {/* Related Knowledge Notes Backlinks */}
                  {relatedNotes.length > 0 && (
                    <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Related Notes ({relatedNotes.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {relatedNotes.map(({ note, sharedTags }) => (
                          <button
                            key={note.id}
                            onClick={() => {
                              setSelectedNoteId(note.id);
                              setIsEditing(false);
                              setAiDraftResult(null);
                            }}
                            className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/40 text-left transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800 truncate">{note.title}</div>
                              <div className="text-[11px] text-slate-400 truncate font-mono">
                                {sharedTags.length > 0
                                  ? `Shared: ${sharedTags.map((t) => `#${t}`).join(', ')}`
                                  : note.createdAt}
                              </div>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <StickyNote className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">AI Knowledge Notes</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              Capture research papers, code snippets, synthesis summaries, and personal notes. Click below to create your first note.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Note</span>
            </button>
          </div>
        )}
      </div>

      {/* Create New Note Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                  <StickyNote className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Create Knowledge Note</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Note Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Transformer Architecture Notes"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500 font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="ai, deep-learning, papers"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Source URL (optional)</label>
                <input
                  type="url"
                  value={newSourceUrl}
                  onChange={(e) => setNewSourceUrl(e.target.value)}
                  placeholder="https://arxiv.org/abs/1706.03762"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Markdown Content *</label>
                <textarea
                  required
                  rows={8}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Write or paste your markdown notes here..."
                  className="w-full p-3 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500 font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
