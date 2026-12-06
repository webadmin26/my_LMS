import { useEffect, useRef, useState } from "react";
import ZoomableImage from "../../components/zoomable_image";

// Dewey class no. of each category (shown in the Category dropdown, e.g. "000 - General Works")
const DDC_CLASS = {
    "General Works": "000",
    "Philosophy": "100",
    "Religion": "200",
    "Social Sciences": "300",
    "Language": "400",
    "Science": "500",
    "Technology": "600",
    "Arts & Recreation": "700",
    "Literature": "800",
    "History & Geography": "900",
};

function AddBook( {book, isEdit, onClose, onSaved} ){
    const labelStyle = "mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500";
    const inputStyle = "w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none";
    const headingStyle = "mb-4 flex items-center gap-3 text-sm font-bold tracking-wider text-[#8A3FAA] after:h-px after:flex-1 after:bg-[#AE5DCC]/30";
    const fieldGap = "mb-5";

    // USESTATE FOR FETCHING THE BOOK INFORMATION FROM OPEN LIBRARY TO ADD FORM, THE ADD FORM WILL BE AUTOMATICALLY FILLED UP
    const fullTitle = book?.sub_title ? `${book.book_title}: ${book.sub_title}` : book?.book_title ?? "";
    const [title, setTitle] = useState(fullTitle);
    const [isbn, setIsbn] = useState([book?.isbn_10, book?.isbn_13].filter(Boolean).join(", "));
    const [author, setAuthor] = useState(book?.author ?? "");
    const [publisher, setPublisher] = useState(book?.publisher ?? "");
    const [publicationYear, setPublicationYear] = useState(book?.publication_year ?? "");
    const [pages, setPages] = useState(book?.pages ?? "");
    
    // CATEGORY DROPDOWN 
    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState("");

    // Book Description (filled from Open Library)
    const [description, setDescription] = useState(book?.description ?? "");
    const [loadingDescription, setLoadingDescription] = useState(Boolean(book?.work_key));

    //Copies + Classification
    const [copies, setCopies] = useState(1);
    const [ddcNumber, setDdcNumber] = useState(book?.ddc_number ?? "");
    const [authorNumber, setAuthorNumber] = useState(book?.author_number ?? "");
    const [subjectHeading, setSubjectHeading] = useState(book?.subject_heading ?? "");

    //Cover already on file: Open library link for cover or saved cover
    const savedCover = book?.cover_url ?? book?.book_cover_image;

    // Saving the Book (ADD Book button)
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    // BOOK SAVED popup (holds the reply from POST /books; null = show the form)
    const [savedBook, setSavedBook] = useState(null);

    //Uploading book cover
    const [selectCover, setSelectCover] = useState(null);
    const [previewCover, setPreviewCover] = useState(null);
    const coverInputRef = useRef(null);

    const selectBookCover = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectCover(file);
        setPreviewCover(URL.createObjectURL(file));
    }; 


    // Load the categories once, when the form opens
    useEffect(() => {
        fetch("/books/categories")
        .then((response) => {
            if(!response.ok) {
                throw new Error("Failed to load categories");
            }
            return response.json();
        })
        .then((data) => {
            setCategories(data); // save list for the dropdown

            // find the category whose name matches the one from Open Library
            const matchedCategory = data.find((item) => item.category === book?.category);
            if (matchedCategory) {
                setCategoryId(matchedCategory.id); // select categogry from the dropdown
            }
        })
        .catch((error) => console.error(error));
    }, []);

    // Load the book description once, when the form opens
    useEffect(() => {
        if (!book?.work_key) return; // no work key (e.g. manual add) → nothing to load

        fetch(`/openlibrarysearch/description?work_key=${book.work_key}`)
        .then((response) => {
            if (!response.ok) {
                throw new Error("Failed to load description");
            }
            return response.json();
        })
        .then((data) => setDescription(data.description ?? "")) // null → empty box
        .catch((error) => console.error(error))
        .finally(() => setLoadingDescription(false)); // done loading, worked or failed
    }, []);

    // handle for saving book (this arrow function operates when add button is clicked)
    const handleAddBook = () => {
        setSaving(true);
        setError(null);

        let coverURL;
        if (selectCover) {
            const formData = new FormData();
            formData.append("image", selectCover);

            coverURL = fetch("/books/cover", {method: "POST", body: formData})
            .then(async (response) => {
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(typeof data.detail === "string" ? data.detail : "Failed to upload the cover.");
                }
                return data.cover_url;
            });
        } else {
            coverURL = Promise.resolve(savedCover ?? null);
        }

        coverURL.then((coverLink) => fetch(isEdit ? `/books/${book.id}` : "/books", {
            method: isEdit ? "PUT" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                book_title: title,
                author: author,
                category_id: Number(categoryId),
                publisher: publisher,
                publication_year: Number(publicationYear),
                isbn: isbn,
                pages: pages ? Number(pages) : null,
                description: description,
                ddc_number: ddcNumber,
                author_number: authorNumber,
                subject_heading: subjectHeading,
                book_cover_image: coverLink,
                copies: Number(copies),              
            }),
        }))
            .then(async (response) => {
                const data = await response.json();
                if (!response.ok) {
                    throw new Error(typeof data.detail === "string" ? data.detail : "Please check the required fields.");
                }
                return data;
            })

            .then((data) => {
                if (isEdit) {
                    onSaved(data); //reload the book table
                    onClose(); // close the edit form (no BOOK SAVED popup)
                    return;
                }
                setSavedBook(data);
                onSaved(data);
            })
            .catch((error) => setError(error.message))
            .finally(() => setSaving(false));
    };

    // After saving: show the BOOK SAVED popup instead of the form
    // (must stay BELOW all useState/useEffect lines)
    if (savedBook) {
        // Details shown in the popup (taken from the form, "—" if empty)
        const categoryName = categories.find((category) => String(category.id) === String(categoryId))?.category;
        const savedDetails = [
            ["Author", author],
            ["Category", categoryName],
            ["ISBN", isbn],
        ];

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                {/* Popup card: max 90% of the screen height, only the barcode list scrolls */}
                <div role="dialog" aria-labelledby="saved-title" className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-lg bg-[#E5E5E5] shadow-xl">

                    {/* HEADER AREA (stays on top): check icon + BOOK SAVED */}
                    <h2 id="saved-title" className="flex shrink-0 items-center justify-center gap-2 bg-emerald-600 py-2 text-[15px] font-bold tracking-wide text-white">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                        BOOK SAVED
                    </h2>

                    <div className="flex min-h-0 flex-col px-5 pt-4 text-sm text-stone-600">
                        {/* BOOK TITLE AREA (centered): main title (before ": ") bold, subtitle lighter on its own line */}
                        <div className="shrink-0 text-center">
                            <p className="text-base leading-snug font-semibold uppercase text-stone-800 wrap-anywhere">
                                {savedBook.book_title.split(": ")[0]}
                            </p>
                            {savedBook.book_title.includes(": ") && (
                                <p className="font-medium text-stone-500 wrap-anywhere">
                                    {savedBook.book_title.split(": ").slice(1).join(": ")}
                                </p>
                            )}
                            <p className="mt-1 text-stone-500">has been added to the library</p>
                        </div>

                        {/* DETAILS AREA: Author, Category, ISBN (green line on the left) */}
                        <dl className="mt-3 grid shrink-0 grid-cols-[90px_minmax(0,1fr)] gap-y-0.5 border-l-4 border-emerald-500 pl-3">
                            {savedDetails.map(([label, value]) => (
                                <div key={label} className="contents">
                                    <dt className="text-stone-500">{label}</dt>
                                    <dd className="text-stone-700 wrap-anywhere">{value || "—"}</dd>
                                </div>
                            ))}
                        </dl>

                        {/* BARCODE LIST AREA (white panel: header w/ count, numbered list in 2 columns, scrolls if long) */}
                        <div className="mt-4 flex min-h-0 flex-col overflow-hidden rounded-lg bg-white">
                            <div className="flex shrink-0 items-center justify-between border-b border-stone-100 px-4 py-2">
                                <span className="text-xs font-bold tracking-wider text-stone-500">BARCODES</span>
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                    {savedBook.barcodes.length} {savedBook.barcodes.length === 1 ? "copy" : "copies"}
                                </span>
                            </div>
                            <ol className="grid max-h-40 min-h-0 list-inside list-decimal gap-x-4 gap-y-1 overflow-y-auto px-4 py-2.5 font-mono text-sm text-stone-700 sm:grid-cols-2">
                                {savedBook.barcodes.map((code) => (
                                    <li key={code}>{code}</li>
                                ))}
                            </ol>
                        </div>
                    </div>

                    {/* OK BUTTON AREA (centered, filled green) */}
                    <footer className="flex shrink-0 justify-center px-5 pt-3 pb-4">
                        <button
                            type="button"
                            autoFocus
                            onClick={onClose}
                            className="w-36 cursor-pointer rounded-lg bg-emerald-600 py-1.5 font-bold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                        >
                            OK
                        </button>
                    </footer>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            {/* Main Form */}
            <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-[#E5E5E5]">

                {/* Header */}
                <div className="flex shrink-0 justify-center bg-[#AE5DCC] py-2 text-[15px] font-bold tracking-wide text-white">
                    {isEdit ? "EDIT BOOK" : "ADD BOOK"}
                </div>

                {/* Scroll area: LEFT PANEL (cover) | RIGHT PANEL (all the fields) */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {/* Inner row: grows w/ the fields, so the purple LEFT PANEL stretches all the way down */}
                <div className="flex min-h-full flex-col md:flex-row">

                    {/* ===== LEFT PANEL AREA: book cover + upload ===== */}
                    <aside className="flex shrink-0 flex-col items-center gap-3 bg-[#AE5DCC]/10 px-6 py-6 md:w-60">
                        <p className={labelStyle}>Book Cover</p>

                        {/* BOOK COVER AREA */}
                        <div className="h-60 w-44 overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-[#AE5DCC]/20">
                            {(savedCover || previewCover) && (
                                <ZoomableImage
                                src={previewCover ?? savedCover}
                                alt={`Cover of ${title}`}
                                buttonClassName="h-full w-full"
                                className="h-full w-full object-cover" />
                            )}
                        </div>

                        {/* UPLOAD/CHANGE BOOK COVER */}
                        {(!savedCover || isEdit) && (
                            <>
                                <input
                                type="file"
                                accept="image/jpeg, image/png, image/webp"
                                ref={coverInputRef}
                                onChange={selectBookCover}
                                className="hidden"
                                />

                            <button
                                type="button"
                                onClick={() => coverInputRef.current.click()}
                                className="cursor-pointer rounded-full bg-white px-4 py-1 text-xs font-bold text-[#8A3FAA] shadow-sm ring-1 ring-[#AE5DCC]/40 transition-colors hover:bg-[#AE5DCC] hover:text-white"
                            >
                                {selectCover || savedCover ? "CHANGE COVER" : "UPLOAD COVER"}
                            </button>
                            </>
                        )}
                    </aside>

                    {/* ===== RIGHT PANEL AREA: the fields ===== */}
                    <div className="min-w-0 flex-1 px-6 py-6 md:px-8">

                        {/* ===== BOOK INFORMATION ===== */}
                        <h2 className={headingStyle}>BOOK INFORMATION</h2>

                        {/* TITLE AREA (row 1, full width) */}
                        <div className={fieldGap}>
                            <label htmlFor="book-title" className={labelStyle}>Title</label>
                            <textarea
                            id="book-title"
                            rows="2"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className={`${inputStyle} resize-none`}/>
                        </div>

                        {/* AUTHOR + ISBN AREA (row 2) */}
                        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                            <div className={fieldGap}>
                                <label htmlFor="author" className={labelStyle}>Author</label>
                                <input
                                id="author"
                                type="text"
                                value={author}
                                onChange={(e) => setAuthor(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            <div className={fieldGap}>
                                <label htmlFor="isbn" className={labelStyle}>ISBN</label>
                                <input
                                id="isbn"
                                type="text"
                                value={isbn}
                                onChange={(e) => setIsbn(e.target.value)}
                                className={inputStyle}/>
                            </div>
                        </div>

                        {/* PUBLISHER + YEAR + PAGES AREA (row 3) */}
                        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                            <div className={fieldGap}>
                                <label htmlFor="publisher" className={labelStyle}>Publisher</label>
                                <input
                                id="publisher"
                                type="text"
                                value={publisher}
                                onChange={(e) => setPublisher(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            <div className={fieldGap}>
                                <label htmlFor="publication_year" className={labelStyle}>Publication Year</label>
                                <input
                                id="publication_year"
                                type="number"
                                value={publicationYear}
                                onChange={(e) => setPublicationYear(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            <div className={fieldGap}>
                                <label htmlFor="page_number" className={labelStyle}>Pages</label>
                                <input
                                id="page_number"
                                type="number" min="1"
                                value={pages}
                                onChange={(e) => setPages(e.target.value)}
                                className={inputStyle}/>
                            </div>
                        </div>

                        {/* CATEGORY + NO. OF COPIES AREA (row 4) */}
                        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                            <div className={fieldGap}>
                                <label htmlFor="category" className={labelStyle}>Category</label>
                                <select 
                                id="category" 
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                className={`${inputStyle} cursor-pointer`}>
                                    {/* CATEGORIES DROP DOWN */}
                                    <option value="">Select a category</option>
                                    {[...categories]
                                        .sort((a, b) => (DDC_CLASS[a.category] ?? "999").localeCompare(DDC_CLASS[b.category] ?? "999"))
                                        .map((category) => (
                                            <option
                                            key={category.id}
                                            value={category.id}>
                                                {DDC_CLASS[category.category]
                                                    ? `${DDC_CLASS[category.category]} - ${category.category}`
                                                    : category.category}
                                            </option>         
                                        ))}
                                    
                                </select>
                            </div>

                            {/* No. of copies: new books only */}
                            {!isEdit && (
                            <div className={fieldGap}>
                                <label htmlFor="copies_number" className={labelStyle}>NO. OF COPIES</label>
                                <input
                                id="copies_number"
                                type="number"
                                min="1"
                                value={copies}
                                onChange={(e) => setCopies(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            )}
                        </div>

                        {/* Description: full width */}
                        <div className={fieldGap}>
                            <label htmlFor="description" className={labelStyle}>Description</label>
                            <textarea 
                            id="description" 
                            rows="4" 
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={loadingDescription ? "Loading description..." : book?.work_key ? "The book has no description found on Open Library. Try adding it yourself.": ""}
                            className={`${inputStyle} resize-y`}/>
                        </div>

                        {/* ===== CLASSIFICATION ===== */}
                        <h2 className={`${headingStyle} mt-6`}>CLASSIFICATION</h2>
                        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-3">
                            <div className={fieldGap}>
                                <label htmlFor="ddc_no" className={labelStyle}>DDC No.</label>
                                <input 
                                id="ddc_no" 
                                type="text" 
                                value={ddcNumber}
                                onChange={(e) => setDdcNumber(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            <div className={fieldGap}>
                                <label htmlFor="author_number" className={labelStyle}>Author No.</label>
                                <input 
                                id="author_number" 
                                type="text" 
                                value={authorNumber}
                                onChange={(e) => setAuthorNumber(e.target.value)}
                                className={inputStyle}/>
                            </div>
                            <div className={fieldGap}>
                                <label htmlFor="subject_heading" className={labelStyle}>Subject heading</label>
                                <input 
                                id="subject_heading" 
                                type="text" 
                                value={subjectHeading}
                                onChange={(e) => setSubjectHeading(e.target.value)}
                                className={inputStyle}/>
                            </div>
                        </div>
                    </div>
                </div>
                </div>


                {/* Error message from the backend (only when saving failed) */}
                {error && (
                    <p role="alert" className="border-t border-red-200 bg-red-50 px-6 py-2 text-sm text-red-600">{error}</p>
                )}

                {/* Footer */}
                <footer className="flex shrink-0 items-center justify-end gap-6 border-t border-stone-200 px-6 py-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer font-bold text-stone-500 hover:text-stone-700 hover:underline"
                    >
                        CANCEL
                    </button>
                    <button
                        type="button"
                        onClick={handleAddBook}
                        disabled={saving}
                        className="cursor-pointer rounded-md bg-[#AE5DCC] px-4 py-1 font-bold text-white shadow-sm transition-colors hover:bg-[#9A4DB8] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {saving ? "SAVING..." : isEdit ? "SAVE" : "ADD BOOK"}
                    </button>
                </footer>

            </div>
        </div>
    );
}
export default AddBook;
