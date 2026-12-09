import { LedgerDatabase, LoanRecord } from '../types/ledger';
import { createEmptySlots, getSlotCount } from '../utils/calculations';

export function createSampleDatabase(): LedgerDatabase {
  const prevCycleId = 'cycle-2026-11';
  const currentCycleId = 'cycle-2026-12';

  const loans: LoanRecord[] = [
    // Weekly Loans (வாராந்திர வசூல் — 15 slots)
    {
      id: 'loan-101',
      collectionType: 'weekly',
      loanNumber: 'KL-101',
      areaStreet: 'மதுரை - தெற்கு மாசி வீதி',
      borrowerName: 'முருகன் செல்லப்பா',
      phone: '98421 45120',
      occupation: 'பழ வியாபாரம்',
      startDate: '2026-09-15',
      endDate: '2027-01-15',
      principalAmount: 30000,
      initialBalance: 30000,
      searchTags: 'murugan chellappa madurai south masi',
      createdAt: '2026-09-15T09:00:00.000Z',
    },
    {
      id: 'loan-102',
      collectionType: 'weekly',
      loanNumber: 'KL-102',
      areaStreet: 'மதுரை - கோரிப்பாளையம்',
      borrowerName: 'லட்சுமி நாராயணன்',
      phone: '94432 78210',
      occupation: 'தையல் கடை',
      startDate: '2026-09-20',
      endDate: '2026-12-18', // Due soon
      principalAmount: 20000,
      initialBalance: 20000,
      searchTags: 'lakshmi narayanan goripalayam tailoring',
      createdAt: '2026-09-20T09:00:00.000Z',
    },
    {
      id: 'loan-103',
      collectionType: 'weekly',
      loanNumber: 'KL-103',
      areaStreet: 'திருச்சி - தில்லை நகர்',
      borrowerName: 'கார்த்திகேயன் சுந்தரம்',
      phone: '97890 11234',
      occupation: 'காய்கறி மண்டி',
      startDate: '2026-08-10',
      endDate: '2026-11-30', // Overdue
      principalAmount: 50000,
      initialBalance: 50000,
      searchTags: 'karthikeyan sundaram trichy thillai nagar',
      createdAt: '2026-08-10T09:00:00.000Z',
    },
    {
      id: 'loan-104',
      collectionType: 'weekly',
      loanNumber: 'KL-104',
      areaStreet: 'கோவை - காந்திபுரம் 3வது தெரு',
      borrowerName: 'செல்வம் பழனிசாமி',
      phone: '99441 66789',
      occupation: 'ஆட்டோ ஓட்டுநர்',
      startDate: '2026-10-01',
      endDate: '2027-02-01',
      principalAmount: 25000,
      initialBalance: 25000,
      searchTags: 'selvam palanisamy coimbatore gandhipuram',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
    {
      id: 'loan-105',
      collectionType: 'weekly',
      loanNumber: 'KL-105',
      areaStreet: 'சேலம் - அம்மாபேட்டை',
      borrowerName: 'மீனாட்சி சுப்பிரமணியன்',
      phone: '96005 33412',
      occupation: 'பூக்கடை',
      startDate: '2026-08-25',
      endDate: '2026-12-05',
      principalAmount: 15000,
      initialBalance: 15000,
      searchTags: 'meenakshi subramanian salem ammapettai',
      createdAt: '2026-08-25T09:00:00.000Z',
    },
    {
      id: 'loan-106',
      collectionType: 'weekly',
      loanNumber: 'KL-106',
      areaStreet: 'தஞ்சாவூர் - கீழவாசல்',
      borrowerName: 'ராஜா முகமது',
      phone: '98940 55890',
      occupation: 'மளிகைக் கடை',
      startDate: '2026-10-12',
      endDate: '2027-03-12',
      principalAmount: 40000,
      initialBalance: 40000,
      searchTags: 'raja mohamed thanjavur keelavasal',
      createdAt: '2026-10-12T09:00:00.000Z',
    },
    {
      id: 'loan-107',
      collectionType: 'weekly',
      loanNumber: 'KL-107',
      areaStreet: 'மதுரை - அண்ணா நகர்',
      borrowerName: 'அருண்குமார் வடிவேல்',
      phone: '93456 89012',
      occupation: 'இருசக்கர வாகன பழுதுபார்ப்பு',
      startDate: '2026-09-05',
      endDate: '2026-12-15', // Due soon
      principalAmount: 35000,
      initialBalance: 35000,
      searchTags: 'arunkumar vadivel anna nagar madurai',
      createdAt: '2026-09-05T09:00:00.000Z',
    },
    {
      id: 'loan-108',
      collectionType: 'weekly',
      loanNumber: 'KL-108',
      areaStreet: 'ஈரோடு - பெருந்துறை சாலை',
      borrowerName: 'கவிதா ரமேஷ்',
      phone: '97150 22987',
      occupation: 'நெசவுத் தொழில்',
      startDate: '2026-10-20',
      endDate: '2027-02-20',
      principalAmount: 45000,
      initialBalance: 45000,
      searchTags: 'kavitha ramesh erode perundurai',
      createdAt: '2026-10-20T09:00:00.000Z',
    },

    // Monthly Loans (மாதாந்திர வசூல் — 12 slots)
    {
      id: 'mloan-101',
      collectionType: 'monthly',
      loanNumber: 'ML-101',
      areaStreet: 'மதுரை - கே.கே. நகர்',
      borrowerName: 'சுரேஷ் குமார்',
      phone: '98425 77110',
      occupation: 'நகைப் பட்டறை',
      startDate: '2026-09-01',
      endDate: '2027-09-01',
      principalAmount: 120000,
      initialBalance: 120000,
      searchTags: 'suresh kumar madurai kk nagar jewellery',
      createdAt: '2026-09-01T09:00:00.000Z',
    },
    {
      id: 'mloan-102',
      collectionType: 'monthly',
      loanNumber: 'ML-102',
      areaStreet: 'திருச்சி - ஸ்ரீரங்கம்',
      borrowerName: 'வள்ளி முத்துசாமி',
      phone: '94430 88221',
      occupation: 'புடவை வியாபாரம்',
      startDate: '2026-06-15',
      endDate: '2026-12-20', // Due soon
      principalAmount: 60000,
      initialBalance: 60000,
      searchTags: 'valli muthusamy trichy srirangam saree',
      createdAt: '2026-06-15T09:00:00.000Z',
    },
    {
      id: 'mloan-103',
      collectionType: 'monthly',
      loanNumber: 'ML-103',
      areaStreet: 'கோவை - ஆர்.எஸ். புரம்',
      borrowerName: 'பிரபு தேவா',
      phone: '97865 33990',
      occupation: 'எலக்ட்ரானிக்ஸ் கடை',
      startDate: '2025-11-15',
      endDate: '2026-11-15', // Overdue
      principalAmount: 100000,
      initialBalance: 100000,
      searchTags: 'prabhu deva coimbatore rs puram electronics',
      createdAt: '2025-11-15T09:00:00.000Z',
    },
    {
      id: 'mloan-104',
      collectionType: 'monthly',
      loanNumber: 'ML-104',
      areaStreet: 'சேலம் - 4 ரோடு',
      borrowerName: 'கலைவாணி செந்தில்',
      phone: '96001 44556',
      occupation: 'அழகு நிலையம்',
      startDate: '2026-01-10',
      endDate: '2026-12-05',
      principalAmount: 50000,
      initialBalance: 50000,
      searchTags: 'kalaivani senthil salem 4 road parlour',
      createdAt: '2026-01-10T09:00:00.000Z',
    },
  ];

  const makeSlots = (
    entries: Array<{
      slot: number;
      amount: number | null;
      status?: 'paid' | 'partial' | 'missed' | 'pending';
      date?: string;
      note?: string;
    }>,
    slotCount: number = getSlotCount('weekly')
  ) => {
    const slots = createEmptySlots(slotCount);
    for (const item of entries) {
      const idx = item.slot - 1;
      if (idx >= 0 && idx < slots.length) {
        slots[idx] = {
          slotNumber: item.slot,
          amount: item.amount,
          status: item.status ?? (item.amount && item.amount > 0 ? 'paid' : 'pending'),
          date: item.date,
          note: item.note,
        };
      }
    }
    return slots;
  };

  // Previous Cycle: நவம்பர் 2026
  const prevEntries = {
    'loan-101': {
      loanId: 'loan-101',
      openingBalance: 30000,
      slots: makeSlots([
        { slot: 1, amount: 2000, date: '2026-11-03' },
        { slot: 2, amount: 2000, date: '2026-11-07' },
        { slot: 3, amount: 2000, date: '2026-11-12' },
        { slot: 4, amount: 2000, date: '2026-11-18' },
        { slot: 5, amount: 2000, date: '2026-11-25' },
      ]),
    },
    'loan-102': {
      loanId: 'loan-102',
      openingBalance: 20000,
      slots: makeSlots([
        { slot: 1, amount: 2500, date: '2026-11-04' },
        { slot: 2, amount: 2500, date: '2026-11-11' },
        { slot: 3, amount: 2500, date: '2026-11-18' },
        { slot: 4, amount: 2500, date: '2026-11-26' },
      ]),
    },
    'loan-103': {
      loanId: 'loan-103',
      openingBalance: 50000,
      slots: makeSlots([
        { slot: 1, amount: 5000, date: '2026-11-05' },
        { slot: 2, amount: 5000, date: '2026-11-15' },
        { slot: 3, amount: 0, status: 'missed', date: '2026-11-25', note: 'ஊரில் இல்லை' },
      ]),
    },
    'loan-104': {
      loanId: 'loan-104',
      openingBalance: 25000,
      slots: makeSlots([
        { slot: 1, amount: 2500, date: '2026-11-02' },
        { slot: 2, amount: 2500, date: '2026-11-16' },
      ]),
    },
    'loan-105': {
      loanId: 'loan-105',
      openingBalance: 15000,
      slots: makeSlots([
        { slot: 1, amount: 3000, date: '2026-11-03' },
        { slot: 2, amount: 3000, date: '2026-11-10' },
        { slot: 3, amount: 3000, date: '2026-11-17' },
        { slot: 4, amount: 3000, date: '2026-11-24' },
      ]),
    },
    'loan-106': {
      loanId: 'loan-106',
      openingBalance: 40000,
      slots: makeSlots([
        { slot: 1, amount: 4000, date: '2026-11-06' },
        { slot: 2, amount: 4000, date: '2026-11-20' },
      ]),
    },
    'loan-107': {
      loanId: 'loan-107',
      openingBalance: 35000,
      slots: makeSlots([
        { slot: 1, amount: 5000, date: '2026-11-05' },
        { slot: 2, amount: 5000, date: '2026-11-15' },
        { slot: 3, amount: 5000, date: '2026-11-25' },
      ]),
    },
    'loan-108': {
      loanId: 'loan-108',
      openingBalance: 45000,
      slots: makeSlots([
        { slot: 1, amount: 3000, date: '2026-11-08' },
        { slot: 2, amount: 3000, date: '2026-11-22' },
      ]),
    },
    // Monthly loans in November (12 slots)
    'mloan-101': {
      loanId: 'mloan-101',
      openingBalance: 120000,
      slots: makeSlots(
        [
          { slot: 1, amount: 10000, date: '2026-11-05' },
          { slot: 2, amount: 10000, date: '2026-11-20' },
        ],
        12
      ),
    },
    'mloan-102': {
      loanId: 'mloan-102',
      openingBalance: 60000,
      slots: makeSlots(
        [
          { slot: 1, amount: 15000, date: '2026-11-10' },
          { slot: 2, amount: 15000, date: '2026-11-25' },
        ],
        12
      ),
    },
    'mloan-103': {
      loanId: 'mloan-103',
      openingBalance: 100000,
      slots: makeSlots(
        [
          { slot: 1, amount: 20000, date: '2026-11-08' },
          { slot: 2, amount: 0, status: 'missed', date: '2026-11-24', note: 'அடுத்த மாதம் தருவதாகக் கூறினார்' },
        ],
        12
      ),
    },
    'mloan-104': {
      loanId: 'mloan-104',
      openingBalance: 50000,
      slots: makeSlots(
        [
          { slot: 1, amount: 20000, date: '2026-11-05' },
          { slot: 2, amount: 15000, date: '2026-11-22' },
        ],
        12
      ),
    },
  };

  // Current Cycle: டிசம்பர் 2026 (opening balances carried forward cleanly from November!)
  const currentEntries = {
    'loan-101': {
      loanId: 'loan-101',
      openingBalance: 20000,
      slots: makeSlots([
        { slot: 1, amount: 2000, date: '2026-12-01' },
        { slot: 2, amount: 2000, date: '2026-12-03' },
        { slot: 3, amount: 1500, status: 'partial', date: '2026-12-05', note: 'மீதி ₹500 அடுத்த முறை' },
        { slot: 4, amount: 2500, date: '2026-12-07' },
      ]),
    },
    'loan-102': {
      loanId: 'loan-102',
      openingBalance: 10000,
      slots: makeSlots([
        { slot: 1, amount: 2500, date: '2026-12-02' },
        { slot: 2, amount: 2500, date: '2026-12-06' },
      ]),
    },
    'loan-103': {
      loanId: 'loan-103',
      openingBalance: 40000,
      slots: makeSlots([
        { slot: 1, amount: 4000, date: '2026-12-02' },
        { slot: 2, amount: 0, status: 'missed', date: '2026-12-05', note: 'பின்னர் தருவதாகக் கூறினார்' },
      ]),
    },
    'loan-104': {
      loanId: 'loan-104',
      openingBalance: 20000,
      slots: makeSlots([
        { slot: 1, amount: 2500, date: '2026-12-01' },
        { slot: 2, amount: 2500, date: '2026-12-04' },
        { slot: 3, amount: 2500, date: '2026-12-07' },
      ]),
    },
    'loan-105': {
      loanId: 'loan-105',
      openingBalance: 3000,
      slots: makeSlots([
        { slot: 1, amount: 1500, date: '2026-12-02' },
        { slot: 2, amount: 1500, date: '2026-12-05', note: 'முழுத் தொகையும் முடிந்தது' },
      ]),
    },
    'loan-106': {
      loanId: 'loan-106',
      openingBalance: 32000,
      slots: makeSlots([
        { slot: 1, amount: 4000, date: '2026-12-03' },
        { slot: 2, amount: 4000, date: '2026-12-07' },
      ]),
    },
    'loan-107': {
      loanId: 'loan-107',
      openingBalance: 20000,
      slots: makeSlots([
        { slot: 1, amount: 5000, date: '2026-12-01' },
        { slot: 2, amount: 5000, date: '2026-12-05' },
        { slot: 3, amount: 5000, date: '2026-12-08' },
      ]),
    },
    'loan-108': {
      loanId: 'loan-108',
      openingBalance: 39000,
      slots: makeSlots([
        { slot: 1, amount: 3000, date: '2026-12-02' },
        { slot: 2, amount: 3000, date: '2026-12-06' },
      ]),
    },
    // Monthly loans in December (12 slots)
    'mloan-101': {
      loanId: 'mloan-101',
      openingBalance: 100000,
      slots: makeSlots(
        [
          { slot: 1, amount: 10000, date: '2026-12-03' },
          { slot: 2, amount: 10000, date: '2026-12-08' },
        ],
        12
      ),
    },
    'mloan-102': {
      loanId: 'mloan-102',
      openingBalance: 30000,
      slots: makeSlots([{ slot: 1, amount: 15000, date: '2026-12-05' }], 12),
    },
    'mloan-103': {
      loanId: 'mloan-103',
      openingBalance: 80000,
      slots: makeSlots(
        [
          { slot: 1, amount: 20000, date: '2026-12-04' },
          { slot: 2, amount: 0, status: 'missed', date: '2026-12-07', note: 'வரவு நிலுவை' },
        ],
        12
      ),
    },
    'mloan-104': {
      loanId: 'mloan-104',
      openingBalance: 15000,
      slots: makeSlots(
        [
          { slot: 1, amount: 15000, date: '2026-12-04', note: 'முழுத் தொகையும் முடிந்தது' },
        ],
        12
      ),
    },
  };

  return {
    version: 2,
    loans,
    cycles: [
      {
        id: prevCycleId,
        kizhamai: 'ஞாயிறு',
        maatham: 'நவம்பர்',
        varudam: 2026,
        orderIndex: 1,
        createdAt: '2026-11-01T08:00:00.000Z',
      },
      {
        id: currentCycleId,
        kizhamai: 'திங்கள்',
        maatham: 'டிசம்பர்',
        varudam: 2026,
        orderIndex: 2,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ],
    entriesByCycle: {
      [prevCycleId]: prevEntries,
      [currentCycleId]: currentEntries,
    },
    activeCycleId: currentCycleId,
    updatedAt: new Date().toISOString(),
  };
}
