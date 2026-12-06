import { useEffect, useState } from "react";
import ZoomableImage from "../../components/zoomable_image";

// Badge colors of each copy status (same colors everywhere in this modal)
const STATUS_BADGE = {
  available: "bg-emerald-100 text-emerald-700",
  borrowed: "bg-amber-100 text-amber-700",
  reserved: "bg-sky-100 text-sky-700",
  lost: "bg-red-100 text-red-700",
  damaged: "bg-red-100 text-red-700",
};

// Status badge (pill) used in the title area and in the copies list
function StatusBadge({ status }) {
  const color = STATUS_BADGE[status?.toLowerCase()] ?? "bg-stone-100 text-stone-600";
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold capitalize ${color}`}>
      {status ?? "—"}
    </span>
  );
}

function BookInfo({ onClose, libro }) {
  const [ bookDetails, setBookDetails ] = useState(null);
  const [ error, setError ] = useState(null);

  /* Fetch full details of the clicked copy: GET /books/{barcode} */
  useEffect(() => {
    fetch(`/books/${encodeURIComponent(libro.barcode)}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load book details");
        }
        return response.json();
      })
      .then((data) => setBookDetails(data))
      .catch(() => setError("Cannot load book details"));
  }, [libro.barcode]);

  /* Copies list with the clicked copy always on the first row */
  const copies = bookDetails?.copies ?? [];
  const sortedCopies = [
    ...copies.filter((copy) => copy.barcode === libro.barcode),
    ...copies.filter((copy) => copy.barcode !== libro.barcode),
  ];

  //Full title: details from the backend, or the table row while loading
  const fullTitle = bookDetails?.book_title ?? libro.book_title;

  // DETAILS groups: each group = one small card w/ its own label + value pairs
  const detailGroups = [
    {
      title: "BOOK",
      items: [
        ["Book ID", bookDetails?.barcode ?? libro.barcode],
        ["No. of Pages", bookDetails?.pages],
      ],
    },
    {
      title: "ISBN",
      items: [
        ["ISBN-10", bookDetails?.isbn_10],
        ["ISBN-13", bookDetails?.isbn_13],
      ],
    },
    {
      title: "PUBLICATION",
      items: [
        ["Publisher", bookDetails?.publisher],
        ["Publication Year", bookDetails?.publication_year],
      ],
    },
    {
      title: "CLASSIFICATION",
      items: [
        ["DDC Number", bookDetails?.ddc_number],
        ["Author's Number", bookDetails?.author_number],
        ["Subject Heading", bookDetails?.subject_heading],
      ],
    },
  ];

  // The 4 count boxes of the INVENTORY area
  const counts = [
    ["Total Copies", bookDetails?.total_copies, "text-stone-700"],
    ["Available", bookDetails?.available, "text-emerald-600"],
    ["Borrowed", bookDetails?.borrowed, "text-amber-600"],
    ["Reserved", bookDetails?.reserved, "text-sky-600"],
  ];

  // Small grey section title (DETAILS, DESCRIPTION, INVENTORY, COPIES)
  const sectionTitle = "text-xs font-bold tracking-wide text-stone-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex flex-col w-full max-w-2xl h-[90dvh] overflow-hidden rounded-lg bg-stone-200 shadow-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-info-title"
      >
        {/* HEADER (fixed) */}
        <div className="shrink-0 bg-[#AE5DCC] px-4 py-2 text-center text-white">
          <p className="font-bold">BOOK DETAILS</p>
        </div>

        {/* BODY (scrollable) */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5 scrollbar-none [&::-webkit-scrollbar]:hidden">

          {/* Error message */}
          {error && (
            <p role="alert" className="text-center text-sm text-red-600">{error}</p>
          )}

          {/* ===== COVER + TITLE AREA ===== */}
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            {/* COVER AREA */}
            {bookDetails?.book_cover_image ? (
              <ZoomableImage
                src={bookDetails.book_cover_image}
                alt={`Cover of ${bookDetails.book_title}`}
                buttonClassName="shrink-0"
                className="h-auto w-36 rounded object-contain shadow-md"
              />
            ) : (
              <div className="flex h-52 w-36 shrink-0 items-center justify-center rounded border border-stone-400 bg-stone-100 text-sm text-stone-500">
                Book Cover
              </div>
            )}

            {/* TITLE AREA: main title, subtitle, author, category, shelf + status */}
            <div className="min-w-0 text-center sm:text-left">
              <h2 id="book-info-title" className="text-xl font-bold uppercase text-stone-800 wrap-anywhere">
                {fullTitle.split(": ")[0]}
              </h2>
              {fullTitle.includes(": ") && (
                <p className="mt-0.5 text-sm font-medium text-stone-500 wrap-anywhere">
                  {fullTitle.split(": ").slice(1).join(": ")}
                </p>
              )}
              <p className="mt-2 text-sm text-stone-600">
                by <span className="font-semibold text-stone-700">{bookDetails?.author ?? libro.author}</span>
              </p>

              {/* CATEGORY AREA */}
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                {bookDetails?.category && (
                  <span className="rounded-full bg-[#AE5DCC]/15 px-2.5 py-0.5 text-xs font-semibold text-[#8A3FAA]">
                    {bookDetails.category}
                  </span>
                )}
              </div>

              {/* THIS COPY AREA: shelf location + status of the clicked copy */}
              <p className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-stone-600 sm:justify-start">
                <span>
                  Shelf: <span className="font-semibold text-stone-700">{bookDetails?.shelf_code ?? "—"}</span>
                </span>
                <span aria-hidden="true">·</span>
                <StatusBadge status={bookDetails?.status ?? libro.status} />
              </p>
            </div>
          </div>

          {/* ===== DETAILS AREA ===== */}
          {/* 4 group cards: BOOK, ISBN, PUBLICATION, CLASSIFICATION (2 per row on wider screens) */}
          <section>
            <h3 className={sectionTitle}>DETAILS</h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {detailGroups.map((group) => (
                <div key={group.title} className="rounded-md bg-white/70 p-3">
                  {/* GROUP TITLE AREA */}
                  <h4 className="text-[11px] font-bold tracking-wide text-[#8A3FAA]">{group.title}</h4>

                  {/* LABEL + VALUE AREA */}
                  <dl className="mt-1.5 grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                    {group.items.map(([label, value]) => (
                      <div key={label} className="contents">
                        <dt className="text-stone-500">{label}</dt>
                        <dd className="font-medium text-stone-700 wrap-anywhere">{value ?? "—"}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </section>

          {/* ===== DESCRIPTION AREA ===== */}
          <section>
            <h3 className={sectionTitle}>BOOK DESCRIPTION</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-700 text-justify">
              {bookDetails?.description ?? "—"}
            </p>
          </section>

          {/* ===== INVENTORY AREA: 4 count boxes ===== */}
          <section>
            <h3 className={sectionTitle}>INVENTORY</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {counts.map(([label, value, color]) => (
                <div key={label} className="rounded-md bg-white/70 px-3 py-2 text-center">
                  <p className={`text-xl font-bold ${color}`}>{value ?? "—"}</p>
                  <p className="text-xs text-stone-500">{label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ===== COPIES AREA (list scrolls on its own; its header stays visible) ===== */}
          <section>
            <h3 className={sectionTitle}>COPIES</h3>
            <div className="mt-2 max-h-48 overflow-y-auto rounded-md bg-white/70">
              <table className="w-full table-fixed text-left text-sm">
                <thead>
                  <tr className="text-xs text-stone-500">
                    <th scope="col" className="sticky top-0 bg-stone-100 px-4 py-2 font-semibold">BOOK ID</th>
                    <th scope="col" className="sticky top-0 bg-stone-100 px-4 py-2 font-semibold">SHELF LOCATION</th>
                    <th scope="col" className="sticky top-0 bg-stone-100 px-4 py-2 font-semibold">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {/* One row per copy of this title; the clicked copy is first and highlighted */}
                  {sortedCopies.map((copy) => (
                    <tr
                      key={copy.barcode}
                      className={`border-t border-stone-200 ${
                        copy.barcode === libro.barcode ? "bg-[#AE5DCC]/10 font-semibold" : ""
                      }`}
                    >
                      <td className="px-4 py-1.5 font-mono text-stone-700">
                        {copy.barcode}
                        {copy.barcode === libro.barcode && (
                          <span className="ml-2 font-sans text-xs font-normal text-[#8A3FAA]">(this copy)</span>
                        )}
                      </td>
                      <td className="px-4 py-1.5 text-stone-700">{copy.shelf_code ?? "—"}</td>
                      <td className="px-4 py-1.5"><StatusBadge status={copy.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* FOOTER (fixed) */}
        <footer className="shrink-0 border-t border-stone-300 px-4 py-3 text-center">
          {/* Loading message (bottom of the modal, always visible) */}
          {!bookDetails && !error && (
            <div className="mb-5">
              <p role="status" className="loader text-sm font-semibold text-stone-600">
                Loading book information...
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-bold text-stone-600 hover:underline"
          >
            CLOSE
          </button>
        </footer>
      </div>
    </div>
  );
}
export default BookInfo;
