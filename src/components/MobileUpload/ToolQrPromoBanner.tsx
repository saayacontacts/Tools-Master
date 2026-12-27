import { QrCode, Smartphone } from 'lucide-react';
import { trackQrEvent } from '../../utils/analytics';

interface ToolQrPromoBannerProps {
  toolSlug: string;
  toolName: string;
}

/**
 * Compact promotional banner displayed exclusively on tool pages that genuinely
 * render the MobileUploadButton workflow inside their workspace. Clicking the CTA
 * focuses and triggers the real session QR button on the same page.
 */
export function ToolQrPromoBanner({ toolSlug, toolName }: ToolQrPromoBannerProps) {
  const handleTrigger = () => {
    trackQrEvent('qr_upload_cta_click', {
      source: 'tool_page_banner',
      tool_slug: toolSlug,
    });

    const realButton = document.querySelector<HTMLButtonElement>(
      'button[data-qr-upload-trigger="true"]'
    );
    if (realButton) {
      realButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        realButton.click();
      }, 220);
    }
  };

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-cyan-50/40 to-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-blue-900/60 dark:from-[#0F1F48]/90 dark:via-[#0D1A3A] dark:to-[#111B2E]">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-blue/10 text-accent-blue dark:bg-accent-cyan/15 dark:text-accent-cyan">
          <QrCode aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-navy-900 dark:text-white">
            File on your Phone? Scan QR and Upload Directly!
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Send supported files wirelessly to <strong>{toolName}</strong> in this tab (max 20 MB per file, no cable or email).
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleTrigger}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-navy-600 sm:text-sm dark:bg-accent-blue dark:hover:bg-blue-500"
      >
        <Smartphone aria-hidden="true" className="h-4 w-4" />
        Scan QR &amp; Upload
      </button>
    </div>
  );
}
