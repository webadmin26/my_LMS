import { useState } from "react";

// Statuses that block a delete (someone has the copy or is waiting for it)
const BLOCKED_STATUSES = ["borrowed", "reserved"];
const isBlockedStatus = (status) => BLOCKED_STATUSES.includes(status.toLowerCase());

// Remove several checked copies at once.
// copies = the checked table rows (barcode, book_title, isbn_10, isbn_13, status)
function BulkDeletion({ copies, onClose, onDeleted }) {
    const [deleteOption, setDeleteOption] = useState("");    // "" | "copy" | "book"
    const [dialogBox, setDialogBox] = useState("option");     // option | blocked | confirm | done
    const [books, setBooks] = useState([]);                   // whole-book option: the books of the checked copies
    const [blockedCopies, setBlockedCopies] = useState([]);   // copies that stop the delete
    const [checking, setChecking] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState(null);

    const count = copies.length;
    const mainTitle = (title) => title.split(": ")[0];
    const subtitle = (title) => (title.includes(": ") ? title.split(": ").slice(1).join(": ") : null);
    const isbnText = (item) => [item.isbn_10, item.isbn_13].filter(Boolean).join(" & ") || "-";

    // Shared look of the 2 option cards (same as the single delete popup)
    const optionCard =
        "flex cursor-pointer items-start gap-3 rounded-md border border-transparent px-3 py-2.5 transition-colors hover:bg-white/60 has-checked:border-emerald-200 has-checked:bg-emerald-50";

    // CONFIRM in the option popup: check what would be deleted, then blocked → "blocked", free → "confirm"
    const handleConfirm = () => {
        setError(null);

        // Copies only: the table rows already have each copy's status
        if (deleteOption === "copy") {
            const blocked = copies.filter((copy) => isBlockedStatus(copy.status));
            setBlockedCopies(blocked);
            setDialogBox(blocked.length > 0 ? "blocked" : "confirm");
            return;
        }

        // Whole books: load every checked copy's book (all its copies + id), one request per checked copy
        setChecking(true);
        Promise.all(
            copies.map((copy) =>
                fetch(`/books/${encodeURIComponent(copy.barcode)}`).then((response) => {
                    if (!response.ok) {
                        throw new Error("Failed to load book details");
                    }
                    return response.json();
                }),
            ),
        )
            .then((results) => {
                // 2 checked copies of the same book → keep that book once
                const uniqueBooks = results.filter(
                    (book, index) => results.findIndex((other) => other.id === book.id) === index,
                );
                setBooks(uniqueBooks);

                // Every copy of every book must be free
                const blocked = uniqueBooks.flatMap((book) =>
                    book.copies
                        .filter((copy) => isBlockedStatus(copy.status))
                        .map((copy) => ({ ...copy, book_title: book.book_title, isbn_10: book.isbn_10, isbn_13: book.isbn_13 })),
                );
                setBlockedCopies(blocked);
                setDialogBox(blocked.length > 0 ? "blocked" : "confirm");
            })
            .catch((error) => setError(error.message))
            .finally(() => setChecking(false));
    };

    // REMOVE in the confirm popup: one request, all or nothing
    const handleRemove = () => {
        setDeleting(true);
        setError(null);

        const request =
            deleteOption === "copy"
                ? { url: "/books/copies/delete", body: { barcodes: copies.map((copy) => copy.barcode) } }
                : { url: "/books/delete", body: { book_ids: books.map((book) => book.id) } };

        fetch(request.url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request.body),
        })
            .then(async (response) => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(typeof data.detail === "string" ? data.detail : "Failed to remove. Please try again.");
                }
                return data;
            })
            .then(() => {
                setDialogBox("done");
                onDeleted(); // reload the table + clear the checks
            })
            .catch((error) => setError(error.message))
            .finally(() => setDeleting(false));
    };

    // Total copies that the whole-book option removes
    const totalBookCopies = books.reduce((sum, book) => sum + book.total_copies, 0);

    // List of copies (Book ID · title · subtitle · ISBN · status)
    const copyList = (list) => (
        <ul className="mt-3 max-h-56 divide-y divide-stone-300 overflow-y-auto rounded-md bg-white/60 px-3 text-sm">
            {list.map((copy) => (
                <li key={copy.barcode} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                        <span className="block font-medium text-stone-700">{copy.barcode}</span>
                        <span className="block text-xs uppercase text-stone-600 wrap-anywhere">{mainTitle(copy.book_title)}</span>
                        {subtitle(copy.book_title) && (
                            <span className="block text-xs text-stone-500 wrap-anywhere">{subtitle(copy.book_title)}</span>
                        )}
                        <span className="block text-xs text-stone-500">ISBN: {isbnText(copy)}</span>
                    </span>
                    <span className="shrink-0 text-xs capitalize text-stone-500">{copy.status}</span>
                </li>
            ))}
        </ul>
    );

    // List of books (title · subtitle · ISBN · number of copies)
    const bookList = (list) => (
        <ul className="mt-3 max-h-56 divide-y divide-stone-300 overflow-y-auto rounded-md bg-white/60 px-3 text-sm">
            {list.map((book) => (
                <li key={book.id} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="min-w-0">
                        <span className="block font-medium uppercase text-stone-700 wrap-anywhere">{mainTitle(book.book_title)}</span>
                        {subtitle(book.book_title) && (
                            <span className="block text-xs text-stone-500 wrap-anywhere">{subtitle(book.book_title)}</span>
                        )}
                        <span className="block text-xs text-stone-500">ISBN: {isbnText(book)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-stone-500">
                        {book.total_copies} {book.total_copies === 1 ? "copy" : "copies"}
                    </span>
                </li>
            ))}
        </ul>
    );

    // ===== DONE =====
    if (dialogBox === "done") {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div role="dialog" aria-modal="true" aria-labelledby="bulk-done-title" className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 text-center shadow-xl">
                    <div aria-hidden="true" className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-600">
                        ✓
                    </div>
                    <h2 id="bulk-done-title" className="mt-3 text-lg font-semibold text-emerald-600">
                        {deleteOption === "copy" ? "Copies removed" : "Books removed"}
                    </h2>
                    <p className="mt-2 text-sm text-stone-600">
                        {deleteOption === "copy"
                            ? `${count} ${count === 1 ? "copy was" : "copies were"} removed from the library.`
                            : `${books.length} ${books.length === 1 ? "book" : "books"} and ${totalBookCopies} ${totalBookCopies === 1 ? "copy were" : "copies were"} removed from the library.`}
                    </p>
                    <footer className="mt-4 flex justify-center">
                        <button type="button" onClick={onClose} autoFocus className="cursor-pointer text-sm font-bold text-emerald-600 hover:underline">
                            OK
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    // ===== BLOCKED =====
    if (dialogBox === "blocked") {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div role="dialog" aria-modal="true" aria-labelledby="bulk-blocked-title" className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl">
                    <h2 id="bulk-blocked-title" className="flex items-center gap-2 text-lg font-semibold text-amber-600">
                        <span aria-hidden="true">⚠</span> Can't remove yet
                    </h2>
                    <p className="mt-2 text-sm text-stone-600">
                        {deleteOption === "copy"
                            ? `${blockedCopies.length} of the ${count} selected ${count === 1 ? "copy is" : "copies are"} borrowed or reserved. Uncheck ${blockedCopies.length === 1 ? "it" : "them"} first, or wait until ${blockedCopies.length === 1 ? "it is" : "they are"} returned.`
                            : `These copies of the selected books are borrowed or reserved. Every copy must be free before a book can be removed.`}
                    </p>

                    {copyList(blockedCopies)}

                    <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <span className="font-bold">Deletion rule:</span> copies that are borrowed or reserved can't be deleted.
                    </p>

                    <footer className="mt-4 flex justify-end">
                        <button type="button" onClick={onClose} autoFocus className="cursor-pointer text-sm font-bold text-stone-600 hover:underline">
                            CLOSE
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    // ===== CONFIRM =====
    if (dialogBox === "confirm") {
        const isCopy = deleteOption === "copy";
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div role="dialog" aria-modal="true" aria-labelledby="bulk-confirm-title" className="w-full max-w-md overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl">
                    {/* Red header bar (same as the single delete) */}
                    <div className="bg-red-600 py-1.5 text-center text-[15px] font-bold text-white">
                        {isCopy ? "REMOVE COPIES" : "REMOVE BOOKS"}
                    </div>

                    <div className="px-6 pt-4 text-sm text-stone-700">
                        <h2 id="bulk-confirm-title" className="text-center font-bold text-red-600">
                            {isCopy
                                ? `REMOVE ${count} ${count === 1 ? "COPY" : "COPIES"}?`
                                : `REMOVE ${books.length} ${books.length === 1 ? "BOOK" : "BOOKS"}?`}
                        </h2>
                        <p className="mt-1 text-center">
                            {isCopy
                                ? `Are you sure you want to remove the selected ${count === 1 ? "copy" : "copies"} from the library?`
                                : `Are you sure you want to remove ${books.length === 1 ? "this book" : "these books"} and all ${totalBookCopies} of their copies from the library?`}
                        </p>

                        {isCopy ? copyList(copies) : bookList(books)}

                        <p className="mt-3">This action cannot be undone.</p>
                        {isCopy && (
                            <p className="mt-1 text-xs text-stone-500">
                                If a book loses all its copies, the book is removed too.
                            </p>
                        )}

                        {/* Error from the backend */}
                        {error && (
                            <p role="alert" className="mt-2 text-center text-red-600">{error}</p>
                        )}
                    </div>

                    <footer className="flex justify-end gap-8 px-6 py-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={deleting}
                            autoFocus
                            className="cursor-pointer font-medium text-stone-700 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            CANCEL
                        </button>
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={deleting}
                            className="cursor-pointer font-bold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
                        >
                            {deleting ? "REMOVING..." : "REMOVE"}
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    // ===== OPTION (first popup) =====
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-option-title"
                className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
            >
                <h2 id="bulk-option-title" className="text-lg font-semibold text-stone-700">
                    Deletion option
                </h2>
                <p className="mt-1 mb-4 text-sm text-stone-600">
                    <span className="font-bold text-stone-700">{count}</span> {count === 1 ? "copy" : "copies"} selected
                </p>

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
                            <span className="block text-sm font-medium text-stone-800">Remove selected copies only</span>
                            <span className="block text-xs text-stone-500">
                                Removes only the {count} checked Book {count === 1 ? "ID" : "IDs"}. The other copies stay.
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
                            <span className="block text-sm font-medium text-stone-800">Remove books from library</span>
                            <span className="block text-xs text-stone-500">
                                Removes the books of the selected copies and all their copies.
                            </span>
                        </span>
                    </label>
                </fieldset>

                {error && (
                    <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>
                )}

                <footer className="mt-4 flex justify-end gap-8">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer text-sm font-bold text-stone-600 hover:underline"
                    >
                        CANCEL
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={!deleteOption || checking}
                        className="cursor-pointer text-sm font-bold text-emerald-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
                    >
                        {checking ? "CHECKING..." : "CONFIRM"}
                    </button>
                </footer>
            </div>
        </div>
    );
}

export default BulkDeletion;
