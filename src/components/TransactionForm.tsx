import React, { useState, useRef } from 'react';
import { Cari, Transaction, PaymentType, TransactionType } from '../types';
import { CATEGORIES_INCOME, CATEGORIES_EXPENSE } from '../data/mockData';
import { 
  Calendar, 
  DollarSign, 
  FileSpreadsheet, 
  FileText, 
  Upload, 
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Search,
  X
} from 'lucide-react';

interface TransactionFormProps {
  caris: Cari[];
  transactions?: Transaction[];
  selectedCariId?: string;
  defaultType?: TransactionType;
  onAddTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export default function TransactionForm({ 
  caris, 
  transactions = [],
  selectedCariId, 
  defaultType = 'expense',
  onAddTransaction, 
  onClose 
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [cariId, setCariId] = useState(selectedCariId || '');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('cash_hand');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  
  // Invoice Upload State
  const [invoiceFileName, setInvoiceFileName] = useState('');
  const [invoiceBase64, setInvoiceBase64] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check and Note Details State (Yeni)
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]); // Default 30 gün sonra
  const [documentNo, setDocumentNo] = useState('');
  const [debtorName, setDebtorName] = useState('');
  const [endorserName, setEndorserName] = useState('');
  const [documentStatus, setDocumentStatus] = useState<'portfolio' | 'endorsed' | 'collected' | 'paid' | 'unpaid'>('portfolio');
  const [isEndorsed, setIsEndorsed] = useState(false);
  const [assistantSearch, setAssistantSearch] = useState('');
  const [isPaid, setIsPaid] = useState(true);

  const categories = type === 'income' ? CATEGORIES_INCOME : CATEGORIES_EXPENSE;

