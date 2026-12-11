import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FileJson,
  Landmark,
  Layers,
  LayoutGrid,
  LogOut,
  MapPin,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Smartphone,
  TableProperties,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  createEmptyDatabase,
  loadInitialDatabaseSync,
  loadLedgerDatabase,
  saveLedgerDatabase,
} from './storage/ledgerStorage';
import {
  loadLedgerFromSupabase,
  pushLedgerToSupabase,
} from './storage/supabaseSync';
import {
  CollectionCycle,
  CollectionSlot,
  CollectionType,
  LedgerDatabase,
  LoanRecord,
  LoanStatusKey,
} from './types/ledger';
import {
  BRAND_NAME_TAMIL,
  BRAND_SUBTITLE_TAMIL,
  calculateAggregateTotals,
  calculateEntrySummary,
  carryForwardCycle,
  createDefaultEntry,
  createEmptySlots,
  deriveLoanStatus,
  extractAreaTown,
  getCollectionTypeLabel,
  getSlotCount,
  SortDirection,
  SortKey,
  sortLedgerRows,
  syncSubsequentCycles,
} from './utils/calculations';
import {
  downloadTextFile,
  exportDatabaseToJSON,
  generateCycleCSV,
  parseImportedDatabase,
} from './utils/exportUtils';
import { matchesLoanQuery } from './utils/tamilSearch';
import { AppTabKey, BottomNavBar } from './components/BottomNavBar';
import { BorrowerDetailDrawer } from './components/BorrowerDetailDrawer';
import { CarryForwardModal } from './components/CarryForwardModal';
import { CycleHeaderBar } from './components/CycleHeaderBar';
import { DashboardHome } from './components/DashboardHome';
import { LedgerCardsMobile } from './components/LedgerCardsMobile';
import { LedgerRowData, LedgerTableDesktop } from './components/LedgerTableDesktop';
import { LoanFormModal } from './components/LoanFormModal';
import { LoginPage } from './components/LoginPage';
import { QuickCollectionModal } from './components/QuickCollectionModal';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SidebarNav } from './components/SidebarNav';
import { SlotQuickModal } from './components/SlotQuickModal';
import { SplashScreen } from './components/SplashScreen';
import { SummaryCards } from './components/SummaryCards';
import { TransactionsView } from './components/TransactionsView';
import { isSupabaseConfigured, supabase } from './lib/supabaseClient';
import {
  AuthSession,
  loadInitialAuthSessionSync,
  logoutAuthSession,
  restoreAuthSession,
} from './services/authService';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type StatusFilter = 'all' | LoanStatusKey;
type ViewMode = 'auto' | 'table' | 'cards';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface ToastState {
  message: string;
  undoDb?: LedgerDatabase;
}

export function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    loadInitialAuthSessionSync()
  );
  const [authChecking, setAuthChecking] = useState<boolean>(
    () => isSupabaseConfigured
  );
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [splashFading, setSplashFading] = useState<boolean>(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setSplashFading(true);
    }, 2100);
    const hideTimer = window.setTimeout(() => {
      setShowSplash(false);
    }, 2400);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    restoreAuthSession().then((restored) => {
      if (mounted) {
        setAuthSession(restored);
        setAuthChecking(false);
      }
    });

    const subscription =
      isSupabaseConfigured && supabase
        ? supabase.auth.onAuthStateChange((_event, session) => {
            if (!mounted) return;
            if (!session?.user) {
              setAuthSession(null);
            } else {
              void restoreAuthSession().then((restored) => {
                if (mounted) setAuthSession(restored);
              });
            }
          }).data.subscription
        : null;

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    await logoutAuthSession();
    setAuthSession(null);
  };

  return (
    <>
      {authChecking && !authSession ? (
        <div className="royal-canvas min-h-screen" />
      ) : !authSession ? (
        <LoginPage onLoginSuccess={(session) => setAuthSession(session)} />
      ) : (
        <LedgerDashboard
          authSession={authSession}
          onLogout={() => {
            void handleLogout();
          }}
        />
      )}
      {showSplash && (
        <SplashScreen isFadingOut={splashFading && !authChecking} />
      )}
    </>
  );
}

interface LedgerDashboardProps {
  authSession: AuthSession;
  onLogout: () => void;
}

