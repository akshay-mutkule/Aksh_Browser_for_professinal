import React from 'react';
import { Bookmark, Folder, ExternalLink, Sparkles, Scale, FileText, Globe } from 'lucide-react';
import { Bookmark as BookmarkType } from '../../types';

interface BookmarksBarProps {
  bookmarks: BookmarkType[];
  onNavigate: (url: string) => void;
  onOpenBookmarksManager: () => void;
}

export const BookmarksBar: React.FC<BookmarksBarProps> = ({
  bookmarks,
  onNavigate,
  onOpenBookmarksManager,
}) => {
  return (
    <div className="hidden sm:flex h-7 aksh-chrome-tint border-b border-[var(--aksh-border)] px-3 items-center gap-2 overflow-x-auto scrollbar-none text-[11px] select-none text-[var(--aksh-text)] transition-colors">
      {bookmarks.length === 0 ? (
        <span className="text-[11px] text-[var(--aksh-muted)]">Click the star icon in the address bar to save bookmarks here</span>
      ) : (
        bookmarks.slice(0, 10).map((b) => (
          <button
            key={b.id}
            onClick={() => onNavigate(b.url)}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-md hover:bg-[var(--aksh-surface)] hover:text-[var(--aksh-accent)] hover:shadow-2xs transition-all shrink-0 max-w-[170px] cursor-pointer"
            title={b.title + ' (' + b.url + ')'}
          >
            {b.url.startsWith('aksh://research') || b.url.startsWith('nexus://research') ? (
              <Sparkles className="w-3 h-3 text-blue-500 shrink-0" />
            ) : b.url.startsWith('aksh://pdf') || b.url.startsWith('nexus://pdf') ? (
              <FileText className="w-3 h-3 text-rose-500 shrink-0" />
            ) : b.url.startsWith('aksh://comparison') || b.url.startsWith('nexus://comparison') ? (
              <Scale className="w-3 h-3 text-pink-500 shrink-0" />
            ) : b.favicon ? (
              <img
                src={b.favicon}
                alt=""
                className="w-3 h-3 rounded-xs shrink-0 object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <Globe className="w-3 h-3 text-[var(--aksh-muted)] shrink-0" />
            )}
            <span className="truncate font-medium">{b.title}</span>
          </button>
        ))
      )}

      <button
        onClick={onOpenBookmarksManager}
        className="ml-auto text-[10px] text-[var(--aksh-muted)] hover:text-[var(--aksh-text)] transition-colors flex items-center gap-1 shrink-0 pl-2 cursor-pointer"
        title="Manage all bookmarks"
      >
        <Folder className="w-3 h-3" />
        <span>All Bookmarks</span>
      </button>
    </div>
  );
};
