import { useState } from "react";

const BLOCKED_STATUSES = ["borrowed", "reserved"];
function BookDeletion({book, onClose, onDeleted}) {
    const [deleteOption, setDeleteOption] = useState("");
    const [dialogBox, setDialogBox] = useState("option");
    const [bookDetails, setBookDetails] = useState(null);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // Shared look of the 2 option cards: green tint + border when picked (has-checked = the radio inside is checked)
    const optionCard =
        "flex cursor-pointer items-start gap-3 rounded-md border border-transparent px-3 py-2.5 transition-colors hover:bg-white/60 has-checked:border-emerald-200 has-checked:bg-emerald-50";

    // ===== CONFIRM BUTTON =====
    // Checks the copy/book first before showing the next popup
    const handleConfirm = () => {
        // Shows "CHECKING..." on the CONFIRM button and clears the old error
        setChecking(true);
        setError(null);

        // Loads the details of the book and all its copies from the db
        fetch(`/books/${encodeURIComponent(book.barcode)}`)
        .then((response) => {
            if (!response.ok) {
                throw new Error("Failed to load book details")
            }
            return response.json();
        })
        .then((data) => {
            // Saves the book details (used by the next popups)
            setBookDetails(data);

            // Copies to check: only the clicked copy (copy option) or all copies of the book (book option)
            const copiesToCheck =
            deleteOption === "copy"
            ? data.copies.filter((copy) => copy.barcode === book.barcode)
            : data.copies

            // Block deletion if one of the copies has a status "borrowed" or "reserved"
            const isBlocked = copiesToCheck.some((copy) =>
            BLOCKED_STATUSES.includes(copy.status.toLowerCase())
            );

            // DELETION BLOCKED popup if blocked, DELETION CONFIRMATION popup if free
            setDialogBox(isBlocked ? "deletionBlock" : "deletionConfirm");
        })
        // Shows the error above the buttons if loading fails
        // Brings back the CONFIRM button after loading (success or error)
        .catch((error) => setError(error.message))
        .finally(() => setChecking(false));
    }

    // No. of copies the book has (0 until the book details are loaded)
    const totalCopies = bookDetails ? bookDetails.copies.length : 0;

    // Last copy w/ "delete this copy only" = removes the whole book (no book w/ 0 copies)
    const isLastCopy = deleteOption === "copy" && totalCopies === 1;
    const deletesWholeBook = deleteOption === "book" || isLastCopy;

    // ===== REMOVE BUTTON =====
    // Deletes the copy or the whole book in the db
    const handleDelete = () => {
        // Shows "REMOVING..." on the REMOVE button and clears the old error
        setDeleting(true);
        setError(null);

        // Whole book = DELETE /books/{id}, one copy = DELETE /books/copies/{barcode}
        const url = deletesWholeBook
        ? `/books/${bookDetails.id}`
        : `/books/copies/${encodeURIComponent(book.barcode)}`;

        fetch(url, { method: "DELETE" })
        .then((response) =>
            response.json().then((data) => {
                // Shows the backend message (e.g. 409 borrowed) inside the popup
                if (!response.ok) {
                    throw new Error(typeof data.detail === "string" ? data.detail : "Failed to delete");
                }
                return data;
            })
        )
        .then(() => {
            // DELETION DONE popup + refreshes the book table
            setDialogBox("deletionDone");
            onDeleted();
        })
        // Shows the error inside the popup if deleting fails
        // Brings back the REMOVE button after deleting (success or error)
        .catch((error) => setError(error.message))
        .finally(() => setDeleting(false));
    }

    // ===== DELETION BLOCKED =====
    // Shows when the copy or the book has a copy w/ statuses "borrowed" & "reserved"
    if (dialogBox === "deletionBlock") {
        // Blocked copies: only the clicked copy (copy option) or every blocked copy of the book (book option)
        const blockedCopies = bookDetails.copies.filter(
            (copy) =>
                BLOCKED_STATUSES.includes(copy.status.toLowerCase()) &&
                (deleteOption === "book" || copy.barcode === book.barcode)
        );

        return (
            // Dark overlay behind the popup
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                {/* Popup card: max 90% of the screen height, the list scrolls inside */}
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-blocked-title"
                    className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-lg bg-[#E5E5E5] px-6 pt-5 pb-4 shadow-xl"
                >
                    {/* WARNING AREA */}
                    <p className="shrink-0 text-sm font-bold text-amber-600">⚠ Can't delete yet</p>
                    <h2 id="delete-blocked-title" className="mt-1 shrink-0 text-lg font-semibold text-stone-700">
                        {blockedCopies.length} {blockedCopies.length === 1 ? "copy is" : "copies are"} still in use
                    </h2>

                    {/* LIST OF BLOCKED COPIES AREA (scrolls if long) */}
                    <ul className="mt-3 min-h-0 space-y-1.5 overflow-y-auto">
                        {blockedCopies.map((copy) => (
                            <li key={copy.barcode} className="flex items-center justify-between gap-3 rounded-md bg-white/70 px-3 py-2 text-sm">

                                {/* Left: Book ID on top, title below */}
                                <span className="min-w-0">
                                    {/* BARCODE AREA */}
                                    <span className="block font-mono text-sm text-stone-500">{copy.barcode}</span>

                                    {/* BOOK TITLE AREA */}
                                    <span className="block truncate font-medium uppercase text-stone-700">
                                        {bookDetails.book_title.split(": ")[0]}
                                    </span>

                                    {bookDetails.book_title.includes(": ") && (
                                    <span className="block truncate text-sm text-stone-500">
                                        {bookDetails.book_title.split(": ").slice(1).join(": ")}
                                    </span>
                                    )}

                                    {/* ISBN AREA */}
                                    <span className="block text-sm text-stone-500">
                                        ISBN: {[bookDetails.isbn_10, bookDetails.isbn_13].filter(Boolean).join(" & ") || "-"}
                                    </span>
                                </span>

                                {/* Right: status badge */}
                                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold capitalize text-amber-700">
                                    {copy.status}
                                </span>
                            </li>
                        ))}
                    </ul>

                    {/* DELETION RULE AREA */}
                    <p className="mt-3 shrink-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        <span className="font-bold">Deletion rule:</span> Borrowed or reserved copies can't be deleted. Wait until they are returned or the reservation is cancelled.
                    </p>

                    {/* CLOSE BUTTON AREA (focused first when the popup opens) */}
                    <footer className="mt-4 flex shrink-0 justify-end">
                        <button
                            type="button"
                            autoFocus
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

    // ===== DELETION CONFIRMATION =====
    // Shows when the copy/book is free to delete (last chance to cancel)
    if (dialogBox === "deletionConfirm") {
        // No. of copies left after deleting one copy
        const copiesLeft = totalCopies - 1;

        return (
            // Dark overlay behind the popup
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-confirm-title"
                    className="w-full max-w-md overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl"
                >
                    {/* RED HEADER AREA */}
                    <header className="bg-red-600 px-6 py-2 text-sm font-bold tracking-wide text-white">
                        {deletesWholeBook ? "REMOVE BOOK" : "REMOVE COPY"}
                    </header>

                    <div className="px-6 pt-4 pb-4">
                        {/* QUESTION AREA */}
                        <h2 id="delete-confirm-title" className="text-lg font-bold text-red-600">
                            {deletesWholeBook ? "REMOVE 1 BOOK?" : "REMOVE 1 COPY?"}
                        </h2>
                        <p className="mt-1 text-sm text-stone-600">
                            {deletesWholeBook
                                ? `Are you sure you want to remove this book and all ${totalCopies} of its ${totalCopies === 1 ? "copy" : "copies"}?`
                                : "Are you sure you want to remove this copy?"}
                        </p>

                        {/* LAST COPY NOTE AREA */}
                        {isLastCopy && (
                            <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                <span className="font-bold">Last copy:</span> This is the only copy of the book, so the book will be removed too.
                            </p>
                        )}

                        {/* BOOK CARD AREA */}
                        <div className="mt-3 rounded-md bg-white/70 px-3 py-2 text-sm">
                            {/* BARCODE AREA (copy only) */}
                            {!deletesWholeBook && (
                                <span className="block font-mono text-sm text-stone-500">{book.barcode}</span>
                            )}

                            {/* BOOK TITLE AREA */}
                            <span className="block font-medium uppercase text-stone-700 wrap-anywhere">
                                {bookDetails.book_title.split(": ")[0]}
                            </span>
                            {bookDetails.book_title.includes(": ") && (
                                <span className="block text-sm text-stone-500 wrap-anywhere">
                                    {bookDetails.book_title.split(": ").slice(1).join(": ")}
                                </span>
                            )}

                            {/* ISBN · STATUS (copy) or ISBN · NO. OF COPIES (book) AREA */}
                            <span className="block text-sm text-stone-500">
                                ISBN: {[bookDetails.isbn_10, bookDetails.isbn_13].filter(Boolean).join(" & ") || "-"}

                                {/* Separator */}
                                {" · "}

                                {deletesWholeBook ? (
                                    `${totalCopies} ${totalCopies === 1 ? "copy" : "copies"}`
                                ) : (
                                    <span className="capitalize">{book.status}</span>
                                )}
                            </span>
                        </div>

                        {/* WARNING AREA */}
                        <p className="mt-3 text-sm font-medium text-red-600">This action cannot be undone.</p>

                        {/* COPIES LEFT AREA (copy only) */}
                        {!deletesWholeBook && (
                            <p className="text-xs text-stone-500">
                                {copiesLeft} {copiesLeft === 1 ? "copy" : "copies"} of this book will remain.
                            </p>
                        )}

                        {/* ERROR AREA (backend error when deleting) */}
                        {error && (
                            <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>
                        )}

                        {/* BUTTONS AREA (CANCEL focused first, so Enter never deletes by accident) */}
                        <footer className="mt-4 flex justify-end gap-8">
                            <button
                                type="button"
                                autoFocus
                                onClick={onClose}
                                className="cursor-pointer font-bold text-stone-600 hover:underline"
                            >
                                CANCEL
                            </button>
                            <button
                                type="button"
                                className="cursor-pointer font-bold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
                                onClick={handleDelete}
                                disabled={deleting}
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
    // Shows after the copy/book was deleted
    if (dialogBox === "deletionDone") {
        // Main title only (before ": ")
        const mainTitle = bookDetails.book_title.split(": ")[0];

        return (
            // Dark overlay behind the popup
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-done-title"
                    className="w-full max-w-sm rounded-lg bg-[#E5E5E5] px-6 pt-6 pb-4 text-center shadow-xl"
                >
                    {/* CHECK ICON AREA */}
                    <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-600">
                        ✓
                    </div>

                    {/* MESSAGE AREA */}
                    <h2 id="delete-done-title" className="mt-3 text-lg font-semibold text-stone-700">
                        {deletesWholeBook ? "Book removed" : "Copy deleted"}
                    </h2>
                    <p className="mt-1 text-sm text-stone-600 wrap-anywhere">
                        {deletesWholeBook
                            ? `${mainTitle} and its ${totalCopies} ${totalCopies === 1 ? "copy were" : "copies were"} removed.`
                            : `Book ID ${book.barcode} was removed. ${mainTitle} now has ${totalCopies - 1} ${totalCopies - 1 === 1 ? "copy" : "copies"}.`}
                    </p>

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
                        className="cursor-pointer font-bold text-stone-600 hover:underline"
                    >
                        CANCEL
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={!deleteOption || checking}
                        className="cursor-pointer font-bold text-emerald-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
                    >
                        {checking ? "CHECKING..." : "CONFIRM"}
                    </button>
                </footer>
            </div>
        </div>
    );
}

export default BookDeletion;
