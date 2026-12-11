import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Home,
  IndianRupee,
  Landmark,
  LogOut,
  Plus,
  Settings,
} from 'lucide-react';
import { BRAND_NAME_TAMIL, BRAND_SUBTITLE_TAMIL } from '../utils/calculations';

export type AppSectionKey =
  | 'home'
  | 'loans'
  | 'reports'
  | 'transactions'
  | 'settings';

interface SidebarNavProps {
  activeSection: AppSectionKey;
  adminUsername: string;
  onSelectSection: (section: AppSectionKey) => void;
  onOpenQuickCollection: () => void;
  onOpenNewLoan: () => void;
  onLogout: () => void;
}

export function SidebarNav({
  activeSection,
  adminUsername,
  onSelectSection,
  onOpenQuickCollection,
  onOpenNewLoan,
  onLogout,
}: SidebarNavProps) {
  const navItems: Array<{
    key: AppSectionKey | 'collection';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    action: () => void;
    active: boolean;
  }> = [
    {
      key: 'home',
      label: 'முகப்பு',
      icon: Home,
      action: () => onSelectSection('home'),
      active: activeSection === 'home',
    },
    {
      key: 'loans',
      label: 'கடன்கள்',
      icon: BookOpen,
      action: () => onSelectSection('loans'),
      active: activeSection === 'loans',
    },
    {
      key: 'collection',
      label: 'வசூல்',
      icon: IndianRupee,
      action: onOpenQuickCollection,
      active: false,
    },
    {
      key: 'reports',
      label: 'அறிக்கைகள்',
      icon: BarChart3,
      action: () => onSelectSection('reports'),
      active: activeSection === 'reports',
    },
    {
      key: 'transactions',
      label: 'பரிவர்த்தனைகள்',
      icon: ArrowLeftRight,
      action: () => onSelectSection('transactions'),
      active: activeSection === 'transactions',
    },
    {
      key: 'settings',
      label: 'அமைப்புகள்',
      icon: Settings,
      action: () => onSelectSection('settings'),
      active: activeSection === 'settings',
    },
  ];

  return (
    <aside
      aria-label="முதன்மை பக்கப்பட்டி வழிசெலுத்தல்"
      className="no-print hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#D4A359]/25 md:bg-[#361013] lg:w-68"
    >
      {/* Top Brand Emblem */}
      <div className="border-b border-[#D4A359]/20 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4A359]/65 bg-[#2B0C0E] shadow-[0_0_18px_rgba(212,163,89,0.25)]">
            <img
              src="/crest-icon.png"
              alt={BRAND_NAME_TAMIL}
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
            <span
              className="hidden h-full w-full items-center justify-center text-[#F3D59B]"
              aria-hidden="true"
            >
              <Landmark className="h-5 w-5" />
            </span>
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-extrabold text-[#FAF3E8]">
              {BRAND_NAME_TAMIL}
            </div>
            <div className="truncate text-[10px] font-medium text-[#D8C3B0]">
              {BRAND_SUBTITLE_TAMIL}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewLoan}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-3.5 py-2.5 text-xs font-extrabold text-[#2B0C0E] shadow-md shadow-black/25 transition hover:brightness-105 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 stroke-[2.75]" />
          <span>புதிய கடன் சேர்</span>
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.action}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition ${
                item.active
                  ? 'bg-gradient-to-r from-[#D4A359] to-[#F3D59B] text-[#2B0C0E] shadow-md shadow-black/20'
                  : 'text-[#EBD8C5] hover:bg-[#421518] hover:text-[#F3D59B]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  item.active ? 'text-[#2B0C0E]' : 'text-[#D4A359]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Admin Footer */}
      <div className="border-t border-[#D4A359]/20 p-4 space-y-2.5">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#D4A359]/25 bg-[#2B0C0E]/75 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D4A359] bg-[#421518] text-xs font-extrabold text-[#F3D59B] uppercase">
            {adminUsername.slice(0, 1) || 'நி'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-[#FAF3E8]">
              {adminUsername}
            </div>
            <div className="text-[10px] text-[#D4A359]">நிர்வாகி • Supabase</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4A359]/35 bg-[#421518] px-3 py-2 text-xs font-extrabold text-[#F3D59B] transition hover:border-[#F3D59B] hover:bg-[#4E191D]"
        >
          <LogOut className="h-3.5 w-3.5 text-[#D4A359]" />
          <span>வெளியேறு</span>
        </button>
      </div>
    </aside>
  );
}
