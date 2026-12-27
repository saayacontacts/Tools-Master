import {
  ArrowRight,
  ChevronRight,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Plus,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { formatBytes } from '../../tools/pdf/pdfUtils';
import { DIRECT_UPLOAD_ACCEPT, useQrTray } from './QrTrayContext';

/**
 * Live collapsible "Uploaded Documents" side panel / mobile drawer.
 * Hidden automatically when empty so specific tool-page QR uploads remain 100% unchanged.
 * All documents live strictly in temporary React RAM memory and clear on reload or tab close.
 */
export function QrTraySidebar() {
  const {
    items,
    selectedItemId,
    selectItem,
    panelOpen,
    setPanelOpen,
    openHubModal,
    openPreview,
    addFiles,
    removeItem,
    clearAll,
    injectFilesIntoCurrentTool,
    handoffNotice,
    clearHandoffNotice,
  } = useQrTray();

  const quickInputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const onToolPage = /^\/tools\/[^/]+\/?$/.test(location.pathname);

  if (items.length === 0) return null;

  const handleQuickAdd = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    // Quick computer add from the side panel explicitly uses uploadSource = 'direct'
    void addFiles(Array.from(files), 'direct', {
      openToolPicker: false,
      openSidebar: true,
    });
  };

  return (
    <>
      <input
        ref={quickInputRef}
        type="file"
        accept={DIRECT_UPLOAD_ACCEPT}
        multiple
        onChange={(e) => {
          handleQuickAdd(e.target.files);
          e.target.value = '';
        }}
        className="sr-only"
        aria-hidden="true"
      />

      {/* Collapsed Floating Trigger Pill */}
      {!panelOpen && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          aria-label={`Open Uploaded Documents panel (${items.length})`}
          className="fixed bottom-5 right-4 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-cyan-300/60 bg-[#0E2356] px-4 py-2.5 text-sm font-bold text-white shadow-xl transition-transform hover:scale-[1.02] hover:bg-[#143072] sm:right-6"
        >
          <Layers aria-hidden="true" className="h-4 w-4 text-cyan-300" />
          <span>Uploaded Documents ({items.length})</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4 text-cyan-300" />
        </button>
      )}

      {/* Mobile Backdrop */}
      {panelOpen && (
        <div
          aria-hidden="true"
          onClick={() => setPanelOpen(false)}
          className="fixed inset-0 z-30 bg-navy-950/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Collapsible Side Panel (desktop sidebar / mobile drawer) */}
      {panelOpen && (
        <aside
          aria-label="Uploaded Documents"
          className="fixed inset-y-0 right-0 z-40 flex w-[min(92vw,340px)] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0D1526]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-[#0E2356] to-[#102A68] px-4 py-3.5 text-white dark:border-slate-800">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold text-white">
                <Layers aria-hidden="true" className="h-4 w-4 shrink-0 text-cyan-300" />
                Uploaded Documents ({items.length})
              </h2>
              <p className="mt-0.5 text-[11px] text-blue-100/80">
                Temporary memory · cleared on reload/close
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Collapse Uploaded Documents panel"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-blue-100 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Handoff Toast inside Panel */}
          {handoffNotice && (
            <div className="flex items-start justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[11px] font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <span>{handoffNotice}</span>
              <button
                type="button"
                onClick={clearHandoffNotice}
                aria-label="Dismiss notice"
                className="shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Uploaded Documents List */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {items.map((item) => {
              const isSelected = item.id === selectedItemId;
              const thumbSrc =
                item.kind === 'image' ? item.previewUrl : item.thumbnailDataUrl;

              return (
                <div
                  key={item.id}
                  onClick={() => selectItem(item.id, { syncCurrentTool: onToolPage })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectItem(item.id, { syncCurrentTool: onToolPage });
                    }
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`cursor-pointer rounded-xl border p-2.5 transition-colors ${
                    isSelected
                      ? 'border-accent-blue bg-blue-50/75 ring-1 ring-accent-blue/30 dark:border-cyan-400 dark:bg-blue-950/35 dark:ring-cyan-400/25'
                      : 'border-slate-200 bg-slate-50/75 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={item.file.name}
                        className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-cover dark:border-slate-700"
                      />
                    ) : (
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${
                          item.kind === 'pdf'
                            ? 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                            : item.kind === 'image'
                              ? 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400'
                              : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                        }`}
                      >
                        {item.kind === 'image' ? (
                          <ImageIcon className="h-5 w-5" />
                        ) : (
                          <FileText className="h-5 w-5" />
                        )}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <p
                          title={item.file.name}
                          className="truncate text-xs font-semibold text-navy-900 dark:text-slate-100"
                        >
                          {item.file.name}
                        </p>
                        {isSelected && (
                          <span className="shrink-0 rounded bg-accent-blue px-1.5 py-0.5 text-[9px] font-bold uppercase text-white dark:bg-cyan-400 dark:text-navy-950">
                            Active
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        <span className="font-semibold uppercase">{item.kind}</span>
                        <span>·</span>
                        <span>{formatBytes(item.file.size)}</span>
                        <span>·</span>
                        <span className="uppercase">{item.uploadSource}</span>
                      </p>

                      <div
                        className="mt-2 flex flex-wrap items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openPreview(item.id, 'preview')}
                          className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <Eye className="h-3 w-3" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            selectItem(item.id);
                            openHubModal('select-tool');
                          }}
                          className="inline-flex min-h-[26px] items-center gap-1 rounded-md bg-accent-blue px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-navy-600"
                        >
                          <Wrench className="h-3 w-3" />
                          Tools
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions Footer */}
          <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <button
              type="button"
              onClick={() => openHubModal('select-tool')}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-cyan-300"
            >
              <span>Choose What You Want to Do</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {onToolPage && items.some((i) => i.kind === 'pdf' || i.kind === 'image') && (
              <button
                type="button"
                onClick={() => injectFilesIntoCurrentTool(items)}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-accent-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-600"
              >
                <Upload className="h-3.5 w-3.5" />
                Load Compatible into Tool
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickInputRef.current?.click()}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add More
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
