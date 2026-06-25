export type CariType = 'customer' | 'supplier' | 'personal_debt' | 'other';

export interface Cari {
  id: string;
  code?: string; // Muhasebe Hesap Kodu (örn: 120.01.001 veya 320.01.001)
  name: string; // Şirket veya kişi adı
  type: CariType; // Türü
  phone?: string;
  email?: string;
  description?: string;
  createdAt: string;

  // Yeni Eklenen Gelişmiş Cari Alanları
  currency?: 'TRY' | 'USD' | 'EUR'; // Döviz Cinsi
  riskLimit?: number; // Cari Açık Hesap Risk Limiti (TL veya Kendi Döviz Biriminde)
  taxOffice?: string; // Vergi Dairesi
  taxNumber?: string; // TCKN veya VKN
  address?: string; // Fatura / Sevkiyat Adresi
}

export type PaymentType = 
  | 'cash_hand' 
  | 'bank_transfer' 
  | 'credit_card' 
  | 'check_receivable' // Alacak Çeki
  | 'check_payable'    // Borç Çeki
  | 'note_receivable'  // Alacak Senedi
  | 'note_payable'     // Borç Senedi
  | 'other';

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  cariId?: string; // İlgili Cari ID (boşsa bağımsız şirket/bireysel işlem)
  type: TransactionType; // Gelir mi Gider mi
  category: string; // Kategori (Maaş, Fatura, Elden Alınan, Borç Ödeme, Mal Satışı vb.)
  paymentType: PaymentType; // Ödeme Yöntemi (Elden Nakit, Banka Havalesi, Kredi Kartı, Çek, Senet vb.)
  amount: number; // Tutar
  date: string; // İşlem Tarihi (YYYY-MM-DD)
  description: string; // Açıklama
  invoiceNumber?: string; // Fatura No (varsa)
  invoiceAttachedUrl?: string; // Yüklenen fatura görseli/belgesi (Base64 URL)
  invoiceFileName?: string; // Fatura dosya adı
  createdAt: string;

  // Çek ve Senet Detayları (Yeni)
  dueDate?: string; // Vade Tarihi (YYYY-MM-DD)
  documentNo?: string; // Çek/Senet Seri Numarası
  debtorName?: string; // Borçlu / Keşideci (Örn: Çeki yazan müşteri veya firma)
  endorserName?: string; // Ciro Eden / Edilen Kişi/Firma (ciro işlemleri için)
  documentStatus?: 'portfolio' | 'endorsed' | 'collected' | 'paid' | 'unpaid'; // Çek/Senet Durumu
  isPaid?: boolean; // Faturanın ödenip ödenmediği (Ödenmedi ise Açık Borç kaydı)

  // Stok Kartı İlişkisi (Yeni)
  stockCode?: string; // Stok Kodu (örn: STK-001)
  quantity?: number; // Miktar
  unit?: string; // Birim (Adet, kg, lt vb.)
}

export interface StockItem {
  id: string;
  code: string; // Stok Kodu (örn: STK-001)
  name: string; // Stok Adı
  unit: string; // Birim (Adet, Metre, kg, lt vb.)
  quantity: number; // Mevcut Miktar
  purchasePrice: number; // Alış Fiyatı
  salePrice: number; // Satış Fiyatı
  minLevel?: number; // Kritik Seviye
  createdAt: string;
}

export interface CategoryBudget {
  category: string;
  type: TransactionType;
  limit?: number;
}

// 2. Sevk İrsaliyesi Arayüzü
export interface Waybill {
  id: string;
  cariId: string;
  documentNo: string; // İrsaliye Seri No
  date: string; // Düzenlenme Tarihi
  description: string; // İrsaliye Açıklaması/İçeriği (örn: 100 Adet Çimento)
  amount: number; // Tahmini / Anlaşmalı Tutar
  status: 'pending' | 'invoiced'; // Faturalandı mı?
  invoiceNumber?: string; // Faturalandıysa oluşan fatura no
  createdAt: string;
}

// 3. Otomatik Tekrarlayan Fatura Şablonu Arayüzü
export interface RecurringInvoice {
  id: string;
  cariId: string;
  name: string; // Şablon Adı (örn: Merkez Ofis Kirası, Sunucu Aidatı)
  category: string; // Fatura Ödemesi, Kira vb.
  amount: number;
  paymentType: PaymentType;
  type: TransactionType;
  interval: 'monthly' | 'yearly';
  nextRunDate: string; // YYYY-MM-DD
  lastRunDate?: string; // YYYY-MM-DD
  isActive: boolean;
}

// 4. e-Mutabakat Arayüzü
export interface EMutabakat {
  id: string;
  cariId: string;
  date: string; // Gönderim Tarihi
  period: string; // Mutabakat Dönemi (örn: 2026/06)
  ourBalance: number; // Bizdeki Bakiye Durumu
  status: 'pending' | 'approved' | 'rejected'; // Onay Durumu
  responseNote?: string; // Alıcının cevabı/açıklaması
  sentAt: string;
  respondedAt?: string;
}

// 5. Güvenlik & Yetkilendirme Günlük Kayıtları (Logs)
export interface ActivityLog {
  id: string;
  timestamp: string; // Zaman Damgası
  user: string; // İşlemi Yapan Personel/Yetkili
  action: string; // Eylem Türü (örn: "Cari Kart Silme", "Ödeme Girişi")
  details: string; // Detaylar
  ipAddress?: string;
}

// 6. Geri Dönüşüm Kutusu (Trash Registry)
export interface TrashItem {
  id: string;
  type: 'cari' | 'transaction';
  originalId: string;
  name: string; // e.g., "Ahmet Yılmaz (Cari Kart)" or "5,000 TL Tahsilat"
  deletedBy: string; // e.g., "Yönetici Ahmet" or "Muhasebe Personeli Sibel"
  deletedAt: string;
  payload: string; // JSON representation of the deleted object
}

