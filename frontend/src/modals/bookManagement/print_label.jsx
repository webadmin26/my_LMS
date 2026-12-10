import { QRCodeSVG } from "qrcode.react";

// School Line on top of the sticker
const SCHOOL_LINE = "PROPERTY OF SCHOOL-LMS LIBRARY";

// ===== PRINT LABELS POPUP =====
// Shows the stickers of the selected copies first (preview), PRINT sends only the stickers to the printer
// labels = list of { barcode, title, callNumber } (one per copy)
function PrintLabels({ labels, onClose }) {
  return (
    <div className="print-area fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:block print:bg-white print:p-0">
      {/* Pop up Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-labels-title"
        className="flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-[#E5E5E5] print:h-auto print:max-w-none print:overflow-visible print:rounded-none print:bg-white"
      >
        {/* HEADER AREA (not printed): title + no. of stickers */}
        <h2
          id="print-labels-title"
          className="shrink-0 bg-[#AE5DCC] py-2 text-center text-[15px] font-bold text-white print:hidden"
        >
          PRINT LABELS ({labels.length}{" "}
          {labels.length === 1 ? "sticker" : "stickers"})
        </h2>

        {/* STICKER SHEET AREA */}
        <div className="min-h-0 flex-1 overflow-auto p-4 print:overflow-visible print:p-0">
          <div className="mx-auto grid w-fit grid-cols-[repeat(3,70mm)] bg-white shadow print:shadow-none">
            {labels.map((label) => (
              // ONE STICKER
              <div
                key={label.barcode}
                className="flex h-[37mm] w-[70mm] items-center gap-2 overflow-hidden border border-dashed border-stone-300 px-2 py-1.5 text-black break-inside-avoid print:border-stone-200"
              >
                {/* QR AREA: holds only the barcode text */}
                <QRCodeSVG
                  value={label.barcode}
                  size={90}
                  marginSize={2}
                  level="M"
                  className="shrink-0"
                />

                {/* TEXT AREA */}
                <div className="min-w-0 leading-tight">
                  {/* SCHOOL LINE AREA */}
                  <p className="mb-1 border-b border-stone-300 pb-0.5 text-[7pt] tracking-wider text-stone-600">
                    {SCHOOL_LINE}
                  </p>

                  {/* BOOK TITLE AREA */}
                  <p className="line-clamp-2 text-[9pt] font-semibold uppercase">
                    {label.title}
                  </p>

                  {/* BARCODE AREA */}
                  <p className="mt-1 font-mono text-[9pt] font-bold">
                    {label.barcode}
                  </p>

                  {/* CALL NO. AREA */}
                  <p className="font-mono text-[9pt]">{label.callNumber}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BUTTONS AREA */}
        <footer className="flex shrink-0 justify-end gap-8 px-6 py-3 print:hidden">
            <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-bold text-stone-600 hover:underline"
            >
                CANCEL
            </button>
            <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer font-bold text-[#8A3FAA] hover:underline"
            >
                PRINT
            </button>
        </footer>

      </div>
    </div>
  );
}
export default PrintLabels;
