// [TEST - ZOOM] Click an image → it opens big on top of the page/modal. Click anywhere, CLOSE, or Esc → closes.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// Open Library covers come in sizes S / M / L → use the large one for the preview
const largeVersion = (src) =>
  src?.includes("covers.openlibrary.org") ? src.replace(/-[SM]\.jpg$/, "-L.jpg") : src;

function ZoomableImage({ src, alt, className = "", buttonClassName = "", loading }) {
  const [isOpen, setIsOpen] = useState(false);

  // Esc closes the preview (listener only exists while it is open)
  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  return (
    <>
      {/* The small image is a button so keyboard users can open it too (Tab + Enter) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Enlarge ${alt}`}
        className={`block cursor-zoom-in focus-visible:outline-2 focus-visible:outline-emerald-500 ${buttonClassName}`}
      >
        <img src={src} alt={alt} loading={loading} className={className} />
      </button>

      {/* Portal: drawn directly in <body>, so no modal can clip it; z-[60] sits above the z-50 modals */}
      {isOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[60] flex cursor-zoom-out items-center justify-center bg-black/80 p-4"
          >
            <img
              src={largeVersion(src)}
              alt={alt}
              className="max-h-[90dvh] max-w-full object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              autoFocus
              className="absolute top-4 right-4 cursor-pointer font-bold text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
            >
              CLOSE ✕
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

export default ZoomableImage;
