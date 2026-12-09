export type SlotStatus = 'pending' | 'paid' | 'partial' | 'missed';

export type LoanStatusKey = 'active' | 'due_soon' | 'overdue' | 'settled' | 'overpaid';

export type CollectionType = 'weekly' | 'monthly';

export interface CollectionSlot {
  slotNumber: number; // 1 to 15 (weekly) or 1 to 12 (monthly)
  amount: number | null;
  date?: string; // ISO YYYY-MM-DD
  note?: string;
  status: SlotStatus;
}

export interface LoanRecord {
  id: string;
  collectionType: CollectionType; // 'weekly' (வாராந்திர) | 'monthly' (மாதாந்திர)
  loanNumber: string; // கடன் எண் (KL-101 / ML-101)
  areaStreet: string; // ஊர் - தெரு
  borrowerName: string; // கடன் பெற்றவர் பெயர்
  phone: string; // செல் நம்பர்
  occupation: string; // தொழில் - வேலை
  startDate: string; // கடன் பெற்ற தேதி (YYYY-MM-DD)
  endDate: string; // கடன் முடிவு தேதி (YYYY-MM-DD)
  principalAmount: number; // கடன் தொகை
  initialBalance: number; // ந.புள்ளி / நடப்பு பாக்கி (ஆரம்ப பாக்கி)
  searchTags?: string; // கூடுதல் தேடல் குறிப்பு / Tanglish
  createdAt: string;
}

export interface CollectionCycle {
  id: string;
  kizhamai: string; // கிழமை
  maatham: string; // மாதம்
  varudam: number; // வருடம்
  orderIndex: number;
  createdAt: string;
}

export interface CycleLedgerEntry {
  loanId: string;
  openingBalance: number; // முன்பாக்கி
  slots: CollectionSlot[]; // 15 slots (1..15)
}

export interface EntrySummary {
  openingBalance: number; // முன்பாக்கி
  totalCollected: number; // வரவு
  rawBalance: number; // முன்பாக்கி - வரவு (can be negative if overpaid)
  remainingBalance: number; // பாக்கி (clamped >= 0)
  overpaidAmount: number; // அதிக வரவு
  isSettled: boolean; // முடிந்தது
  isOverpaid: boolean; // அதிக வரவு
  paidSlotCount: number; // கட்டணத் தவணை எண்ணிக்கை
}

export interface LedgerDatabase {
  version: number;
  loans: LoanRecord[];
  cycles: CollectionCycle[];
  entriesByCycle: Record<string, Record<string, CycleLedgerEntry>>;
  activeCycleId: string;
  updatedAt: string;
}
