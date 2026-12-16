import { useEffect, useState } from "react";

function ShelfForm({ shelf, isEdit, onClose }) {
  const [sections, setSections] = useState([]);
  const [sectionId, setSectionId] = useState("");

  // Load the sections once, when the form opens
  useEffect(() => {
    fetch("/shelves/sections")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load sections");
        }
        return response.json();
      })
      .then((data) => {
        setSections(data);

        // EDIT: pick the shelf's current section (the table row only has its name, so find its id)
        const currentSection = data.find(
          (section) => section.section_name === shelf?.section_name,
        );
        if (currentSection) {
          setSectionId(currentSection.id);
        }
      })
      .catch((error) => console.error(error));
  }, [shelf?.section_name]);

  return (
    // Transparent background
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {/* Main Form */}
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-lg bg-[#E5E5E5]">
        {/* Header */}
        <div className="shrink-0 bg-[#AE5DCC] py-2 text-center text-white">
          <h2 className="text-[15px] font-bold tracking-wide">
            {isEdit ? `EDIT SHELF "${shelf?.shelf_code}"` : "ADD SHELF"}
          </h2>
        </div>

        {/* Form Area */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          {/* Shelf details */}
          <div className="mb-4">
            <h3 className="flex items-center gap-3 text-sm font-bold tracking-wider text-[#8A3FAA] after:h-px after:flex-1 after:bg-[#AE5DCC]/30">
              SHELF DETAILS
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            <div className="mb-5">
              <label
                htmlFor="shelf_code"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
              >
                SHELF CODE *
              </label>
              <input
                id="shelf_code"
                type="text"
                className="w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 font-mono text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
                maxLength={20}
              />
            </div>

            <div className="mb-5">
              <label
                htmlFor="section"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
              >
                SECTION *
              </label>
              <select
                id="section"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full cursor-pointer border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 text-sm text-stone-800 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
              >
                <option value="">Select a section</option>
                {sections.map((section) => (
                    <option 
                    key={section.id}
                    value={section.id}
                    >
                        {section.section_name}
                    </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-5">
            <label
              htmlFor="location"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
            >
              LOCATION
            </label>
            <input
              id="location"
              className="w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
              type="text"
            />
          </div>

          {/* Classification Area */}
          <div className="mt-2 mb-4">
            <h3 className="flex items-center gap-3 text-sm font-bold tracking-wider text-[#8A3FAA] after:h-px after:flex-1 after:bg-[#AE5DCC]/30">
              CLASSIFICATION RANGE
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            <div className="mb-5">
              <label
                htmlFor="ddc_start"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
              >
                DDC START
              </label>
              <input
                id="ddc_start"
                type="number"
                className="w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 font-mono text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
                min={0}
                max={999}
              />
            </div>

            <div className="mb-5">
              <label
                htmlFor="ddc_end"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
              >
                DDC END
              </label>
              <input
                id="ddc_end"
                type="number"
                className="w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 font-mono text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
                min={0}
                max={999}
              />
            </div>
          </div>

          {/* Capacity */}
          <div className="mt-2 mb-4">
            <h3 className="flex items-center gap-3 text-sm font-bold tracking-wider text-[#8A3FAA] after:h-px after:flex-1 after:bg-[#AE5DCC]/30">
              CAPACITY
            </h3>
          </div>

          <div className="mb-1 sm:w-1/2 sm:pr-3">
            <label
              htmlFor="max_capacity"
              className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone-500"
            >
              MAX CAPACITY
            </label>
            <input
              id="max_capacity"
              type="number"
              className="w-full border-0 border-b-2 border-stone-200 bg-stone-50 px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:border-[#AE5DCC] focus:bg-white focus:outline-none"
              min={1}
            />
          </div>
        </div>

        {/* Footer */}
        <footer className="shrink-0 border-t border-stone-300 px-6 py-3">
          <div className="flex items-center justify-end gap-6">
            <button
              type="button"
              className="cursor-pointer font-bold text-stone-500 hover:text-stone-700 hover:underline"
              onClick={onClose}
            >
              CANCEL
            </button>
            <button
              type="button"
              className="cursor-pointer rounded-md bg-[#AE5DCC] px-4 py-1.5 font-bold text-white shadow-sm transition-colors hover:bg-[#9A4DB8]"
            >
              {isEdit ? "SAVE" : "ADD SHELF"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
export default ShelfForm;
