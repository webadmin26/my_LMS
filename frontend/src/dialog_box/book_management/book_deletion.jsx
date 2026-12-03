import { useState } from "react";

const BLOCKED_STATUSES = ["borrowed", "reserved"];
function BookDeletion({book, onClose, onDeleted}) {
    const [deleteOption, setDeleteOption] = useState("");
    const [dialogBox, setDialogBox] = useState("option");
    const [bookDetails, setBookDetails] = useState(null);
    const [checking, setChecking] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState(null);

    // Shared look of the 2 option cards: green tint + border when picked (has-checked = the radio inside is checked)
    const optionCard =
        "flex cursor-pointer items-start gap-3 rounded-md border border-transparent px-3 py-2.5 transition-colors hover:bg-white/60 has-checked:border-emerald-200 has-checked:bg-emerald-50";

    const handleConfirm = () => {
        setChecking(true);
        setError(null);

        fetch(`/books/${encodeURIComponent(book.barcode)}`)
        .then((response) => {
            if (!response.ok) {
                throw new Error("Failed to load book details")
            }
            return response.json();
        })
        .then((data) => {
            setBookDetails(data);

            const copiesToCheck =
            deleteOption === "copy"
            ? data.copies.filter((copy) => copy.barcode === book.barcode)
            : data.copies

            const isBlocked = copiesToCheck.some((copy) =>
            BLOCKED_STATUSES.includes(copy.status.toLowerCase())
            );
            setDialogBox(isBlocked ? "dialogBox_4" : "dialogBox_3");
        })
        .catch((error) => setError(error.message))
        .finally(() => setChecking(false));
    }

    // Copy option on a book that has only 1 copy → delete the whole book instead (no book left with 0 copies)
    const isLastCopy = deleteOption === "copy" && bookDetails?.total_copies === 1;
    const deletesWholeBook = deleteOption === "book" || isLastCopy;

    // DELETE button in popup 3: one copy → DELETE /books/copies/{barcode}, whole book → DELETE /books/{id}
    const handleDelete = () => {
        setDeleting(true);
        setError(null);

        const url = deletesWholeBook
            ? `/books/${bookDetails.id}`
            : `/books/copies/${encodeURIComponent(book.barcode)}`;

        fetch(url, { method: "DELETE" })
            .then(async (response) => {
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    // 404 not found, 409 borrowed/reserved: show the backend's message
                    throw new Error(typeof data.detail === "string" ? data.detail : "Failed to delete. Please try again.");
                }
                return data;
            })
            .then(() => {
                setDialogBox("dialogBox_2"); // show the success popup
                onDeleted();                 // tell the table to reload
            })
            .catch((error) => setError(error.message))
            .finally(() => setDeleting(false));
    };

    // Main title only (the part before ": ")
    const mainTitle = (title) => title.split(": ")[0];

    // ===== POPUP 2: DELETED =====
    if (dialogBox === "dialogBox_2") {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="deleted-title"
                    className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 text-center shadow-xl"
                >
                    {/* Green check */}
                    <div
                        aria-hidden="true"
                        className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-600"
                    >
                        ✓
                    </div>

                    <h2 id="deleted-title" className="mt-3 text-lg font-semibold text-emerald-600">
                        {deletesWholeBook ? "Book removed" : "Copy deleted"}
                    </h2>

                    <p className="mt-2 text-sm text-stone-600">
                        {deletesWholeBook ? (
                            <>
                                <span className="font-bold uppercase text-stone-700">{mainTitle(bookDetails.book_title)}</span>
                                {" "}and its {bookDetails.total_copies} {bookDetails.total_copies === 1 ? "copy were" : "copies were"} removed from the library.
                            </>
                        ) : (
                            <>
                                Book ID <span className="font-bold">{book.barcode}</span> was removed.{" "}
                                <span className="font-bold uppercase text-stone-700">{mainTitle(bookDetails.book_title)}</span>
                                {" "}now has {bookDetails.total_copies - 1} {bookDetails.total_copies - 1 === 1 ? "copy" : "copies"}.
                            </>
                        )}
                    </p>

                    <footer className="mt-4 flex justify-center">
                        <button
                            type="button"
                            onClick={onClose}
                            autoFocus
                            className="cursor-pointer text-sm font-bold text-emerald-600 hover:underline"
                        >
                            OK
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    // ===== POPUP 4: CAN'T DELETE YET =====
    if (dialogBox === "dialogBox_4") {
        // Count the copies per status (free = available, lost, damaged)
        const countStatus = (status) =>
            bookDetails.copies.filter((copy) => copy.status.toLowerCase() === status).length;
        const borrowedCount = countStatus("borrowed");
        const reservedCount = countStatus("reserved");
        const freeCount = bookDetails.copies.length - borrowedCount - reservedCount;

        // This copy's status, from the freshly loaded data
        const thisCopy = bookDetails.copies.find((copy) => copy.barcode === book.barcode);

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="cant-delete-title"
                    className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
                >
                    {/* Title: amber = blocked (not an error, just "not yet") */}
                    <h2 id="cant-delete-title" className="flex items-center gap-2 text-lg font-semibold text-amber-600">
                        <span aria-hidden="true">⚠</span> Can't delete yet
                    </h2>

                    {/* Book title */}
                    <p className="mt-1 text-sm font-bold uppercase text-stone-700 wrap-anywhere">
                        {mainTitle(bookDetails.book_title)}
                    </p>

                    {/* Why it is blocked */}
                    <p className="mt-3 text-sm text-stone-600">
                        {deleteOption === "copy"
                            ? `Book ID ${book.barcode} is ${thisCopy?.status ?? book.status}. Wait until it is returned or the reservation ends.`
                            : "Every copy must be free before the book can be removed. Wait until borrowed copies are returned and reservations end."}
                    </p>

                    {/* Copy counts: 3 small boxes side by side */}
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-md bg-white/70 px-2 py-2">
                            <p className="text-lg font-bold text-red-600">{borrowedCount}</p>
                            <p className="text-xs text-stone-500">Borrowed</p>
                        </div>
                        <div className="rounded-md bg-white/70 px-2 py-2">
                            <p className="text-lg font-bold text-amber-600">{reservedCount}</p>
                            <p className="text-xs text-stone-500">Reserved</p>
                        </div>
                        <div className="rounded-md bg-white/70 px-2 py-2">
                            <p className="text-lg font-bold text-emerald-600">{freeCount}</p>
                            <p className="text-xs text-stone-500">Free</p>
                        </div>
                    </div>

                    {/* Deletion rule */}
                    <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <span className="font-bold">Deletion rule:</span> copies that are borrowed or reserved can't be deleted. Available, lost and damaged copies can.
                    </p>

                    <footer className="mt-4 flex justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            autoFocus
                            className="cursor-pointer text-sm font-bold text-stone-600 hover:underline"
                        >
                            CLOSE
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    // ===== POPUP 3: CONFIRM DELETE =====
    if (dialogBox === "dialogBox_3") {
        // Whole book → show the ISBN; one copy → show its Book ID
        const isbnText = [bookDetails.isbn_10, bookDetails.isbn_13].filter(Boolean).join(" & ") || "-";
        const total = bookDetails.total_copies;

        // One copy → same style as the bulk "REMOVE COPIES" confirmation
        if (!deletesWholeBook) {
            const subtitle = bookDetails.book_title.includes(": ")
                ? bookDetails.book_title.split(": ").slice(1).join(": ")
                : null;

            return (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title" className="w-full max-w-md overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl">
                        {/* Red header bar */}
                        <div className="bg-red-600 py-1.5 text-center text-[15px] font-bold text-white">
                            REMOVE COPY
                        </div>

                        <div className="px-6 pt-4 text-sm text-stone-700">
                            <h2 id="confirm-delete-title" className="text-center font-bold text-red-600">
                                REMOVE 1 COPY?
                            </h2>
                            <p className="mt-1 text-center">
                                Are you sure you want to remove this copy from the library?
                            </p>

                            {/* The copy (Book ID · title · subtitle · ISBN · status) */}
                            <ul className="mt-3 rounded-md bg-white/60 px-3 text-sm">
                                <li className="flex items-baseline justify-between gap-3 py-1.5">
                                    <span className="min-w-0">
                                        <span className="block font-medium text-stone-700">{book.barcode}</span>
                                        <span className="block text-xs uppercase text-stone-600 wrap-anywhere">{mainTitle(bookDetails.book_title)}</span>
                                        {subtitle && (
                                            <span className="block text-xs text-stone-500 wrap-anywhere">{subtitle}</span>
                                        )}
                                        <span className="block text-xs text-stone-500">ISBN: {isbnText}</span>
                                    </span>
                                    <span className="shrink-0 text-xs capitalize text-stone-500">{book.status}</span>
                                </li>
                            </ul>

                            <p className="mt-3">This action cannot be undone.</p>
                            <p className="mt-1 text-xs text-stone-500">
                                {total - 1} {total - 1 === 1 ? "copy" : "copies"} of this book will remain.
                            </p>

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
                                onClick={handleDelete}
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

        // Whole book (or the last copy) → same style as the bulk "REMOVE BOOKS" confirmation
        const bookSubtitle = bookDetails.book_title.includes(": ")
            ? bookDetails.book_title.split(": ").slice(1).join(": ")
            : null;

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title" className="w-full max-w-md overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl">
                    {/* Red header bar */}
                    <div className="bg-red-600 py-1.5 text-center text-[15px] font-bold text-white">
                        REMOVE BOOK
                    </div>

                    <div className="px-6 pt-4 text-sm text-stone-700">
                        <h2 id="confirm-delete-title" className="text-center font-bold text-red-600">
                            REMOVE 1 BOOK?
                        </h2>
                        <p className="mt-1 text-center">
                            Are you sure you want to remove this book and all {total} of its {total === 1 ? "copy" : "copies"} from the library?
                        </p>

                        {/* Last copy: the copy option removes the whole book */}
                        {isLastCopy && (
                            <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
                                This is the only copy, so the whole book will be removed.
                            </p>
                        )}

                        {/* The book (title · subtitle · ISBN · number of copies) */}
                        <ul className="mt-3 rounded-md bg-white/60 px-3 text-sm">
                            <li className="flex items-baseline justify-between gap-3 py-1.5">
                                <span className="min-w-0">
                                    <span className="block font-medium uppercase text-stone-700 wrap-anywhere">{mainTitle(bookDetails.book_title)}</span>
                                    {bookSubtitle && (
                                        <span className="block text-xs text-stone-500 wrap-anywhere">{bookSubtitle}</span>
                                    )}
                                    <span className="block text-xs text-stone-500">ISBN: {isbnText}</span>
                                </span>
                                <span className="shrink-0 text-xs text-stone-500">
                                    {total} {total === 1 ? "copy" : "copies"}
                                </span>
                            </li>
                        </ul>

                        <p className="mt-3">This action cannot be undone.</p>

                        {/* Error from the backend (e.g. a copy was borrowed in the meantime) */}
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
                            onClick={handleDelete}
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
    

    return (
        // Dark overlay behind the popup (covers the whole page)
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            {/* Popup card */}
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-option-title"
                className="w-full max-w-md rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
            >
                {/* Title */}
                <h2 id="delete-option-title" className="text-lg font-semibold text-stone-700">
                    Deletion option
                </h2>

                {/* Title: main part bold, subtitle (after ": ") lighter on its own line */}
                <p className="mt-1 text-sm font-bold uppercase text-stone-700 wrap-anywhere">
                    {book.book_title.split(": ")[0]}
                </p>
                {book.book_title.includes(": ") && (
                    <p className="text-sm font-medium text-stone-500 wrap-anywhere">
                        {book.book_title.split(": ").slice(1).join(": ")}
                    </p>
                )}

                {/* ISBN · Status */}
                <p className="mt-1 mb-4 text-sm text-stone-600">
                    ISBN: {[book.isbn_10, book.isbn_13].filter(Boolean).join(" & ") || "-"}
                    {" · "}
                    <span className="capitalize">{book.status}</span>
                </p>

                {/* The 2 options: radios with the SAME name = only one can be picked */}
                <fieldset className="space-y-1">
                    <legend className="sr-only">What do you want to delete?</legend>

                    {/* Option 1: this copy only */}
                    <label className={optionCard}>
                        <input
                            type="radio"
                            name="delete-choice"
                            value="copy"
                            checked={deleteOption === "copy"}
                            onChange={(e) => setDeleteOption(e.target.value)}
                            className="mt-1 size-4 cursor-pointer accent-emerald-600"
                        />
                        <span>
                            <span className="block text-sm font-medium text-stone-800">Delete this copy only</span>
                            <span className="block text-xs text-stone-500">
                                Removes {book.barcode}. The other copies stay.
                            </span>
                        </span>
                    </label>

                    {/* Option 2: the whole book */}
                    <label className={optionCard}>
                        <input
                            type="radio"
                            name="delete-choice"
                            value="book"
                            checked={deleteOption === "book"}
                            onChange={(e) => setDeleteOption(e.target.value)}
                            className="mt-1 size-4 cursor-pointer accent-emerald-600"
                        />
                        <span>
                            <span className="block text-sm font-medium text-stone-800">Remove book from library</span>
                            <span className="block text-xs text-stone-500">
                                Removes the book and all its copies.
                            </span>
                        </span>
                    </label>
                </fieldset>

                {error && (
                    <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>
                )}

                {/* Footer: text buttons */}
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

export default BookDeletion;
