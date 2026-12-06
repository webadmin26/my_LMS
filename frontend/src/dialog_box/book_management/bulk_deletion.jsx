import { useState } from "react";

const BLOCKED_STATUSES = ["borrowed", "reserved"];

// Remove several checked copies at once (opened by the REMOVE button in remove mode)
function BulkDeletion({ checkedBooks, onClose, onDeleted }) {
  const [deleteOption, setDeleteOption] = useState("");
  const [dialogBox, setDialogBox] = useState(null);
  const [books, setBooks] = useState([]);
  const [blockedCopies, setBlockedCopies] = useState([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false); // "REMOVING..." on the REMOVE button
  const [result, setResult] = useState(null); // backend reply (counts for the DONE popup)

  const count = checkedBooks.length;

  // Setter for blocking book with status "borrowed" & "reserved"
  const isBlocked = (copy) =>
    BLOCKED_STATUSES.includes(copy.status.toLowerCase());

  const handleConfirm = () => {
    // DELETION CONFIRMATION for a copy/copies of the book w/ statuses "borrowed" & "reserved"
    if (deleteOption === "copy") {
      const blocked = checkedBooks.filter(isBlocked);
      setBlockedCopies(blocked);
      setDialogBox(blocked.length > 0 ? "deletionBlocked" : "deletionConfirm");
      return;
    }

    // Loads the details of the selected books
    setChecking(true);
    setError(null);

    Promise.all(
      checkedBooks.map((book) =>
        fetch(`/books/${encodeURIComponent(book.barcode)}`).then((response) => {
          if (!response.ok) {
            throw Error("Failed to load book details");
          }
          return response.json();
        }),
      ),
    )
      // Check every copy of the chosen books before deleting
      .then((allDetails) => {
        const uniqueBooks = allDetails.filter(
          (book, index) =>
            allDetails.findIndex((other) => other.id === book.id) === index,
        );
        setBooks(uniqueBooks);

        // Collect copies that are borrowed or reserved (adds title + ISBN so the blocked list can show them)
        // Block deletion if status are "reserved" and "borrowed"
        const blocked = uniqueBooks
          .flatMap((book) =>
            book.copies.map((copy) => ({
              ...copy,
              book_title: book.book_title,
              isbn_10: book.isbn_10,
              isbn_13: book.isbn_13,
            })),
          )
          .filter(isBlocked);

        setBlockedCopies(blocked);
        setDialogBox(
          blocked.length > 0 ? "deletionBlocked" : "deletionConfirm",
        );
      })
      .catch((error) => setError(error.message))
      .finally(() => setChecking(false));
  };

  // ===== REMOVE BUTTON =====
  // Deletes the checked copies or the whole books in the db
  const handleDelete = () => {
    // Shows "REMOVING..." on the REMOVE button and clears the old error
    setDeleting(true);
    setError(null);

    // Copies = POST /books/copies/delete w/ the Book IDs, books = POST /books/delete w/ the book ids
    const isCopies = deleteOption === "copy";
    const url = isCopies ? "/books/copies/delete" : "/books/delete";
    const body = isCopies
      ? { barcodes: checkedBooks.map((book) => book.barcode) }
      : { book_ids: books.map((book) => book.id) };

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((response) =>
        response.json().then((data) => {
          // Shows the backend message (e.g. 409 borrowed) inside the popup
          if (!response.ok) {
            throw new Error(
              typeof data.detail === "string" ? data.detail : "Failed to delete",
            );
          }
          return data;
        }),
      )
      .then((data) => {
        // Saves the counts, shows the DELETION DONE popup + refreshes the book table
        setResult(data);
        setDialogBox("deletionDone");
        onDeleted();
      })
      // Shows the error inside the popup if deleting fails
      // Brings back the REMOVE button after deleting (success or error)
      .catch((error) => setError(error.message))
      .finally(() => setDeleting(false));
  };

  const optionCard =
    "flex cursor-pointer items-start gap-3 rounded-md border border-transparent px-3 py-2.5 transition-colors hover:bg-white/60 has-checked:border-emerald-200 has-checked:bg-emerald-50";

  // ===== CAN'T REMOVE YET (some copies are borrowed/reserved) =====
  if (dialogBox === "deletionBlocked") {
    return (
      // Dark overlay behind the popup
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        {/* Popup card: max 90% of the screen height, the list scrolls inside */}
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="bulk-blocked-title"
          className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
        >
          <p className="shrink-0 text-sm font-bold text-amber-600">
            ⚠ Can't remove yet
          </p>
          <h2
            id="bulk-blocked-title"
            className="mt-1 shrink-0 text-lg font-semibold text-stone-700"
          >
            {blockedCopies.length}{" "}
            {blockedCopies.length === 1 ? "copy is" : "copies are"} still in use
          </h2>

          {/* List of blocked copies (scrolls if long) */}
          <ul className="mt-3 min-h-0 space-y-1.5 overflow-y-auto">
            {blockedCopies.map((copy) => (
              <li
                key={copy.barcode}
                className="flex items-center justify-between gap-3 rounded-md bg-white/70 px-3 py-2 text-sm"
              >
                {/* Left: Book ID on top, title below */}
                <span className="min-w-0">
                  <span className="block font-mono text-sm text-stone-500">
                    {copy.barcode}
                  </span>

                  <span className="block truncate font-medium uppercase text-stone-700">
                    {copy.book_title.split(": ")[0]}
                  </span>

                  {copy.book_title.includes(": ") && (
                    <span className="block truncate text-sm text-stone-500">
                      {copy.book_title.split(": ").slice(1).join(": ")}
                    </span>
                  )}

                  <span className="block text-sm text-stone-500">
                    ISBN:{" "}
                    {[copy.isbn_10, copy.isbn_13].filter(Boolean).join(" & ") ||
                      "-"}
                  </span>
                </span>
                {/* Right: status badge */}
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold capitalize text-amber-700">
                  {copy.status}
                </span>
              </li>
            ))}
          </ul>

          {/* Rule box */}
          <p className="mt-3 shrink-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span className="font-bold">Deletion rule:</span> Borrowed or
            reserved copies can't be deleted. Wait until they are returned or
            the reservation is cancelled.
          </p>

          {/* Footer: one text button */}
          <footer className="mt-4 flex shrink-0 justify-end">
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="cursor-pointer font-bold text-stone-600 hover:underline"
            >
              CLOSE
            </button>
          </footer>
        </div>
      </div>
    );
  }

  // ===== CONFIRM THE DELETION =====
  if (dialogBox === "deletionConfirm") {
    const isCopies = deleteOption === "copy";
    const list = isCopies ? checkedBooks : books;
    const total = list.length;
    const word = isCopies
      ? total === 1
        ? "COPY"
        : "COPIES"
      : total === 1
        ? "BOOK"
        : "BOOKS";

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        {/* Popup card: max 90% of the screen height, the list scrolls inside */}
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="bulk-confirm-title"
          className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl"
        >
          {/* Red header bar */}
          <header className="shrink-0 bg-red-600 px-6 py-2 text-sm text-center font-bold tracking-wide text-white">
            {isCopies ? "REMOVE COPIES" : "REMOVE BOOKS"}
          </header>

          <div className="flex min-h-0 flex-col px-6 pt-4 pb-4">
            <h2
              id="bulk-confirm-title"
              className="shrink-0 text-lg font-bold text-red-600"
            >
              REMOVE {total} {word}?
            </h2>
            <p className="mt-1 shrink-0 text-sm text-stone-600">
              {isCopies
                ? "Are you sure you want to remove these copies?"
                : "Are you sure you want to remove these books and all their copies?"}
            </p>

            {/* List (scrolls if long) */}
            <ul className="mt-3 min-h-0 space-y-1.5 overflow-y-auto">
              {/* LIST MAPPINGS */}
              {list.map((item) => (
                <li
                  key={isCopies ? item.barcode : item.id}
                  className="rounded-md bg-white/70 px-3 py-2 text-sm"
                >
                  {/* BARCODE AREA */}
                  {isCopies && (
                    <span className="block font-mono text-sm text-stone-500">
                      {item.barcode}
                    </span>
                  )}

                  {/* BOOK TITLE AREA */}
                  <span className="block font-medium uppercase text-stone-700">
                    {item.book_title.split(": ")[0]}
                  </span>

                  {item.book_title.includes(": ") && (
                    <span className="block text-sm text-stone-500">
                      {item.book_title.split(": ").slice(1).join(": ")}
                    </span>
                  )}

                  {/* ISBN · status (copies) or ISBN · N copies (books) */}
                  <span className="block text-sm text-stone-500">
                    ISBN:{" "}
                    {[item.isbn_10, item.isbn_13].filter(Boolean).join(" & ") ||
                      "-"}

                    {/* Seperator */}
                    {" · "}  

                    {/* BOOK STATUS AREA and NO. OF COPIES the BOOK HAS*/}
                    {isCopies ? (
                      <span className="capitalize">{item.status}</span>
                    ) : (
                      `${item.copies.length} ${item.copies.length === 1 ? "copy" : "copies"}`
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-3 shrink-0 text-sm font-medium text-red-600">
              This action cannot be undone.
            </p>

            {isCopies && (
            <p className="shrink-0 text-xs text-stone-500">
              If a book loses all its copies, the book is removed too.
            </p>
            )}

            {/* ERROR AREA (backend error when deleting) */}
            {error && (
              <p role="alert" className="mt-3 shrink-0 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Footer: text buttons (CANCEL focused first, so Enter never deletes by accident) */}
            <footer className="mt-4 flex shrink-0 justify-end gap-8">
              <button
                type="button"
                onClick={onClose}
                autoFocus
                className="cursor-pointer font-bold text-stone-600 hover:underline"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="cursor-pointer font-bold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
              >
                {deleting ? "REMOVING..." : "REMOVE"}
              </button>
            </footer>
          </div>
        </div>
      </div>
    );
  }

  // ===== DELETION DONE =====
  // Shows after the copies/books were deleted (counts come from the backend reply)
  if (dialogBox === "deletionDone") {
    const isCopies = deleteOption === "copy";
    const copiesCount = isCopies ? result.deleted_barcodes.length : result.copies_removed;

    return (
      // Dark overlay behind the popup
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-done-title"
          className="w-full max-w-sm rounded-lg bg-[#E5E5E5] px-6 pt-6 pb-4 text-center shadow-xl"
        >
          {/* CHECK ICON AREA */}
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-600">
            ✓
          </div>

          {/* MESSAGE AREA */}
          <h2 id="bulk-done-title" className="mt-3 text-lg font-semibold text-stone-700">
            {isCopies ? "Copies removed" : "Books removed"}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {isCopies
              ? `${copiesCount} ${copiesCount === 1 ? "copy was" : "copies were"} removed.`
              : `${result.books_removed} ${result.books_removed === 1 ? "book" : "books"} and ${copiesCount} ${copiesCount === 1 ? "copy were" : "copies were"} removed.`}
          </p>

          {/* BOOKS LEFT W/ 0 COPIES AREA (copies only) */}
          {isCopies && result.books_removed > 0 && (
            <p className="mt-1 text-xs text-stone-500">
              {result.books_removed} {result.books_removed === 1 ? "book had" : "books had"} no copies left, so{" "}
              {result.books_removed === 1 ? "it was" : "they were"} removed too.
            </p>
          )}

          {/* OK BUTTON AREA */}
          <footer className="mt-4 flex justify-center">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="cursor-pointer font-bold text-emerald-600 hover:underline"
            >
              OK
            </button>
          </footer>
        </div>
      </div>
    );
  }

  // ===== OPTION (first popup) =====
  return (
    // Dark overlay behind the popup (covers the whole page)
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {/* Popup card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-option-title"
        className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
      >
        <h2
          id="bulk-option-title"
          className="text-lg font-semibold text-stone-700"
        >
          Deletion option
        </h2>

        {/* How many copies were checked */}
        <p className="mt-1 mb-4 text-sm text-stone-600">
          <span className="font-bold text-stone-700">{count}</span>{" "}
          {count === 1 ? "copy" : "copies"} selected
        </p>

        {/* The 2 options: radios with the SAME name = only one can be picked */}
        <fieldset className="space-y-1">
          <legend className="sr-only">What do you want to remove?</legend>

          {/* Option 1: only the checked copies */}
          <label className={optionCard}>
            <input
              type="radio"
              name="bulk-delete-choice"
              value="copy"
              checked={deleteOption === "copy"}
              onChange={(e) => setDeleteOption(e.target.value)}
              className="mt-1 size-4 cursor-pointer accent-emerald-600"
            />
            <span>
              <span className="block text-sm font-medium text-stone-800">
                Remove selected copies only
              </span>
              <span className="block text-xs text-stone-500">
                Deletes only the selected copies. Other copies will stay.
              </span>
            </span>
          </label>

          {/* Option 2: the whole books */}
          <label className={optionCard}>
            <input
              type="radio"
              name="bulk-delete-choice"
              value="book"
              checked={deleteOption === "book"}
              onChange={(e) => setDeleteOption(e.target.value)}
              className="mt-1 size-4 cursor-pointer accent-emerald-600"
            />
            <span>
              <span className="block text-sm font-medium text-stone-800">
                Remove books from library
              </span>
              <span className="block text-xs text-stone-500">
                Deletes the whole book, including all of its copies.
              </span>
            </span>
          </label>
        </fieldset>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Footer: text buttons */}
        <footer className="mt-4 flex justify-end gap-8">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-bold text-stone-600 hover:underline"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={deleteOption === "" || checking}
            onClick={handleConfirm}
            className="cursor-pointer font-bold text-emerald-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
          >
            {checking ? "CHECKING..." : "CONFIRM"}
          </button>
        </footer>
      </div>
    </div>
  );
}

export default BulkDeletion;
