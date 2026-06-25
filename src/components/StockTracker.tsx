import React, { useState } from 'react';
import { StockItem } from '../types';
import { 
  Package, 
  Plus, 
  Minus, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Info,
  Trash2,
  DollarSign,
  Tag,
  Boxes,
  FileSpreadsheet,
  Layers,
  Edit2
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface StockTrackerProps {
  stockItems: StockItem[];
  onAddStockItem: (item: Omit<StockItem, 'id' | 'createdAt'>) => void;
  onUpdateStockItem: (id: string, updates: Partial<StockItem>) => void;
  onDeleteStockItem: (id: string) => void;
}

export default function StockTracker({
  stockItems,
  onAddStockItem,
  onUpdateStockItem,
  onDeleteStockItem
}: StockTrackerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  
  // Add item form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('Adet');
  const [quantity, setQuantity] = useState<number>(0);
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number>(0);
  const [minLevel, setMinLevel] = useState<number>(5);

  // Adjust quantity form states
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in');
  const [adjustQty, setAdjustQty] = useState<number>(1);
  const [adjustPrice, setAdjustPrice] = useState<number>(0);

  // Filtered items
  const filteredItems = stockItems.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Totals calculations
  const totalStockKinds = stockItems.length;
  const totalQuantity = stockItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPurchaseValue = stockItems.reduce((sum, item) => sum + (item.quantity * item.purchasePrice), 0);
  const totalSaleValue = stockItems.reduce((sum, item) => sum + (item.quantity * item.salePrice), 0);
  const totalPotentialProfit = totalSaleValue - totalPurchaseValue;
  const lowStockItems = stockItems.filter(item => item.quantity <= (item.minLevel ?? 5));

  const handleCreateItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;
    
    onAddStockItem({
      code,
      name,
      unit,
      quantity,
      purchasePrice,
      salePrice,
      minLevel
    });

    // Reset Form
    setCode('');
    setName('');
    setUnit('Adet');
    setQuantity(0);
    setPurchasePrice(0);
    setSalePrice(0);
    setMinLevel(5);
    setShowAddModal(false);
  };

  const handleAdjustQuantitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const diff = adjustType === 'in' ? adjustQty : -adjustQty;
    const newQty = Math.max(0, selectedItem.quantity + diff);

    onUpdateStockItem(selectedItem.id, {
      quantity: newQty,
      // Optionally update prices if user specified new prices
      purchasePrice: adjustType === 'in' && adjustPrice > 0 ? adjustPrice : selectedItem.purchasePrice,
      salePrice: adjustType === 'out' && adjustPrice > 0 ? adjustPrice : selectedItem.salePrice
    });

    setShowAdjustModal(false);
    setSelectedItem(null);
    setAdjustQty(1);
    setAdjustPrice(0);
  };

  const handleExportExcel = () => {
    const data: any[][] = [
      ["STOK ENVANTER RAPORU"],
      [`Tarih: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["Stok Kodu", "Stok Adı", "Birim", "Mevcut Miktar", "Alış Fiyatı (TL)", "Satış Fiyatı (TL)", "Toplam Alış Değeri (TL)", "Toplam Satış Değeri (TL)", "Kritik Limit"],
    ];

    stockItems.forEach(item => {
      data.push([
        item.code,
        item.name,
        item.unit,
        item.quantity,
        item.purchasePrice,
        item.salePrice,
        item.quantity * item.purchasePrice,
        item.quantity * item.salePrice,
        item.minLevel ?? 5
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 25 },
      { wch: 10 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Stok Envanteri");
    XLSX.writeFile(workbook, `Stok_Envanteri_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6" id="stock-tracker-container">
      {/* Metrics Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stock-metrics">
        {/* Total Stock Kinds */}
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Ürün Çeşidi</span>
            <span className="text-xl font-extrabold text-slate-800 mt-1 block">
              {totalStockKinds} <span className="text-xs text-slate-400 font-medium">Kalem</span>
            </span>
          </div>
          <div className="p-3 bg-indigo-50 rounded-full text-indigo-600 shrink-0">
            <Boxes className="h-5 w-5" />
          </div>
        </div>

        {/* Total Valuation */}
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Envanter Değeri (Alış)</span>
            <span className="text-xl font-extrabold text-emerald-600 mt-1 block">
              {totalPurchaseValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
          </div>
          <div className="p-3 bg-emerald-50 rounded-full text-emerald-600 shrink-0">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        {/* Total Sale Value */}
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Satış Değeri</span>
            <span className="text-xl font-extrabold text-blue-600 mt-1 block">
              {totalSaleValue.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
          </div>
          <div className="p-3 bg-blue-50 rounded-full text-blue-600 shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Critical Level Warning */}
        <div className={`border rounded-xl p-4 flex items-center justify-between shadow-xs transition-colors ${
          lowStockItems.length > 0 ? 'bg-amber-50/40 border-amber-200' : 'bg-slate-50/40 border-slate-100'
        }`}>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kritik Stok Uyarısı</span>
            <span className={`text-xl font-extrabold mt-1 block ${lowStockItems.length > 0 ? 'text-amber-600' : 'text-slate-600'}`}>
              {lowStockItems.length} <span className="text-xs font-medium text-slate-400">Ürün</span>
            </span>
          </div>
          <div className={`p-3 rounded-full shrink-0 ${
            lowStockItems.length > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
          }`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Control Actions Bar */}
      <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Stok adı veya kodu ile ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white transition-all"
          />
        </div>

        {/* Actions buttons */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all cursor-pointer shadow-3xs"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel Çıktısı Al
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Yeni Stok Tanımla
          </button>
        </div>
      </div>

      {/* Stock Cards / Table Grid */}
      <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-xs">
        {filteredItems.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex p-3 bg-slate-50 rounded-full text-slate-400 mb-3">
              <Package className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-800">Stok Kaydı Bulunmamaktadır</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Henüz envanter tanımlaması yapmadınız. "Yeni Stok Tanımla" butonu ile ilk ürününüzü ekleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Kod</th>
                  <th className="py-3.5 px-4">Stok Adı</th>
                  <th className="py-3.5 px-4">Miktar / Birim</th>
                  <th className="py-3.5 px-4">Alış Fiyatı</th>
                  <th className="py-3.5 px-4">Satış Fiyatı</th>
                  <th className="py-3.5 px-4">Envanter Değeri</th>
                  <th className="py-3.5 px-4 text-center">Durum</th>
                  <th className="py-3.5 px-4 text-center w-[160px]">Stok Hareketi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredItems.map(item => {
                  const isLow = item.quantity <= (item.minLevel ?? 5);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Code */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-500 whitespace-nowrap">
                        {item.code}
                      </td>

                      {/* Name */}
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {item.name}
                      </td>

                      {/* Quantity & Unit */}
                      <td className="py-3.5 px-4 font-medium">
                        <span className="text-slate-900 font-bold">{item.quantity}</span> {item.unit}
                      </td>

                      {/* Purchase Price */}
                      <td className="py-3.5 px-4 font-medium text-slate-600">
                        {item.purchasePrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </td>

                      {/* Sale Price */}
                      <td className="py-3.5 px-4 font-medium text-indigo-600">
                        {item.salePrice.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </td>

                      {/* Value (Quantity * Purchase Price) */}
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {(item.quantity * item.purchasePrice).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 font-bold text-[9px] uppercase">
                            Kritik Seviye
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold text-[9px] uppercase">
                            Yeterli
                          </span>
                        )}
                      </td>

                      {/* Actions for stock increase/decrease */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setAdjustType('in');
                              setAdjustPrice(item.purchasePrice);
                              setShowAdjustModal(true);
                            }}
                            className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer inline-flex"
                            title="Stok Girişi (Alış)"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setAdjustType('out');
                              setAdjustPrice(item.salePrice);
                              setShowAdjustModal(true);
                            }}
                            className="p-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer inline-flex"
                            title="Stok Çıkışı (Satış)"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`${item.name} stok kartını tamamen silmek istiyor musunuz?`)) {
                                onDeleteStockItem(item.id);
                              }
                            }}
                            className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex"
                            title="Sil"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Add Stock Item */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-150 max-w-md w-full shadow-xl overflow-hidden animate-fade-in">
            <div className="bg-slate-900 p-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-indigo-400" />
                <h3 className="text-sm font-bold">Yeni Stok Envanteri Tanımla</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateItemSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 block">Stok Kodu *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn: STK-102"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 block">Ölçü Birimi</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900 bg-white"
                  >
                    <option value="Adet">Adet</option>
                    <option value="Metre">Metre</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="lt">Litre (lt)</option>
                    <option value="Koli">Koli</option>
                    <option value="Ton">Ton</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 block">Stok / Malzeme Adı *</label>
                <input
                  type="text"
                  required
                  placeholder="örn: Çimento (50 kg) veya Profil Demiri"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 block">Başlangıç Miktarı</label>
                  <input
                    type="number"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 block">Alış Fiyatı (TL)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500 block">Satış Fiyatı (TL)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={salePrice}
                    onChange={(e) => setSalePrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 block">Kritik Stok Uyarı Limiti</label>
                <input
                  type="number"
                  min="0"
                  value={minLevel}
                  onChange={(e) => setMinLevel(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                />
                <span className="text-[10px] text-slate-400">Stok miktarı bu limitin altına indiğinde panoda uyarı gösterilir.</span>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  İptal Et
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  Stok Kartı Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Adjust Stock Quantity (Giriş/Çıkış) */}
      {showAdjustModal && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-150 max-w-sm w-full shadow-xl overflow-hidden animate-fade-in">
            <div className={`p-4 flex items-center justify-between text-white ${
              adjustType === 'in' ? 'bg-emerald-600' : 'bg-rose-600'
            }`}>
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-white" />
                <h3 className="text-sm font-bold">
                  {adjustType === 'in' ? 'Stok Girişi (Alış İşlemi)' : 'Stok Çıkışı (Satış İşlemi)'}
                </h3>
              </div>
              <button onClick={() => { setShowAdjustModal(false); setSelectedItem(null); }} className="text-white hover:text-white/80 cursor-pointer">
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustQuantitySubmit} className="p-5 space-y-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Seçilen Ürün</span>
                <span className="text-sm font-bold text-slate-800">{selectedItem.name} ({selectedItem.code})</span>
                <span className="text-xs text-slate-500 block mt-1">
                  Mevcut Miktar: <strong className="text-slate-800 font-bold">{selectedItem.quantity} {selectedItem.unit}</strong>
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 block">İşlem Miktarı ({selectedItem.unit})</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 block">
                  {adjustType === 'in' ? 'Yeni Birim Alış Fiyatı (TL)' : 'Birim Satış Fiyatı (TL)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={adjustPrice}
                  onChange={(e) => setAdjustPrice(parseFloat(e.target.value) || 0)}
                  placeholder="Boş bırakırsanız mevcut fiyat kalır"
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAdjustModal(false); setSelectedItem(null); }}
                  className="flex-1 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                    adjustType === 'in' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  Hareketi Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
