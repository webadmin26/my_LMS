import { useEffect, useState } from "react";

import BookInfo from "../../modals/bookManagement/book_info";
import AddOption from "../../modals/bookManagement/addbook_option";
import BookShelves from "./book_shelves";
import SearchOpenLibrary from "../../modals/bookManagement/open_library_search";
import AddBook from "../../modals/bookManagement/add_book";
import BookDeletion from "../../dialog_box/book_management/book_deletion";
import BulkDeletion from "../../dialog_box/book_management/bulk_deletion";
import PrintLabels from "../../modals/bookManagement/print_label";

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

  return (
    <section className="mt-1 min-w-0 min-h-0 p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Clicking the title goes back to the books table */}
        <h2 className="inline-block bg-emerald-500 text-white font-bold text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("books")}
            className="cursor-pointer px-3 py-1"
          >
            📙BOOK MANAGEMENT
          </button>
        </h2>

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
            className={`cursor-pointer px-3 py-1 font-semibold text-sm hover:text-emerald-600 transition-colors duration-150 ${
              activeTab === "books" && !isSelectMode
                ? "text-emerald-600 underline underline-offset-4"
                : "text-stone-600"
            }`}
          >
            BOOKS
          </button>

          {/* ADD BOOK */}
          <button
            type="button"
            onClick={() => setAddOption(true)}
            className="cursor-pointer px-3 py-1 font-semibold text-stone-600 text-sm hover:text-emerald-600 transition-colors duration-150"
          >
            ADD BOOK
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
            className={`cursor-pointer px-3 py-1 font-semibold text-sm hover:text-emerald-600 transition-colors duration-150 ${
              isRemoveMode
                ? "text-emerald-600 underline underline-offset-4"
                : "text-stone-600"
            }`}
          >
            REMOVE BOOK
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
            className={`cursor-pointer px-3 py-1 font-semibold text-sm hover:text-emerald-600 transition-colors duration-150 ${
              activeTab === "shelves"
                ? "text-emerald-600 underline underline-offset-4"
                : "text-stone-600"
            }`}
          >
            BOOK SHELVES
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
            className={`cursor-pointer px-3 py-1 font-semibold text-sm hover:text-emerald-600 transition-colors duration-150 ${
              isPrintMode ? "text-emerald-600 underline underline-offset-4" : "text-stone-600"
            }`}
          >
            PRINT LABELS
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
          <div className="flex flex-wrap items-center gap-2 mt-6">
            <label htmlFor="search-book" className="sr-only">
              Search Books
            </label>

            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              id="search-book"
              type="search"
              placeholder="Search Book"
              className="w-full border-b border-black px-2 py-1 sm:w-75"
            />

            <select
              value={searchBy}
              onChange={(e) => setSearchBy(e.target.value)}
              aria-label="Search books by"
              className="bg-stone-300 px-2 py-0.5 text-sm"
            >
              <option value="isbn">ISBN</option>
              <option value="barcode">Book ID</option>
              <option value="book_title">Title</option>
              <option value="author">Author</option>
            </select>

            {/* REMOVE / PRINT MODE: Shows Show Selected, Deselect and Remove or Print Labels Buttons*/}
            {isSelectMode && (
              <>
              <button
              type="button"
              aria-pressed={showSelected}
              onClick={() => setShowSelected(!showSelected)}
              disabled={checkedBarcodes.length === 0 && !showSelected}
              className={`cursor-pointer rounded-full border border-emerald-600 px-3 py-0.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                showSelected ? "bg-emerald-600 text-white" : "text-emerald-600 hover:bg-emerald-100"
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
              className="cursor-pointer rounded-full border border-stone-500 px-3 py-0.5 text-xs font-bold text-stone-600 transition-colors hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                DESELECT
              </button>

              {/* REMOVE Mode only */}
              {isRemoveMode && (
              <button
              type="button"
              disabled={checkedBarcodes.length === 0}
              onClick={() => setBulkDeletion(books.filter((book) => checkedBarcodes.includes(book.barcode)))}
              className="cursor-pointer rounded-full border border-red-600 px-3 py-0.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                className="cursor-pointer rounded-full border border-[#AE5DCC] px-3 py-0.5 text-xs font-bold text-[#8A3FAA] transition-colors hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  PRINT LABELS{checkedBarcodes.length > 0 ? `(${checkedBarcodes.length})` : ""}
                </button>
              )}
              </>
            )

            }

          </div>

          <div className="mt-6 max-h-[70dvh] overflow-auto overscroll-x-contain">
            <table className="table-fixed w-full min-w-3xl text-left">
              <thead className="bg-emerald-500 text-white">
                <tr>
                  {/* Checkbox column */}
                  {isSelectMode && (
                    <th
                      scope="col"
                      className="w-10 px-3 py-1 font-normal sticky top-0 z-10 bg-emerald-500"
                    >
                      <span className="sr-only">Select</span>
                    </th>
                  )}
                  <th
                    scope="col"
                    className="px-4 py-1 font-normal sticky top-0 z-10 bg-emerald-500"
                  >
                    Book ID
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-1 font-normal sticky top-0 z-10 w-[25%] bg-emerald-500"
                  >
                    Title

                    {/* Filter for showing all copies or 1 copy per book */}
                      <select
                        value={copyView}
                        onChange={(e) => {
                          setCopyView(e.target.value);
                          setCheckedBarcodes([]);
                        }}
                        aria-label="Show copies"
                        className="ml-2 bg-white text-stone-600 text-xs"
                      >
                        <option value="all">ALL copies</option>
                        <option value="one">ONE copy per book</option>
                      </select>
                    
                  </th>
                  <th
                    scope="col"
                    className="px-2 py-1 font-normal sticky top-0 z-10 w-[20%] bg-emerald-500"
                  >
                    Author
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-1 font-normal sticky top-0 z-10 bg-emerald-500"
                  >
                    ISBN
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-1 font-normal sticky top-0 z-10 bg-emerald-500 text-nowrap"
                  >
                    {/* PRINT MODE: "Call No." | Other modes: "Status" */}
                    {isPrintMode ?(
                      "Call No."
                    ) : (
                      <>
                    Status
                    {/* Filter system para ifilter and mga libro sa table base sa status nila  */}
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                      className="ml-2 bg-white text-stone-600 text-xs"
                    >
                      <option value="all">All</option>
                      <option value="available">Available</option>
                      <option value="borrowed">Borrowed</option>
                      <option value="reserved">Reserved</option>
                      <option value="lost">Lost</option>
                      <option value="damaged">Damaged</option>
                    </select>
                    </>
                    )}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-1 font-normal sticky top-0 z-10 bg-emerald-500"
                  >
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleBooks.map((book) => (
                  <tr
                    key={book.barcode}
                    className={`border-b border-stone-300 font-semibold text-stone-600 transition-colors hover:bg-emerald-100 ${
                      checkedBarcodes.includes(book.barcode) ? "bg-emerald-50" : ""
                    }`}
                  >

                    {/* Checkbox row, Only show in Remove Books Mode */}
                    {isSelectMode && (
                      <td className="px-3 py-1.5">
                        <input
                        type="checkbox"
                        aria-label={`Select ${book.barcode}`}
                        checked={checkedBarcodes.includes(book.barcode)}
                        onChange={() => toggleChecked(book.barcode)}
                        className="size-4 cursor-pointer accent-emerald-600"
                        />
                      </td>
                    )}

                    <td className="px-4 py-1.5 text-sm">{book.barcode}</td>
                    <td className="px-4 py-1.5 text-sm whitespace-normal wrap-anywhere">
                      <span className="font-semibold text-stone-600">
                        {book.book_title.split(": ")[0]}
                      </span>
                      {book.book_title.includes(": ") && (
                        <span className="block font-medium text-stone-600">
                          {book.book_title.split(": ").slice(1).join(": ")}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-sm text-stone-600 whitespace-normal wrap-anywhere">
                      {book.author}
                    </td>
                    {/* One line per ISBN, "—" when the book has none */}
                    <td className="px-4 py-1.5 text-sm text-stone-600 whitespace-normal wrap-anywhere">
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
                    <td className="px-4 py-1.5 text-sm text-stone-600 capitalize">
                      {isPrintMode
                      ? [book.ddc_number, book.author_number].filter(Boolean).join(" ") || "-"
                      : book.status}
                    </td>
                    <td className="px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsBookInfoOpen(true);
                          setSelectedBook(book);
                        }}
                        className="cursor-pointer px-1 py-0.5 text-sm font-semibold text-stone-600 hover:underline"
                      >
                        View
                      </button>

                    {!isSelectMode && (
                      <button
                        type="button"
                        onClick={() => handleEditBook(book)}
                        className="cursor-pointer px-1 py-0.5 text-sm font-semibold text-stone-600 hover:underline"
                      >
                        Edit
                      </button>
                    )}
                      
                    {isRemoveMode && checkedBarcodes.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(book)}
                        className="cursor-pointer px-1 py-0.5 text-sm font-semibold text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    )}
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
                    <td colSpan={isSelectMode? 7 : 6} className="text-center">
                      <p role="alert" className="mt-6 text-sm text-red-600">
                        {error}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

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
