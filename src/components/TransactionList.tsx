import React, { useState } from 'react';
import { Transaction, Cari, PaymentType, TransactionType } from '../types';
import { 
  Search, 
  Calendar, 
  Tag, 
  CreditCard, 
  FileText, 
  Trash2, 
  TrendingUp, 
  TrendingDown, 
  Info,
  Filter,
  Download,
  AlertCircle,
  Eye,
  Paperclip
} from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  caris: Cari[];
  onDeleteTransaction: (id: string) => void;
  onViewInvoice: (transaction: Transaction) => void;
  initialCariFilter?: string;
}

export default function TransactionList({ 
  transactions, 
  caris, 
  onDeleteTransaction, 
  onViewInvoice,
  initialCariFilter = '' 
}: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCari, setSelectedCari] = useState<string>(initialCariFilter);
  const [selectedType, setSelectedType] = useState<TransactionType | 'all'>('all');
  const [selectedPayment, setSelectedPayment] = useState<PaymentType | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'this_month' | 'this_year' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [invoiceFilter, setInvoiceFilter] = useState<'all' | 'with_invoice' | 'no_invoice'>('all');
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);

  // Reset filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCari('');
    setSelectedType('all');
    setSelectedPayment('all');
    setDateFilter('all');
    setStartDate('');
    setEndDate('');
    setInvoiceFilter('all');
  };

  const getCariName = (cariId?: string) => {
    if (!cariId) return 'Genel Şirket / Diğer Gider';
    const cari = caris.find(c => c.id === cariId);
    return cari ? cari.name : 'Silinmiş Cari Hesap';
  };

  const getPaymentTypeLabel = (pType: PaymentType) => {
    switch(pType) {
      case 'cash_hand': return 'Elden Nakit';
      case 'bank_transfer': return 'Banka Havalesi / EFT';
      case 'credit_card': return 'Kredi Kartı';
      case 'check_receivable': return 'Alacak Çeki';
      case 'check_payable': return 'Borç Çeki';
      case 'note_receivable': return 'Alacak Senedi';
      case 'note_payable': return 'Borç Senedi';
      default: return 'Diğer';
    }
  };

  const getPaymentTypeBadgeClass = (pType: PaymentType) => {
    switch(pType) {
      case 'cash_hand': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'bank_transfer': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'credit_card': return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'check_receivable': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'check_payable': return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'note_receivable': return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'note_payable': return 'bg-cyan-50 text-cyan-800 border-cyan-200';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  const getDocumentStatusLabel = (status?: string) => {
    switch(status) {
      case 'portfolio': return 'Portföyde';
      case 'endorsed': return 'Ciro Edildi';
      case 'collected': return 'Tahsil Edildi';
      case 'paid': return 'Ödendi';
      case 'unpaid': return 'Karşılıksız/Protestolu';
      default: return 'Beklemede';
    }
  };

  const getDocumentStatusBadgeClass = (status?: string) => {
    switch(status) {
      case 'portfolio': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'endorsed': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'collected': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'paid': return 'bg-slate-100 text-slate-800 border-slate-200';
      case 'unpaid': return 'bg-rose-100 text-rose-800 border-rose-200';
      default: return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  // Filter Logic
  const filteredTransactions = transactions.filter(tx => {
    // 1. Search term (matches category, description, invoice number)
    const matchesSearch = 
      tx.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tx.invoiceNumber && tx.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    // 2. Cari Filter
    const matchesCari = !selectedCari || tx.cariId === selectedCari;

    // 3. Type Filter
    const matchesType = selectedType === 'all' || tx.type === selectedType;

    // 4. Payment Method Filter
    const matchesPayment = selectedPayment === 'all' || tx.paymentType === selectedPayment;

    // 5. Invoice Filter
    const matchesInvoice = 
      invoiceFilter === 'all' ||
      (invoiceFilter === 'with_invoice' && (tx.invoiceNumber || tx.invoiceFileName || tx.invoiceAttachedUrl)) ||
      (invoiceFilter === 'no_invoice' && !(tx.invoiceNumber || tx.invoiceFileName || tx.invoiceAttachedUrl));

    // 6. Date Filter
    let matchesDate = true;
    const txDate = new Date(tx.date);
    const today = new Date();
    
    if (dateFilter === 'today') {
      const todayStr = today.toISOString().split('T')[0];
      matchesDate = tx.date === todayStr;
    } else if (dateFilter === 'this_month') {
      matchesDate = txDate.getMonth() === today.getMonth() && txDate.getFullYear() === today.getFullYear();
    } else if (dateFilter === 'this_year') {
      matchesDate = txDate.getFullYear() === today.getFullYear();
    } else if (dateFilter === 'custom') {
      if (startDate && endDate) {
        matchesDate = tx.date >= startDate && tx.date <= endDate;
      } else if (startDate) {
        matchesDate = tx.date >= startDate;
      } else if (endDate) {
        matchesDate = tx.date <= endDate;
      }
    }

    return matchesSearch && matchesCari && matchesType && matchesPayment && matchesInvoice && matchesDate;
  });

  // Sort by date descending (latest first)
  const sortedTransactions = [...filteredTransactions].sort((a, b) => b.date.localeCompare(a.date));

  // Summary of filtered transactions
  const totalGelir = sortedTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalGider = sortedTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netFark = totalGelir - totalGider;

  return (
    <div className="space-y-6" id="transaction-list-container">
      {/* Dynamic Summary Cards for Filtered Items */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="filtered-totals-grid">
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrelenmiş Toplam Gelir</span>
            <span className="text-lg font-extrabold text-emerald-600 mt-0.5 block">
              +{totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
          </div>
          <div className="p-3 bg-emerald-50 rounded-full text-emerald-600 shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrelenmiş Toplam Gider</span>
            <span className="text-lg font-extrabold text-rose-600 mt-0.5 block">
              -{totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
          </div>
          <div className="p-3 bg-rose-50 rounded-full text-rose-600 shrink-0">
            <TrendingDown className="h-5 w-5" />
          </div>
        </div>

        <div className={`border rounded-xl p-4 flex items-center justify-between shadow-xs transition-colors ${
          netFark >= 0 ? 'bg-emerald-50/20 border-emerald-100' : 'bg-rose-50/20 border-rose-100'
        }`}>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Filtrelenmiş Net Kar/Fark</span>
            <span className={`text-lg font-extrabold mt-0.5 block ${netFark >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {netFark >= 0 ? '+' : ''}{netFark.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
          </div>
          <div className={`p-3 rounded-full shrink-0 ${netFark >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
            <Info className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Advanced Filter Panel */}
      <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4" id="advanced-filter-panel">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm">
            <Filter className="h-4 w-4 text-slate-800" />
            <span>Detaylı Filtreleme Seçenekleri</span>
            <span className="bg-slate-100 text-slate-800 text-xs px-2 py-0.5 rounded-full font-bold">
              {sortedTransactions.length} kayıt listelendi
            </span>
          </div>
          
          <button
            id="reset-filters-btn"
            onClick={handleResetFilters}
            className="text-xs text-slate-600 hover:text-slate-800 font-medium transition-colors cursor-pointer"
          >
            Filtreleri Temizle
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4" id="filters-fields-grid">
          {/* Search Term */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Kategori / Açıklama / Fatura No</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="search-term-input"
                type="text"
                placeholder="Açıklama veya faturada ara..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 transition-colors"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Cari Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Cari Kart Filtresi</label>
            <select
              id="cari-select-filter"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white cursor-pointer"
              value={selectedCari}
              onChange={(e) => setSelectedCari(e.target.value)}
            >
              <option value="">Tüm Cari Kartlar</option>
              {caris.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Type Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">İşlem Yönü</label>
            <select
              id="type-select-filter"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white cursor-pointer"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as TransactionType | 'all')}
            >
              <option value="all">Tümü (Gelir & Gider)</option>
              <option value="income">Sadece Gelirler</option>
              <option value="expense">Sadece Giderler</option>
            </select>
          </div>

          {/* Payment Type Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Ödeme Yöntemi</label>
            <select
              id="payment-select-filter"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white cursor-pointer"
              value={selectedPayment}
              onChange={(e) => setSelectedPayment(e.target.value as PaymentType | 'all')}
            >
              <option value="all">Tüm Yöntemler</option>
              <option value="cash_hand">Elden Nakit / Elden Para</option>
              <option value="bank_transfer">Banka Havalesi / EFT</option>
              <option value="credit_card">Kredi Kartı</option>
              <option value="check_receivable">Alacak Çekleri (Müşteri)</option>
              <option value="check_payable">Borç Çekleri (Bizim)</option>
              <option value="note_receivable">Alacak Senetleri</option>
              <option value="note_payable">Borç Senetleri</option>
              <option value="other">Diğer</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-50 pt-3" id="filters-date-grid">
          {/* Invoice Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Fatura Durumu</label>
            <select
              id="invoice-select-filter"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white cursor-pointer"
              value={invoiceFilter}
              onChange={(e) => setInvoiceFilter(e.target.value as 'all' | 'with_invoice' | 'no_invoice')}
            >
              <option value="all">Tümü</option>
              <option value="with_invoice">Fatura/Belge Ekli Olanlar</option>
              <option value="no_invoice">Fatura/Belge Olmayanlar</option>
            </select>
          </div>

          {/* Date Presets */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-500 block">Zaman Aralığı</label>
            <select
              id="date-preset-filter"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white cursor-pointer"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | 'this_month' | 'this_year' | 'custom')}
            >
              <option value="all">Tüm Zamanlar</option>
              <option value="today">Bugün</option>
              <option value="this_month">Bu Ay (Aylık Rapor)</option>
              <option value="this_year">Bu Yıl (Yıllık Rapor)</option>
              <option value="custom">Özel Tarih Aralığı...</option>
            </select>
          </div>

          {/* Custom Date Inputs (Conditional) */}
          {dateFilter === 'custom' && (
            <div className="grid grid-cols-2 gap-2 animate-fade-in md:col-span-1">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 block">Başlangıç</label>
                <input
                  type="date"
                  className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 block">Bitiş</label>
                <input
                  type="date"
                  className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-xs" id="ledger-table-card">
        {sortedTransactions.length === 0 ? (
          <div className="text-center py-12" id="empty-ledger-state">
            <div className="inline-flex p-3 bg-slate-100 text-slate-800 rounded-full mb-3">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-medium text-slate-900">İşlem Bulunamadı</h3>
            <p className="text-xs text-slate-500 mt-1">
              Filtrelerinize uygun herhangi bir gelir veya gider hareketi bulunamadı.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" id="transactions-table">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4 w-[100px]">Tür</th>
                  <th className="py-3.5 px-4">Tarih</th>
                  <th className="py-3.5 px-4">Cari Hesap</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Açıklama</th>
                  <th className="py-3.5 px-4">Ödeme Türü</th>
                  <th className="py-3.5 px-4 text-center">Fatura</th>
                  <th className="py-3.5 px-4 text-right">Tutar</th>
                  <th className="py-3.5 px-4 text-center w-[100px]">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {sortedTransactions.map(tx => (
                  <tr 
                    key={tx.id} 
                    className="hover:bg-slate-50/50 transition-colors"
                    id={`tx-row-${tx.id}`}
                  >
                    {/* Direction Badge */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                        tx.type === 'income' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : 'bg-rose-50 text-rose-700'
                      }`}>
                        {tx.type === 'income' ? 'Giriş' : 'Çıkış'}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {tx.date.split('-').reverse().join('.')}
                    </td>

                    {/* Cari Card name */}
                    <td className="py-3.5 px-4 font-medium text-slate-800 max-w-[150px] truncate">
                      {getCariName(tx.cariId)}
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {tx.category}
                    </td>

                    {/* Description */}
                    <td className="py-3.5 px-4 text-slate-500 max-w-[200px]" title={tx.description}>
                      <div className="truncate text-slate-700 font-medium">{tx.description}</div>
                      {['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(tx.paymentType) && (
                        <div className="mt-1 flex flex-wrap gap-1 items-center" id={`tx-metadata-${tx.id}`}>
                          {tx.documentNo && (
                            <span className="bg-slate-100 text-slate-600 px-1 py-0.5 rounded text-[9px] font-mono">
                              No: {tx.documentNo}
                            </span>
                          )}
                          {tx.dueDate && (
                            <span className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded text-[9px] font-mono font-bold">
                              Vade: {tx.dueDate.split('-').reverse().join('.')}
                            </span>
                          )}
                          {tx.documentStatus && (
                            <span className={`px-1 py-0.5 rounded text-[9px] font-bold border ${getDocumentStatusBadgeClass(tx.documentStatus)}`}>
                              {getDocumentStatusLabel(tx.documentStatus)}
                            </span>
                          )}
                          {tx.debtorName && (
                            <span className="bg-slate-50 text-slate-500 px-1 py-0.5 rounded text-[9px] italic truncate max-w-[100px]" title={`Keşideci: ${tx.debtorName}`}>
                              B: {tx.debtorName}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Payment Method */}
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] border font-medium whitespace-nowrap ${getPaymentTypeBadgeClass(tx.paymentType)}`}>
                        {getPaymentTypeLabel(tx.paymentType)}
                      </span>
                    </td>

                    {/* Invoice Indicator */}
                    <td className="py-3.5 px-4 text-center">
                      {tx.invoiceNumber || tx.invoiceFileName || tx.invoiceAttachedUrl ? (
                        <button
                          id={`view-invoice-btn-${tx.id}`}
                          onClick={() => onViewInvoice(tx)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 text-slate-800 hover:bg-slate-100 border border-slate-200 rounded-md transition-all font-semibold text-[10px]"
                          title="Faturayı Görüntüle"
                        >
                          <Paperclip className="h-3 w-3 shrink-0" />
                          <span>Gör</span>
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* Amount */}
                    <td className={`py-3.5 px-4 text-right font-bold text-sm whitespace-nowrap ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-slate-800'
                    }`}>
                      {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        id={`delete-tx-btn-${tx.id}`}
                        onClick={() => setDeleteTxId(tx.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex"
                        title="İşlemi Sil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteTxId !== null && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setDeleteTxId(null)} />
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl relative z-10 border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mb-4">
                <AlertCircle className="h-6 w-6 animate-bounce" />
              </div>
              <h3 className="text-base font-black text-slate-800">İşlemi Sil?</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Bu mali işlem kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
              <div className="flex gap-3 w-full mt-6">
                <button
                  onClick={() => setDeleteTxId(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer border-0"
                >
                  Vazgeç
                </button>
                <button
                  onClick={() => {
                    if (deleteTxId) {
                      onDeleteTransaction(deleteTxId);
                    }
                    setDeleteTxId(null);
                  }}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-200 hover:shadow-lg transition-all cursor-pointer border-0"
                >
                  Evet, Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
