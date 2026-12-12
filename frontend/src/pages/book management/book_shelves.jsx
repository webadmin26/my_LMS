import { useEffect, useState } from "react";
import ShelfAssign from "../../modals/bookManagement/shelf_assign";
import ShelfView from "../../modals/bookManagement/shelf_view";
import { Icon } from "../../components/icons";

// Section pill colors (matched by the section name, grey if not in the list)
const sectionColor = (sectionName = "") => {
  const name = sectionName.toLowerCase();
  if (name.includes("general")) return "bg-sky-100 text-sky-700";
  if (name.includes("reference")) return "bg-amber-100 text-amber-700";
  if (name.includes("filipiniana")) return "bg-pink-100 text-pink-700";
  if (name.includes("fiction")) return "bg-violet-100 text-violet-700";
  return "bg-stone-100 text-stone-600";
};

function BookShelves({ onStartAssign, onCancelAssign, assignMode }) {
  const [shelves, setShelves] = useState([]);
  const [error, setError] = useState(null);
  const [selectedShelf, setSelectedShelf] = useState(null);
  const [isShelfAssignOpen, setIsShelfAssignOpen] = useState(false);
  const [isShelfViewOpen, setIsShelfViewOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadshelves = () => {
    fetch("/shelves")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load shelves");
        }
        return response.json();
      })
      .then((data) => setShelves(data))
      .catch(() => setError("Cannot load shelves"))
      .finally(() => setLoading(false));
  };

  /* Load once when the page opens */
  useEffect(() => {
    loadshelves();
  }, []);


