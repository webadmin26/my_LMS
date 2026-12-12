import { useState } from "react";

import BookManagement from "./pages/book management/book_management";
import { Icon } from "./components/icons";


function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  // Sidebar menu: section = which group it shows under (MAIN / ACCOUNT), icon = name in components/icons.jsx
  const navigationItems = [
    { label: "Dashboard", icon: "home", section: "MAIN" },
    { label: "Book Management", icon: "books", section: "MAIN" },
    { label: "User Management", icon: "users", section: "MAIN" },
    { label: "Fine Management", icon: "coin", section: "MAIN" },
    { label: "Reports", icon: "chart", section: "MAIN" },
    { label: "Settings", icon: "settings", section: "ACCOUNT" },
    { label: "Profile", icon: "user", section: "ACCOUNT" },
  ];

  // Today's date for the header pill, e.g. "Thu, Dec 11, 2026"
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    /* MAIN CONTAINER */

    /* Full screen sidebar settings */
    <div className="grid min-h-dvh grid-cols-1 grid-rows-[48px_1fr] bg-stone-100 font-sans lg:grid-cols-[248px_minmax(0,1fr)] lg:grid-rows-[48px_1fr]">
      {/* SIDEBAR */}
      <button
        type="button"
        aria-label="Close Navigation"
        onClick={() => setIsSidebarOpen(false)}
        tabIndex={isSidebarOpen ? 0 : -1}
        aria-hidden={!isSidebarOpen}
        className={`sidebar-backdrop fixed inset-0 z-30 bg-black/40 lg:hidden ${isSidebarOpen ? "is-open" : ""}`}
      />


      {/* Small screen sidebar settings */}
      <aside
        id="sidebar"
        className={`sidebar ${isSidebarOpen ? "is-open" : ""} fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col overflow-y-auto bg-[#9384c4] px-3.5 py-5 text-white lg:sticky lg:top-0 lg:row-span-2 lg:h-dvh lg:w-auto lg:self-start`}
      >

        {/* LOGO AREA: white book tile + SMU-LMS */}
        <div className="flex items-center gap-3 px-2 pb-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#6d5fa8] shadow-sm">
            <Icon name="book" className="size-6" />
          </div>
          <div className="leading-tight">
            <p className="text-[17px] font-extrabold tracking-wide">SMU-LMS</p>
            <p className="text-xs text-white/80">Library Management</p>
          </div>
        </div>

        {/* SIDEBAR NAV: MAIN and ACCOUNT groups */}
        <nav aria-label="Main navigation">
          {["MAIN", "ACCOUNT"].map((section) => (
            <div key={section}>
              {/* SECTION LABEL AREA */}
              <p className="mx-3 mt-4 mb-1.5 text-[11px] font-bold tracking-[0.12em] text-white/65">{section}</p>

              <ul className="flex flex-col gap-0.5">
                {navigationItems
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <li key={item.label}>
                      {/* NAV BUTTON (active page = white pill w/ purple text) */}
                      <button
                        type="button"
                        aria-current={activePage === item.label ? "page" : undefined}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                          activePage === item.label
                            ? "bg-white font-bold text-[#6d5fa8] shadow-[0_6px_16px_rgba(40,20,100,0.18)]"
                            : "font-medium hover:bg-white/15"
                        }`}
                        onClick={() => {
                          setActivePage(item.label);
                          setIsSidebarOpen(false);
                        }}
                      >
                        <Icon name={item.icon} className="size-5" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* USER CARD + LOG OUT BUTTON (bottom of the sidebar) */}
        <div className="mt-auto flex items-center gap-2.5 border-t border-white/20 px-2.5 pt-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#6d5fa8]">
            LB
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-bold">Librarian</p>
            <p className="text-xs text-white/75">Admin</p>
          </div>
          <button
            type="button"
            aria-label="Logout"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Icon name="logout" className="size-5" />
          </button>
        </div>
      </aside>

      {/* MAIN HEADER (48px, purple) */}
      <header className="flex items-center gap-3 bg-[#9384c4] px-4 text-white">
        {/* MENU BUTTON (small screens only) */}
        <button
          type="button"
          aria-label={isSidebarOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isSidebarOpen}
          aria-controls="sidebar"
          onClick={() => setIsSidebarOpen((previous) => !previous)}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white lg:hidden"
        >
          <Icon name="menu" className="size-6" />
        </button>
        <span aria-hidden="true" className="h-6 w-px bg-white/25 lg:hidden" />

        {/* SYSTEM NAME AREA: books tile + name + school year */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="hidden size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-white/20 sm:flex">
            <Icon name="books" className="size-[18px]" />
          </div>
          <h1 className="truncate text-sm font-bold sm:text-base">Library Management System</h1>
          <span aria-hidden="true" className="hidden size-[5px] shrink-0 rounded-full bg-emerald-300 md:block" />
          <span className="hidden text-xs font-semibold text-white/75 md:block">S.Y. 2026–2027</span>
        </div>

        {/* RIGHT SIDE AREA: date, bell, user (visual only) */}
        <div className="flex shrink-0 items-center gap-2.5">
          {/* DATE PILL AREA */}
          <span className="hidden items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold sm:inline-flex">
            <Icon name="calendar" className="size-4" />
            {today}
          </span>

          {/* BELL AREA (visual only for now) */}
          <span className="relative flex size-8 items-center justify-center rounded-full bg-white/20">
            <Icon name="bell" className="size-4" />
            <span aria-hidden="true" className="absolute top-1.5 right-2 size-1.5 rounded-full bg-amber-400" />
            <span className="sr-only">Notifications</span>
          </span>

          <span aria-hidden="true" className="hidden h-6 w-px bg-white/25 sm:block" />

          {/* USER AREA (visual only for now) */}
          <span className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-white text-xs font-bold text-[#6d5fa8]">
              LB
            </span>
            <span className="hidden text-sm font-semibold sm:inline">Librarian</span>
            <Icon name="chevronDown" className="hidden size-4 sm:block" />
          </span>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <main className="min-w-0 min-h-0 bg-stone-100 p-3 sm:p-6">
        {activePage === "Book Management" && <BookManagement />}
      </main>
    </div>
  );
}

export default App;
