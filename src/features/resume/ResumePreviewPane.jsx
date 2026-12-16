import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Maximize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { RESUME_TEMPLATES } from './resumeData';
import { ResumeDocument } from './ResumeDocument';

const PAPER_WIDTH = 794;

/**
 * ResumePreviewPane — responsive scaled live preview of the A4 sheet + print portal.
 */
export function ResumePreviewPane({ resume, onTemplateChange, onDownloadPdf }) {
  const containerRef = useRef(null);
  const [fitScale, setFitScale] = useState(0.62);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateScale = () => {
      const available = Math.max(260, el.clientWidth - 28);
      setFitScale(Math.min(0.95, available / PAPER_WIDTH));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.max(0.32, Math.min(1.1, fitScale + zoomOffset));

  return (
    <div className="flex flex-col">
      {/* Preview toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-2.5 shadow-[var(--shadow-xs)]">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {RESUME_TEMPLATES.map((tpl) => {
            const active = resume.template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onTemplateChange?.(tpl.id)}
                className={
                  active
                    ? 'rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-soft-fg whitespace-nowrap'
                    : 'rounded-lg px-2.5 py-1 text-xs font-medium text-muted hover:bg-surface-2 hover:text-fg whitespace-nowrap'
                }
              >
                {tpl.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.max(-0.25, z - 0.08))}
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
            aria-label="Zoom out preview"
          >
            <ZoomOut size={14} />
          </button>
          <span className="min-w-[42px] text-center font-mono text-[11px] tabular-nums text-muted">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomOffset((z) => Math.min(0.25, z + 0.08))}
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
            aria-label="Zoom in preview"
          >
            <ZoomIn size={14} />
          </button>
          {zoomOffset !== 0 && (
            <button
              type="button"
              onClick={() => setZoomOffset(0)}
              className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
              aria-label="Reset zoom"
            >
              <RotateCcw size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
            aria-label="Full screen preview"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      {/* Scaled paper viewport */}
      <div
        ref={containerRef}
        className="relative flex justify-center overflow-auto rounded-2xl border border-line bg-surface-2/80 p-3.5 scrollbar-thin sm:p-4"
        style={{ maxHeight: 'calc(100vh - 220px)', minHeight: '460px' }}
      >
        <div
          style={{
            width: PAPER_WIDTH * scale,
            minHeight: 1123 * scale,
          }}
        >
          <div
            style={{
              width: PAPER_WIDTH,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <ResumeDocument resume={resume} />
          </div>
        </div>
      </div>

      {/* Fullscreen modal preview */}
      <Modal
        open={fullscreen}
        onClose={() => setFullscreen(false)}
        title={resume.title || 'Resume Preview'}
        description="Full A4 recruiter view · Single-column ATS-safe formatting"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFullscreen(false)}>
              Close
            </Button>
            <Button variant="primary" icon={Download} onClick={onDownloadPdf}>
              Download PDF
            </Button>
          </>
        }
      >
        <div className="flex justify-center overflow-x-auto bg-surface-2/60 p-4 rounded-xl">
          <ResumeDocument resume={resume} />
        </div>
      </Modal>

      {/* Hidden print portal so Download PDF outputs only the clean resume */}
      {createPortal(
        <div className="resume-print-portal hidden">
          <ResumeDocument resume={resume} forPrint />
        </div>,
        document.body,
      )}
    </div>
  );
}
