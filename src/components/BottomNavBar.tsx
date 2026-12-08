import { BarChart3, BookOpen, IndianRupee, Plus, Settings } from 'lucide-react';

export type AppTabKey = 'ledger' | 'reports' | 'settings';

interface BottomNavBarProps {
  activeTab: AppTabKey;
  onSelectTab: (tab: AppTabKey) => void;
  onOpenQuickCollection: () => void;
  onOpenNewLoan: () => void;
}

export function BottomNavBar({
  activeTab,
  onSelectTab,
  onOpenQuickCollection,
  onOpenNewLoan,
}: BottomNavBarProps) {
  return (
    <nav
      aria-label="முதன்மை செயலி வழிசெலுத்தல்"
      className="no-print fixed right-0 bottom-0 left-0 z-40 border-t border-[#E8DFD5] bg-[#FFFFFF]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(91,20,36,0.08)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end gap-1 px-1.5 pt-1.5 pb-2">
        {/* 1. பதிவேடு */}
        <button
          type="button"
          onClick={() => onSelectTab('ledger')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'ledger'
              ? 'bg-[#FDF4F6] text-[#5B1424]'
              : 'text-[#655859] hover:text-[#1F1718]'
          }`}
        >
          <BookOpen
            className={`h-4 w-4 ${
              activeTab === 'ledger' ? 'text-[#5B1424]' : 'text-[#655859]'
            }`}
          />
          <span>பதிவேடு</span>
        </button>

        {/* 2. வசூல் பதிவு */}
        <button
          type="button"
          onClick={onOpenQuickCollection}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#655859] transition hover:bg-[#FFF9EB] hover:text-[#5B1424]"
        >
          <IndianRupee className="h-4 w-4 text-[#7D580C]" />
          <span>வசூல் பதிவு</span>
        </button>

        {/* 3. + புதிய கடன் (Warm Gold Center Pill) */}
        <button
          type="button"
          onClick={onOpenNewLoan}
          className="flex flex-col items-center justify-center gap-0.5"
        >
          <span className="-mt-4 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#FAF7F2] bg-[#C9972C] text-[#1F1718] shadow-md transition active:scale-95">
            <Plus className="h-5 w-5 stroke-[2.75]" />
          </span>
          <span className="text-[10px] font-extrabold text-[#5B1424]">
            புதிய கடன்
          </span>
        </button>

        {/* 4. அறிக்கைகள் */}
        <button
          type="button"
          onClick={() => onSelectTab('reports')}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
            activeTab === 'reports'
              ? 'bg-[#FDF4F6] text-[#5B1424]'
              : 'text-[#655859] hover:text-[#1F1718]'
          }`}
        >
          <BarChart3
            className={`h-4 w-4 ${
              activeTab === 'reports' ? 'text-[#5B1424]' : 'text-[#655859]'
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
              ? 'bg-[#FDF4F6] text-[#5B1424]'
              : 'text-[#655859] hover:text-[#1F1718]'
          }`}
        >
          <Settings
            className={`h-4 w-4 ${
              activeTab === 'settings' ? 'text-[#5B1424]' : 'text-[#655859]'
            }`}
          />
          <span>அமைப்புகள்</span>
        </button>
      </div>
    </nav>
  );
}
