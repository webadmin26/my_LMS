import { useState } from "react";

import AddBook from "./add_book";
import ZoomableImage from "../../components/zoomable_image";

function SearchOpenLibrary({ onClose, onBookAdded }) {
  const [searchBy, setSearchBy] = useState("isbn");
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [page, setPage] = useState(1)
  const [moreBooks, setMoreBooks] = useState(false)
  const [loadingBooks, setLoadingBooks] = useState(false)
  const [searchedBooks, setSearchedBooks] = useState("");
  const [textSearched, setTextSearched] = useState("");
  const [addBook, setAddBook] = useState(null);


  const handleSearch = (evnt) => {
    evnt.preventDefault();
    if (!searchText.trim()) return;

    setSearching(true);
    setError(null);
    fetch(
      `/openlibrarysearch/search_books?search_by=${searchBy}&search_text=${encodeURIComponent(searchText.trim())}`,
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Search failed");
        }
        return response.json();
      })
      .then((data) => {
        setResults(data);
        setPage(1)
        setMoreBooks(data.length === 50)
        setHasSearched(true);
        setSearchedBooks(searchBy);
        setTextSearched(searchText.trim());
      })
      .catch(() => setError("Could not search Open Library. Please try again."))
      .finally(() => setSearching(false));
  };


{/* This function is to handle the loading for more books on search result */}
const handleLoadMore = () => {
  const nextPage = page + 1;

  setLoadingBooks(true);
  setError(null);
  fetch(
      `/openlibrarysearch/search_books?search_by=${searchedBooks}&search_text=${encodeURIComponent(textSearched.trim())}&page=${nextPage}`,
    )
    .then((response) => {
      if (!response.ok) {
        throw new Error("Load more failed!");
      }
      return response.json();
    })
    .then((data) => {
      setResults((previousBooks) => [...previousBooks, ...data]);
      setPage(nextPage);
      setMoreBooks(data.length === 50);
    })
    .catch(() => setError("Could not load more books. Please try again."))
    .finally(() => setLoadingBooks(false));
}

  return (
    /* Modal Background */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {/* Main form */}
      <div className="flex h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-[#E5E5E5]">
        {/* ===== HEADER AREA ===== */}
        <div className="shrink-0 bg-[#AE5DCC] py-2 text-center text-[15px] font-bold tracking-wide text-white">
          SEARCH BOOKS ONLINE
        </div>

        {/* ===== SEARCH BAR AREA: [search by | search text | Search] in one bar ===== */}
        <form
          onSubmit={handleSearch}
          className="shrink-0 px-6 pt-5 pb-4"
        >
          <div className="flex flex-wrap items-stretch overflow-hidden rounded-lg border border-stone-300 bg-white shadow-sm focus-within:border-[#AE5DCC] focus-within:ring-2 focus-within:ring-[#AE5DCC]/20 sm:flex-nowrap">
            {/* SEARCH BY AREA */}
            <label htmlFor="ol-search-by" className="sr-only">
              Search by
            </label>
            <select
              value={searchBy}
              onChange={(evnt) => setSearchBy(evnt.target.value)}
              id="ol-search-by"
              className="w-full cursor-pointer border-b border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold tracking-wide text-stone-600 focus:outline-none sm:w-auto sm:border-r sm:border-b-0"
            >
              <option value="isbn">ISBN</option>
              <option value="title">TITLE</option>
              <option value="author">AUTHOR</option>
            </select>

            {/* SEARCH TEXT AREA */}
            <label htmlFor="search-text" className="sr-only">
              Search books
            </label>
            <input
              type="search"
              value={searchText}
              onChange={(evnt) => setSearchText(evnt.target.value)}
              id="search-text"
              placeholder="Type or scan ISBN"
              className="min-w-0 flex-1 bg-transparent px-4 py-1.5 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
            />

            {/* SEARCH BUTTON AREA */}
            <button
              type="submit"
              disabled={searching}
              className="cursor-pointer bg-[#AE5DCC] px-4 py-1.5 font-bold text-white transition-colors hover:bg-[#9A4DB8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {searching ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {/* ===== SEARCH RESULTS AREA (scrolls inside) ===== */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-stone-200 px-6 py-4">
          <h3 className="text-xs font-bold tracking-wide text-stone-500">
            SEARCH RESULTS
          </h3>

          {/* SEARCHING */}
          {searching && (
            <div role="status" className="py-12 text-center">
              <p className="loader text-sm text-stone-500">
                Searching Open Library...
              </p>
            </div>
          )}

          {/* ERROR SEARCHING */}
          {error && !searching && (
            <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-600">
              {error}
            </p>
          )}

          {/* NO SEARCH MATCH */}
          {hasSearched && !searching && !error && results.length === 0 && (
            <p className="py-12 text-center text-sm text-stone-500">
              No Books found on Open Library. Try another search or use
              Manual Add.
            </p>
          )}

          {/* SEARCHED RESULT: one card per book (1 / 2 / 3 per row depending on the screen) */}
          <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {!searching &&
              results.map((book, index) => (
                <li
                  key={index}
                  className="flex gap-4 rounded-lg border border-stone-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                >
                  {/* COVER AREA */}
                  <div className="shrink-0">
                    {book.cover_url ? (
                      <ZoomableImage
                        src={book.cover_url}
                        alt={`Cover of ${book.book_title}`}
                        loading="lazy"
                        className="h-28 w-20 rounded object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-28 w-20 items-center justify-center rounded bg-stone-100 text-[10px] text-stone-400">
                        No cover
                      </div>
                    )}
                  </div>

                  {/* BOOK INFO AREA */}
                  <div className="flex min-w-0 flex-1 flex-col">
                    {/* BOOK TITLE AREA */}
                    <p className="line-clamp-2 text-sm font-bold uppercase text-stone-800 wrap-anywhere">
                      {book.book_title}
                    </p>
                    {book.sub_title && (
                      <p className="line-clamp-1 text-xs text-stone-500 wrap-anywhere">
                        {book.sub_title}
                      </p>
                    )}

                    {/* AUTHOR AREA */}
                    <p className="mt-1 truncate text-xs text-stone-600">
                      by <span className="font-semibold">{book.author ?? "—"}</span>
                    </p>

                    {/* PUBLISHER · YEAR · PAGES AREA */}
                    <p className="mt-1 truncate text-xs text-stone-500">
                      {book.publisher ?? "—"} · {book.publication_year ?? "—"} · {book.pages ?? "—"} pages
                    </p>

                    {/* ISBN AREA */}
                    <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[11px] text-stone-600">
                      <span className="rounded bg-stone-100 px-1.5 py-0.5">{book.isbn_10 ?? "—"}</span>
                      <span className="rounded bg-stone-100 px-1.5 py-0.5">{book.isbn_13 ?? "—"}</span>
                    </div>

                    {/* ADD BOOK BUTTON AREA (bottom right of the card) */}
                    <div className="mt-auto flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => setAddBook(book)}
                        className="cursor-pointer rounded-full bg-[#3FB584] px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-[#2E9B6E]"
                      >
                        + Add Book
                      </button>
                    </div>
                  </div>
                </li>
              ))}
          </ul>

          {/* LOAD MORE BUTTON */}
          {moreBooks && !searching && (
            <div className="py-5 text-center">
              <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingBooks}
              className="cursor-pointer rounded-full border border-stone-300 bg-white px-6 py-1.5 text-xs font-bold text-stone-600 shadow-sm transition-colors hover:border-[#3FB584] hover:text-[#2E9B6E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingBooks ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </div>

        {/* CLOSE Button */}
        <footer className="shrink-0 border-t border-stone-200 bg-white/60 px-4 py-1.5 text-center">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-bold text-stone-600 hover:underline"
          >
            CLOSE
          </button>
        </footer>
      </div>

      {/* Add Book form (the BOOK SAVED popup now lives inside AddBook) */}
      {addBook && (
        <AddBook
        book={addBook}
        onClose={() => setAddBook(null)}
        onSaved={() => onBookAdded()} // reload the book table (loadBooks in book_management)
        />
      )}

    </div>
  );
}
export default SearchOpenLibrary;
