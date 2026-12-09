import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Download,
  FileJson,
  IndianRupee,
  Landmark,
  Layers,
  LayoutGrid,
  LogOut,
  MapPin,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Smartphone,
  TableProperties,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { createSampleDatabase } from './data/sampleData';
import {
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
import { LedgerCardsMobile } from './components/LedgerCardsMobile';
import { LedgerRowData, LedgerTableDesktop } from './components/LedgerTableDesktop';
import { LoanFormModal } from './components/LoanFormModal';
import { LoginPage } from './components/LoginPage';
import { QuickCollectionModal } from './components/QuickCollectionModal';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SlotQuickModal } from './components/SlotQuickModal';
import { SummaryCards } from './components/SummaryCards';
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

  if (authChecking && !authSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-sm font-bold text-[#5B1424]">
        சரிபார்க்கப்படுகிறது...
      </div>
    );
  }

  if (!authSession) {
    return <LoginPage onLoginSuccess={(session) => setAuthSession(session)} />;
  }

  return (
    <LedgerDashboard
      authSession={authSession}
      onLogout={() => {
        void handleLogout();
      }}
    />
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
  const [activeTab, setActiveTab] = useState<AppTabKey>('ledger');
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
        if (remoteDb) {
          setDb(remoteDb);
          void saveLedgerDatabase(remoteDb);
        } else {
          void pushLedgerToSupabase(authSession.userId, localLoaded);
        }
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
      title: 'மாதிரி தரவை மீட்டமைக்கவா?',
      message:
        'தற்போதுள்ள பதிவுகள் அனைத்தும் நீக்கப்பட்டு, ஆரம்ப மாதிரி தமிழ் கடன் தரவுகள் ஏற்றப்படும்.',
      confirmLabel: 'ஆம், மீட்டமை',
      danger: true,
      onConfirm: () => {
        const fresh = createSampleDatabase();
        commitDb(
          () => fresh,
          'மாதிரி தமிழ் கடன் தரவுகள் மீட்டமைக்கப்பட்டன',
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
    <div className="min-h-screen overflow-x-hidden bg-[#FAF7F2] text-[#1F1718]">
      {/* Deep Maroon Top App Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#C9972C]/35 bg-[#5B1424] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#C9972C] bg-[#430E1A] shadow-sm sm:h-12 sm:w-12">
              <img
                src="/logo.png"
                alt="ரேணுகாம்பாள் பைனான்ஸ் இலச்சினை"
                className="h-full w-full object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <span
                className="hidden h-full w-full items-center justify-center text-[#E5C77D]"
                aria-hidden="true"
              >
                <Landmark className="h-5 w-5" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {BRAND_NAME_TAMIL}
                </h1>
                <span className="hidden rounded-full bg-[#C9972C] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F1718] sm:inline-block">
                  கடன் &amp; வசூல் கணக்கு
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-[#F2DFB5]">
                {BRAND_SUBTITLE_TAMIL}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Desktop App Section Tabs */}
            <div className="hidden items-center gap-1 rounded-lg border border-[#E5C77D]/30 bg-[#430E1A]/80 p-0.5 md:flex">
              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                  activeTab === 'ledger'
                    ? 'bg-[#C9972C] text-[#1F1718]'
                    : 'text-[#F5E7C9] hover:text-white'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>பதிவேடு</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQuickCollection(true)}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold text-[#F5E7C9] transition hover:bg-[#5B1424] hover:text-white"
              >
                <IndianRupee className="h-3.5 w-3.5 text-[#E5C77D]" />
                <span>வசூல் பதிவு</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                  activeTab === 'reports'
                    ? 'bg-[#C9972C] text-[#1F1718]'
                    : 'text-[#F5E7C9] hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>அறிக்கைகள்</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                  activeTab === 'settings'
                    ? 'bg-[#C9972C] text-[#1F1718]'
                    : 'text-[#F5E7C9] hover:text-white'
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                <span>அமைப்புகள்</span>
              </button>
            </div>

            {deferredInstallPrompt && !isStandalone && (
              <button
                type="button"
                onClick={handleInstallPwa}
                title="செயலியாக நிறுவு"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5C77D] bg-[#430E1A] px-2.5 py-2 text-xs font-bold text-[#F5D88E] transition hover:bg-[#350A14]"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">செயலி நிறுவு</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCSV}
              title="CSV பதிவிறக்கம்"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5C77D]/35 bg-[#430E1A]/60 px-2.5 py-2 text-xs font-bold text-white transition hover:border-[#C9972C] hover:bg-[#430E1A] sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5 text-[#E5C77D]" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => exportDatabaseToJSON(db, collectionType)}
              title="JSON காப்புப் பிரதி"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5C77D]/35 bg-[#430E1A]/60 px-2.5 py-2 text-xs font-bold text-white transition hover:border-[#C9972C] hover:bg-[#430E1A] lg:inline-flex"
            >
              <FileJson className="h-3.5 w-3.5 text-[#E5C77D]" />
              <span>JSON காப்பு</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="JSON இறக்குமதி"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5C77D]/35 bg-[#430E1A]/60 px-2.5 py-2 text-xs font-bold text-white transition hover:border-[#C9972C] hover:bg-[#430E1A] xl:inline-flex"
            >
              <Upload className="h-3.5 w-3.5 text-[#E5C77D]" />
              <span>இறக்குமதி</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJSON}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => window.print()}
              title="அச்சுப் படிவம்"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5C77D]/35 bg-[#430E1A]/60 px-2.5 py-2 text-xs font-bold text-white transition hover:border-[#C9972C] hover:bg-[#430E1A] sm:inline-flex"
            >
              <Printer className="h-3.5 w-3.5 text-[#E5C77D]" />
              <span>அச்சு</span>
            </button>

            <button
              type="button"
              onClick={handleResetSampleData}
              title="மாதிரி தரவை மீட்டமை"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5C77D]/35 bg-[#430E1A]/60 px-2.5 py-2 text-xs font-bold text-[#F2DFB5] transition hover:border-[#C9972C] hover:bg-[#430E1A] xl:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>மீட்டமை</span>
            </button>

            <button
              type="button"
              onClick={() => setLoanFormState({ open: true })}
              className="hidden items-center gap-1.5 rounded-lg bg-[#C9972C] px-3.5 py-2 text-xs font-extrabold text-[#1F1718] shadow-xs transition hover:bg-[#DFAD3D] active:scale-[0.99] md:inline-flex"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>புதிய கடன்</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              title={`வெளியேறு (${authSession.username})`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5C77D]/60 bg-[#430E1A] px-3 py-2 text-xs font-extrabold text-[#F5D88E] shadow-xs transition hover:border-[#C9972C] hover:bg-[#350A14] hover:text-white active:scale-[0.99]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#C9972C]" />
              <span>வெளியேறு</span>
            </button>
          </div>
        </div>
      </header>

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
      <main className="mx-auto w-full max-w-[1680px] overflow-x-hidden space-y-4 px-4 pt-4 pb-24 sm:px-6 sm:pt-5 md:pb-6">
        {/* Weekly vs Monthly Ledger Switcher */}
        <section
          aria-label="வசூல் முறை தேர்வு"
          className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8DFD5] bg-white p-1.5 shadow-2xs"
        >
          <div className="grid w-full grid-cols-2 gap-1.5 sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setCollectionType('weekly');
                setAreaFilter('all');
                setSelectedBorrowerId(null);
                setActiveSlotTarget(null);
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                collectionType === 'weekly'
                  ? 'border-[#C9972C] bg-[#5B1424] text-white shadow-xs'
                  : 'border-transparent bg-[#FAF7F2] text-[#1F1718] hover:border-[#E5C77D] hover:bg-[#FFF9EB]'
              }`}
            >
              <span>வாராந்திர வசூல்</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  collectionType === 'weekly'
                    ? 'bg-[#C9972C] text-[#1F1718]'
                    : 'border border-[#E8DFD5] bg-white text-[#5B1424]'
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
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                collectionType === 'monthly'
                  ? 'border-[#C9972C] bg-[#5B1424] text-white shadow-xs'
                  : 'border-transparent bg-[#FAF7F2] text-[#1F1718] hover:border-[#E5C77D] hover:bg-[#FFF9EB]'
              }`}
            >
              <span>மாதாந்திர வசூல்</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  collectionType === 'monthly'
                    ? 'bg-[#C9972C] text-[#1F1718]'
                    : 'border border-[#E8DFD5] bg-white text-[#5B1424]'
                }`}
              >
                {monthlyLoanCount}
              </span>
            </button>
          </div>

          <div className="hidden items-center gap-2 pr-2 text-xs font-semibold text-[#655859] md:flex">
            <span>
              {collectionType === 'monthly'
                ? '12 மாத தவணைப் பதிவேடு (ML)'
                : '15 வார தவணைப் பதிவேடு (KL)'}
            </span>
          </div>
        </section>

        {activeTab === 'reports' ? (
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
            {/* Keep Desktop Ledger Table printable even when triggered from Reports tab */}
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
              onExportJSON={() => exportDatabaseToJSON(db, collectionType)}
              onTriggerImportJSON={() => fileInputRef.current?.click()}
              onOpenCarryForward={() => setShowCarryForward(true)}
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
          className="no-print space-y-2.5 rounded-xl border border-[#E8DFD5] bg-white p-3 shadow-xs"
        >
          <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-md xl:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#655859]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="பெயர், கடன் எண், செல் நம்பர், ஊர் - தெரு (தமிழ் / Tanglish)..."
                className="w-full rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] py-2 pr-9 pl-9 text-sm text-[#1F1718] placeholder:text-[#655859]/70 focus:border-[#5B1424] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="தேடலை அழி"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#655859] hover:text-[#5B1424]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Area / Town Filter */}
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] px-2.5 py-1.5 text-xs">
                <MapPin className="h-3.5 w-3.5 text-[#5B1424]" />
                <span className="font-semibold text-[#655859]">ஊர்:</span>
                <select
                  aria-label="ஊர் வாரியாக வடிகட்டு"
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                  className="bg-transparent font-bold text-[#1F1718] focus:outline-none"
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  groupByArea
                    ? 'border-[#5B1424] bg-[#5B1424] text-white'
                    : 'border-[#E8DFD5] bg-[#FAF7F2] text-[#1F1718] hover:border-[#C9972C]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>ஊர் குழு</span>
              </button>

              {/* Sort Selector */}
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] px-2.5 py-1.5 text-xs">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#C9972C]" />
                <span className="hidden sm:inline font-semibold text-[#655859]">வரிசை:</span>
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
                  className="bg-transparent font-bold text-[#1F1718] focus:outline-none"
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
              <div className="hidden items-center gap-1 rounded-lg border border-[#E8DFD5] bg-[#FAF7F2] p-0.5 md:flex">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                    viewMode === 'table' || viewMode === 'auto'
                      ? 'bg-white text-[#5B1424] shadow-2xs ring-1 ring-[#E8DFD5]'
                      : 'text-[#655859] hover:text-[#1F1718]'
                  }`}
                >
                  <TableProperties className="h-3.5 w-3.5" />
                  <span>பதிவேடு</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                    viewMode === 'cards'
                      ? 'bg-white text-[#5B1424] shadow-2xs ring-1 ring-[#E8DFD5]'
                      : 'text-[#655859] hover:text-[#1F1718]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>அட்டைகள்</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8DFD5]/70 pt-2">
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
                        ? 'border-[#5B1424] bg-[#5B1424] text-white'
                        : 'border-[#E8DFD5] bg-[#FAF7F2] text-[#1F1718] hover:border-[#C9972C] hover:bg-[#FFF9EB]'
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
                    ? 'border-[#C9972C] bg-[#C9972C] text-[#1F1718]'
                    : 'border-[#E5C77D] bg-[#FFF9EB] text-[#5B1424] hover:border-[#C9972C]'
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
                className="text-xs font-bold text-[#5B1424] hover:text-[#430E1A] hover:underline"
              >
                அனைத்து வடிகட்டிகளையும் அழி
              </button>
            )}
          </div>
        </section>

        {/* Ledger Content or Empty State */}
        {filteredAndSortedRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CBBF] bg-white px-6 py-12 text-center">
            <p className="text-base font-bold text-[#1F1718]">
              {allRows.length === 0
                ? 'இந்தச் சுழற்சியில் கடன் கணக்குகள் எதுவும் இல்லை'
                : 'தேடிய விவரத்திற்குக் கடன் கணக்குகள் இல்லை'}
            </p>
            <p className="mt-1 text-xs text-[#655859]">
              {allRows.length === 0
                ? 'புதிய கடன் சேர்க்கவும் அல்லது மாதிரி தரவை மீட்டமைக்கவும்.'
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
                  className="rounded-lg border border-[#E8DFD5] bg-white px-4 py-2 text-xs font-bold text-[#1F1718] hover:bg-[#FAF7F2]"
                >
                  வடிகட்டியை அழி
                </button>
              )}
              <button
                type="button"
                onClick={() => setLoanFormState({ open: true })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B1424] px-4 py-2 text-xs font-bold text-white hover:bg-[#430E1A]"
              >
                <Plus className="h-4 w-4 text-[#E5C77D]" />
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

      {/* Fixed Mobile Bottom Navigation Bar (5 Tabs) */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickCollection={() => setShowQuickCollection(true)}
        onOpenNewLoan={() => setLoanFormState({ open: true })}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1718]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setConfirmDialog(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#E8DFD5] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#1F1718]">{confirmDialog.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#655859]">
              {confirmDialog.message}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="rounded-lg border border-[#E8DFD5] bg-white px-3.5 py-2 text-xs font-bold text-[#1F1718] hover:bg-[#FAF7F2]"
              >
                ரத்து செய்
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="rounded-lg bg-[#5B1424] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#430E1A]"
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
          className="no-print animate-toast-in fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-xl border border-[#C9972C]/40 bg-[#5B1424] px-4 py-2.5 text-xs font-bold text-white shadow-xl md:bottom-4"
        >
          <span>{toast.message}</span>
          {toast.undoDb && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C9972C] px-2.5 py-1 text-[11px] font-extrabold text-[#1F1718] transition hover:bg-[#E5C77D]"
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
