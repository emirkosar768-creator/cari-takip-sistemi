import { Cari, Transaction } from '../types';

export const INITIAL_CARIS: Cari[] = [
  {
    id: 'c1',
    code: '320.01.001',
    name: 'Özdemir Yapı Malzemeleri San. Tic. Ltd. Şti.',
    type: 'supplier',
    phone: '0532 111 2233',
    email: 'info@ozdemiryapi.com',
    description: 'Şirket için çimento, demir ve yapı malzemeleri tedarikçisi.',
    createdAt: '2026-01-10T10:00:00.000Z',
  },
  {
    id: 'c2',
    code: '120.01.001',
    name: 'Yıldız Mimarlık ve Mühendislik',
    type: 'customer',
    phone: '0212 555 4433',
    email: 'proje@yildizmimarlik.com',
    description: 'Proje çizim ve danışmanlık hizmeti verdiğimiz kurumsal müşteri.',
    createdAt: '2026-01-15T11:30:00.000Z',
  },
  {
    id: 'c3',
    code: '336.01.001',
    name: 'Mehmet Amca (Elden Alınan Kişisel Borç)',
    type: 'personal_debt',
    phone: '0544 333 4455',
    email: '',
    description: 'Faizsiz elden alınan acil borç. Vade: Ağustos 2026.',
    createdAt: '2026-02-01T14:00:00.000Z',
  },
  {
    id: 'c4',
    code: '136.01.001',
    name: 'Kuzen Hakan (Borç Verilen)',
    type: 'personal_debt',
    phone: '0505 888 9911',
    email: 'hakan@mail.com',
    description: 'Araba alımı için elden ödünç verilen para.',
    createdAt: '2026-03-05T09:00:00.000Z',
  },
  {
    id: 'c5',
    code: '320.01.002',
    name: 'NetSpeed İnternet ve İletişim',
    type: 'supplier',
    phone: '0850 302 0302',
    email: 'destek@netspeed.com',
    description: 'Şirket fiber internet faturası sağlayıcısı.',
    createdAt: '2026-01-05T12:00:00.000Z',
  },
  {
    id: 'c6',
    code: '320.01.003',
    name: 'Kendi Şirket Giderleri (Genel)',
    type: 'other',
    phone: '',
    email: '',
    description: 'Herhangi bir cariye bağlı olmayan genel şirket harcamaları.',
    createdAt: '2026-01-01T08:00:00.000Z',
  }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    cariId: 'c1',
    type: 'expense',
    category: 'Mal Alımı',
    paymentType: 'bank_transfer',
    amount: 45000,
    date: '2026-04-12',
    description: '50 Torba çimento ve inşaat demiri ödemesi.',
    invoiceNumber: 'FT-2026-0034',
    invoiceFileName: 'cimento_faturasi.pdf',
    createdAt: '2026-04-12T15:30:00.000Z'
  },
  {
    id: 't2',
    cariId: 'c2',
    type: 'income',
    category: 'Hizmet Bedeli',
    paymentType: 'bank_transfer',
    amount: 85000,
    date: '2026-04-20',
    description: 'Bodrum villa projesi mimari çizim bedeli tahsilatı.',
    invoiceNumber: 'FT-2026-1011',
    invoiceFileName: 'villa_proje_faturasi.png',
    createdAt: '2026-04-20T10:15:00.000Z'
  },
  {
    id: 't3',
    cariId: 'c3',
    type: 'income',
    category: 'Elden Alınan Borç',
    paymentType: 'cash_hand',
    amount: 60000,
    date: '2026-05-02',
    description: 'Elden nakit olarak destek amaçlı alınan faizsiz borç.',
    createdAt: '2026-05-02T18:00:00.000Z'
  },
  {
    id: 't4',
    cariId: 'c4',
    type: 'expense',
    category: 'Elden Verilen Borç',
    paymentType: 'cash_hand',
    amount: 25000,
    date: '2026-05-10',
    description: 'Kuzene elden verilen kısa vadeli destek borcu.',
    createdAt: '2026-05-10T11:00:00.000Z'
  },
  {
    id: 't5',
    cariId: 'c5',
    type: 'expense',
    category: 'Fatura Ödemesi',
    paymentType: 'credit_card',
    amount: 450,
    date: '2026-05-25',
    description: 'Şirket internet faturası otomatik ödeme.',
    invoiceNumber: 'NS-998811',
    createdAt: '2026-05-25T16:45:00.000Z'
  },
  {
    id: 't6',
    cariId: 'c6',
    type: 'expense',
    category: 'Yemek ve Mutfak',
    paymentType: 'credit_card',
    amount: 1850,
    date: '2026-06-02',
    description: 'Haftalık ofis mutfak alışverişi (Metro Market).',
    invoiceNumber: 'FT-2026-904',
    createdAt: '2026-06-02T13:20:00.000Z'
  },
  {
    id: 't7',
    cariId: 'c2',
    type: 'income',
    category: 'Danışmanlık Bedeli',
    paymentType: 'bank_transfer',
    amount: 30000,
    date: '2026-06-15',
    description: 'Şantiye denetim ve teknik uygulama danışmanlık ödemesi.',
    invoiceNumber: 'FT-2026-1012',
    createdAt: '2026-06-15T09:40:00.000Z'
  },
  {
    id: 't8',
    cariId: 'c3',
    type: 'expense',
    category: 'Elden Borç Geri Ödemesi',
    paymentType: 'cash_hand',
    amount: 20000,
    date: '2026-06-20',
    description: 'Mehmet Amca\'ya elden alınan borcun ilk taksit ödemesi.',
    createdAt: '2026-06-20T17:00:00.000Z'
  },
  {
    id: 't9',
    cariId: 'c6',
    type: 'expense',
    category: 'Kira Ödemesi',
    paymentType: 'bank_transfer',
    amount: 15000,
    date: '2026-06-05',
    description: 'Haziran ayı ofis kirası banka ödemesi.',
    createdAt: '2026-06-05T10:00:00.000Z'
  },
  {
    id: 't10',
    cariId: 'c6',
    type: 'expense',
    category: 'Maaş ve Personel',
    paymentType: 'bank_transfer',
    amount: 32000,
    date: '2026-06-05',
    description: 'Ofis asistanı maaş ödemesi.',
    createdAt: '2026-06-05T18:30:00.000Z'
  }
];

export const CATEGORIES_INCOME = [
  'Hizmet Bedeli',
  'Mal Satışı',
  'Elden Alınan Borç',
  'Geri Alınan Borç',
  'Sermaye Girişi',
  'Yatırım Geliri',
  'Diğer Gelir'
];

export const CATEGORIES_EXPENSE = [
  'Mal Alımı',
  'Elden Verilen Borç',
  'Elden Borç Geri Ödemesi',
  'Fatura Ödemesi',
  'Kira Ödemesi',
  'Yemek ve Mutfak',
  'Maaş ve Personel',
  'Ofis Giderleri',
  'Ulaşım ve Akaryakıt',
  'Vergi ve Harçlar',
  'Diğer Gider'
];
