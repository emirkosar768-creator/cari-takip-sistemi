import React, { useState, useEffect } from 'react';
import { Cari, CariType, Transaction } from '../types';
import { 
  User, 
  Building2, 
  HandCoins, 
  HelpCircle, 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  Trash2,
  AlertCircle
} from 'lucide-react';

interface CariListProps {
  caris: Cari[];
  transactions: Transaction[];
  onAddCari: (cari: Omit<Cari, 'id' | 'createdAt'>) => void;
  onDeleteCari: (id: string) => void;
  onSelectCari: (cari: Cari) => void;
}

export default function CariList({ 
  caris, 
  transactions, 
  onAddCari, 
  onDeleteCari,
  onSelectCari 
}: CariListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<CariType | 'all'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form State
  const [name, setName] = useState('');
  const [type, setType] = useState<CariType>('customer');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<'TRY' | 'USD' | 'EUR'>('TRY');
  const [riskLimit, setRiskLimit] = useState('');
  const [taxOffice, setTaxOffice] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteCariId, setDeleteCariId] = useState<string | null>(null);

  // Auto-generate suggested accounting code based on type
  useEffect(() => {
    if (showAddModal) {
      let prefix = '120.01';
      if (type === 'supplier') {
        prefix = '320.01';
      } else if (type === 'personal_debt') {
        prefix = '336.01';
      } else if (type === 'other') {
        prefix = '320.01';
      }
      
      const count = caris.filter(c => c.type === type).length;
      const nextNum = String(count + 1).padStart(3, '0');
      setCode(`${prefix}.${nextNum}`);
    }
  }, [type, showAddModal, caris]);

  // Cari Balance Calculation
  const getCariBalance = (cariId: string) => {
    const cariTrans = transactions.filter(t => t.cariId === cariId);
    const income = cariTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = cariTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    // Positive balance means we received money from them (or we owe them if they are a supplier)
    // For Müşteri (customer): income - expense (What we billed them - what they paid, wait, let's keep it simple: Net cash balance of that Cari)
    // We can define Balance as: Sum of Incomes - Sum of Expenses from this person.
    // If Income > Expense (Balance is positive, we received more than we paid to/for them)
    // If Expense > Income (Balance is negative, we paid more than we received)
    return {
      income,
      expense,
      balance: income - expense
    };
  };

  const getCariIcon = (type: CariType) => {
    switch(type) {
      case 'customer':
        return <User className="h-3.5 w-3.5 text-indigo-600" id="icon-customer" />;
      case 'supplier':
        return <Building2 className="h-3.5 w-3.5 text-amber-600" id="icon-supplier" />;
      case 'personal_debt':
        return <HandCoins className="h-3.5 w-3.5 text-emerald-600" id="icon-personal" />;
      default:
        return <HelpCircle className="h-3.5 w-3.5 text-slate-500" id="icon-other" />;
    }
  };

  const getCariTypeLabel = (type: CariType) => {
    switch(type) {
      case 'customer': return 'Müşteri';
      case 'supplier': return 'Tedarikçi';
      case 'personal_debt': return 'Bireysel Borç / Elden';
      default: return 'Diğer / Genel';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
    if (!name.trim()) {
      setFormError('Lütfen cari adını/şirket unvanını giriniz.');
      return;
    }
    onAddCari({
      name: name.trim(),
      type,
      code: code.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      description: description.trim() || undefined,
      currency,
      riskLimit: riskLimit ? parseFloat(riskLimit) : undefined,
      taxOffice: taxOffice.trim() || undefined,
      taxNumber: taxNumber.trim() || undefined,
      address: address.trim() || undefined,
    });
    
    // Reset Form
    setName('');
    setType('customer');
    setCode('');
    setPhone('');
    setEmail('');
    setDescription('');
    setCurrency('TRY');
    setRiskLimit('');
    setTaxOffice('');
    setTaxNumber('');
    setAddress('');
    setFormError('');
    setShowAddModal(false);
  };

  const filteredCaris = caris.filter(cari => {
    const matchesSearch = cari.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cari.code && cari.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (cari.description && cari.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (cari.phone && cari.phone.includes(searchTerm)) ||
      (cari.email && cari.email.toLowerCase().includes(searchTerm.toLowerCase()));
      
    const matchesType = selectedType === 'all' || cari.type === selectedType;
    
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6" id="cari-list-container">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-4 rounded-xl shadow-xs" id="cari-header">
        <div className="relative flex-1" id="search-wrapper">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="cari-search-input"
            type="text"
            placeholder="Cari adı, cari kodu, telefon, e-posta veya açıklama ara..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-2" id="filter-wrapper">
          <select
            id="cari-type-filter"
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-slate-900 font-semibold cursor-pointer"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as CariType | 'all')}
          >
            <option value="all">Tüm Türler</option>
            <option value="customer">Müşteri</option>
            <option value="supplier">Tedarikçi</option>
            <option value="personal_debt">Bireysel Borç / Elden</option>
            <option value="other">Diğer</option>
          </select>

          <button
            id="add-cari-btn"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-950 text-white rounded-lg text-xs font-semibold hover:bg-slate-900 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Yeni Cari Kartı
          </button>
        </div>
      </div>

      {/* Grid of Caris */}
      {filteredCaris.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-100" id="no-cari-state">
          <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-full mb-3">
            <User className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-medium text-slate-900">Cari Kart Bulunamadı</h3>
          <p className="text-xs text-slate-500 mt-1">
            {searchTerm || selectedType !== 'all' 
              ? 'Arama kriterlerinize uyan kayıt bulunmuyor.' 
              : 'Henüz sisteme kayıtlı bir cari hesap bulunmuyor.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="cari-cards-grid">
          {filteredCaris.map(cari => {
            const { balance } = getCariBalance(cari.id);
            const cariCurrency = cari.currency || 'TRY';
            const currencySymbol = cariCurrency === 'USD' ? '$' : cariCurrency === 'EUR' ? '€' : '₺';
            const hasRiskLimit = cari.riskLimit !== undefined && cari.riskLimit > 0;
            const isOverLimit = hasRiskLimit && Math.abs(balance) > (cari.riskLimit || 0);

            return (
              <div 
                key={cari.id}
                id={`cari-card-${cari.id}`}
                onClick={() => onSelectCari(cari)}
                className={`group bg-white border ${
                  isOverLimit ? 'border-rose-300 bg-rose-50/10 hover:border-rose-400' : 'border-slate-100 hover:border-slate-800'
                } rounded-xl p-4 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        cari.type === 'customer' ? 'bg-slate-100 text-slate-800' :
                        cari.type === 'supplier' ? 'bg-amber-50/50 text-amber-800' :
                        cari.type === 'personal_debt' ? 'bg-emerald-50 text-emerald-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {getCariIcon(cari.type)}
                        {getCariTypeLabel(cari.type)}
                      </span>
                      {cari.code && (
                        <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-50 border border-slate-200/50 px-1.5 py-0.5 rounded">
                          {cari.code}
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase">
                        {cariCurrency}
                      </span>
                    </div>
                    
                    {cari.id !== 'c6' && ( // Don't allow deleting generic general expense cari
                      <button
                        id={`delete-cari-btn-${cari.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteCariId(cari.id);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-slate-50 transition-colors shrink-0"
                        title="Cari Kartı Sil"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-800 line-clamp-1 group-hover:text-slate-950 transition-colors">
                    {cari.name}
                  </h3>

                  {/* Tax and Contact Info Quick Badges */}
                  <div className="flex flex-wrap gap-1 text-[10px] text-slate-400">
                    {cari.taxNumber && (
                      <span className="bg-slate-50 px-1 py-0.5 rounded border border-slate-100">
                        VKN/TC: {cari.taxNumber}
                      </span>
                    )}
                    {hasRiskLimit && (
                      <span className={`px-1 py-0.5 rounded border ${isOverLimit ? 'bg-rose-100 text-rose-700 border-rose-200 font-bold' : 'bg-slate-50 border-slate-200'}`}>
                        Risk Lmt: {cari.riskLimit?.toLocaleString('tr-TR')} {currencySymbol}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-medium group-hover:text-slate-500 transition-colors uppercase tracking-wider">Bakiye</span>
                    {isOverLimit && (
                      <span className="text-[9px] text-rose-600 font-bold animate-pulse">⚠️ Limit Aşımı!</span>
                    )}
                  </div>
                  <span className={`text-xs font-bold flex items-center gap-0.5 ${
                    balance > 0 ? 'text-emerald-600' :
                    balance < 0 ? 'text-rose-600' :
                    'text-slate-500'
                  }`}>
                    {balance > 0 ? <TrendingUp className="h-3 w-3" /> : balance < 0 ? <TrendingDown className="h-3 w-3" /> : null}
                    {balance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Cari Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="add-cari-modal">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-scale-up" id="modal-container">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Yeni Cari Hesap Kartı Oluştur</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-semibold p-1"
                id="close-modal-btn"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-700" id="form-error">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block">Cari Kartı Türü *</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('customer')}
                    className={`py-2 px-3 border text-xs font-semibold rounded-lg transition-all cursor-pointer text-center ${
                      type === 'customer'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Müşteri
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('supplier')}
                    className={`py-2 px-3 border text-xs font-semibold rounded-lg transition-all cursor-pointer text-center ${
                      type === 'supplier'
                        ? 'border-amber-600 bg-amber-50 text-amber-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Tedarikçi
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('personal_debt')}
                    className={`py-2 px-3 border text-xs font-semibold rounded-lg transition-all cursor-pointer text-center ${
                      type === 'personal_debt'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Bireysel Borç
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('other')}
                    className={`py-2 px-3 border text-xs font-semibold rounded-lg transition-all cursor-pointer text-center ${
                      type === 'other'
                        ? 'border-slate-600 bg-slate-50 text-slate-700 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Diğer
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block">Cari Ünvanı / Kişi Adı *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Özgür Market, Ahmet Yılmaz vb."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block flex justify-between items-center">
                  <span>Muhasebe Hesap Kodu *</span>
                  <span className="text-[10px] text-indigo-600 font-bold">120 veya 320 ile Başlar</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 120.01.001 veya 320.01.001"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-mono"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Telefon Numarası</label>
                  <input
                    type="tel"
                    placeholder="Örn: 0532 123 4567"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">E-Posta Adresi</label>
                  <input
                    type="email"
                    placeholder="Örn: email@adres.com"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Döviz Birimi</label>
                  <select
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 bg-white focus:outline-none focus:border-indigo-500"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'TRY' | 'USD' | 'EUR')}
                  >
                    <option value="TRY">Türk Lirası (TRY - ₺)</option>
                    <option value="USD">Amerikan Doları (USD - $)</option>
                    <option value="EUR">Euro (EUR - €)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Açık Hesap Risk Limiti</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Örn: 50000 (Boşsa limitsiz)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    value={riskLimit}
                    onChange={(e) => setRiskLimit(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Vergi Dairesi</label>
                  <input
                    type="text"
                    placeholder="Örn: Kadıköy V.D."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    value={taxOffice}
                    onChange={(e) => setTaxOffice(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 block">Vergi No / TCKN</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="10 veya 11 Haneli No"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 font-mono"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block">Fatura ve Sevkiyat Adresi</label>
                <textarea
                  rows={2}
                  placeholder="Şirketin resmi fatura adresi..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 block">Açıklama / Notlar</label>
                <textarea
                  rows={3}
                  placeholder="Bu cari hesap ile ilgili önemli detaylar, vadeler veya notlar..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="bg-slate-50 -mx-6 -mb-6 p-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs cursor-pointer"
                >
                  Cari Kartı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteCariId !== null && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setDeleteCariId(null)} />
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl relative z-10 border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mb-4">
                <AlertCircle className="h-6 w-6 animate-bounce" />
              </div>
              <h3 className="text-base font-black text-slate-800">Cariyi Sil?</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                <strong>{caris.find(c => c.id === deleteCariId)?.name}</strong> carisini silmek istediğinize emin misiniz? Cariyi silmek bu cariye bağlı tüm hareketleri silmez ancak 'Genel' cariye aktarır.
              </p>
              <div className="flex gap-3 w-full mt-6">
                <button
                  onClick={() => setDeleteCariId(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer border-0"
                >
                  Vazgeç
                </button>
                <button
                  onClick={() => {
                    if (deleteCariId) {
                      onDeleteCari(deleteCariId);
                    }
                    setDeleteCariId(null);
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