/* Reset the Message Box after 5 sec */
useEffect(() => {
  if (!saveSuccess) return;

  const timer = setTimeout(() => {
    setSaveSuccess(null);
  }, 5000);

  return () => clearTimeout(timer);
}, [saveSuccess]);

  // Totals for the footer: all shelves' used copies / all max capacities, shelves 90%+ full
  const totalUsed = shelves.reduce((sum, shelf) => sum + shelf.used, 0);
  const totalMax = shelves.reduce((sum, shelf) => sum + (shelf.max_capacity ?? 0), 0);
  const almostFull = shelves.filter(
    (shelf) => shelf.max_capacity && shelf.used / shelf.max_capacity >= 0.9,
  ).length;

  // Look of the small View / Edit / Delete buttons in the "Selected" box
  const optionButton =
    "inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[13px] font-semibold text-stone-600 transition-colors hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-stone-600";

  return (
    <section className="mt-5 min-w-0">
      {/* ===== TOOLBAR (grey panel): search | selected shelf options | assign + add ===== */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-[14px] bg-[#E5E5E5] p-2.5">
        {/* SEARCH SHELF AREA (no search logic yet) */}
        <div className="flex w-full min-w-0 items-center rounded-[10px] border border-stone-300 bg-white sm:w-72">
          <Icon name="search" className="ml-3 size-[17px] text-stone-400" />
          <label htmlFor="search-shelf" className="sr-only">
            Search Shelf
          </label>
          <input
            id="search-shelf"
            type="search"
            placeholder="Search shelf code..."
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        {/* Wrapper for SHELVES OPTIONS */}
        {assignMode ? (
          /* ASSIGN MODE: title + CANCEL */
          <div className="flex items-center gap-3 rounded-[10px] border border-stone-300 bg-white px-3 py-1.5">
            <h3 className="text-[13px] font-bold tracking-wide text-emerald-700">
              SELECT A SHELF AND ASSIGN BOOKS
            </h3>

            {/* CANCEL: leaves assign mode and goes back to the normal shelves page */}
            <button
              type="button"
              onClick={() => {
                onCancelAssign();
                setSelectedShelf(null);
              }}
              className={optionButton}
            >
              <Icon name="close" className="size-3.5" />
              Cancel
            </button>
          </div>
        ) : (
          /* Normal default page for book shelves: "Selected: CODE · View · Edit · Delete" */
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-stone-300 bg-white px-3 py-1.5">
            <p className="text-[13px] text-stone-500">
              Selected:{" "}
              <span className="font-mono font-bold text-stone-700">
                {selectedShelf ? selectedShelf.shelf_code : "none"}
              </span>
            </p>
            <button
              type="button"
              disabled={!selectedShelf}
              onClick={() => {
                setIsShelfViewOpen(true);
                setSaveSuccess(null);
              }}
              className={optionButton}
            >
              <Icon name="eye" className="size-3.5" />
              View
            </button>
            <button
              type="button"
              disabled={!selectedShelf}
              className={optionButton}
            >
              <Icon name="pencil" className="size-3.5" />
              Edit
            </button>
            <button
              type="button"
              disabled={!selectedShelf}
              className={`${optionButton} border-red-300 text-red-600 hover:border-red-500 hover:text-red-700 disabled:hover:border-red-300 disabled:hover:text-red-600`}
            >
              <Icon name="trash" className="size-3.5" />
              Delete
            </button>
          </div>
        )}

        {/* wrapper for ADD, ASSIGN buttons (right side, normal page only) */}
        {!assignMode && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              /* Button operation that hides shelves option buttons and assign button */
              onClick={() => {
                onStartAssign();
                setSelectedShelf(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-stone-300 bg-white px-3 py-2 text-[13px] font-semibold text-stone-600 transition-colors hover:border-emerald-600 hover:text-emerald-700"
            >
              <Icon name="swap" className="size-4 text-emerald-600" />
              Assign Books
            </button>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-emerald-600 bg-emerald-600 px-3 py-2 text-[13px] font-semibold text-white shadow-[0_6px_14px_rgba(5,150,105,0.3)] transition-colors hover:bg-emerald-700"
            >
              <Icon name="plus" className="size-4" />
              Add Shelf
            </button>
          </div>
        )}
      </div>

      {saveSuccess && (
        <p
          role="status"
          className="mt-4 rounded bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700 motion-safe:animate-toast"
        >
          {saveSuccess}
        </p>
      )}

      {/* ===== SHELVES TABLE (rounded top, emerald header, scrolls inside) ===== */}
      <div className="table-scroll mt-4 max-h-[70dvh] overflow-auto overscroll-x-contain rounded-t-[14px]">
        <table className="w-full min-w-3xl table-fixed border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10 text-white">
            <tr className="[&>th]:bg-emerald-500 [&>th:first-child]:rounded-tl-[14px] [&>th:last-child]:rounded-tr-[14px]">
              <th scope="col" className="w-40 px-4 py-3 text-[13px] font-semibold">
                Book Shelf
              </th>
              <th scope="col" className="px-4 py-3 text-[13px] font-semibold">
                Location
              </th>
              <th scope="col" className="w-36 px-4 py-3 text-[13px] font-semibold">
                Section
              </th>
              <th scope="col" className="w-36 px-4 py-3 text-[13px] font-semibold">
                DDC Range
              </th>
              <th scope="col" className="w-[30%] px-4 py-3 text-[13px] font-semibold">
                Used / Max
              </th>

              {/* ("ITO AY CONDITION WRAPPER")/ASSIGN Column when ASSIGN MODE IS ACTIVATED, SHOW THIS  */}
              {assignMode && (
                <th scope="col" className="w-32 px-4 py-3 text-[13px] font-semibold">
                  Action
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {shelves.map((shelf) => {
              const isSelected =
                !assignMode && selectedShelf?.shelf_code === shelf.shelf_code;

              // How full the shelf is (null = no max capacity set)
              const percent = shelf.max_capacity
                ? Math.round((shelf.used / shelf.max_capacity) * 100)
                : null;
              const barColor =
                percent >= 90 ? "bg-red-500" : percent >= 70 ? "bg-amber-500" : "bg-emerald-500";
              const percentColor =
                percent >= 90 ? "text-red-600" : percent >= 70 ? "text-amber-600" : "text-emerald-600";

              return (
                <tr
                  key={shelf.shelf_code}
                  onClick={
                    assignMode
                      ? undefined
                      : () => setSelectedShelf(isSelected ? null : shelf)
                  }
                  aria-selected={isSelected}
                  className={`text-stone-600 transition-colors [&>td]:border-b [&>td]:border-stone-200 ${
                    assignMode ? "" : "cursor-pointer"
                  } ${isSelected ? "bg-emerald-50 [&>td:first-child]:shadow-[inset_4px_0_0_#059669]" : "hover:bg-emerald-50"}`}
                >
                  {/* BOOK SHELF AREA (grey chip) */}
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2 py-1 font-mono text-[13px] font-bold whitespace-nowrap text-stone-700">
                      <Icon name="shelves" className="size-3.5 text-emerald-600" />
                      {shelf.shelf_code}
                    </span>
                  </td>

                  {/* LOCATION AREA */}
                  <td className="px-4 py-3 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="pin" className="size-4 text-stone-400" />
                      {shelf.location}
                    </span>
                  </td>

                  {/* SECTION AREA (colored pill) */}
                  <td className="px-4 py-3 text-sm">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${sectionColor(shelf.section_name)}`}>
                      {shelf.section_name}
                    </span>
                  </td>

                  {/* DDC RANGE AREA (green mono chip, "—" if none) */}
                  <td className="px-4 py-3 text-sm">
                    {shelf.ddc_start === null ? (
                      "—"
                    ) : (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[13px] font-semibold whitespace-nowrap text-emerald-700">
                        {`${shelf.ddc_start} - ${shelf.ddc_end}`}
                      </span>
                    )}
                  </td>

                  {/* USED / MAX AREA: number + bar + % ("no limit" if no max) */}
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="w-16 shrink-0 font-bold text-stone-700">
                        {shelf.used} / {shelf.max_capacity ?? "—"}
                      </span>
                      {percent === null ? (
                        <span className="text-xs text-stone-400">no limit</span>
                      ) : (
                        <>
                          <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-stone-200">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(percent, 100)}%` }}
                            />
                          </div>
                          <span className={`w-10 shrink-0 text-right text-xs font-bold ${percentColor}`}>
                            {percent}%
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  {/* CONDITION LINE for Action tab */}
                  {assignMode && (
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsShelfAssignOpen(true);
                          setSelectedShelf(shelf);
                          setSaveSuccess(null)
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                      >
                        <Icon name="plus" className="size-3.5" />
                        Assign
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}

            {loading && (
                <tr>
                  <td colSpan={assignMode ? 6 : 5} role="status" className="py-6 text-center">
                    <p className="loader mt-3 text-sm font-semibold text-stone-600">Loading shelves...</p>
                  </td>
                </tr>
              )}

            {error && (
              <tr>
                <td
                  colSpan={assignMode ? 6 : 5}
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

      {/* ===== FOOTER: hint + totals | color legend ===== */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-stone-500">
        <p>
          {assignMode ? "Click Assign on a shelf" : "Click a row to select a shelf"}
          {" · "}
          <span className="font-bold text-stone-700">{shelves.length}</span> {shelves.length === 1 ? "shelf" : "shelves"}
          {" · "}
          <span className="font-semibold text-emerald-600">{totalUsed} / {totalMax} used</span>
          {almostFull > 0 && (
            <>
              {" · "}
              <span className="font-semibold text-red-600">{almostFull} almost full</span>
            </>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-500" /> under 70%</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-500" /> 70–89%</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-red-500" /> 90%+ almost full</span>
        </p>
      </div>

      {/* shelf_assign.jsx Renders */}
      {isShelfAssignOpen && (
        <ShelfAssign
          assignShelf={selectedShelf}
          onClose={() => setIsShelfAssignOpen(false)}
          /* Refresh the page when Save button on Assing Book Shelf is clicked */
          onSaved={(message) => {
          loadshelves();
          setSaveSuccess(message)
          }}
        />
      )}

      {/* shelf_view.jsx Renders */}
      {isShelfViewOpen && (
        <ShelfView
          viewShelf={selectedShelf}
          onClose={() => setIsShelfViewOpen(false)}
          /* Refresh the table (Used count) after books are removed */
          onRemoved={(message) => {
            loadshelves();
            setSaveSuccess(message);
          }}
        />
      )}
    </section>
  );
}
export default BookShelves;
