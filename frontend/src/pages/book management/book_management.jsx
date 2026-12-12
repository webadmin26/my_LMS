import { useEffect, useState } from "react";

import BookInfo from "../../modals/bookManagement/book_info";
import AddOption from "../../modals/bookManagement/addbook_option";
import BookShelves from "./book_shelves";
import SearchOpenLibrary from "../../modals/bookManagement/open_library_search";
import AddBook from "../../modals/bookManagement/add_book";
import BookDeletion from "../../dialog_box/book_management/book_deletion";
import BulkDeletion from "../../dialog_box/book_management/bulk_deletion";
import PrintLabels from "../../modals/bookManagement/print_label";
import { Icon } from "../../components/icons";

// Status pill colors: pill = background + text, dot = the small colored circle
const STATUS_PILL = {
  available: { pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  borrowed: { pill: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  reserved: { pill: "bg-[#AE5DCC]/15 text-[#8A3FAA]", dot: "bg-[#AE5DCC]" },
  lost: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
  damaged: { pill: "bg-red-100 text-red-700", dot: "bg-red-500" },
  other: { pill: "bg-stone-100 text-stone-600", dot: "bg-stone-400" },
};

// Look of the round View / Edit / Delete buttons in the Action column
const actionButton =
  "flex size-[34px] cursor-pointer items-center justify-center rounded-[10px] border border-stone-300 bg-white text-stone-600 transition-colors hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-700";

function BookManagement() {
  /* Which tab is showing: "books" (table) or "shelves" */
  const [activeTab, setActiveTab] = useState("books");
  const [isBookInfoOpen, setIsBookInfoOpen] = useState(false);
  const [books, setBooks] = useState([]);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [searchBy, setSearchBy] = useState("book_title");
  const [selectedBook, setSelectedBook] = useState(null);
  const [isAssignMode, setIsAssignMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addOption, setAddOption] = useState(false);
  const [isOpenLibraryOpen, setIsOpenLibraryOpen] = useState(false);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [isRemoveMode, setIsRemoveMode] = useState(false);
  const [checkedBarcodes, setCheckedBarcodes] = useState([]);
  const [showSelected, setShowSelected] = useState(false);
  const [bulkDeletion, setBulkDeletion] = useState(null); //useState for bulk deletion pop up
  const [copyView, setCopyView] = useState("all");
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [printLabels, setPrintLabels] = useState(null) 

  /* Backend connection: load the book list (also called again after a book is added) */
  const loadBooks = () => {
    fetch("/books")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load books");
        }
        return response.json();
      })
      .then((data) => setBooks(data))

      /* catch error for backend server failure */
      .catch(() => setError("Cannot load books"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBooks();
  }, []);

  // TOGGLES CHECKBOX from REMOVE BOOK
  const toggleChecked = (barcode) => {
    setCheckedBarcodes((current) => 
      current.includes(barcode)
        ? current.filter((code) => code !== barcode)
        : [...current, barcode],
    );
  };

  /* Book Edit: load the full book details first, then open the edit form */
  const handleEditBook = (row) => {
    fetch(`/books/${encodeURIComponent(row.barcode)}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load book details");
        }
        return response.json();
      })
      .then((data) => setEditBook(data))
      .catch((error) => console.error(error));
  };

  /* Filter books by status */
  const filteredBooks =
    statusFilter === "all"
      ? books
      : books.filter((book) => book.status === statusFilter);

  /* Search Filter */
  /* ISBN search: both ISBNs, ignoring dashes/spaces ("978-0-439" finds "9780439...") */
  const onlyIsbnChars = (text) => text.replace(/[^0-9xX]/g, "").toLowerCase();
  const searchedBooks = filteredBooks.filter((book) =>
    searchBy === "isbn"
      ? onlyIsbnChars(`${book.isbn_10 ?? ""} ${book.isbn_13 ?? ""}`).includes(
          onlyIsbnChars(searchText),
        )
      : (book[searchBy] ?? "").toLowerCase().includes(searchText.toLowerCase()),
  );

  /* Sort rows by book title (A-Z, numbers in natural order), then by barcode */
  const sortedBooks = [...searchedBooks].sort(
    (a, b) =>
      a.book_title.localeCompare(b.book_title, undefined, {
        numeric: true,
        sensitivity: "base",
      }) || a.barcode.localeCompare(b.barcode, undefined, { numeric: true }),
  );

  // Shows only 1 copy per book when "One per book" is selected (REMOVE BOOK mode)
  const onePerBook = copyView === "one"
  ? sortedBooks.filter(
    (book, index) => sortedBooks.findIndex((other) => other.book_id === book.book_id) === index
  )
  : sortedBooks;

  // Loads the Selected Books with checked box from REMOVE BOOK
  const visibleBooks = showSelected
  ? onePerBook.filter((book) => checkedBarcodes.includes(book.barcode))
  : onePerBook;

  // REMOVE BOOK or PRINT LABELS MODE:
  const isSelectMode = isRemoveMode || isPrintMode;

  // Counts for the title line: all copies in the db by status (e.g. "97 available")
  const countStatus = (status) => books.filter((book) => book.status === status).length;

  // Look of the 5 mode buttons: active = filled green, others = white outlined
  const modeButton = (isActive) =>
    `inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 ${
      isActive
        ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_6px_14px_rgba(5,150,105,0.3)]"
        : "border-stone-300 bg-white text-stone-600 hover:border-emerald-600 hover:text-emerald-700"
    }`;

  return (
    // ===== PAGE CARD (white, rounded) =====
    <section className="min-w-0 min-h-0 rounded-2xl bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)] sm:p-6">
      {/* ===== TITLE ROW: icon + Book Management + counts | mode buttons ===== */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* PAGE ICON AREA */}
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-emerald-500 text-white shadow-[0_6px_14px_rgba(16,185,129,0.3)]">
            <Icon name="books" className="size-[22px]" />
          </div>

          <div className="leading-tight">
            {/* Clicking the title goes back to the books table */}
            <h2>
              <button
                type="button"
                onClick={() => setActiveTab("books")}
                className="cursor-pointer text-lg font-bold text-stone-800"
              >
                Book Management
              </button>
            </h2>

            {/* COUNTS AREA: total · available · borrowed · reserved */}
            <p className="mt-0.5 text-xs text-stone-500">
              {books.length} {books.length === 1 ? "copy" : "copies"}
              {" · "}
              <span className="font-semibold text-emerald-600">{countStatus("available")} available</span>
              {" · "}
              <span className="font-semibold text-amber-600">{countStatus("borrowed")} borrowed</span>
              {" · "}
              <span className="font-semibold text-[#AE5DCC]">{countStatus("reserved")} reserved</span>
            </p>
          </div>
        </div>

        {/* MODE BUTTONS AREA */}
        <div className="flex flex-wrap items-center gap-2">
          {/* BOOKS (back to the books table) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("books");
              setIsAssignMode(false);
              setIsRemoveMode(false);
              setCheckedBarcodes([]);
              setShowSelected(false);
              setIsPrintMode(false);
            }}
            aria-current={activeTab === "books" && !isSelectMode ? "page" : undefined}
            className={modeButton(activeTab === "books" && !isSelectMode)}
          >
            <Icon name="books" className="size-[17px]" />
            Books
          </button>

          {/* ADD BOOK */}
          <button
            type="button"
            onClick={() => setAddOption(true)}
            className={modeButton(false)}
          >
            <Icon name="plus" className="size-[17px] text-emerald-600" />
            Add Book
          </button>

          {/* REMOVE BOOK */}
          <button
            type="button"
            onClick={() => {
              setIsRemoveMode(!isRemoveMode);
              setActiveTab("books");
              setCheckedBarcodes([]);
              setShowSelected(false);
              setCopyView("all");
              setIsPrintMode(false);
            }}
            aria-pressed={isRemoveMode}
            className={modeButton(isRemoveMode)}
          >
            <Icon name="trash" className={`size-[17px] ${isRemoveMode ? "" : "text-emerald-600"}`} />
            Remove Book
          </button>

          {/* BOOK SHELVES */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("shelves");
              setIsAssignMode(false);
              setIsRemoveMode(false);
              setCheckedBarcodes([]);
              setShowSelected(false);
              setCopyView("all");
              setIsPrintMode(false);
            }}
            aria-current={activeTab === "shelves" ? "page" : undefined}
            className={modeButton(activeTab === "shelves")}
          >
            <Icon name="shelves" className={`size-[17px] ${activeTab === "shelves" ? "" : "text-emerald-600"}`} />
            Book Shelves
          </button>

          {/* PRINT BARCODE */}
          <button
            type="button"
            onClick={() => {
              setIsPrintMode(!isPrintMode);
              setIsRemoveMode(false);
              setActiveTab("books");
              setCheckedBarcodes([]);
              setShowSelected(false);
              setStatusFilter("all");
            }}
            aria-pressed={isPrintMode}
            className={modeButton(isPrintMode)}
          >
            <Icon name="qr" className={`size-[17px] ${isPrintMode ? "" : "text-emerald-600"}`} />
            Print Labels
          </button>
        </div>
      </div>

      {/* Memory box for book_shelves with "Assign" mode */}
      {activeTab === "shelves" && (
        <BookShelves
          assignMode={isAssignMode}
          onStartAssign={() => setIsAssignMode(true)}
          onCancelAssign={() => setIsAssignMode(false)}
        />
      )}

      {activeTab === "books" && (
        <>
          {/* ===== TOOLBAR (grey panel): search + search by | pills | copies + status filters ===== */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 rounded-[14px] bg-[#E5E5E5] p-2.5">
            {/* SEARCH BOX AREA: icon + input + "search by" select in one white box */}
            <div className="flex w-full min-w-0 items-center rounded-[10px] border border-stone-300 bg-white sm:w-[430px]">
              <Icon name="search" className="ml-3 size-[17px] text-stone-400" />
              <label htmlFor="search-book" className="sr-only">
                Search Books
              </label>

              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                id="search-book"
                type="search"
                placeholder="Search title, author, ISBN or Book ID..."
                className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
              />

              <select
                value={searchBy}
                onChange={(e) => setSearchBy(e.target.value)}
                aria-label="Search books by"
                className="cursor-pointer self-stretch rounded-r-[10px] border-l border-stone-300 bg-white px-3 text-[13px] font-semibold text-stone-600 focus:outline-none"
              >
                <option value="isbn">ISBN</option>
                <option value="barcode">Book ID</option>
                <option value="book_title">Title</option>
                <option value="author">Author</option>
              </select>
            </div>

            {/* REMOVE / PRINT MODE: Shows Show Selected, Deselect and Remove or Print Labels Buttons*/}
            {isSelectMode && (
              <>
              <button
              type="button"
              aria-pressed={showSelected}
              onClick={() => setShowSelected(!showSelected)}
              disabled={checkedBarcodes.length === 0 && !showSelected}
              className={`cursor-pointer rounded-full border border-emerald-600 px-3 py-1 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                showSelected ? "bg-emerald-600 text-white" : "bg-white text-emerald-600 hover:bg-emerald-100"
              }`}
              >
                {showSelected ? "SHOW ALL BOOKS" : `SHOW SELECTED (${checkedBarcodes.length})`}
              </button>

              <button
              type="button"
              onClick={() => {
                setCheckedBarcodes([]);
                setShowSelected(false);
              }}
              disabled={checkedBarcodes.length === 0}
              className="cursor-pointer rounded-full border border-stone-500 bg-white px-3 py-1 text-xs font-bold text-stone-600 transition-colors hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                DESELECT
              </button>

              {/* REMOVE Mode only */}
              {isRemoveMode && (
              <button
              type="button"
              disabled={checkedBarcodes.length === 0}
              onClick={() => setBulkDeletion(books.filter((book) => checkedBarcodes.includes(book.barcode)))}
              className="cursor-pointer rounded-full border border-red-600 bg-white px-3 py-1 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  REMOVE{checkedBarcodes.length > 0 ? `(${checkedBarcodes.length})` : ""}
                </button>
              )}

              {/* PRINT LABEL Mode only */}
              {isPrintMode && (
                <button
                type="button"
                disabled={checkedBarcodes.length === 0}
                onClick={() => setPrintLabels(
                  sortedBooks
                  .filter((book) => checkedBarcodes.includes(book.barcode))
                  .map((book) => ({
                    barcode: book.barcode,
                    title: book.book_title.split(": ")[0],
                    callNumber: [book.ddc_number, book.author_number].filter(Boolean).join(" ") || "-",
                  }))
                )}
                className="cursor-pointer rounded-full border border-[#AE5DCC] bg-white px-3 py-1 text-xs font-bold text-[#8A3FAA] transition-colors hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  PRINT LABELS{checkedBarcodes.length > 0 ? `(${checkedBarcodes.length})` : ""}
                </button>
              )}
              </>
            )

            }

            {/* FILTERS AREA (right side): copies view + status (moved out of the table header) */}
            <div className="ml-auto flex flex-wrap items-center gap-2.5">
              {/* Filter for showing all copies or 1 copy per book */}
              <label className="inline-flex items-center gap-1.5 rounded-[10px] border border-stone-300 bg-white py-1 pr-1 pl-3 text-[13px] font-semibold text-stone-600">
                <Icon name="copies" className="size-4 text-emerald-600" />
                <select
                  value={copyView}
                  onChange={(e) => {
                    setCopyView(e.target.value);
                    setCheckedBarcodes([]);
                  }}
                  aria-label="Show copies"
                  className="cursor-pointer bg-transparent py-1 pr-1 focus:outline-none"
                >
                  <option value="all">All copies</option>
                  <option value="one">One copy per book</option>
                </select>
              </label>

              {/* Filter system para ifilter and mga libro sa table base sa status nila (hidden in print mode) */}
              {!isPrintMode && (
                <label className="inline-flex items-center gap-1.5 rounded-[10px] border border-stone-300 bg-white py-1 pr-1 pl-3 text-[13px] font-semibold text-stone-600">
                  <Icon name="filter" className="size-4 text-emerald-600" />
                  <span>Status:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="cursor-pointer bg-transparent py-1 pr-1 focus:outline-none"
                  >
                    <option value="all">All</option>
                    <option value="available">Available</option>
                    <option value="borrowed">Borrowed</option>
                    <option value="reserved">Reserved</option>
                    <option value="lost">Lost</option>
                    <option value="damaged">Damaged</option>
                  </select>
                </label>
              )}
            </div>
          </div>

          {/* ===== TABLE (rounded top, emerald header, scrolls inside) ===== */}
          <div className="table-scroll mt-4 max-h-[65dvh] overflow-auto overscroll-x-contain rounded-t-[14px]">
            <table className="table-fixed w-full min-w-3xl border-separate border-spacing-0 text-left">
              <thead className="text-white">
                <tr className="[&>th:first-child]:rounded-tl-[14px] [&>th:last-child]:rounded-tr-[14px]">
                  {/* Checkbox column */}
                  {isSelectMode && (
                    <th
                      scope="col"
                      className="w-10 px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 bg-emerald-500"
                    >
                      <span className="sr-only">Select</span>
                    </th>
                  )}
                  <th
                    scope="col"
                    className="w-44 px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 bg-emerald-500"
                  >
                    Book ID
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 w-[28%] bg-emerald-500"
                  >
                    Title
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 w-[18%] bg-emerald-500"
                  >
                    Author
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 bg-emerald-500"
                  >
                    ISBN
                  </th>
                  <th
                    scope="col"
                    className="w-36 px-4 py-3 text-[13px] font-semibold sticky top-0 z-10 bg-emerald-500 text-nowrap"
                  >
                    {/* PRINT MODE: "Call No." | Other modes: "Status" */}
                    {isPrintMode ? "Call No." : "Status"}
                  </th>
                  <th
                    scope="col"
                    className="w-32 px-4 py-3 text-right text-[13px] font-semibold sticky top-0 z-10 bg-emerald-500"
                  >
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleBooks.map((book) => (
                  <tr
                    key={book.barcode}
                    className={`text-stone-600 transition-colors hover:bg-emerald-50 [&>td]:border-b [&>td]:border-stone-200 ${
                      checkedBarcodes.includes(book.barcode) ? "bg-emerald-50" : ""
                    }`}
                  >

                    {/* Checkbox row, Only show in Remove Books Mode */}
                    {isSelectMode && (
                      <td className="px-4 py-3">
                        <input
                        type="checkbox"
                        aria-label={`Select ${book.barcode}`}
                        checked={checkedBarcodes.includes(book.barcode)}
                        onChange={() => toggleChecked(book.barcode)}
                        className="size-4 cursor-pointer accent-emerald-600"
                        />
                      </td>
                    )}

                    {/* BOOK ID AREA (grey chip) */}
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-stone-100 px-2 py-1 font-mono text-[13px] font-semibold whitespace-nowrap text-stone-700">
                        {book.barcode}
                      </span>
                    </td>

                    {/* BOOK TITLE AREA: main title bold, subtitle below */}
                    <td className="px-4 py-3 text-sm whitespace-normal wrap-anywhere">
                      <span className="font-bold uppercase text-stone-700">
                        {book.book_title.split(": ")[0]}
                      </span>
                      {book.book_title.includes(": ") && (
                        <span className="mt-0.5 block text-[13px] text-stone-500">
                          {book.book_title.split(": ").slice(1).join(": ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600 whitespace-normal wrap-anywhere">
                      {book.author}
                    </td>
                    {/* One line per ISBN, "—" when the book has none */}
                    <td className="px-4 py-3 font-mono text-[13px] leading-relaxed text-stone-600 whitespace-normal wrap-anywhere">
                      {book.isbn_13 || book.isbn_10 ? (
                        <>
                          {book.isbn_10 && (
                            <span className="block">{book.isbn_10}</span>
                          )}
                          {book.isbn_13 && (
                            <span className="block">{book.isbn_13}</span>
                          )}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>

                    {/* STATUS AREA: colored pill w/ dot | PRINT MODE: call no. */}
                    <td className="px-4 py-3 text-sm">
                      {isPrintMode ? (
                        <span className="font-mono text-[13px] text-stone-700">
                          {[book.ddc_number, book.author_number].filter(Boolean).join(" ") || "-"}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize ${
                            (STATUS_PILL[book.status] ?? STATUS_PILL.other).pill
                          }`}
                        >
                          <span aria-hidden="true" className={`size-[7px] rounded-full ${(STATUS_PILL[book.status] ?? STATUS_PILL.other).dot}`} />
                          {book.status}
                        </span>
                      )}
                    </td>

                    {/* ACTION AREA: round outlined icon buttons */}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsBookInfoOpen(true);
                          setSelectedBook(book);
                        }}
                        aria-label={`View ${book.barcode}`}
                        title="View"
                        className={actionButton}
                      >
                        <Icon name="eye" className="size-[17px]" />
                      </button>

                    {!isSelectMode && (
                      <button
                        type="button"
                        onClick={() => handleEditBook(book)}
                        aria-label={`Edit ${book.barcode}`}
                        title="Edit"
                        className={actionButton}
                      >
                        <Icon name="pencil" className="size-[17px]" />
                      </button>
                    )}
                      
                    {isRemoveMode && checkedBarcodes.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(book)}
                        aria-label={`Delete ${book.barcode}`}
                        title="Delete"
                        className={`${actionButton} text-red-600 hover:border-red-500 hover:bg-red-50 hover:text-red-600`}
                      >
                        <Icon name="trash" className="size-[17px]" />
                      </button>
                    )}
                      </div>
                    </td>
                  </tr>
                ))}

                {/* Loading message while the books are fetched */}
                {loading && (
                  <tr>
                    <td
                      colSpan={isSelectMode ? 7 : 6}
                      role="status"
                      className="px-4 py-6 text-center"
                    >
                      <p className="loader text-sm text-stone-500">
                        Loading books...
                      </p>
                    </td>
                  </tr>
                )}

                {/* Search Result when no books found it Returns "No Books Found" */}
                {visibleBooks.length === 0 && !error && !loading && (
                  <tr>
                    <td
                      colSpan={isSelectMode ? 7 : 6}
                      className="px-4 py-6 text-center text-sm text-stone-500"
                    >
                     {showSelected ? "No books selected." : "No book record found in the database."}
                    </td>
                  </tr>
                )}

                {/* If backend fails show this conditional error message from "setError useState"*/}
                {error && (
                  <tr>
                    <td colSpan={isSelectMode ? 7 : 6} className="text-center">
                      <p role="alert" className="mt-6 text-sm text-red-600">
                        {error}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* ===== FOOTER: how many copies are showing ===== */}
          <p className="mt-4 text-sm text-stone-500">
            Showing <span className="font-bold text-stone-700">{visibleBooks.length}</span>{" "}
            {visibleBooks.length === 1 ? "copy" : "copies"}
          </p>

          {/* Book Info Modal */}
          {isBookInfoOpen && (
            <BookInfo
              libro={selectedBook}
              onClose={() => setIsBookInfoOpen(false)}
            />
          )}
        </>
      )}

      {/* Add Book Option Select */}
      {addOption && (
        <AddOption
          onClose={() => setAddOption(false)}
          onConfirm={(pickedOption) => {
            setAddOption(false);
            if (pickedOption === "openlibrary") {
              setIsOpenLibraryOpen(true);
            } else if (pickedOption === "manual") {
              setIsAddFormOpen(true);
            }
          }}
        />
      )}

      {/* Search form for Open Library */}
      {isOpenLibraryOpen && (
        <SearchOpenLibrary
          onClose={() => setIsOpenLibraryOpen(false)}
          onBookAdded={loadBooks}
        />
      )}

      {/* Manual Add Form */}
      {isAddFormOpen && (
        <AddBook
          onClose={() => setIsAddFormOpen(false)}
          onSaved={() => loadBooks()}
        />
      )}

      {/* Edit Book */}
      {editBook && (
        <AddBook
          isEdit
          book={editBook}
          onClose={() => setEditBook(null)}
          onSaved={() => loadBooks()}
        />
      )}

      {/* Delete Book Copy */}
      {confirmDelete && (
        <BookDeletion
          book={confirmDelete}
          onClose={() => setConfirmDelete(null)}
          onDeleted={() => loadBooks()}
        />
      )}

      {/* Bulk Deletion */}
      {bulkDeletion && (
        <BulkDeletion
        checkedBooks={bulkDeletion}
        onClose={() => setBulkDeletion(null)}
        onDeleted={() => {
          loadBooks();
          setCheckedBarcodes([]);
          setShowSelected(false);
        }}
        />
      )}

      {/* Print labels popup */}
      {printLabels && (
        <PrintLabels
        labels={printLabels}
        onClose={() => setPrintLabels(null)}
        />
      )}
    </section>
  );
}
export default BookManagement;