function LedgerDashboard({ authSession, onLogout }: LedgerDashboardProps) {
  const [db, setDb] = useState<LedgerDatabase>(() => loadInitialDatabaseSync());
  const [collectionType, setCollectionType] = useState<CollectionType>('weekly');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [groupByArea, setGroupByArea] = useState<boolean>(false);
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('auto');
  const [activeTab, setActiveTab] = useState<AppTabKey>('home');
  const [toast, setToast] = useState<ToastState | null>(null);

  // PWA Install State
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    );
  });

  // Drawers & Modals
  const [showQuickCollection, setShowQuickCollection] = useState(false);
  const [activeSlotTarget, setActiveSlotTarget] = useState<{
    loanId: string;
    slotNumber: number;
  } | null>(null);
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<string | null>(null);
  const [loanFormState, setLoanFormState] = useState<{
    open: boolean;
    loan?: LoanRecord;
  }>({ open: false });
  const [showCarryForward, setShowCarryForward] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandalone(true);
      showToast('ரேணுகாம்பாள் பைனான்ஸ் செயலி நிறுவப்பட்டது');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    loadLedgerDatabase().then(async (localLoaded) => {
      if (!mounted) return;
      setDb(localLoaded);

      if (authSession.mode === 'supabase' && authSession.userId) {
        const remoteDb = await loadLedgerFromSupabase(authSession.userId);
        if (!mounted) return;
        const resolvedDb = remoteDb ?? createEmptyDatabase();
        setDb(resolvedDb);
        void saveLedgerDatabase(resolvedDb);
      }
    });
    return () => {
      mounted = false;
    };
  }, [authSession.mode, authSession.userId]);

  const showToast = (message: string, undoDb?: LedgerDatabase) => {
    setToast({ message, undoDb });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undoDb ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const commitDb = (
    updater: (prev: LedgerDatabase) => LedgerDatabase,
    toastMessage?: string,
    enableUndo = false
  ) => {
    setDb((prev) => {
      const next = updater(prev);
      void saveLedgerDatabase(next);
      if (authSession.mode === 'supabase' && authSession.userId) {
        void pushLedgerToSupabase(authSession.userId, next);
      }
      if (toastMessage) {
        showToast(toastMessage, enableUndo ? prev : undefined);
      }
      return next;
    });
  };

  const handleUndo = () => {
    if (!toast?.undoDb) return;
    const restored = toast.undoDb;
    setDb(restored);
    void saveLedgerDatabase(restored);
    if (authSession.mode === 'supabase' && authSession.userId) {
      void pushLedgerToSupabase(authSession.userId, restored);
    }
    setToast({ message: 'மாற்றம் செயல்தவிர்க்கப்பட்டது' });
  };

  const activeCycle: CollectionCycle | undefined = useMemo(() => {
    return db.cycles.find((c) => c.id === db.activeCycleId) ?? db.cycles[db.cycles.length - 1];
  }, [db]);

  const weeklyLoanCount = useMemo(
    () => db.loans.filter((l) => l.collectionType !== 'monthly').length,
    [db.loans]
  );
  const monthlyLoanCount = useMemo(
    () => db.loans.filter((l) => l.collectionType === 'monthly').length,
    [db.loans]
  );

  // Build calculated rows for active cycle & active collectionType (Weekly vs Monthly)
  const allRows: LedgerRowData[] = useMemo(() => {
    if (!activeCycle) return [];
    const hasCycleRegistry = Object.prototype.hasOwnProperty.call(
      db.entriesByCycle,
      activeCycle.id
    );
    const cycleEntries = db.entriesByCycle[activeCycle.id] ?? {};

    return db.loans
      .filter((loan) => {
        const loanType = loan.collectionType ?? 'weekly';
        if (loanType !== collectionType) {
          return false;
        }
        if (hasCycleRegistry && !cycleEntries[loan.id]) {
          return false;
        }
        return true;
      })
      .map((loan) => {
        const entry = cycleEntries[loan.id] ?? createDefaultEntry(loan);
        const summary = calculateEntrySummary(entry);
        const status = deriveLoanStatus(loan, summary);
        return { loan, entry, summary, status };
      });
  }, [db, activeCycle, collectionType]);

  const areaOptions = useMemo(() => {
    const towns = new Set<string>();
    for (const r of allRows) {
      towns.add(extractAreaTown(r.loan.areaStreet));
    }
    return Array.from(towns).sort((a, b) => a.localeCompare(b, 'ta'));
  }, [allRows]);

  const filteredAndSortedRows = useMemo(() => {
    const filtered = allRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) {
        return false;
      }
      if (areaFilter !== 'all' && extractAreaTown(row.loan.areaStreet) !== areaFilter) {
        return false;
      }
      return matchesLoanQuery(row.loan, searchQuery);
    });
    return sortLedgerRows(filtered, sortKey, sortDirection);
  }, [allRows, statusFilter, areaFilter, searchQuery, sortKey, sortDirection]);

  const isFiltered =
    statusFilter !== 'all' ||
    areaFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const activeSlotCount = getSlotCount(collectionType);
  const cycleTotals = useMemo(
    () => calculateAggregateTotals(allRows, activeSlotCount),
    [allRows, activeSlotCount]
  );
  const filteredTotals = useMemo(
    () =>
      isFiltered
        ? calculateAggregateTotals(filteredAndSortedRows, activeSlotCount)
        : cycleTotals,
    [isFiltered, filteredAndSortedRows, activeSlotCount, cycleTotals]
  );

  const suggestedLoanNumber = useMemo(() => {
    const prefix = collectionType === 'monthly' ? 'ML-' : 'KL-';
    let maxNum = 100;
    for (const l of db.loans) {
      if ((l.collectionType ?? 'weekly') !== collectionType) continue;
      const m = /(\d+)/.exec(l.loanNumber);
      if (m) {
        const n = Number(m[1]);
        if (n > maxNum) maxNum = n;
      }
    }
    return `${prefix}${maxNum + 1}`;
  }, [db.loans, collectionType]);

  if (!activeCycle) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm font-bold text-[#5B1424]">
        கடன் பதிவேடு ஏற்றப்படுகிறது...
      </div>
    );
  }

  const handleToggleSort = (key: SortKey) => {
    if (sortKey === key) {
      if (sortDirection === 'desc') {
        setSortDirection('asc');
      } else {
        setSortKey('default');
        setSortDirection('desc');
      }
    } else {
      setSortKey(key);
      setSortDirection(key === 'borrowerName' || key === 'loanNumber' || key === 'endDate' ? 'asc' : 'desc');
    }
  };

  const handleQuickCardAction = (action: 'opening' | 'collected' | 'remaining') => {
    const keyMap: Record<typeof action, SortKey> = {
      opening: 'openingBalance',
      collected: 'totalCollected',
      remaining: 'remainingBalance',
    };
    const targetKey = keyMap[action];
    if (sortKey === targetKey) {
      setSortKey('default');
    } else {
      setSortKey(targetKey);
      setSortDirection('desc');
    }
  };

  const handleSaveSlot = (loanId: string, updatedSlot: CollectionSlot) => {
    const isCleared = updatedSlot.amount === null && updatedSlot.status === 'pending';
    commitDb(
      (prev) => {
        const cycleMap = { ...(prev.entriesByCycle[activeCycle.id] ?? {}) };
        const loan = prev.loans.find((l) => l.id === loanId);
        const currentEntry =
          cycleMap[loanId] ??
          (loan
            ? createDefaultEntry(loan)
            : { loanId, openingBalance: 0, slots: createEmptySlots() });

        const nextSlots = currentEntry.slots.map((s) =>
          s.slotNumber === updatedSlot.slotNumber ? updatedSlot : s
        );

        cycleMap[loanId] = {
          ...currentEntry,
          slots: nextSlots,
        };

        const updatedDb: LedgerDatabase = {
          ...prev,
          entriesByCycle: {
            ...prev.entriesByCycle,
            [activeCycle.id]: cycleMap,
          },
        };

        return syncSubsequentCycles(updatedDb, activeCycle.id, loanId);
      },
      isCleared
        ? `கட்டம் ${updatedSlot.slotNumber} அழிக்கப்பட்டது`
        : `கட்டம் ${updatedSlot.slotNumber} சேமிக்கப்பட்டது`,
      true
    );
  };

  const handleSaveLoan = (
    payload: Omit<LoanRecord, 'id' | 'createdAt'>,
    cycleOpeningBalance: number
  ) => {
    if (loanFormState.loan) {
      const editingId = loanFormState.loan.id;
      commitDb(
        (prev) => {
          const nextLoans = prev.loans.map((l) =>
            l.id === editingId ? { ...l, ...payload } : l
          );
          const cycleMap = { ...(prev.entriesByCycle[activeCycle.id] ?? {}) };
        const slotCount = getSlotCount(payload.collectionType);
        const existingEntry = cycleMap[editingId] ?? {
          loanId: editingId,
          openingBalance: cycleOpeningBalance,
          slots: createEmptySlots(slotCount),
        };
        cycleMap[editingId] = {
          ...existingEntry,
          openingBalance: cycleOpeningBalance,
        };
        const updatedDb: LedgerDatabase = {
          ...prev,
          loans: nextLoans,
          entriesByCycle: {
            ...prev.entriesByCycle,
            [activeCycle.id]: cycleMap,
          },
        };
        return syncSubsequentCycles(updatedDb, activeCycle.id, editingId);
      },
      `${payload.loanNumber} விவரங்கள் புதுப்பிக்கப்பட்டன`,
      true
    );
    } else {
      const prefixId = payload.collectionType === 'monthly' ? 'mloan' : 'loan';
      const newId = `${prefixId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newLoan: LoanRecord = {
        ...payload,
        id: newId,
        createdAt: new Date().toISOString(),
      };
      commitDb(
        (prev) => {
          const cycleMap = { ...(prev.entriesByCycle[activeCycle.id] ?? {}) };
          cycleMap[newId] = {
            loanId: newId,
            openingBalance: cycleOpeningBalance,
            slots: createEmptySlots(getSlotCount(payload.collectionType)),
          };
          return {
            ...prev,
            loans: [newLoan, ...prev.loans],
            entriesByCycle: {
              ...prev.entriesByCycle,
              [activeCycle.id]: cycleMap,
            },
          };
        },
        `புதிய கடன் ${payload.loanNumber} சேர்க்கப்பட்டது`,
        true
      );
    }
    setLoanFormState({ open: false });
  };

  const handleDeleteLoan = (loan: LoanRecord) => {
    setConfirmDialog({
      title: 'கடன் பதிவை நீக்கவா?',
      message: `${loan.loanNumber} — ${loan.borrowerName} கணக்கை நிரந்தரமாக நீக்க வேண்டுமா?`,
      confirmLabel: 'ஆம், நீக்கு',
      danger: true,
      onConfirm: () => {
        commitDb(
          (prev) => {
            const nextEntriesByCycle: LedgerDatabase['entriesByCycle'] = {};
            for (const [cid, map] of Object.entries(prev.entriesByCycle)) {
              const copy = { ...map };
              delete copy[loan.id];
              nextEntriesByCycle[cid] = copy;
            }
            return {
              ...prev,
              loans: prev.loans.filter((l) => l.id !== loan.id),
              entriesByCycle: nextEntriesByCycle,
            };
          },
          `${loan.loanNumber} நீக்கப்பட்டது`,
          true
        );
        if (selectedBorrowerId === loan.id) {
          setSelectedBorrowerId(null);
        }
        setConfirmDialog(null);
      },
    });
  };

  const handleUpdateCycleMeta = (
    cycleId: string,
    patch: Partial<Pick<CollectionCycle, 'kizhamai' | 'maatham' | 'varudam'>>
  ) => {
    commitDb((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c) => (c.id === cycleId ? { ...c, ...patch } : c)),
    }));
  };

  const handleCarryForward = (
    nextMeta: { kizhamai: string; maatham: string; varudam: number },
    includeSettled: boolean
  ) => {
    commitDb(
      (prev) => {
        const { nextDb } = carryForwardCycle(prev, activeCycle.id, nextMeta, {
          includeSettled,
        });
        return nextDb;
      },
      `புதிய சுழற்சி (${nextMeta.maatham} ${nextMeta.varudam}) உருவாக்கப்பட்டது`,
      true
    );
    setShowCarryForward(false);
  };

  const handleExportCSV = () => {
    const csv = generateCycleCSV(
      filteredAndSortedRows.map((r) => r.loan),
      db.entriesByCycle[activeCycle.id] ?? {},
      activeCycle,
      collectionType
    );
    const todayIso = new Date().toISOString().slice(0, 10);
    const typeTag = collectionType === 'monthly' ? 'Monthly' : 'Weekly';
    const filename = `Renukambal_Finance_${typeTag}_Ledger_${todayIso}.csv`;
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
    showToast('CSV கோப்பு பதிவிறக்கப்பட்டது');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const imported = parseImportedDatabase(text);
      if (!imported) {
        showToast('தவறான JSON கோப்பு வடிவம்');
        return;
      }
      commitDb(
        () => imported,
        'JSON காப்புப் பிரதி வெற்றிகரமாக மீட்டெடுக்கப்பட்டது',
        true
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetSampleData = () => {
    setConfirmDialog({
      title: 'அனைத்து கடன் பதிவுகளையும் அழிக்கவா?',
      message:
        'தற்போதுள்ள கடன் கணக்குகள் மற்றும் வசூல் பதிவுகள் அனைத்தும் நீக்கப்பட்டு, பதிவேடு காலி நிலைக்கு (₹0) மாற்றப்படும்.',
      confirmLabel: 'ஆம், அழி',
      danger: true,
      onConfirm: () => {
        const fresh = createEmptyDatabase();
        commitDb(
          () => fresh,
          'அனைத்து கடன் பதிவுகளும் நீக்கப்பட்டன',
          true
        );
        setSearchQuery('');
        setStatusFilter('all');
        setAreaFilter('all');
        setSortKey('default');
        setSelectedBorrowerId(null);
        setConfirmDialog(null);
      },
    });
  };

  const activeSlotLoan = activeSlotTarget
    ? db.loans.find((l) => l.id === activeSlotTarget.loanId)
    : undefined;
  const activeSlotEntry = activeSlotTarget
    ? (db.entriesByCycle[activeCycle.id]?.[activeSlotTarget.loanId] ??
        (activeSlotLoan ? createDefaultEntry(activeSlotLoan) : undefined))
    : undefined;

  const selectedBorrowerRow = selectedBorrowerId
    ? allRows.find((r) => r.loan.id === selectedBorrowerId)
    : undefined;

  const statusChips: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: 'அனைத்தும்' },
    { key: 'active', label: 'நடப்பில்' },
    { key: 'due_soon', label: 'விரைவில் முடிவு' },
    { key: 'overdue', label: 'தவணை கடந்தது' },
    { key: 'settled', label: 'முடிந்தது' },
  ];

  const activeNonSettledCount = allRows.filter(
    (r) => r.summary.remainingBalance > 0
  ).length;
  const settledRowCount = allRows.length - activeNonSettledCount;

  const selectedLoanIdForHighlight =
    activeSlotTarget?.loanId ?? selectedBorrowerId ?? null;

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredInstallPrompt(null);
    }
  };

  return (
    <div className="royal-canvas flex min-h-screen overflow-x-hidden text-[#FAF3E8]">
      {/* Desktop Left Sidebar */}
      <SidebarNav
        activeSection={activeTab}
        adminUsername={authSession.username}
        onSelectSection={setActiveTab}
        onOpenQuickCollection={() => setShowQuickCollection(true)}
        onOpenNewLoan={() => setLoanFormState({ open: true })}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-[#D4A359]/25 bg-[#361013]/95 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-[1460px] flex-col gap-3 px-4 py-3 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Brand Emblem on Mobile + Page Title */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4A359]/65 bg-[#2B0C0E] shadow-[0_0_14px_rgba(212,163,89,0.22)] md:hidden">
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
                  <h1 className="truncate text-base font-extrabold tracking-tight text-[#FAF3E8] sm:text-lg">
                    ரேணுகாம்பாள் பைனான்ஸ் — நிதி மேலாண்மை டாஷ்போர்டு
                  </h1>
                  <p className="truncate text-[11px] font-medium text-[#D8C3B0]">
                    {BRAND_SUBTITLE_TAMIL} • {getCollectionTypeLabel(collectionType)}
                  </p>
                </div>
              </div>

              {/* Global Search + Actions + Profile/Logout */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative hidden w-64 lg:block">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#D4A359]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && activeTab !== 'loans') {
                        setActiveTab('loans');
                      }
                    }}
                    placeholder="பெயர், கடன் எண், ஊர்..."
                    className="w-full rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] py-1.5 pr-7 pl-8 text-xs text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="தேடலை அழி"
                      className="absolute top-1/2 right-2 -translate-y-1/2 text-[#D8C3B0] hover:text-[#F3D59B]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {deferredInstallPrompt && !isStandalone && (
                  <button
                    type="button"
                    onClick={handleInstallPwa}
                    title="செயலியாக நிறுவு"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/50 bg-[#2B0C0E] px-2.5 py-1.5 text-xs font-bold text-[#F3D59B] transition hover:border-[#F3D59B]"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">நிறுவு</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExportCSV}
                  title="CSV பதிவிறக்கம்"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359] sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportDatabaseToJSON(db, collectionType)}
                  title="JSON காப்புப் பிரதி"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359] xl:inline-flex"
                >
                  <FileJson className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="JSON இறக்குமதி"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359] xl:inline-flex"
                >
                  <Upload className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>இறக்குமதி</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="அச்சுப் படிவம்"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E8] transition hover:border-[#D4A359] sm:inline-flex"
                >
                  <Printer className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>அச்சு</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetSampleData}
                  title="அனைத்து கடன் பதிவுகளையும் அழி"
                  className="hidden items-center gap-1.5 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-2.5 py-1.5 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/20 xl:inline-flex"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>தரவை அழி</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLoanFormState({ open: true })}
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-3 py-1.5 text-xs font-extrabold text-[#2B0C0E] shadow-sm transition hover:brightness-105 md:hidden"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>புதிய கடன்</span>
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  title={`வெளியேறு (${authSession.username})`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/45 bg-[#2B0C0E] px-3 py-1.5 text-xs font-extrabold text-[#F3D59B] transition hover:border-[#F3D59B] hover:bg-[#421518]"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#D4A359]" />
                  <span>வெளியேறு</span>
                </button>
              </div>
            </div>

            {/* Weekly vs Monthly Pill Switcher in Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4A359]/15 pt-2.5">
              <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E]/85 p-1 sm:inline-flex sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setCollectionType('weekly');
                    setAreaFilter('all');
                    setSelectedBorrowerId(null);
                    setActiveSlotTarget(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                    collectionType === 'weekly'
                      ? 'bg-gradient-to-r from-[#D4A359] to-[#F3D59B] text-[#2B0C0E] shadow-xs'
                      : 'text-[#EBD8C5] hover:bg-[#421518] hover:text-[#F3D59B]'
                  }`}
                >
                  <span>வாராந்திர வசூல் (15 வாரம் / 3 மாதம்)</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      collectionType === 'weekly'
                        ? 'bg-[#2B0C0E] text-[#F3D59B]'
                        : 'border border-[#D4A359]/35 bg-[#421518] text-[#F3D59B]'
                    }`}
                  >
                    {weeklyLoanCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCollectionType('monthly');
                    setAreaFilter('all');
                    setSelectedBorrowerId(null);
                    setActiveSlotTarget(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                    collectionType === 'monthly'
                      ? 'bg-gradient-to-r from-[#D4A359] to-[#F3D59B] text-[#2B0C0E] shadow-xs'
                      : 'text-[#EBD8C5] hover:bg-[#421518] hover:text-[#F3D59B]'
                  }`}
                >
                  <span>மாதாந்திர வசூல் (5 மாதம்)</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      collectionType === 'monthly'
                        ? 'bg-[#2B0C0E] text-[#F3D59B]'
                        : 'border border-[#D4A359]/35 bg-[#421518] text-[#F3D59B]'
                    }`}
                  >
                    {monthlyLoanCount}
                  </span>
                </button>
              </div>

              <div className="hidden items-center gap-2 text-xs font-semibold text-[#D8C3B0] md:flex">
                <span>
                  {collectionType === 'monthly'
                    ? '5 மாத தவணைப் பதிவேடு (ML)'
                    : '15 வார தவணைப் பதிவேடு (KL)'}
                </span>
              </div>
            </div>
          </div>
        </header>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJSON}
          className="hidden"
        />

        {/* Print-Only Letterhead Banner */}
        <div className="print-only hidden border-b-2 border-[#5B1424] pb-2.5 mb-3">
          <div className="flex items-center justify-center gap-3">
            <img
              src="/logo.png"
              alt="ரேணுகாம்பாள் பைனான்ஸ் இலச்சினை"
              className="h-12 w-12 rounded-xl border border-[#C9972C] object-contain"
            />
            <div className="text-center">
              <h1 className="text-xl font-extrabold tracking-tight text-[#5B1424]">
                {BRAND_NAME_TAMIL}
              </h1>
              <p className="text-[11px] font-semibold text-[#655859]">
                {BRAND_SUBTITLE_TAMIL}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-[#1F1718] tabular-nums">
            <span>
              {collectionType === 'monthly'
                ? `மாதம்: ${activeCycle.maatham} ${activeCycle.varudam} • ${getCollectionTypeLabel(collectionType)}`
                : `சுழற்சி: ${activeCycle.kizhamai} — ${activeCycle.maatham} ${activeCycle.varudam} • ${getCollectionTypeLabel(collectionType)}`}
            </span>
            <span>
              அச்சு நேரம்: {new Date().toLocaleString('ta-IN')}
            </span>
          </div>
        </div>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1460px] flex-1 overflow-x-hidden space-y-4 px-4 pt-4 pb-24 sm:px-6 sm:pt-5 md:pb-8">
          {activeTab === 'home' ? (
            <div className="no-print">
              <DashboardHome
                rows={allRows}
                cycle={activeCycle}
                collectionType={collectionType}
                totals={cycleTotals}
                onNewLoan={() => setLoanFormState({ open: true })}
                onQuickCollection={() => setShowQuickCollection(true)}
                onOpenReports={() => setActiveTab('reports')}
                onExportBackup={handleExportCSV}
                onOpenSettings={() => setActiveTab('settings')}
                onOpenLedger={() => setActiveTab('loans')}
                onOpenTransactions={() => setActiveTab('transactions')}
                onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
              />
            </div>
          ) : activeTab === 'transactions' ? (
            <div className="no-print">
              <TransactionsView
                rows={allRows}
                cycle={activeCycle}
                collectionType={collectionType}
                onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
                onOpenCarryForward={() => setShowCarryForward(true)}
              />
            </div>
          ) : activeTab === 'reports' ? (
            <>
              <div className="no-print">
                <ReportsView
                  rows={allRows}
                  cycle={activeCycle}
                  totals={cycleTotals}
                  onExportCSV={handleExportCSV}
                  onPrint={() => window.print()}
                  onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
                />
              </div>
              <div className="hidden print:block">
                <LedgerTableDesktop
                  rows={filteredAndSortedRows}
                  cycle={activeCycle}
                  collectionType={collectionType}
                  selectedLoanId={selectedLoanIdForHighlight}
                  sortKey={sortKey}
                  sortDirection={sortDirection}
                  groupByArea={groupByArea}
                  onToggleSort={handleToggleSort}
                  onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
                  onClickSlot={(loanId, slotNumber) =>
                    setActiveSlotTarget({ loanId, slotNumber })
                  }
                  onEditLoan={(loan) => setLoanFormState({ open: true, loan })}
                  onDeleteLoan={handleDeleteLoan}
                />
              </div>
            </>
          ) : activeTab === 'settings' ? (
            <div className="no-print">
              <SettingsView
                totalLoans={allRows.length}
                totalCycles={db.cycles.length}
                canInstallPwa={Boolean(deferredInstallPrompt)}
                isStandalone={isStandalone}
                isCloudSynced={authSession.mode === 'supabase'}
                adminUsername={authSession.username}
                onInstallPwa={handleInstallPwa}
                onExportCSV={handleExportCSV}
                onExportJSON={() => exportDatabaseToJSON(db, collectionType)}
                onTriggerImportJSON={() => fileInputRef.current?.click()}
                onOpenCarryForward={() => setShowCarryForward(true)}
                onPrint={() => window.print()}
                onResetSampleData={handleResetSampleData}
                onLogout={onLogout}
              />
            </div>
          ) : (
            <>
              <CycleHeaderBar
                cycles={db.cycles}
                activeCycle={activeCycle}
                collectionType={collectionType}
                onSelectCycle={(cycleId) =>
                  commitDb((prev) => ({ ...prev, activeCycleId: cycleId }))
                }
                onUpdateCycleMeta={handleUpdateCycleMeta}
                onOpenCarryForward={() => setShowCarryForward(true)}
              />

              <SummaryCards
                totals={filteredTotals}
                cycleTotals={cycleTotals}
                isFiltered={isFiltered}
                activeStatusFilter={statusFilter}
                activeSortKey={sortKey}
                onSelectStatusFilter={setStatusFilter}
                onQuickCardAction={handleQuickCardAction}
              />

              {/* Search, Filter, Area Grouping & Sort Toolbar */}
              <section
                aria-label="தேடல் மற்றும் வடிகட்டி"
                className="no-print royal-card space-y-2.5 rounded-2xl p-3.5"
              >
                <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="relative w-full xl:max-w-md xl:flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#D4A359]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="பெயர், கடன் எண், செல் நம்பர், ஊர் - தெரு (தமிழ் / Tanglish)..."
                      className="w-full rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] py-2 pr-9 pl-9 text-sm text-[#FAF3E8] placeholder:text-[#A98B7A] focus:border-[#F3D59B] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="தேடலை அழி"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#D8C3B0] hover:text-[#F3D59B]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Area / Town Filter */}
                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-[#D4A359]" />
                      <span className="font-semibold text-[#CBB299]">ஊர்:</span>
                      <select
                        aria-label="ஊர் வாரியாக வடிகட்டு"
                        value={areaFilter}
                        onChange={(e) => setAreaFilter(e.target.value)}
                        className="bg-transparent font-bold text-[#FAF3E8] focus:outline-none"
                      >
                        <option value="all">அனைத்து ஊர்கள்</option>
                        {areaOptions.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                    </label>

                    {/* Group by Area Toggle */}
                    <button
                      type="button"
                      onClick={() => setGroupByArea((g) => !g)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                        groupByArea
                          ? 'border-[#F3D59B] bg-[#D4A359] text-[#2B0C0E]'
                          : 'border-[#D4A359]/30 bg-[#2B0C0E] text-[#FAF3E8] hover:border-[#D4A359]'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>ஊர் குழு</span>
                    </button>

                    {/* Sort Selector */}
                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-2.5 py-1.5 text-xs">
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#D4A359]" />
                      <span className="hidden sm:inline font-semibold text-[#CBB299]">வரிசை:</span>
                      <select
                        aria-label="வரிசைப்படுத்து"
                        value={sortKey === 'default' ? 'default' : `${sortKey}:${sortDirection}`}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'default') {
                            setSortKey('default');
                            setSortDirection('desc');
                          } else {
                            const [k, dir] = val.split(':') as [SortKey, SortDirection];
                            setSortKey(k);
                            setSortDirection(dir);
                          }
                        }}
                        className="bg-transparent font-bold text-[#FAF3E8] focus:outline-none"
                      >
                        <option value="default">இயல்பு நிலை</option>
                        <option value="remainingBalance:desc">பாக்கி (அதிகம் → குறைவு)</option>
                        <option value="remainingBalance:asc">பாக்கி (குறைவு → அதிகம்)</option>
                        <option value="totalCollected:desc">வரவு (அதிகம் → குறைவு)</option>
                        <option value="endDate:asc">முடிவு தேதி (நெருங்குவது)</option>
                        <option value="borrowerName:asc">பெயர் (அ → ஔ)</option>
                        <option value="loanNumber:asc">கடன் எண்</option>
                      </select>
                    </label>

                    {/* View Toggle (Desktop) */}
                    <div className="hidden items-center gap-1 rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] p-0.5 md:flex">
                      <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          viewMode === 'table' || viewMode === 'auto'
                            ? 'bg-[#D4A359] text-[#2B0C0E]'
                            : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
                        }`}
                      >
                        <TableProperties className="h-3.5 w-3.5" />
                        <span>பதிவேடு</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('cards')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                          viewMode === 'cards'
                            ? 'bg-[#D4A359] text-[#2B0C0E]'
                            : 'text-[#D8C3B0] hover:text-[#FAF3E8]'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>அட்டைகள்</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D4A359]/20 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {statusChips.map((chip) => {
                      const active = statusFilter === chip.key;
                      return (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={() => setStatusFilter(chip.key)}
                          className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                            active
                              ? 'border-[#F3D59B] bg-[#D4A359] text-[#2B0C0E]'
                              : 'border-[#D4A359]/30 bg-[#2B0C0E] text-[#FAF3E8] hover:border-[#D4A359]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}

                    {/* High balance sort pill */}
                    <button
                      type="button"
                      onClick={() => {
                        if (sortKey === 'remainingBalance' && sortDirection === 'desc') {
                          setSortKey('default');
                        } else {
                          setSortKey('remainingBalance');
                          setSortDirection('desc');
                        }
                      }}
                      title="அதிக பாக்கி முதல் குறைந்த பாக்கி வரை வரிசைப்படுத்து"
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                        sortKey === 'remainingBalance' && sortDirection === 'desc'
                          ? 'border-[#F3D59B] bg-[#D4A359] text-[#2B0C0E]'
                          : 'border-[#D4A359]/45 bg-[#D4A359]/15 text-[#F3D59B] hover:bg-[#D4A359]/25'
                      }`}
                    >
                      அதிக பாக்கி
                    </button>
                  </div>

                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                        setAreaFilter('all');
                      }}
                      className="text-xs font-bold text-[#F3D59B] hover:text-white hover:underline"
                    >
                      அனைத்து வடிகட்டிகளையும் அழி
                    </button>
                  )}
                </div>
              </section>

              {/* Ledger Content or Empty State */}
              {filteredAndSortedRows.length === 0 ? (
                <div className="royal-card rounded-2xl border border-dashed border-[#D4A359]/40 px-6 py-12 text-center">
                  <p className="text-base font-bold text-[#F3D59B]">
                    {allRows.length === 0
                      ? 'இந்தச் சுழற்சியில் கடன் கணக்குகள் எதுவும் இல்லை'
                      : 'தேடிய விவரத்திற்குக் கடன் கணக்குகள் இல்லை'}
                  </p>
                  <p className="mt-1 text-xs text-[#D8C3B0]">
                    {allRows.length === 0
                      ? 'புதிய கடன் சேர்க்க "+ புதிய கடன்" பொத்தானை அழுத்தவும்.'
                      : 'வேறொரு பெயர், கடன் எண், ஊர் அல்லது Tanglish வார்த்தையை முயற்சிக்கவும்.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {isFiltered && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setStatusFilter('all');
                          setAreaFilter('all');
                        }}
                        className="rounded-xl border border-[#D4A359]/35 bg-[#2B0C0E] px-4 py-2 text-xs font-bold text-[#FAF3E8] hover:border-[#D4A359]"
                      >
                        வடிகட்டியை அழி
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLoanFormState({ open: true })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-4 py-2 text-xs font-extrabold text-[#2B0C0E]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>புதிய கடன் சேர்</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Desktop Ledger Table */}
                  <div
                    className={
                      viewMode === 'cards'
                        ? 'hidden print:block'
                        : viewMode === 'table'
                        ? 'block'
                        : 'hidden md:block print:block'
                    }
                  >
                    <LedgerTableDesktop
                      rows={filteredAndSortedRows}
                      cycle={activeCycle}
                      collectionType={collectionType}
                      selectedLoanId={selectedLoanIdForHighlight}
                      sortKey={sortKey}
                      sortDirection={sortDirection}
                      groupByArea={groupByArea}
                      onToggleSort={handleToggleSort}
                      onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
                      onClickSlot={(loanId, slotNumber) =>
                        setActiveSlotTarget({ loanId, slotNumber })
                      }
                      onEditLoan={(loan) => setLoanFormState({ open: true, loan })}
                      onDeleteLoan={handleDeleteLoan}
                    />
                  </div>

                  {/* Mobile Field-Entry Cards */}
                  <div
                    className={
                      viewMode === 'cards'
                        ? 'no-print block'
                        : viewMode === 'table'
                        ? 'hidden'
                        : 'no-print block md:hidden'
                    }
                  >
                    <LedgerCardsMobile
                      rows={filteredAndSortedRows}
                      cycle={activeCycle}
                      collectionType={collectionType}
                      selectedLoanId={selectedLoanIdForHighlight}
                      groupByArea={groupByArea}
                      onSelectBorrower={(loanId) => setSelectedBorrowerId(loanId)}
                      onClickSlot={(loanId, slotNumber) =>
                        setActiveSlotTarget({ loanId, slotNumber })
                      }
                      onEditLoan={(loan) => setLoanFormState({ open: true, loan })}
                      onDeleteLoan={handleDeleteLoan}
                    />
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickCollection={() => setShowQuickCollection(true)}
      />

      {/* Quick Collection Picker Modal */}
      {showQuickCollection && (
        <QuickCollectionModal
          rows={allRows}
          onPickSlot={(loanId, slotNumber) =>
            setActiveSlotTarget({ loanId, slotNumber })
          }
          onClose={() => setShowQuickCollection(false)}
        />
      )}

      {/* Borrower Detail Drawer */}
      {selectedBorrowerRow && (
        <BorrowerDetailDrawer
          loan={selectedBorrowerRow.loan}
          activeCycle={activeCycle}
          activeEntry={selectedBorrowerRow.entry}
          activeSummary={selectedBorrowerRow.summary}
          status={selectedBorrowerRow.status}
          cycles={db.cycles}
          entriesByCycle={db.entriesByCycle}
          onSelectCycle={(cycleId) =>
            commitDb((prev) => ({ ...prev, activeCycleId: cycleId }))
          }
          onOpenSlot={(loanId, slotNumber) =>
            setActiveSlotTarget({ loanId, slotNumber })
          }
          onEditLoan={(loan) => setLoanFormState({ open: true, loan })}
          onDeleteLoan={handleDeleteLoan}
          onClose={() => setSelectedBorrowerId(null)}
        />
      )}

      {/* Slot 1-15 Quick Entry Side Drawer */}
      {activeSlotLoan && activeSlotEntry && activeSlotTarget && (
        <SlotQuickModal
          loan={activeSlotLoan}
          entry={activeSlotEntry}
          initialSlotNumber={activeSlotTarget.slotNumber}
          onSaveSlot={handleSaveSlot}
          onClose={() => setActiveSlotTarget(null)}
        />
      )}

      {/* Add / Edit Loan Modal */}
      {loanFormState.open && (
        <LoanFormModal
          existingLoan={loanFormState.loan}
          collectionType={collectionType}
          currentCycleOpeningBalance={
            loanFormState.loan
              ? (db.entriesByCycle[activeCycle.id]?.[loanFormState.loan.id]?.openingBalance ??
                  loanFormState.loan.initialBalance)
              : undefined
          }
          suggestedLoanNumber={suggestedLoanNumber}
          onSave={handleSaveLoan}
          onClose={() => setLoanFormState({ open: false })}
        />
      )}

      {/* Carry Forward Modal */}
      {showCarryForward && (
        <CarryForwardModal
          currentCycle={activeCycle}
          activeCount={activeNonSettledCount}
          settledCount={settledRowCount}
          totalRemainingToCarry={cycleTotals.totalRemaining}
          onConfirm={handleCarryForward}
          onClose={() => setShowCarryForward(false)}
        />
      )}

      {/* Tamil Confirmation Dialog */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDialog(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#D4A359]/45 bg-[#421518] p-5 text-[#FAF3E8] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#F3D59B]">{confirmDialog.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#D8C3B0]">
              {confirmDialog.message}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="rounded-xl border border-[#D4A359]/30 bg-[#2B0C0E] px-3.5 py-2 text-xs font-bold text-[#FAF3E8] hover:bg-[#361013]"
              >
                ரத்து செய்
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="rounded-xl bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-3.5 py-2 text-xs font-extrabold text-[#2B0C0E] hover:brightness-105"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification with Optional Undo */}
      {toast && (
        <div
          role="status"
          className="no-print animate-toast-in fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-xl border border-[#D4A359]/50 bg-[#361013] px-4 py-2.5 text-xs font-bold text-[#FAF3E8] shadow-2xl md:bottom-4"
        >
          <span>{toast.message}</span>
          {toast.undoDb && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#D4A359] to-[#F3D59B] px-2.5 py-1 text-[11px] font-extrabold text-[#2B0C0E] transition hover:brightness-105"
            >
              <Undo2 className="h-3 w-3" />
              <span>செயல்தவிர்</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