  const isCheckOrNote = ['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(paymentType);

  // Cari Balance and Classification for Check/Note Quick Helper
  const getCarisWithBalance = () => {
    return caris.map(c => {
      const related = (transactions || []).filter(t => t.cariId === c.id);
      const income = related.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = related.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      return {
        ...c,
        balance: income - expense
      };
    });
  };

  const carisWithBalance = getCarisWithBalance();

  // Caris we owe money to (Borçlu Olduklarımız / Alacaklılarımız)
  const weOweThemList = carisWithBalance.filter(c => 
    c.id !== 'c6' && // Exclude general company expense card
    ((c.type === 'supplier' && c.balance < 0) ||
     (c.type === 'personal_debt' && c.balance > 0) ||
     (c.type === 'customer' && c.balance > 0))
  );

  // Caris who owe us money (Alacaklı Olduklarımız / Borçlu Olanlar)
  const theyOweUsList = carisWithBalance.filter(c => 
    c.id !== 'c6' && // Exclude general company expense card
    ((c.type === 'customer' && c.balance < 0) ||
     (c.type === 'supplier' && c.balance > 0) ||
     (c.type === 'personal_debt' && c.balance < 0))
  );


  // File Upload to Base64 Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    
    // Safety check: Limit to 800KB to prevent localStorage exceeding 5MB limit easily
    if (file.size > 800 * 1024) {
      setUploadError('Fatura dosyası çok büyük (Maksimum 800 KB olmalıdır). Lütfen küçültülmüş bir görsel seçin.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setInvoiceFileName(file.name);

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64String = uploadEvent.target?.result as string;
      setInvoiceBase64(base64String);
    };
    reader.onerror = () => {
      setUploadError('Dosya okunurken bir hata oluştu.');
    };
    reader.readAsDataURL(file);
  };

  const removeAttachedInvoice = () => {
    setInvoiceFileName('');
    setInvoiceBase64('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setFormError('Lütfen geçerli ve sıfırdan büyük bir tutar giriniz.');
      return;
    }

    const finalCategory = category === 'custom' ? customCategory.trim() : category;
    if (!finalCategory) {
      setFormError('Lütfen bir kategori seçin veya yeni bir kategori yazın.');
      return;
    }

    onAddTransaction({
      cariId: cariId || undefined,
      type,
      category: finalCategory,
      paymentType,
      amount: parsedAmount,
      date,
      description: description.trim(),
      invoiceNumber: invoiceNumber.trim() || undefined,
      invoiceAttachedUrl: invoiceBase64 || undefined,
      invoiceFileName: invoiceFileName || undefined,
      isPaid: !isCheckOrNote ? isPaid : true, // Çek/senetler her zaman kendi statüsünü taşır, normal nakit/bankada ödeme durumu aktiftir.
      
      // Çek/Senet Özel Alanları
      dueDate: isCheckOrNote ? dueDate : undefined,
      documentNo: isCheckOrNote ? documentNo.trim() || undefined : undefined,
      debtorName: isCheckOrNote 
        ? (paymentType.includes('payable') && !isEndorsed ? "Biz (Firma Kendi Evrağımız)" : debtorName.trim() || undefined)
        : undefined,
      endorserName: isCheckOrNote ? endorserName.trim() || undefined : undefined,
      documentStatus: isCheckOrNote ? documentStatus : undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="transaction-form-modal">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden animate-scale-up" id="transaction-form-container">
        
        {/* Modal Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-800">Yeni Finansal İşlem Ekle</h3>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-semibold p-1"
            id="close-transaction-modal"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-700" id="tx-form-error">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Type Toggle: Income vs Expense */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 block">İşlem Yönü *</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setType('income');
                  setCategory('');
                }}
                className={`py-2 px-4 border text-sm font-semibold rounded-lg transition-all cursor-pointer text-center flex items-center justify-center gap-2 ${
                  type === 'income'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className={`h-2.5 w-2.5 rounded-full bg-emerald-500`} />
                Gelir (Tahsilat / Giriş)
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('expense');
                  setCategory('');
                }}
                className={`py-2 px-4 border text-sm font-semibold rounded-lg transition-all cursor-pointer text-center flex items-center justify-center gap-2 ${
                  type === 'expense'
                    ? 'border-rose-600 bg-rose-50 text-rose-700 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className={`h-2.5 w-2.5 rounded-full bg-rose-500`} />
                Gider (Ödeme / Çıkış)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Amount Field */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">Tutar *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full pl-8 pr-12 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 font-bold focus:outline-none focus:border-indigo-500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">TRY (₺)</span>
              </div>
            </div>

            {/* Date Field */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">İşlem Tarihi *</label>
              <div className="relative">
                <input
                  type="date"
                  required
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>

          {/* Cari Linker */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 block">İlişkili Cari Hesap (İsteğe Bağlı)</label>
            <select
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500 bg-white"
              value={cariId}
              onChange={(e) => setCariId(e.target.value)}
            >
              <option value="">Genel (Şirket/Bireysel Bağımsız Gider veya Gelir)</option>
              {caris.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({
                    c.type === 'customer' ? 'Müşteri' :
                    c.type === 'supplier' ? 'Tedarikçi' :
                    c.type === 'personal_debt' ? 'Bireysel Borç' : 'Diğer'
                  })
                </option>
              ))}
            </select>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Bireysel borç ödemesi veya elden para hareketleri için ilgili kişiyi seçiniz.
            </span>
          </div>

          {/* Category Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">Kategori *</label>
              <select
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500 bg-white"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Kategori Seçin...</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                <option value="custom">+ Yeni Kategori Ekle</option>
              </select>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">Ödeme Yöntemi *</label>
              <select
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500 bg-white"
                value={
                  paymentType === 'check_payable' 
                    ? (isEndorsed ? 'check_payable_endorsed' : 'check_payable_own')
                    : paymentType === 'note_payable'
                    ? (isEndorsed ? 'note_payable_endorsed' : 'note_payable_own')
                    : paymentType
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'check_payable_own') {
                    setPaymentType('check_payable');
                    setIsEndorsed(false);
                    setType('expense');
                    setCategory('');
                  } else if (val === 'check_payable_endorsed') {
                    setPaymentType('check_payable');
                    setIsEndorsed(true);
                    setType('expense');
                    setCategory('');
                  } else if (val === 'note_payable_own') {
                    setPaymentType('note_payable');
                    setIsEndorsed(false);
                    setType('expense');
                    setCategory('');
                  } else if (val === 'note_payable_endorsed') {
                    setPaymentType('note_payable');
                    setIsEndorsed(true);
                    setType('expense');
                    setCategory('');
                  } else {
                    setPaymentType(val as PaymentType);
                    setIsEndorsed(false);
                    if (val === 'check_receivable' || val === 'note_receivable') {
                      setType('income');
                      setCategory('');
                    } else {
                      // reset to Expense for others or keep
                      setType('expense');
                      setCategory('');
                    }
                  }
                }}
              >
                <option value="cash_hand">Elden Nakit (Elden Alınan / Ödenen)</option>
                <option value="bank_transfer">Banka Havalesi / EFT</option>
                <option value="credit_card">Kredi Kartı</option>
                <option value="check_receivable">Alacak Çeki (Müşteri Çeki)</option>
                <option value="check_payable_own">Borç Çeki - Kendi Çekimiz (Bizim Çizdiğimiz)</option>
                <option value="check_payable_endorsed">Borç Çeki - Ciro Ettiğimiz Çek (Müşteri Çeki)</option>
                <option value="note_receivable">Alacak Senedi (Müşteri Senedi)</option>
                <option value="note_payable_own">Borç Senedi - Kendi Senedimiz (Bizim İmzaladığımız)</option>
                <option value="note_payable_endorsed">Borç Senedi - Ciro Ettiğimiz Senet (Müşteri Senedi)</option>
                <option value="other">Diğer Yöntemler</option>
              </select>
            </div>

            {/* Ödeme / Fatura Durumu (Açık-Kapalı Fatura / Borç Kaydı) */}
            {!isCheckOrNote && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block">Fatura Ödeme / Tahsilat Durumu *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500 bg-white"
                  value={isPaid ? 'paid' : 'unpaid'}
                  onChange={(e) => setIsPaid(e.target.value === 'paid')}
                >
                  <option value="paid">
                    {type === 'income' ? 'Tahsil Edildi (Kapalı Fatura - Kasa/Bankaya Giriş)' : 'Ödeme Yapıldı (Kapalı Fatura - Kasa/Bankadan Çıkış)'}
                  </option>
                  <option value="unpaid">
                    {type === 'income' ? 'Açık Fatura / Tahsil Edilmedi (Sonra Alınacak - Alacak Kaydı)' : 'Açık Fatura / Ödenmedi (Sonra Ödenecek - Borç Kaydı)'}
                  </option>
                </select>
                <p className="text-[10px] text-slate-400">
                  {isPaid 
                    ? 'Bu işlem anında nakit kasa veya banka bakiyenizi değiştirecektir.' 
                    : 'Bu işlem kasa/banka bakiyesini DEĞİŞTİRMEZ, sadece cariye borç/alacak kaydı atar.'}
                </p>
              </div>
            )}
          </div>

          {/* Çek / Senet Detay Giriş Paneli (Conditional) */}
          {isCheckOrNote && (
            <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100/60 space-y-3 animate-fade-in" id="check-note-fields-panel">
              <div className="flex items-center gap-1.5 border-b border-indigo-100/50 pb-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider">
                  {paymentType.includes('check') ? 'ÇEK DETAY BİLGİLERİ' : 'SENET DETAY BİLGİLERİ'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Due Date (Vade Tarihi) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">Vade Tarihi *</label>
                  <input
                    type="date"
                    required={isCheckOrNote}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>

                {/* Document No */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">
                    {paymentType.includes('check') ? 'Çek Numarası / Seri No' : 'Senet Seri No'}
                  </label>
                  <input
                    type="text"
                    placeholder={paymentType.includes('check') ? "Örn: CK-900341" : "Örn: SN-440212"}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={documentNo}
                    onChange={(e) => setDocumentNo(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Debtor / Drawer Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">
                    {paymentType.includes('receivable') ? 'Keşideci (Asıl Borçlu Müşteri)' : isEndorsed ? 'Keşideci / Çeki Yazan (Müşteri)' : 'Borçlu / Keşideci (Biz)'}
                  </label>
                  {paymentType.includes('payable') && !isEndorsed ? (
                    <div className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-500 font-bold flex items-center justify-between h-[30px]" id="own-check-badge">
                      <span>Biz (Firma Kendi Evrağımız)</span>
                      <span className="text-[8px] bg-slate-200 text-slate-600 px-1 py-0.2 rounded font-extrabold uppercase tracking-wide">KİLİTLİ</span>
                    </div>
                  ) : (
                    <div>
                      <input
                        type="text"
                        placeholder="Şirket veya şahıs adı"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                        value={debtorName}
                        onChange={(e) => setDebtorName(e.target.value)}
                      />
                      {cariId && caris.find(c => c.id === cariId) && (
                        <button
                          type="button"
                          onClick={() => {
                            const found = caris.find(c => c.id === cariId);
                            if (found) setDebtorName(found.name);
                          }}
                          className="mt-1 text-[9px] text-indigo-600 font-bold hover:underline cursor-pointer block text-left"
                        >
                          ⚡ Seçili Cariyi Keşideci Yap ({caris.find(c => c.id === cariId)?.name})
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Endorsement detail */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 block">
                    {paymentType.includes('receivable') ? 'Ciro Edilen Yer / Alıcı' : 'Alıcı / Ciro Edilen Cari Kart'}
                  </label>
                  <div>
                    <input
                      type="text"
                      placeholder="Şirket veya şahıs adı"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-medium"
                      value={endorserName}
                      onChange={(e) => setEndorserName(e.target.value)}
                    />
                    {cariId && caris.find(c => c.id === cariId) && (
                      <button
                        type="button"
                        onClick={() => {
                          const found = caris.find(c => c.id === cariId);
                          if (found) setEndorserName(found.name);
                        }}
                        className="mt-1 text-[9px] text-indigo-600 font-bold hover:underline cursor-pointer block text-left"
                      >
                        ⚡ Seçili Cariyi Alıcı Yap ({caris.find(c => c.id === cariId)?.name})
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* GELİŞMİŞ DİNAMİK CARİ VE EVRAK EŞLEŞTİRME ASİSTANI */}
              <div className="p-3 bg-slate-50 border border-indigo-100 rounded-xl space-y-3 mt-2 shadow-xs" id="quick-cari-assistant">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-indigo-500 shrink-0 animate-pulse" />
                    <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider">Cari & Evrak Otomasyon Asistanı</span>
                  </div>
                  <span className="text-[8px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-bold uppercase">Tek Tıkla Eşleştir</span>
                </div>

                {/* Assistant Manual Search Input */}
                <div className="space-y-1">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Otomasyon için cari hesap veya muhasebe kodu ara (Örn: 120, 320, Özdemir)..."
                      className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-medium"
                      value={assistantSearch}
                      onChange={(e) => setAssistantSearch(e.target.value)}
                    />
                    {assistantSearch && (
                      <button
                        type="button"
                        onClick={() => setAssistantSearch('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                </div>

                {/* Two Column Layout for 120 and 320 Accounts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                  {/* Column 1: Customers / 120 Accounts */}
                  <div className="space-y-1.5 bg-white p-2.5 border border-slate-100 rounded-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
                      <span className="font-bold text-[10px] text-indigo-800 uppercase tracking-wider">120 - Müşteriler (Bize Çek Veren)</span>
                      <span className="text-[8px] bg-indigo-50 text-indigo-600 px-1 rounded font-extrabold">ÇEK GİRİŞ</span>
                    </div>

                    {caris.filter(c => c.type === 'customer' && (!assistantSearch.trim() || c.name.toLowerCase().includes(assistantSearch.toLowerCase()) || (c.code && c.code.includes(assistantSearch)))).length === 0 ? (
                      <p className="text-[9px] text-slate-400 italic">Eşleşen müşteri bulunamadı.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {caris
                          .filter(c => c.type === 'customer' && (!assistantSearch.trim() || c.name.toLowerCase().includes(assistantSearch.toLowerCase()) || (c.code && c.code.includes(assistantSearch))))
                          .slice(0, 4)
                          .map(c => {
                            const bal = getCarisWithBalance().find(x => x.id === c.id)?.balance || 0;
                            return (
                              <div key={c.id} className="p-2 bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 rounded-md flex flex-col gap-1 transition-all">
                                <div className="flex items-center justify-between font-bold text-slate-700 text-[10px]">
                                  <span className="truncate max-w-[130px]" title={c.name}>{c.name}</span>
                                  <span className="text-[8px] font-mono text-indigo-500 shrink-0">{c.code || '120.01.---'}</span>
                                </div>
                                <div className="flex items-center justify-between text-[9px] pt-1 border-t border-slate-100/50">
                                  <span className="text-slate-500 font-medium">Bakiye: <strong className="text-emerald-600 font-bold">{bal.toLocaleString('tr-TR')} ₺</strong></span>
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDebtorName(c.name);
                                        if (paymentType.includes('receivable')) {
                                          setCariId(c.id);
                                        }
                                      }}
                                      className="px-1.5 py-0.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded font-bold text-[8px] transition-colors cursor-pointer"
                                    >
                                      Keşideci Yap
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCariId(c.id)}
                                      className="px-1.5 py-0.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded font-bold text-[8px] transition-colors cursor-pointer"
                                    >
                                      Cari Seç
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Column 2: Suppliers / 320 Accounts */}
                  <div className="space-y-1.5 bg-white p-2.5 border border-slate-100 rounded-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
                      <span className="font-bold text-[10px] text-amber-800 uppercase tracking-wider">320 - Tedarikçiler (Ödeme Yapılan)</span>
                      <span className="text-[8px] bg-amber-50 text-amber-600 px-1 rounded font-extrabold">ÇEK ÇIKIŞ</span>
                    </div>

                    {caris.filter(c => c.type === 'supplier' && (!assistantSearch.trim() || c.name.toLowerCase().includes(assistantSearch.toLowerCase()) || (c.code && c.code.includes(assistantSearch)))).length === 0 ? (
                      <p className="text-[9px] text-slate-400 italic">Eşleşen tedarikçi bulunamadı.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {caris
                          .filter(c => c.type === 'supplier' && (!assistantSearch.trim() || c.name.toLowerCase().includes(assistantSearch.toLowerCase()) || (c.code && c.code.includes(assistantSearch))))
                          .slice(0, 4)
                          .map(c => {
                            const bal = getCarisWithBalance().find(x => x.id === c.id)?.balance || 0;
                            return (
                              <div key={c.id} className="p-2 bg-slate-50 hover:bg-amber-50/50 border border-slate-100 rounded-md flex flex-col gap-1 transition-all">
                                <div className="flex items-center justify-between font-bold text-slate-700 text-[10px]">
                                  <span className="truncate max-w-[130px]" title={c.name}>{c.name}</span>
                                  <span className="text-[8px] font-mono text-amber-600 shrink-0">{c.code || '320.01.---'}</span>
                                </div>
                                <div className="flex items-center justify-between text-[9px] pt-1 border-t border-slate-100/50">
                                  <span className="text-slate-500 font-medium">Bakiye: <strong className="text-rose-600 font-bold">{bal.toLocaleString('tr-TR')} ₺</strong></span>
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEndorserName(c.name);
                                        setCariId(c.id);
                                      }}
                                      className="px-1.5 py-0.5 bg-amber-600 text-white hover:bg-amber-700 rounded font-bold text-[8px] transition-colors cursor-pointer"
                                    >
                                      Alıcı / Ciro Yap
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCariId(c.id)}
                                      className="px-1.5 py-0.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded font-bold text-[8px] transition-colors cursor-pointer"
                                    >
                                      Cari Seç
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">Evrak Durumu *</label>
                <select
                  required={isCheckOrNote}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-white"
                  value={documentStatus}
                  onChange={(e) => setDocumentStatus(e.target.value as any)}
                >
                  <option value="portfolio">Portföyde (Beklemede / Kasada)</option>
                  <option value="endorsed">Ciro Edildi (Cari Hesaba Devredildi)</option>
                  <option value="collected">Tahsil Edildi (Ödemesi Alındı)</option>
                  <option value="paid">Ödendi (Gününde Bankadan Ödendi)</option>
                  <option value="unpaid">Ödenmedi / Karşılıksız / Protestolu</option>
                </select>
              </div>
            </div>
          )}

          {/* Custom Category Input (Conditional) */}
          {category === 'custom' && (
            <div className="space-y-1 p-3 bg-indigo-50/50 rounded-lg border border-indigo-100/50 animate-fade-in">
              <label className="text-xs font-semibold text-indigo-700 block">Yeni Kategori Adı *</label>
              <input
                type="text"
                placeholder="Örn: Ofis Kırtasiye, Reklam Gideri"
                className="w-full px-3 py-2 border border-indigo-200 bg-white rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            </div>
          )}

          {/* Invoice / Receipt Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">Fatura / Belge Numarası</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Örn: FT-2026-00123"
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                />
                <FileSpreadsheet className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* File Upload Component */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">Fatura / Makbuz Yükle</label>
              <div className="flex gap-2 items-center">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-dashed border-slate-300 hover:border-indigo-500 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-lg transition-all cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-slate-400" />
                  {invoiceFileName ? 'Faturayı Değiştir' : 'Fatura Görseli / PDF Seç'}
                </button>
              </div>
            </div>
          </div>

          {/* Attached Invoice Tag */}
          {invoiceFileName && (
            <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-lg border border-emerald-100 text-xs text-emerald-800" id="attached-invoice-indicator">
              <div className="flex items-center gap-2 truncate">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-semibold truncate">Yüklendi: {invoiceFileName}</span>
              </div>
              <button 
                type="button"
                onClick={removeAttachedInvoice}
                className="text-slate-400 hover:text-slate-600 p-1"
                title="Dosyayı kaldır"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {uploadError && (
            <div className="p-2.5 bg-rose-50 border border-rose-100 rounded-lg text-[11px] text-rose-700 flex gap-1.5" id="upload-error-indicator">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 block">Açıklama / Detaylar *</label>
            <div className="relative">
              <textarea
                required
                rows={2}
                placeholder="Örn: Haziran ayı dükkan kirası veya Ahmet Bey'den elden aldığımız ilk borç taksiti"
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <FileText className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {/* Form Actions */}
          <div className="bg-slate-50 -mx-6 -mb-6 p-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              Kapat
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs cursor-pointer"
            >
              İşlemi Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
