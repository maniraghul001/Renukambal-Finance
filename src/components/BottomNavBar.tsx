import { BarChart3, BookOpen, Home, IndianRupee, Settings } from 'lucide-react';
import { AppSectionKey } from './SidebarNav';

export type AppTabKey = AppSectionKey;

interface BottomNavBarProps {
  activeTab: AppTabKey;
  onSelectTab: (tab: AppTabKey) => void;
  onOpenQuickCollection: () => void;
}

export function BottomNavBar({
  activeTab,
  onSelectTab,
  onOpenQuickCollection,
}: BottomNavBarProps) {
  return (
    <nav
      aria-label="மொபைல் வழிசெலுத்தல்"
      className="no-print fixed right-0 bottom-0 left-0 z-40 border-t border-[#D4A359]/35 bg-[#361013]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end gap-1 px-1.5 pt-1.5 pb-2">
        {/* 1. முகப்பு */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'home'
              ? 'bg-[#D4A359]/20 text-[#F3D59B]'
              : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
          }`}
        >
          <Home
            className={`h-4 w-4 ${
              activeTab === 'home' ? 'text-[#F3D59B]' : 'text-[#D4A359]'
            }`}
          />
          <span>முகப்பு</span>
        </button>

        {/* 2. கடன்கள் */}
        <button
          type="button"
          onClick={() => onSelectTab('loans')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'loans'
              ? 'bg-[#D4A359]/20 text-[#F3D59B]'
              : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
          }`}
        >
          <BookOpen
            className={`h-4 w-4 ${
              activeTab === 'loans' ? 'text-[#F3D59B]' : 'text-[#D4A359]'
            }`}
          />
          <span>கடன்கள்</span>
        </button>

        {/* 3. வசூல் (Center Gold Action) */}
        <button
          type="button"
          onClick={onOpenQuickCollection}
          className="flex flex-col items-center justify-center gap-0.5"
        >
          <span className="-mt-4 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#2B0C0E] bg-gradient-to-br from-[#F3D59B] to-[#D4A359] text-[#2B0C0E] shadow-lg shadow-black/40 transition active:scale-95">
            <IndianRupee className="h-5 w-5 stroke-[2.5]" />
          </span>
          <span className="text-[10px] font-extrabold text-[#F3D59B]">
            வசூல்
          </span>
        </button>

        {/* 4. அறிக்கைகள் */}
        <button
          type="button"
          onClick={() => onSelectTab('reports')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'reports'
              ? 'bg-[#D4A359]/20 text-[#F3D59B]'
              : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
          }`}
        >
          <BarChart3
            className={`h-4 w-4 ${
              activeTab === 'reports' ? 'text-[#F3D59B]' : 'text-[#D4A359]'
            }`}
          />
          <span>அறிக்கைகள்</span>
        </button>

        {/* 5. அமைப்புகள் */}
        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'settings'
              ? 'bg-[#D4A359]/20 text-[#F3D59B]'
              : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
          }`}
        >
          <Settings
            className={`h-4 w-4 ${
              activeTab === 'settings' ? 'text-[#F3D59B]' : 'text-[#D4A359]'
            }`}
          />
          <span>அமைப்புகள்</span>
        </button>
      </div>
    </nav>
  );
}
