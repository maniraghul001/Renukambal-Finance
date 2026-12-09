import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  CollectionCycle,
  CollectionSlot,
  CollectionType,
  CycleLedgerEntry,
  LedgerDatabase,
  LoanRecord,
} from '../types/ledger';
import { sanitizeDatabase } from './ledgerStorage';

interface DbLoanRow {
  user_id: string;
  id: string;
  collection_type: string;
  loan_number: string;
  area_street: string;
  borrower_name: string;
  phone: string;
  occupation: string;
  start_date: string;
  end_date: string;
  principal_amount: number;
  initial_balance: number;
  search_tags: string | null;
  created_at: string;
  updated_at?: string;
}

interface DbCycleRow {
  user_id: string;
  id: string;
  kizhamai: string;
  maatham: string;
  varudam: number;
  order_index: number;
  is_active: boolean;
  created_at: string;
}

interface DbEntryRow {
  user_id: string;
  cycle_id: string;
  loan_id: string;
  opening_balance: number;
  slots: CollectionSlot[];
  updated_at?: string;
}

let syncChain: Promise<boolean> = Promise.resolve(true);

export async function loadLedgerFromSupabase(
  userId: string
): Promise<LedgerDatabase | null> {
  if (!isSupabaseConfigured || !supabase || !userId) return null;

  try {
    const [loansRes, cyclesRes, entriesRes] = await Promise.all([
      supabase.from('loans').select('*').eq('user_id', userId),
      supabase
        .from('collection_cycles')
        .select('*')
        .eq('user_id', userId)
        .order('order_index', { ascending: true }),
      supabase.from('cycle_entries').select('*').eq('user_id', userId),
    ]);

    if (loansRes.error || cyclesRes.error || entriesRes.error) {
      return null;
    }

    const dbLoans = (loansRes.data ?? []) as DbLoanRow[];
    const dbCycles = (cyclesRes.data ?? []) as DbCycleRow[];
    const dbEntries = (entriesRes.data ?? []) as DbEntryRow[];

    if (dbLoans.length === 0 && dbCycles.length === 0) {
      return null;
    }

    const loans: LoanRecord[] = dbLoans.map((row) => ({
      id: row.id,
      collectionType: (row.collection_type === 'monthly'
        ? 'monthly'
        : 'weekly') as CollectionType,
      loanNumber: row.loan_number,
      areaStreet: row.area_street,
      borrowerName: row.borrower_name,
      phone: row.phone,
      occupation: row.occupation,
      startDate: row.start_date,
      endDate: row.end_date,
      principalAmount: Number(row.principal_amount) || 0,
      initialBalance: Number(row.initial_balance) || 0,
      searchTags: row.search_tags ?? undefined,
      createdAt: row.created_at,
    }));

    const cycles: CollectionCycle[] = dbCycles.map((row) => ({
      id: row.id,
      kizhamai: row.kizhamai,
      maatham: row.maatham,
      varudam: Number(row.varudam) || new Date().getFullYear(),
      orderIndex: Number(row.order_index) || 1,
      createdAt: row.created_at,
    }));

    const activeRow = dbCycles.find((c) => c.is_active) ?? dbCycles[dbCycles.length - 1];
    const entriesByCycle: Record<string, Record<string, CycleLedgerEntry>> = {};

    for (const cycle of cycles) {
      entriesByCycle[cycle.id] = {};
    }

    for (const entry of dbEntries) {
      if (!entriesByCycle[entry.cycle_id]) {
        entriesByCycle[entry.cycle_id] = {};
      }
      entriesByCycle[entry.cycle_id][entry.loan_id] = {
        loanId: entry.loan_id,
        openingBalance: Number(entry.opening_balance) || 0,
        slots: Array.isArray(entry.slots) ? entry.slots : [],
      };
    }

    return sanitizeDatabase({
      version: 2,
      loans,
      cycles,
      entriesByCycle,
      activeCycleId: activeRow?.id,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return null;
  }
}

async function performPushToSupabase(
  userId: string,
  db: LedgerDatabase
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase || !userId) return false;

  try {
    const nowIso = new Date().toISOString();

    const cycleRows: DbCycleRow[] = db.cycles.map((c) => ({
      user_id: userId,
      id: c.id,
      kizhamai: c.kizhamai,
      maatham: c.maatham,
      varudam: c.varudam,
      order_index: c.orderIndex,
      is_active: c.id === db.activeCycleId,
      created_at: c.createdAt || nowIso,
    }));

    const loanRows: DbLoanRow[] = db.loans.map((l) => ({
      user_id: userId,
      id: l.id,
      collection_type: l.collectionType,
      loan_number: l.loanNumber,
      area_street: l.areaStreet,
      borrower_name: l.borrowerName,
      phone: l.phone,
      occupation: l.occupation,
      start_date: l.startDate,
      end_date: l.endDate,
      principal_amount: l.principalAmount,
      initial_balance: l.initialBalance,
      search_tags: l.searchTags ?? null,
      created_at: l.createdAt || nowIso,
      updated_at: nowIso,
    }));

    const entryRows: DbEntryRow[] = [];
    for (const [cycleId, loanMap] of Object.entries(db.entriesByCycle)) {
      if (!db.cycles.some((c) => c.id === cycleId)) continue;
      for (const [loanId, entry] of Object.entries(loanMap)) {
        if (!db.loans.some((l) => l.id === loanId)) continue;
        entryRows.push({
          user_id: userId,
          cycle_id: cycleId,
          loan_id: loanId,
          opening_balance: entry.openingBalance,
          slots: entry.slots,
          updated_at: nowIso,
        });
      }
    }

    if (cycleRows.length > 0) {
      const { error } = await supabase
        .from('collection_cycles')
        .upsert(cycleRows, { onConflict: 'user_id,id' });
      if (error) return false;
    }

    if (loanRows.length > 0) {
      const { error } = await supabase
        .from('loans')
        .upsert(loanRows, { onConflict: 'user_id,id' });
      if (error) return false;
    }

    if (entryRows.length > 0) {
      const { error } = await supabase
        .from('cycle_entries')
        .upsert(entryRows, { onConflict: 'user_id,cycle_id,loan_id' });
      if (error) return false;
    }

    // Prune deleted loans or cycles cleanly (cascades cycle_entries)
    const [existingLoansRes, existingCyclesRes] = await Promise.all([
      supabase.from('loans').select('id').eq('user_id', userId),
      supabase.from('collection_cycles').select('id').eq('user_id', userId),
    ]);

    const currentLoanIds = new Set(db.loans.map((l) => l.id));
    const loansToDelete = (existingLoansRes.data ?? [])
      .map((r) => String((r as { id: string }).id))
      .filter((id) => !currentLoanIds.has(id));
    if (loansToDelete.length > 0) {
      await supabase
        .from('loans')
        .delete()
        .eq('user_id', userId)
        .in('id', loansToDelete);
    }

    const currentCycleIds = new Set(db.cycles.map((c) => c.id));
    const cyclesToDelete = (existingCyclesRes.data ?? [])
      .map((r) => String((r as { id: string }).id))
      .filter((id) => !currentCycleIds.has(id));
    if (cyclesToDelete.length > 0) {
      await supabase
        .from('collection_cycles')
        .delete()
        .eq('user_id', userId)
        .in('id', cyclesToDelete);
    }

    return true;
  } catch {
    return false;
  }
}

export function pushLedgerToSupabase(
  userId: string,
  db: LedgerDatabase
): Promise<boolean> {
  syncChain = syncChain.then(() => performPushToSupabase(userId, db));
  return syncChain;
}
