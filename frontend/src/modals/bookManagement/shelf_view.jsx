import { useEffect, useState } from "react";
import { Icon } from "../../components/icons";

function ShelfView({ onClose, viewShelf, onRemoved }) {
  const [shelfBooks, setShelfBooks] = useState([]);
  const [error, setError] = useState(null);
  const [selectedShelfBooks, setSelectedShelfBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchBy, setSearchBy] = useState("barcode");
  const [showSelected, setShowSelected] = useState(false);
  const [isRemoveMode, setIsRemoveMode] = useState(false); // REMOVE BOOK mode: shows the checkboxes + REMOVE

  /* Load the copies on this shelf: GET /shelves/{code}/books */
  useEffect(() => {
    fetch(`/shelves/${encodeURIComponent(viewShelf.shelf_code)}/books`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load books");
        }
        return response.json();
      })
      .then((data) => setShelfBooks(data))
      .catch(() => setError("Could not load books server down!"))
      .finally(() => setLoading(false));
  }, [viewShelf.shelf_code]);

  /* Send the selected barcodes to the backend: PATCH /shelves/{code}/remove */
  const handleRemove = () => {
    setIsConfirmOpen(false);
    setRemoving(true);
    setError(null);
    fetch(`/shelves/${encodeURIComponent(viewShelf.shelf_code)}/remove`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selected_books: selectedShelfBooks }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to remove books");
        }
        return response.json();
      })
      .then((data) => {
        onRemoved(
          `${data.removed} copies successfully removed from shelf ${viewShelf.shelf_code}`,
        );
        onClose();
      })
      .catch(() => setError("Could not remove. Please try again."))
      .finally(() => setRemoving(false));
  };

  /* Search Filter */
  const searchedBooks = shelfBooks.filter((item) =>
    item[searchBy].toLowerCase().includes(searchText.toLowerCase()),
  );

  /* "Show selected" view: keep only the ticked books */
  const visibleBooks = showSelected
    ? searchedBooks.filter((item) => selectedShelfBooks.includes(item.barcode))
    : searchedBooks;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {/* MODAL STRUCTURE (white card) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shelf-view-title"
        className="relative flex h-[90dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* ===== PURPLE HEADER ===== */}
        <h2
          id="shelf-view-title"
          className="shrink-0 bg-[#A963D0] py-2 text-center text-[15px] font-bold text-white"
        >
          SHELF "{viewShelf.shelf_code}"
        </h2>

        {/* ===== TOOLBAR (grey panel): search + search by | pills (REMOVE BOOK mode) | REMOVE BOOK toggle ===== */}
        <div className="mx-6 mt-4 flex shrink-0 flex-wrap items-center gap-2.5 rounded-[14px] bg-[#E5E5E5] p-2.5">
          {/* SEARCH BOX AREA: icon + input + "search by" select in one white box */}
          <div className="flex w-full min-w-0 items-center rounded-[10px] border border-stone-300 bg-white sm:w-96">
            <Icon name="search" className="ml-3 size-4 text-stone-400" />
            <label htmlFor="search-shelf-copy" className="sr-only">
              Search Books
            </label>
            <input
              type="search"
              placeholder="Search books..."
              id="search-shelf-copy"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
            />
            <select
              aria-label="Search books by"
              value={searchBy}
              onChange={(e) => setSearchBy(e.target.value)}
              className="cursor-pointer self-stretch rounded-r-[10px] border-l border-stone-300 bg-white px-2.5 text-[13px] font-semibold text-stone-600 focus:outline-none"
            >
              <option value="barcode">Barcode</option>
              <option value="book_title">Title</option>
              <option value="author">Author</option>
            </select>
          </div>

          {/* SHOW SELECTED + DESELECT AREA (REMOVE BOOK mode only) */}
          {isRemoveMode && (
            <>
              {/* Toggle: all books / only the selected books */}
              <button
                type="button"
                aria-pressed={showSelected}
                onClick={() => setShowSelected(!showSelected)}
                disabled={selectedShelfBooks.length === 0 && !showSelected}
                className={`cursor-pointer rounded-full border border-emerald-600 px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  showSelected
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-emerald-600 hover:bg-emerald-100"
                }`}
              >
                {showSelected
                  ? "SHOW ALL BOOKS"
                  : `SHOW SELECTED (${selectedShelfBooks.length})`}
              </button>

              {/* DESELECT: uncheck every book */}
              <button
                type="button"
                onClick={() => {
                  setSelectedShelfBooks([]);
                  setShowSelected(false);
                }}
                disabled={selectedShelfBooks.length === 0}
                className="cursor-pointer rounded-full border border-stone-500 bg-white px-3 py-1 text-xs font-bold text-stone-600 transition-colors hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                DESELECT
              </button>

              {/* REMOVE (n): opens the confirm box for the checked books (red pill, beside DESELECT) */}
              <button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                disabled={selectedShelfBooks.length === 0 || removing}
                className="cursor-pointer rounded-full border border-red-600 bg-white px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {removing
                  ? "REMOVING..."
                  : `REMOVE${selectedShelfBooks.length > 0 ? ` (${selectedShelfBooks.length})` : ""}`}
              </button>
            </>
          )}

          {/* RIGHT SIDE AREA: removing spinner + REMOVE BOOK toggle */}
          <div className="ml-auto flex items-center gap-4">
            {removing && (
              <div role="status" className="flex items-center gap-2">
                <span className="size-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                <span className="text-sm font-semibold text-stone-600">
                  Removing...
                </span>
              </div>
            )}

            {/* REMOVE BOOK: turns the remove mode on/off (leaving it clears the checks) */}
            <button
              type="button"
              onClick={() => {
                setIsRemoveMode(!isRemoveMode);
                setSelectedShelfBooks([]);
                setShowSelected(false);
              }}
              aria-pressed={isRemoveMode}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150 ${
                isRemoveMode
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_6px_14px_rgba(5,150,105,0.3)]"
                  : "border-stone-300 bg-white text-stone-600 hover:border-emerald-600 hover:text-emerald-700"
              }`}
            >
              <Icon name="trash" className={`size-[17px] ${isRemoveMode ? "" : "text-emerald-600"}`} />
              Remove Book
            </button>
          </div>
        </div>

        {/* ===== TABLE (rounded top, emerald header, scrolls inside) ===== */}
        <div className="table-scroll mx-6 mt-4 min-h-0 flex-1 overflow-auto overscroll-contain rounded-t-[14px]">
          <table className="w-full min-w-248 table-fixed border-separate border-spacing-0 text-left">
            <thead className="sticky top-0 z-10 text-white">
              <tr className="[&>th]:bg-emerald-500 [&>th]:px-4 [&>th]:py-3 [&>th]:text-[13px] [&>th]:font-semibold [&>th:first-child]:rounded-tl-[14px] [&>th:last-child]:rounded-tr-[14px]">
                {/* SELECT column (REMOVE BOOK mode only) */}
                {isRemoveMode && (
                  <th scope="col" className="w-15 text-center">
                    <span className="sr-only">Select</span>
                  </th>
                )}
                <th scope="col" className="w-44">
                  Book ID
                </th>
                <th scope="col" className="w-[25%]">
                  Title
                </th>
                <th scope="col">
                  Author
                </th>
                <th scope="col">
                  Category
                </th>
                <th scope="col">
                  ISBN
                </th>
                <th scope="col" className="text-nowrap">
                  Year Published
                </th>
                <th scope="col" className="w-20">
                  Pages
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleBooks.map((books) => (
                <tr
                  key={books.barcode}
                  className={`text-sm text-stone-600 transition-colors hover:bg-emerald-50 [&>td]:border-b [&>td]:border-stone-200 [&>td]:px-4 [&>td]:py-3 ${
                    selectedShelfBooks.includes(books.barcode) ? "bg-emerald-50" : ""
                  }`}
                >
                  {/* CHECKBOX AREA (REMOVE BOOK mode only) */}
                  {isRemoveMode && (
                    <td className="text-center">
                      <input
                        type="checkbox"
                        aria-label={`Select ${books.barcode}`}
                        checked={selectedShelfBooks.includes(books.barcode)}
                        onChange={() =>
                          setSelectedShelfBooks(
                            selectedShelfBooks.includes(books.barcode)
                              ? selectedShelfBooks.filter(
                                  (temp_code) => temp_code !== books.barcode,
                                )
                              : [...selectedShelfBooks, books.barcode],
                          )
                        }
                        className="size-4 cursor-pointer align-middle accent-emerald-600"
                      />
                    </td>
                  )}

                  {/* BOOK ID AREA (grey chip) */}
                  <td>
                    <span className="rounded-lg bg-stone-100 px-2 py-1 font-mono text-[13px] font-semibold whitespace-nowrap text-stone-700">
                      {books.barcode}
                    </span>
                  </td>
                  <td className="whitespace-normal wrap-anywhere">
                    {/* Main title (before ": ") bold, subtitle on its own line */}
                    <span className="font-bold uppercase text-stone-700">{books.book_title.split(": ")[0]}</span>
                    {books.book_title.includes(": ") && (
                      <span className="mt-0.5 block text-[13px] text-stone-500">
                        {books.book_title.split(": ").slice(1).join(": ")}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-normal wrap-anywhere">
                    {books.author}
                  </td>
                  <td>{books.category}</td>
                  <td className="font-mono text-[13px] leading-relaxed">
                    <div>{books.isbn_10}</div>
                    <div>{books.isbn_13}</div>
                  </td>
                  <td>
                    {books.publication_year}
                  </td>
                  <td>{books.pages ?? "—"}</td>
                </tr>
              ))}

              {loading && (
                <tr>
                  <td colSpan={isRemoveMode ? 8 : 7} role="status" className="py-6 text-center">
                    <p className="loader text-sm font-semibold text-stone-600">
                      Loading books...
                    </p>
                  </td>
                </tr>
              )}

              {/* Empty shelf / no search match */}
              {visibleBooks.length === 0 && !loading && !error && (
                <tr>
                  <td colSpan={isRemoveMode ? 8 : 7} className="py-6 text-center text-sm text-stone-500">
                    {shelfBooks.length === 0
                      ? "No books on this shelf yet."
                      : showSelected
                        ? "No books selected."
                        : "No books found."}
                  </td>
                </tr>
              )}

              {/* Error Message if Endpoint Crushs */}
              {error && (
                <tr>
                  <td
                    colSpan={isRemoveMode ? 8 : 7}
                    role="alert"
                    className="py-6 text-center text-sm text-red-600"
                  >
                    {error}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ===== FOOTER: selected counter (REMOVE BOOK mode only) | CLOSE ===== */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-stone-200 px-6 py-4">
          {/* Selected books counter (REMOVE BOOK mode only) */}
          {isRemoveMode && (
            <p
              aria-live="polite"
              className="mr-auto text-sm text-stone-500"
            >
              Selected:{" "}
              <span className="font-bold text-red-600">{selectedShelfBooks.length}</span>{" "}
              {selectedShelfBooks.length === 1 ? "book" : "books"}
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border border-stone-300 bg-white px-4 py-2 font-semibold text-stone-600 transition-colors hover:border-stone-400 hover:bg-stone-50"
          >
            Close
          </button>
        </div>

        {/* Confirm box before removing */}
        {isConfirmOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 p-4">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="remove-confirm-text"
              className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
            >
              {/* WARNING ICON AREA */}
              <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-red-100 text-red-600">
                <Icon name="trash" className="size-5" />
              </div>
              <p
                id="remove-confirm-text"
                className="mt-3 font-semibold text-stone-700"
              >
                Remove {selectedShelfBooks.length}{" "}
                {selectedShelfBooks.length === 1 ? "copy" : "copies"} from
                shelf "{viewShelf.shelf_code}"?
              </p>
              <p className="mt-1 text-xs text-stone-500">
                They will go back to the unassigned list.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setIsConfirmOpen(false)}
                  className="cursor-pointer rounded-[10px] border border-stone-300 bg-white px-4 py-2 font-semibold text-stone-600 transition-colors hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="cursor-pointer rounded-[10px] border border-red-600 bg-red-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-red-700"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
export default ShelfView;
