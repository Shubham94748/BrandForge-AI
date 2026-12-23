
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  PlusCircle,
  Sparkles,
  Palette,
  Settings,
  HelpCircle,
  Command,
} from "lucide-react";

const groups = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Dashboard", path: "/", icon: LayoutDashboard },
      { name: "My Brands", path: "/brands", icon: BriefcaseBusiness },
      { name: "Create Brand", path: "/create", icon: PlusCircle },
    ],
  },
  {
    label: "CREATIVE STUDIO",
    items: [
      { name: "AI Studio", path: "/ai-studio", icon: Sparkles },
      { name: "Legacy Image Studio", path: "/studio", icon: Sparkles },
      { name: "Brand Kit", path: "/brand-kit", icon: Palette },
    ],
  },
];

export default function Sidebar({ onNavigate }) {
  return (
    <div className="flex h-full w-full flex-col border-r border-[#EAE7ED] bg-[#FFFFFF] px-5 py-6">

      {/* Logo */}
      <div className="mb-10 flex h-11 shrink-0 items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#30263D] text-white">
          <Command size={21} />
        </div>

        <div>
          <h1 className="text-[18px] font-bold tracking-tight text-[#30263D]">
            BrandForge
          </h1>
          <p className="text-[9px] font-semibold tracking-[2px] text-[#8566A8]">
            AI WORKSPACE
          </p>
        </div>
      </div>

      {/* Workspace selector */}
      <div className="mb-8 shrink-0 rounded-xl border border-[#EDE8F1] bg-[#FAF8FC] p-3">
        <p className="mb-1 text-[9px] font-bold tracking-widest text-[#95899F]">
          CURRENT WORKSPACE
        </p>
        <p className="text-sm font-semibold text-[#30263D]">
          My Workspace
        </p>
      </div>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 space-y-8 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-[#A49BAA]">
              {group.label}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-[#30263D] text-white"
                          : "text-[#77717E] hover:bg-[#F5F1F8] hover:text-[#745496]"
                      }`
                    }
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    {item.name}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="mt-5 shrink-0 border-t border-[#EEEAF0] pt-4">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-medium ${
              isActive
                ? "bg-[#F3EFF7] text-[#745496]"
                : "text-[#77717E] hover:bg-[#F5F1F8]"
            }`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>

        <NavLink to="/settings" onClick={onNavigate}
          className="mt-1 flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-[#77717E] hover:bg-[#F5F1F8]"
        >
          <HelpCircle size={18} />
          Help & Support
        </NavLink>

        <p className="mt-5 px-3 text-[10px] text-[#AAA2AE]">
          BrandForge AI · Version 1.0
        </p>
      </div>
    </div>
  );
}
