"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";

interface Props {
  url: string;
  title: string;
  isBlob?: boolean;
}

const ZOOM_STEPS = [75, 100, 125, 150] as const;

export function PdfCanvasViewer({ url, title, isBlob = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [containerWidth, setContainerWidth] = useState<number>(820);

  // Track available container width for crisp Fit-Width rendering on iPad & Desktop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load PDF document via pdfjs-dist on the client
  useEffect(() => {
    let cancelled = false;
    let activeTask: { destroy: () => Promise<void> } | null = null;

    setLoading(true);
    setError(null);
    setPdfDoc(null);
    setNumPages(0);

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({
          url,
          withCredentials: false,
        });
        activeTask = loadingTask;
        const doc = await loadingTask.promise;
        if (cancelled) {
          loadingTask.destroy().catch(() => {});
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError("ไม่สามารถโหลดไฟล์ PDF ในหน้านี้ได้ (อาจติด CORS หรือลิงก์ไม่ถูกต้อง)");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (activeTask) {
        activeTask.destroy().catch(() => {});
      }
    };
  }, [url]);

  const basePageWidth = Math.max(280, Math.min(containerWidth - 24, 920));
  const targetWidth = Math.round((basePageWidth * zoom) / 100);

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-zinc-200/90 dark:bg-zinc-950">
      {/* Slim PDF Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-sheet/95 px-3 py-1.5 text-xs backdrop-blur-sm">
        <span className="truncate font-mono text-[11px] font-semibold text-ink-soft">
          {loading ? "กำลังโหลด PDF..." : error ? title : `${numPages} หน้า · ${title}`}
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-0.5 rounded-lg border border-line bg-paper p-0.5">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => {
                  const idx = ZOOM_STEPS.indexOf(z as (typeof ZOOM_STEPS)[number]);
                  return idx > 0 ? ZOOM_STEPS[idx - 1] : z;
                })
              }
              disabled={zoom <= ZOOM_STEPS[0]}
              aria-label="ซูมออก"
              className="rounded p-1 text-ink-soft hover:bg-sheet hover:text-ink disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] font-semibold text-ink">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => {
                  const idx = ZOOM_STEPS.indexOf(z as (typeof ZOOM_STEPS)[number]);
                  return idx >= 0 && idx < ZOOM_STEPS.length - 1 ? ZOOM_STEPS[idx + 1] : z;
                })
              }
              disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              aria-label="ซูมเข้า"
              className="rounded p-1 text-ink-soft hover:bg-sheet hover:text-ink disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {!isBlob && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-paper px-2 text-[11px] font-semibold text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
            >
              <span className="hidden sm:inline">เปิดแท็บใหม่</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Scrollable Multi-Page Canvas Area */}
      <div
        ref={containerRef}
        className="min-h-0 flex-1 overflow-auto px-3 py-4 [-webkit-overflow-scrolling:touch]"
      >
        {loading && (
          <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 text-ink-soft">
            <Loader2 className="h-7 w-7 animate-spin text-terracotta" />
            <p className="text-xs font-medium">กำลังเปิดไฟล์ข้อสอบ PDF...</p>
          </div>
        )}

        {error && !loading && (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-line-strong bg-sheet p-6 text-center shadow-sm">
            <p className="text-sm font-semibold text-ink">{error}</p>
            {!isBlob && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-sheet transition-opacity hover:opacity-90"
              >
                เปิดไฟล์ PDF ในแท็บใหม่
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {pdfDoc && !loading && (
          <div className="mx-auto flex flex-col items-center gap-4 pb-10">
            {Array.from({ length: numPages }, (_, i) => (
              <PdfPageCanvas
                key={`${url}-p-${i + 1}`}
                pdfDoc={pdfDoc}
                pageNumber={i + 1}
                targetWidth={targetWidth}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  targetWidth,
}: {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  targetWidth: number;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 2);
  const [aspectRatio, setAspectRatio] = useState(1.414); // standard A4 ratio

  // Lazy-render pages near the viewport so iPad stays fast & low-memory
  useEffect(() => {
    if (visible) return;
    const el = wrapperRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "900px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.height / baseViewport.width);

        const cssScale = targetWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        await renderTask.promise;
      } catch {
        /* ignore render cancellation errors */
      }
    })();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          /* ignore */
        }
      }
    };
  }, [visible, pdfDoc, pageNumber, targetWidth]);

  const estHeight = Math.round(targetWidth * aspectRatio);

  return (
    <div
      ref={wrapperRef}
      className="relative overflow-hidden rounded-sm bg-white shadow-md"
      style={{
        width: `${targetWidth}px`,
        minHeight: `${estHeight}px`,
      }}
    >
      <canvas ref={canvasRef} className="block bg-white" />
      <span className="pointer-events-none absolute right-2.5 bottom-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
        {pageNumber}
      </span>
    </div>
  );
}
