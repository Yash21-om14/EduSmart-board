import { useState, useRef, useEffect } from 'react';

interface TopToolbarProps {
  boardTitle: string;
  onRenameBoard: (title: string) => void;
  saveStatus: 'saved' | 'saving';
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  voiceOpen: boolean;
  voiceRecording: boolean;
  onToggleVoice: () => void;
  onPresent: () => void;
  onOpenShare: () => void;
  onExportPng: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenBoards: () => void;
  isDarkUi: boolean;
  onToggleDarkUi: () => void;
  onToggleMobileInspector: () => void;
}

export function TopToolbar({
  boardTitle,
  onRenameBoard,
  saveStatus,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  aiOpen,
  onToggleAi,
  voiceOpen,
  voiceRecording,
  onToggleVoice,
  onPresent,
  onOpenShare,
  onExportPng,
  isFullscreen,
  onToggleFullscreen,
  onOpenBoards,
  isDarkUi,
  onToggleDarkUi,
  onToggleMobileInspector,
}: TopToolbarProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(boardTitle);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftTitle(boardTitle);
  }, [boardTitle]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function commitTitle() {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameBoard(trimmed);
    } else {
      setDraftTitle(boardTitle);
    }
    setEditingTitle(false);
  }

  return (
    <header className="z-30 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 flex flex-wrap items-center justify-between gap-gutter-sm">
      {/* Left: Back + Project Name + Save Status */}
      <div className="flex items-center gap-gutter-sm min-w-0">
        <button
          type="button"
          onClick={onOpenBoards}
          aria-label="Back to Boards"
          title="All Boards & Templates"
          className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[16px]">space_dashboard</span>
          </div>
          <div className="flex flex-col min-w-0">
            {editingTitle ? (
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setDraftTitle(boardTitle);
                    setEditingTitle(false);
                  }
                }}
                autoFocus
                className="font-title text-title-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-1.5 py-0.5 rounded border border-light-primary dark:border-dark-primary outline-none leading-tight min-w-[220px]"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                title="Click to rename board"
                className="text-left font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight truncate hover:underline decoration-light-outline dark:decoration-dark-outline underline-offset-2"
              >
                {boardTitle}
              </button>
            )}
            <div className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${saveStatus === 'saving' ? 'bg-warning' : 'bg-success'}`}
              />
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                {saveStatus === 'saving' ? 'Saving changes...' : 'Saved · Cloud Synced'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Undo/Redo & Zoom */}
      <div className="flex items-center gap-gutter-sm">
        <div className="inline-flex items-center rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-0.5">
          <button
            id="btn-undo"
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-35 disabled:pointer-events-none transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]">undo</span>
          </button>
          <button
            id="btn-redo"
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-35 disabled:pointer-events-none transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]">redo</span>
          </button>
        </div>

        <div className="inline-flex items-center rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-0.5">
          <button
            id="zoom-out"
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">remove</span>
          </button>
          <button
            id="zoom-display"
            type="button"
            onClick={onZoomReset}
            title="Reset zoom to 100%"
            className="px-2 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            {zoom}%
          </button>
          <button
            id="zoom-in"
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
        </div>
      </div>

      {/* Right: Studio Actions */}
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <button
          id="voice-toggle"
          type="button"
          onClick={onToggleVoice}
          aria-pressed={voiceOpen}
          title="Voice Input — English, Math Formulas & Hindi (हिन्दी)"
          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded border transition-colors duration-state-change whitespace-nowrap shrink-0 ${
            voiceOpen || voiceRecording
              ? 'bg-light-primary-container/20 dark:bg-dark-primary-container/30 border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {voiceRecording ? 'graphic_eq' : 'mic'}
          </span>
          <span className="hidden sm:inline font-label text-label-lg">Voice</span>
          {voiceRecording && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          )}
        </button>

        <button
          id="ai-toggle"
          type="button"
          onClick={onToggleAi}
          aria-pressed={aiOpen}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border transition-colors duration-state-change whitespace-nowrap shrink-0 ${
            aiOpen
              ? 'bg-light-primary-container/15 dark:bg-dark-primary-container/25 border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span className="hidden sm:inline font-label text-label-lg">AI Tutor</span>
        </button>

        <button
          type="button"
          onClick={onPresent}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            present_to_all
          </span>
          <span className="font-label text-label-lg">Present</span>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="font-label text-label-lg">Share</span>
        </button>

        <button
          type="button"
          onClick={onExportPng}
          aria-label="Export PNG"
          title="Export Current Board as PNG"
          className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">
            {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMobileInspector}
          aria-label="Open Inspector"
          title="Properties & Layers"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">tune</span>
        </button>

        {/* Educator Avatar & Theme Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-label="Educator profile and workspace preferences"
            className="w-8 h-8 rounded-full overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex items-center justify-center bg-light-surface-container-high dark:bg-dark-surface-container-high shrink-0"
          >
            {!avatarError ? (
              <img
                src="/src/assets/images/avatar_educator_1796543168058.jpg"
                alt="Dr. Aris Thorne"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                AT
              </span>
            )}
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg p-3 z-50 flex flex-col gap-2.5">
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Dr. Aris Thorne
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Department of Physics · Instructor
                </span>
              </div>
              <div className="h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
              <button
                type="button"
                onClick={onToggleDarkUi}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface font-label text-label-lg transition-colors"
              >
                <span>{isDarkUi ? 'Switch to Light Chrome' : 'Switch to Dark Chrome'}</span>
                <span className="material-symbols-outlined text-[18px]">
                  {isDarkUi ? 'light_mode' : 'dark_mode'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
