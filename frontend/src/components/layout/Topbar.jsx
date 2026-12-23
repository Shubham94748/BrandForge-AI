
import { useLocation, useNavigate } from "react-router-dom";
import { Search, Bell, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const pageNames = {
  "/": "Dashboard",
  "/brands": "My Brands",
  "/create": "Create Brand",
  "/studio": "AI Studio",
  "/ai-studio": "AI Studio",
  "/brand-kit": "Brand Kit",
  "/settings": "Settings",
};

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const page = pageNames[location.pathname] || "Workspace";

  return (
    <header className="sticky top-0 z-30 flex h-[76px] w-full items-center justify-between border-b border-[#EAE7ED] bg-white px-5 sm:px-7 lg:px-9">

      {/* Left section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-[#554D5D] hover:bg-[#F5F1F8] lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div className="min-w-0">
          <p className="text-[10px] text-[#A29AA8]">
            Workspace / {page}
          </p>
          <h2 className="mt-1 truncate text-[15px] font-semibold text-[#30263D]">
            {page}
          </h2>
        </div>
      </div>

      {/* Right section */}
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">

        <div className="hidden h-10 w-56 items-center gap-2 rounded-lg border border-[#EAE7ED] bg-[#FAF9FB] px-3 md:flex">
          <Search size={16} className="text-[#A49BAA]" />
          <input
            type="search"
            placeholder="Search brands..."
            onKeyDown={e => { if (e.key === "Enter") navigate("/brands?search=" + encodeURIComponent(e.target.value)); }}
            className="w-full bg-transparent text-xs outline-none placeholder:text-[#AAA2AE]"
          />
        </div>

        <button
          type="button"
          aria-label="Notification preferences"
          onClick={() => navigate("/settings")}
          className="relative rounded-lg p-2.5 text-[#77717E] hover:bg-[#F5F1F8]"
        >
          <Bell size={19} />

        </button>

        <div className="flex items-center gap-2 border-l border-[#EAE7ED] pl-3 sm:pl-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEE8F4] text-sm font-semibold text-[#745496]">
            {user?.name?.trim().charAt(0).toUpperCase() || "?"}
          </div>

          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-[#30263D]">
              {user?.name}
            </p>
            <p className="text-[10px] text-[#A29AA8]">
              Workspace member
            </p>
          </div>
        </div>

      </div>
    </header>
  );
}
