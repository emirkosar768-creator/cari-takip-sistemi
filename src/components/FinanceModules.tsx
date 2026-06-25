import React, { useState } from 'react';
import { Cari, Transaction, PaymentType, StockItem } from '../types';
import { 
  Plus, 
  FileText, 
  PieChart, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  CheckCircle2, 
  AlertCircle,
  Coins,
  Wallet,
  CreditCard,
  Building2,
  Calendar,
  User,
  Search,
  Tag,
  Check,
  Printer,
  Download,
  FileSpreadsheet,
  X,
  Clock,
  Filter,
  Eye,
  Edit,
  Paperclip,
  Upload,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface FinanceModuleProps {
  caris: Cari[];
  transactions: Transaction[];
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
  onDeleteTransaction?: (id: string) => void;
  activeSubTab?: any;
  setActiveSubTab?: any;
  stockItems?: StockItem[];
}

// ==========================================
// REUSABLE PREVIEW & EDIT MODAL COMPONENTS
// ==========================================

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
}

export function DeleteConfirmModal({ isOpen, onClose, onConfirm, title = "Kaydı Sil", message = "Bu kaydı silmek istediğinize emin misiniz? Bu işlem geri alınamaz." }: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs" id="delete-confirm-modal">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 text-left border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0 text-rose-600">
            <Trash2 className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all cursor-pointer border-0"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs border-0"
          >
            Sil
          </button>
        </div>
      </div>
    </div>
  );
}

interface TransactionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  caris: Cari[];
  onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
}

export function TransactionPreviewModal({ isOpen, onClose, transaction, caris, onUpdateTransaction }: TransactionPreviewModalProps) {
  const [dragActive, setDragActive] = useState(false);

  if (!isOpen || !transaction) return null;

  const cari = caris.find(c => c.id === transaction.cariId);
  const isIncome = transaction.type === 'income';

  // Format Date Helper
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    return dateStr.split('-').reverse().join('.');
  };

  // Base64 file upload helper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpdateTransaction) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateTransaction(transaction.id, {
          invoiceAttachedUrl: reader.result as string,
          invoiceFileName: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file && onUpdateTransaction) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateTransaction(transaction.id, {
          invoiceAttachedUrl: reader.result as string,
          invoiceFileName: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleRemoveFile = () => {
    if (onUpdateTransaction) {
      onUpdateTransaction(transaction.id, {
        invoiceAttachedUrl: undefined,
        invoiceFileName: undefined
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Determine document type name
  const isCheckOrNote = ['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(transaction.paymentType);
  const getDocumentTypeName = () => {
    if (transaction.paymentType === 'check_receivable') return 'Müşteri Tahsilat Çeki';
    if (transaction.paymentType === 'check_payable') return 'Borç Ödeme Çeki';
    if (transaction.paymentType === 'note_receivable') return 'Müşteri Alacak Senedi';
    if (transaction.paymentType === 'note_payable') return 'Borç Ödeme Senedi';
    return isIncome ? 'Satış Faturası' : 'Alış / Gider Faturası';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto" id="preview-modal-overlay">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider">{getDocumentTypeName()} Önizlemesi</h3>
              <p className="text-[10px] text-slate-400 font-medium">Belge No: {transaction.invoiceNumber || transaction.documentNo || 'EF-AÇIK'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content - Scrollable */}
        <div className="p-6 md:p-8 space-y-6 overflow-y-auto flex-1 text-left">
          {isCheckOrNote ? (
            /* Visual Check/Note Draft Layout */
            <div className="space-y-6">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block text-center">— FİZİKSEL EVRAK SİLÜETİ (ÖNİZLEME) —</span>
              
              <div className="relative border-4 border-double border-emerald-800/40 bg-emerald-50/20 rounded-2xl p-6 shadow-md overflow-hidden space-y-4">
                {/* Watermark background */}
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] select-none pointer-events-none transform -rotate-12">
                  <span className="text-7xl font-black tracking-widest text-emerald-950 uppercase">{transaction.documentStatus || 'PORTFÖY'}</span>
                </div>

                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold text-emerald-900/60 uppercase tracking-widest block">TÜRKİYE CUMHURİYETİ KIYMETLİ EVRAKI</span>
                    <h4 className="text-sm font-black text-slate-800">{transaction.paymentType.includes('check') ? 'BANKA ÇEKİ' : 'VADELİ SENET'}</h4>
                  </div>
                  <div className="bg-emerald-100/80 border border-emerald-200 px-3 py-1.5 rounded-lg text-right">
                    <span className="text-[9px] font-bold text-emerald-800 block">VADE / ÖDEME TARİHİ</span>
                    <span className="text-xs font-black text-slate-800 font-mono">{formatDate(transaction.dueDate || transaction.date)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-dashed border-emerald-800/20 text-xs">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Ödeyecek / Borçlu (Keşideci)</span>
                    <span className="font-bold text-slate-800 text-sm block">{transaction.debtorName || cari?.name || 'Belirtilmedi'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Alacaklı / Lehtar</span>
                    <span className="font-bold text-slate-800 text-sm block">{isIncome ? 'Kendi Şirketimiz' : (cari?.name || 'Belirtilmedi')}</span>
                  </div>
                </div>

                {transaction.endorserName && (
                  <div className="text-xs bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                    <span className="text-[9px] font-bold text-emerald-800 block uppercase">Ciro Eden / Aracı Belge Sahibi</span>
                    <span className="font-semibold text-slate-700">{transaction.endorserName}</span>
                  </div>
                )}

                <div className="pt-4 border-t border-emerald-800/20 flex justify-between items-center">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Evrak / Seri No</span>
                    <span className="font-mono text-xs font-bold text-slate-700">{transaction.documentNo || 'SERI-BELİRSİZ'}</span>
                  </div>
                  
                  <div className="bg-emerald-800 text-white font-mono px-4 py-2 rounded-xl text-sm font-black tracking-tight flex items-center gap-1">
                    <span>#</span>
                    <span>{transaction.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                    <span>TL</span>
                    <span>#</span>
                  </div>
                </div>

                <div className="pt-4 flex justify-between text-[10px] text-slate-400 font-semibold italic">
                  <span>Açıklama: {transaction.description || 'İşlem karşılığı evrak teslimidir.'}</span>
                  <div className="text-center w-24 border-t border-slate-200 pt-1">İmza / Yetkili</div>
                </div>
              </div>

              {/* Status details */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                <div>
                  <span className="font-semibold text-slate-400 block uppercase text-[9px]">Mevcut Evrak Durumu</span>
                  <span className="inline-flex mt-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {transaction.documentStatus === 'portfolio' ? 'Portföyde (Bekliyor)' :
                     transaction.documentStatus === 'endorsed' ? 'Ciro Edildi / Devredildi' :
                     transaction.documentStatus === 'collected' ? 'Tahsil Edildi (Kapatıldı)' :
                     transaction.documentStatus === 'paid' ? 'Ödendi (Borç Kapatıldı)' :
                     transaction.documentStatus === 'unpaid' ? 'Ödenmedi / Protestolu' : 'Portföyde'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 block uppercase text-[9px]">Sistem Kayıt Tarihi</span>
                  <span className="font-bold text-slate-700 block mt-1">{formatDate(transaction.date)}</span>
                </div>
              </div>
            </div>
          ) : (
            /* Traditional Invoice Layout (A4 Style) */
            <div className="space-y-6">
              {/* Invoice A4 Visual Container */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700"></div>

                {/* Top Section */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-5">
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold text-indigo-600 tracking-wider uppercase block">TİCARİ RESMİ EVRAK</span>
                    <h4 className="text-lg font-black text-slate-900 uppercase">
                      {isIncome ? 'SATIŞ FATURASI' : 'ALIŞ / GİDER BELGESİ'}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono">Fatura ID: {transaction.id}</p>
                  </div>
                  <div className="text-left md:text-right text-xs space-y-0.5">
                    <div>Fatura No: <span className="font-mono font-bold text-slate-800">{transaction.invoiceNumber || 'EF-AÇIK'}</span></div>
                    <div>Tarih: <span className="font-bold text-slate-800">{formatDate(transaction.date)}</span></div>
                    {transaction.dueDate && <div>Vade Tarihi: <span className="font-bold text-slate-800">{formatDate(transaction.dueDate)}</span></div>}
                  </div>
                </div>

                {/* Parties Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs pt-1">
                  <div className="space-y-1.5">
                    <span className="font-bold text-indigo-600 uppercase text-[9px] tracking-wider block">Yayıncı / Düzenleyen Şirket</span>
                    <div className="font-black text-slate-800 text-sm">{isIncome ? 'Merkez Ticaret A.Ş.' : (cari?.name || 'Genel Şirket Gideri')}</div>
                    {isIncome ? (
                      <div className="text-slate-500 space-y-0.5 font-medium">
                        <div>Vergi Dairesi: Beşiktaş V.D.</div>
                        <div>VKN: 8930491039</div>
                        <div>Adres: Nispetiye Cd. No: 44, Beşiktaş / İstanbul</div>
                      </div>
                    ) : (
                      <div className="text-slate-500 space-y-0.5 font-medium">
                        {cari?.taxOffice && <div>Vergi Dairesi: {cari.taxOffice}</div>}
                        {cari?.taxNumber && <div>VKN/TCKN: {cari.taxNumber}</div>}
                        {cari?.address && <div>Adres: {cari.address}</div>}
                        {cari?.phone && <div>Telefon: {cari.phone}</div>}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 md:text-right">
                    <span className="font-bold text-indigo-600 uppercase text-[9px] tracking-wider block">Müşteri / Muhatap Bilgileri</span>
                    <div className="font-black text-slate-800 text-sm">{isIncome ? (cari?.name || 'Genel Cari Kaydı') : 'Şirketimiz (Kendi Hesabımız)'}</div>
                    {isIncome ? (
                      <div className="text-slate-500 space-y-0.5 font-medium md:items-end md:flex md:flex-col">
                        {cari?.taxOffice && <div>Vergi Dairesi: {cari.taxOffice}</div>}
                        {cari?.taxNumber && <div>VKN/TCKN: {cari.taxNumber}</div>}
                        {cari?.address && <div className="max-w-[280px] text-right">{cari.address}</div>}
                        {cari?.phone && <div>Telefon: {cari.phone}</div>}
                      </div>
                    ) : (
                      <div className="text-slate-500 space-y-0.5 font-medium md:items-end md:flex md:flex-col">
                        <div>Vergi Dairesi: Beşiktaş V.D.</div>
                        <div>VKN: 8930491039</div>
                        <div>Adres: Nispetiye Cd. No: 44, Beşiktaş / İstanbul</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Items/Category Table */}
                <div className="border border-slate-100 rounded-xl overflow-hidden mt-4">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 font-bold text-slate-500 uppercase text-[9px] border-b border-slate-100">
                        <th className="px-4 py-2.5">Açıklama / Kalem</th>
                        <th className="px-4 py-2.5 text-center">Birim / Kod</th>
                        <th className="px-4 py-2.5 text-center">Miktar</th>
                        <th className="px-4 py-2.5 text-right">Birim Fiyat</th>
                        <th className="px-4 py-2.5 text-right">KDV %</th>
                        <th className="px-4 py-2.5 text-right">Satır Toplamı</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-600 font-medium">
                      <tr>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{transaction.category}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{transaction.description || 'Hizmet veya ürün temini kalemi.'}</div>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-slate-500">
                          {transaction.stockCode || 'HZM-001'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {transaction.quantity || 1} {transaction.unit || 'Adet'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {(transaction.amount / (transaction.quantity || 1)).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                        <td className="px-4 py-3 text-right text-slate-400">20% (Dahil)</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800">
                          {transaction.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Calculations summary */}
                <div className="flex flex-col md:flex-row md:justify-between items-start md:items-end gap-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
                  <div className="space-y-1 flex-1">
                    <div>Ödeme Yöntemi: <span className="font-bold text-slate-700 font-sans">
                      {transaction.paymentType === 'bank_transfer' ? 'Banka EFT/Havale' :
                       transaction.paymentType === 'cash_hand' ? 'Elden Nakit' :
                       transaction.paymentType === 'credit_card' ? 'Kredi Kartı / POS' : 'Diğer'}
                    </span></div>
                    <div>Fatura Durumu: <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${transaction.isPaid !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {transaction.isPaid !== false ? 'KAPALI FATURA (ÖDENDİ)' : 'AÇIK FATURA (ÖDENMEDİ)'}
                    </span></div>
                  </div>

                  <div className="w-full md:w-64 space-y-1.5 text-right font-medium">
                    <div className="flex justify-between">
                      <span>KDV Matrahı:</span>
                      <span className="text-slate-800">{(transaction.amount / 1.2).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Hesaplanan KDV (%20):</span>
                      <span className="text-slate-800">{(transaction.amount - (transaction.amount / 1.2)).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
                    </div>
                    <div className="flex justify-between text-sm font-black border-t border-slate-100 pt-1.5 text-slate-900">
                      <span>GENEL TOPLAM:</span>
                      <span className="text-indigo-600 font-mono">{transaction.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Attachment / Upload Section */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Paperclip className="h-4 w-4 text-slate-400" />
                Fatura Görseli / Belge Eki
              </span>
              {transaction.invoiceAttachedUrl && (
                <button
                  onClick={handleRemoveFile}
                  className="text-[10px] font-bold text-rose-500 hover:text-rose-700 hover:underline cursor-pointer bg-transparent border-0"
                >
                  Belgeyi Kaldır
                </button>
              )}
            </div>

            {transaction.invoiceAttachedUrl ? (
              <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-white p-3 flex flex-col items-center">
                <img
                  src={transaction.invoiceAttachedUrl}
                  alt={transaction.invoiceFileName || 'Ek Belge'}
                  className="max-h-64 object-contain rounded-lg border border-slate-100"
                  referrerPolicy="no-referrer"
                />
                <span className="text-[10px] text-slate-400 font-mono font-semibold mt-2 block truncate max-w-xs">
                  {transaction.invoiceFileName || 'belge_eki.png'}
                </span>
              </div>
            ) : (
              <div
                onDragOver={handleDrag}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-all flex flex-col items-center justify-center gap-2 ${
                  dragActive ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="p-2 bg-slate-100 text-slate-500 rounded-xl">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <label className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer hover:underline block">
                    Belge yüklemek için tıklayın
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">veya resmi bu alana sürükleyip bırakın (PNG, JPG)</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 transition-all cursor-pointer"
          >
            Kapat
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Yazdır / PDF İndir
          </button>
        </div>
      </div>
    </div>
  );
}

interface TransactionEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  caris: Cari[];
  stockItems?: StockItem[];
  onUpdateTransaction: (id: string, updates: Partial<Transaction>) => void;
}

export function TransactionEditModal({ isOpen, onClose, transaction, caris, stockItems = [], onUpdateTransaction }: TransactionEditModalProps) {
  // Form states
  const [cariId, setCariId] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('bank_transfer');
  const [isPaid, setIsPaid] = useState(true);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [stockCode, setStockCode] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('Adet');

  // Check / Note Specifics
  const [documentNo, setDocumentNo] = useState('');
  const [debtorName, setDebtorName] = useState('');
  const [endorserName, setEndorserName] = useState('');
  const [documentStatus, setDocumentStatus] = useState<'portfolio' | 'endorsed' | 'collected' | 'paid' | 'unpaid'>('portfolio');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Initialize fields on open
  React.useEffect(() => {
    if (transaction) {
      setCariId(transaction.cariId || '');
      setCategory(transaction.category || '');
      setAmount(transaction.amount.toString());
      setDate(transaction.date || '');
      setDueDate(transaction.dueDate || '');
      setPaymentType(transaction.paymentType || 'bank_transfer');
      setIsPaid(transaction.isPaid !== false);
      setInvoiceNumber(transaction.invoiceNumber || '');
      setDescription(transaction.description || '');
      setStockCode(transaction.stockCode || '');
      setQuantity(transaction.quantity ? transaction.quantity.toString() : '');
      setUnit(transaction.unit || 'Adet');

      setDocumentNo(transaction.documentNo || '');
      setDebtorName(transaction.debtorName || '');
      setEndorserName(transaction.endorserName || '');
      setDocumentStatus(transaction.documentStatus || 'portfolio');
    }
  }, [transaction, isOpen]);

  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === 'income';
  const isCheckOrNote = ['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(transaction.paymentType);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Lütfen geçerli bir tutar girin.');
      return;
    }

    const updates: Partial<Transaction> = {
      cariId: cariId || undefined,
      category,
      amount: parsedAmount,
      date,
      dueDate: dueDate || undefined,
      paymentType,
      isPaid,
      invoiceNumber: invoiceNumber.trim() || undefined,
      description: description.trim(),
      stockCode: stockCode || undefined,
      quantity: quantity ? parseFloat(quantity) : undefined,
      unit: stockCode ? unit : undefined,
    };

    if (isCheckOrNote) {
      updates.documentNo = documentNo || undefined;
      updates.debtorName = debtorName || undefined;
      updates.endorserName = endorserName || undefined;
      updates.documentStatus = documentStatus;
    }

    onUpdateTransaction(transaction.id, updates);
    setSuccessMsg('Kayıt başarıyla güncellendi!');
    
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto" id="edit-modal-overlay">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between shrink-0 text-left">
          <div className="flex items-center gap-2">
            <Edit className="h-5 w-5 text-indigo-200" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Mali Belgeyi / Evrakı Düzenle</h3>
              <p className="text-[10px] text-indigo-200 font-medium font-mono">İşlem ID: {transaction.id}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-indigo-800 text-indigo-300 hover:text-white rounded-lg transition-colors cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 md:p-8 space-y-4 text-left text-xs">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-bold text-slate-500 block">Cari Kart İlişkisi</label>
              <select
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700 bg-white"
                value={cariId}
                onChange={(e) => setCariId(e.target.value)}
              >
                <option value="">İlişkisiz (Genel Kayıt)</option>
                {caris.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type === 'customer' ? 'Müşteri' : 'Tedarikçi'})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 block">Tutar *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  className="w-full pl-7 pr-12 py-2 border border-slate-200 rounded-lg text-slate-700 font-bold"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <span className="absolute left-3 top-2 text-xs text-slate-400">₺</span>
                <span className="absolute right-3 top-2 text-[10px] text-slate-400">TRY</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="font-bold text-slate-500 block">Kategori *</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-500 block">İşlem Tarihi *</label>
              <input
                type="date"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {!isCheckOrNote ? (
            /* Invoice specifics */
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Fatura No</label>
                  <input
                    type="text"
                    placeholder="Örn: SAT20260012"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Vade Tarihi</label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Ödeme Yöntemi *</label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700 bg-white"
                    value={paymentType}
                    onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                  >
                    <option value="bank_transfer">Banka Havalesi / EFT</option>
                    <option value="cash_hand">Elden Nakit</option>
                    <option value="credit_card">Kredi Kartı / POS</option>
                    <option value="other">Diğer</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Stok Kodu (Opsiyonel)</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={stockCode}
                    onChange={(e) => setStockCode(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Miktar</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Birim</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-500 block">Ödeme / Fatura Durumu *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700 bg-white"
                  value={isPaid ? 'paid' : 'unpaid'}
                  onChange={(e) => setIsPaid(e.target.value === 'paid')}
                >
                  <option value="paid">Tahsil Edildi / Ödendi (Kapalı Fatura)</option>
                  <option value="unpaid">Tahsil Edilmedi / Açık Fatura</option>
                </select>
              </div>
            </>
          ) : (
            /* Check / Note specifics */
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Evrak Seri No *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: TR-CK-90234"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={documentNo}
                    onChange={(e) => setDocumentNo(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Vade Tarihi *</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Evrak Durumu *</label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700 bg-white"
                    value={documentStatus}
                    onChange={(e) => setDocumentStatus(e.target.value as any)}
                  >
                    <option value="portfolio">Portföyde (Bekliyor)</option>
                    <option value="endorsed">Ciro Edildi</option>
                    <option value="collected">Tahsil Edildi (Kapatıldı)</option>
                    <option value="paid">Ödendi (Borç Kapatıldı)</option>
                    <option value="unpaid">Ödenmedi / Gecikmeli</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Borçlu / Keşideci Nitelik</label>
                  <input
                    type="text"
                    placeholder="Evrakı imzalayan firma/şahıs"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={debtorName}
                    onChange={(e) => setDebtorName(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-500 block">Ciro Eden / Lehtar</label>
                  <input
                    type="text"
                    placeholder="Ciro eden aracı"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
                    value={endorserName}
                    onChange={(e) => setEndorserName(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="font-bold text-slate-500 block">Açıklama</label>
            <textarea
              rows={3}
              placeholder="Ek açıklamalar..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-700"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Form Footer Buttons */}
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all cursor-pointer shadow-xs"
            >
              Değişiklikleri Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TransactionAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  caris: Cari[];
  defaultPaymentType: 'cash_hand' | 'bank_transfer';
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
}

export function TransactionAddModal({ isOpen, onClose, caris, defaultPaymentType, onAddTransaction }: TransactionAddModalProps) {
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [cariId, setCariId] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setType('income');
      setCariId('');
      setCategory('');
      setCustomCategory('');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setDescription('');
      setInvoiceNumber('');
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTypeChange = (newType: 'income' | 'expense') => {
    setType(newType);
    setCategory(''); // Reset category on type change
  };

  const categories = type === 'income' 
    ? [
        { value: 'Mal / Ürün Satışı', label: 'Mal / Ürün Satışı' },
        { value: 'Hizmet Bedeli', label: 'Hizmet Bedeli' },
        { value: 'Elden Alınan', label: 'Elden Alınan' },
        { value: 'Ortak Yatırımı', label: 'Ortak Yatırımı' },
        { value: 'Faiz / Repo Geliri', label: 'Faiz / Repo Geliri' },
        { value: 'other', label: 'Diğer (Kendiniz Yazın)' }
      ]
    : [
        { value: 'Mal / Ürün Alımı', label: 'Mal / Ürün Alımı' },
        { value: 'Maaş / Personel Ödemesi', label: 'Maaş / Personel Ödemesi' },
        { value: 'Ofis Kira Ödemesi', label: 'Ofis Kira Ödemesi' },
        { value: 'Elektrik / Su / Doğalgaz Faturası', label: 'Elektrik / Su / Doğalgaz Faturası' },
        { value: 'İnternet / Telefon Faturası', label: 'İnternet / Telefon Faturası' },
        { value: 'Yol / Ulaşım Gideri', label: 'Yol / Ulaşım Gideri' },
        { value: 'Yemek / Temsil Gideri', label: 'Yemek / Temsil Gideri' },
        { value: 'Reklam / Pazarlama', label: 'Reklam / Pazarlama' },
        { value: 'Kargo / Posta', label: 'Kargo / Posta' },
        { value: 'Vergi / SGK Ödemesi', label: 'Vergi / SGK Ödemesi' },
        { value: 'other', label: 'Diğer (Kendiniz Yazın)' }
      ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Lütfen geçerli bir tutar girin.');
      return;
    }

    const selectedCategory = category === 'other' ? customCategory.trim() : category;
    if (!selectedCategory) {
      setErrorMsg('Lütfen bir kategori seçin veya yazın.');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('Lütfen işlem açıklamasını girin.');
      return;
    }

    onAddTransaction({
      type,
      cariId: cariId || undefined,
      category: selectedCategory,
      amount: parsedAmount,
      date,
      paymentType: defaultPaymentType,
      isPaid: true,
      description: description.trim(),
      invoiceNumber: invoiceNumber.trim() || undefined
    });

    setSuccessMsg('İşlem kaydı başarıyla eklendi!');
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto" id="add-transaction-modal">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className={`px-6 py-4 text-white flex items-center justify-between shrink-0 text-left ${defaultPaymentType === 'cash_hand' ? 'bg-emerald-800' : 'bg-indigo-900'}`}>
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-white" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                {defaultPaymentType === 'cash_hand' ? 'Yeni Kasa İşlemi Ekle' : 'Yeni Banka İşlemi Ekle'}
              </h3>
              <p className="text-[10px] text-white/80 font-medium">
                {defaultPaymentType === 'cash_hand' ? 'Elden nakit ödeme veya tahsilat girişi.' : 'Banka havalesi, EFT veya FAST işlem girişi.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-black/15 text-white/80 hover:text-white rounded-lg transition-colors cursor-pointer border-0 bg-transparent">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 md:p-8 space-y-4 text-left text-xs">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 font-semibold flex items-center gap-2 animate-pulse">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Type Toggle (Gelir / Gider) */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 block">İşlem Yönü</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`py-2 px-4 rounded-xl font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'income'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
                Nakit Girişi (Gelir)
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`py-2 px-4 rounded-xl font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'expense'
                    ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <ArrowDownRight className="h-4 w-4" />
                Nakit Çıkışı (Gider)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cari Seçimi */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">İlgili Cari (Müşteri/Tedarikçi)</label>
              <select
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
                value={cariId}
                onChange={(e) => setCariId(e.target.value)}
              >
                <option value="">Cari Bağlantısı Yok (Genel İşlem)</option>
                {caris.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type === 'customer' ? 'Müşteri' : 'Tedarikçi'})</option>
                ))}
              </select>
            </div>

            {/* Tarih */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">İşlem Tarihi *</label>
              <input
                type="date"
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tutar */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Tutar (₺) *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0.00"
                  className="w-full pl-3 pr-8 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 font-mono font-bold focus:outline-hidden focus:border-indigo-500 bg-white"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <span className="absolute right-3 top-2.5 text-slate-400 font-bold">₺</span>
              </div>
            </div>

            {/* Fatura / Belge No */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Belge / Fatura No (İsteğe Bağlı)</label>
              <input
                type="text"
                placeholder="Örn: FT-2026-0001"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
              />
            </div>
          </div>

          {/* Kategori Seçimi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Kategori *</label>
              <select
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Kategori Seçin...</option>
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            {category === 'other' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Özel Kategori Adı *</label>
                <input
                  type="text"
                  required
                  placeholder="Kategori girin..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Açıklama */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 block">Açıklama *</label>
            <textarea
              required
              rows={2}
              placeholder="İşleme ait detaylı açıklama giriniz..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-hidden focus:border-indigo-500 bg-white"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Form Footer Buttons */}
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all cursor-pointer border-0"
            >
              İptal
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-white rounded-xl font-bold transition-all cursor-pointer shadow-xs border-0 ${
                defaultPaymentType === 'cash_hand' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface FinanceModuleProps {
  caris: Cari[];
  transactions: Transaction[];
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onUpdateTransaction?: (id: string, updates: Partial<Transaction>) => void;
  activeSubTab?: any;
  setActiveSubTab?: any;
  stockItems?: StockItem[];
}

// ==========================================
// 1. SATIŞLAR MODÜLÜ (SALES MODULE)
// ==========================================
export function SalesModule({ caris, transactions, onAddTransaction, onUpdateTransaction, onDeleteTransaction, activeSubTab, setActiveSubTab }: FinanceModuleProps) {
  const [internalSubTab, setInternalSubTab] = useState<'list' | 'add' | 'reports'>('list');
  const subTab = activeSubTab !== undefined ? activeSubTab : internalSubTab;
  const setSubTab = setActiveSubTab !== undefined ? setActiveSubTab : setInternalSubTab;
  
  // Preview and Edit states
  const [selectedPreviewTx, setSelectedPreviewTx] = useState<Transaction | null>(null);
  const [selectedEditTx, setSelectedEditTx] = useState<Transaction | null>(null);
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);
  
  // Sales states
  const [cariId, setCariId] = useState('');
  const [category, setCategory] = useState('Ürün Satışı');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('bank_transfer');
  const [isPaid, setIsPaid] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Filter only sales (income transactions)
  const salesTransactions = transactions.filter(t => t.type === 'income');

  const customersOnly = caris.filter(c => c.type === 'customer' || c.id === 'c3' || c.id === 'c4');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Lütfen geçerli bir tutar girin.');
      return;
    }

    if (!cariId) {
      setErrorMsg('Lütfen ilişkili bir Müşteri seçin.');
      return;
    }

    onAddTransaction({
      cariId,
      type: 'income',
      category,
      paymentType,
      amount: parsedAmount,
      date,
      dueDate: dueDate || undefined,
      description: description.trim() || 'Satış Faturası / Hizmet Bedeli',
      invoiceNumber: invoiceNumber.trim() || undefined,
      isPaid
    });

    setSuccessMsg('Satış faturası ve cari hareketi başarıyla kaydedildi!');
    setAmount('');
    setDescription('');
    setInvoiceNumber('');
    setDueDate('');
    // Switch back to list after short delay
    setTimeout(() => {
      setSuccessMsg('');
      setSubTab('list');
    }, 1200);
  };

  const handleMarkAsCollected = (id: string) => {
    if (onUpdateTransaction) {
      onUpdateTransaction(id, { isPaid: true });
    }
  };

  // Calculations for Sales Reports
  const totalSales = salesTransactions.reduce((sum, t) => sum + t.amount, 0);
  const collectedSales = salesTransactions.filter(t => t.isPaid !== false).reduce((sum, t) => sum + t.amount, 0);
  const pendingSales = salesTransactions.filter(t => t.isPaid === false).reduce((sum, t) => sum + t.amount, 0);

  // Sales by category
  const salesByCategory = salesTransactions.reduce((acc: { [key: string]: number }, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});

  return (
    <div className="space-y-6" id="sales-finance-module">
      {/* Module Title & Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Satışlar Modülü</h2>
          <p className="text-xs text-slate-400">Tüm satış faturalarınızı, tahsilatlarınızı ve satış raporlarınızı buradan yönetin.</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl self-start md:self-auto">
          <button
            onClick={() => setSubTab('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'list' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Satış Faturaları & Kayıtları
          </button>
          <button
            onClick={() => setSubTab('add')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'add' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Satış Faturası Gir
          </button>
          <button
            onClick={() => setSubTab('reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'reports' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" />
            Satış Raporları
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: SALES LIST / INVOICES */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">TOPLAM SATIŞ</span>
                <span className="text-xl font-black text-emerald-800">{totalSales.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-emerald-500 text-white rounded-xl">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">TAHSİL EDİLEN (KAPALI)</span>
                <span className="text-xl font-black text-indigo-800">{collectedSales.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-indigo-500 text-white rounded-xl">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">BEKLEYEN ALACAK (AÇIK FATURA)</span>
                <span className="text-xl font-black text-amber-800">{pendingSales.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-amber-500 text-white rounded-xl">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-800">Tüm Satış Kayıtları & Faturaları</h4>
              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-lg">{salesTransactions.length} Fatura</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    <th className="px-6 py-3">Tarih</th>
                    <th className="px-6 py-3">Müşteri</th>
                    <th className="px-6 py-3">Fatura No</th>
                    <th className="px-6 py-3">Kategori</th>
                    <th className="px-6 py-3">Ödeme Tipi</th>
                    <th className="px-6 py-3">Durum</th>
                    <th className="px-6 py-3 text-right">Tutar</th>
                    <th className="px-6 py-3 text-center">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
                  {salesTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-400 font-medium">
                        Henüz hiç satış kaydı bulunmamaktadır.
                      </td>
                    </tr>
                  ) : (
                    salesTransactions.map((t) => {
                      const cari = caris.find(c => c.id === t.cariId);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition-all">
                          <td className="px-6 py-3.5 whitespace-nowrap font-medium text-slate-400">{t.date}</td>
                          <td className="px-6 py-3.5 font-bold text-slate-700">{cari?.name || 'Genel Müşteri'}</td>
                          <td className="px-6 py-3.5 font-mono text-slate-500">{t.invoiceNumber || 'EF-AÇIK'}</td>
                          <td className="px-6 py-3.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-medium">
                              <Tag className="h-2.5 w-2.5 text-slate-400" />
                              {t.category}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-slate-500">
                            {t.paymentType === 'bank_transfer' ? 'Banka EFT/Havale' :
                             t.paymentType === 'cash_hand' ? 'Elden Nakit' :
                             t.paymentType === 'credit_card' ? 'Kredi Kartı' : 'Diğer'}
                          </td>
                          <td className="px-6 py-3.5">
                            {t.isPaid !== false ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                                <Check className="h-3 w-3" /> Kapalı Fatura (Ödendi)
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                                  <AlertCircle className="h-3 w-3 animate-pulse" /> Açık Fatura (Tahsilat Bekliyor)
                                </span>
                                <button
                                  onClick={() => handleMarkAsCollected(t.id)}
                                  className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-md transition-all cursor-pointer"
                                >
                                  Tahsil Et
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right font-black text-emerald-600 whitespace-nowrap">
                            +{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                          </td>
                          <td className="px-6 py-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setSelectedPreviewTx(t)}
                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="Faturayı Önizle"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setSelectedEditTx(t)}
                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="Faturayı Düzenle"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              {onDeleteTransaction && (
                                <button
                                  onClick={() => setDeleteTxId(t.id)}
                                  className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                  title="İşlemi Sil"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ADD NEW SALES RECORD */}
      {subTab === 'add' && (
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-6 max-w-2xl mx-auto">
          <h4 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-3 mb-4">Yeni Satış Faturası & Gelir Kaydı Girişi</h4>
          
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Müşteri Seçin *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={cariId}
                  onChange={(e) => setCariId(e.target.value)}
                >
                  <option value="">Seçiniz...</option>
                  {customersOnly.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Fatura / Belge No</label>
                <input
                  type="text"
                  placeholder="Örn: SAT20260012"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Kategori *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Ürün Satışı">Ürün Satışı</option>
                  <option value="Hizmet Bedeli">Hizmet Bedeli</option>
                  <option value="Proje Hak Edişi">Proje Hak Edişi</option>
                  <option value="Danışmanlık Geliri">Danışmanlık Geliri</option>
                  <option value="Diğer Gelirler">Diğer Gelirler</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Tutar *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className="w-full pl-7 pr-12 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 font-bold"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">₺</span>
                  <span className="absolute right-3 top-2.5 text-[10px] text-slate-400">TRY</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Fatura Tarihi *</label>
                <input
                  type="date"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Vade Tarihi</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Ödeme Yöntemi *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                >
                  <option value="bank_transfer">Banka Havalesi / EFT</option>
                  <option value="cash_hand">Elden Nakit</option>
                  <option value="credit_card">Kredi Kartı / POS</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Ödeme / Fatura Durumu *</label>
              <select
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                value={isPaid ? 'paid' : 'unpaid'}
                onChange={(e) => setIsPaid(e.target.value === 'paid')}
              >
                <option value="paid">Tahsil Edildi (Kapalı Fatura - Kasa/Bankaya Giriş)</option>
                <option value="unpaid">Açık Fatura / Tahsil Edilmedi (Borçlandır - Alacak Kaydı)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Açıklama</label>
              <textarea
                rows={2}
                placeholder="Fatura detayı, teslim edilen ürünler vb."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer text-center"
            >
              Satış Kaydet & Faturayı Onayla
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 3: SALES REPORTS */}
      {subTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-5">
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-4 border-b border-slate-50 pb-2">Kategorilere Göre Satış Dağılımı</h4>
            
            <div className="space-y-3">
              {Object.keys(salesByCategory).length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">Veri bulunmamaktadır.</div>
              ) : (
                Object.entries(salesByCategory).map(([cat, val]) => {
                  const percentage = totalSales > 0 ? (val / totalSales) * 100 : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-600">{cat}</span>
                        <span className="text-slate-800 font-bold">{val.toLocaleString('tr-TR')} ₺ ({percentage.toFixed(1)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-5 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-3 border-b border-slate-50 pb-2">Satış Verimlilik Özeti</h4>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Toplam kestiğiniz faturaların tahsilat oranını buradan görebilirsiniz. Nakit akışı sağlığınız için açık faturaların takibi kritik önem taşır.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Toplam Faturalandırılan</span>
                <span className="font-bold text-slate-700">{totalSales.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Gerçekleşen Tahsilat</span>
                <span className="font-bold text-emerald-600">+{collectedSales.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Bekleyen Cari Alacağı</span>
                <span className="font-bold text-amber-600">{pendingSales.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="border-t border-slate-200/80 pt-2 flex justify-between text-xs font-bold">
                <span className="text-slate-700">Tahsilat Oranı</span>
                <span className="text-indigo-600">{totalSales > 0 ? ((collectedSales / totalSales) * 100).toFixed(0) : 0}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals for Preview and Edit */}
      <TransactionPreviewModal
        isOpen={selectedPreviewTx !== null}
        onClose={() => setSelectedPreviewTx(null)}
        transaction={selectedPreviewTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <TransactionEditModal
        isOpen={selectedEditTx !== null}
        onClose={() => setSelectedEditTx(null)}
        transaction={selectedEditTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <DeleteConfirmModal
        isOpen={deleteTxId !== null}
        onClose={() => setDeleteTxId(null)}
        onConfirm={() => onDeleteTransaction && deleteTxId && onDeleteTransaction(deleteTxId)}
      />
    </div>
  );
}

// ==========================================
// 2. GİDERLER MODÜLÜ (EXPENSES MODULE)
// ==========================================
export function ExpensesModule({ caris, transactions, onAddTransaction, onUpdateTransaction, onDeleteTransaction, activeSubTab, setActiveSubTab, stockItems = [] }: FinanceModuleProps) {
  const [internalSubTab, setInternalSubTab] = useState<'list' | 'add' | 'reports'>('list');
  const subTab = activeSubTab !== undefined ? activeSubTab : internalSubTab;
  const setSubTab = setActiveSubTab !== undefined ? setActiveSubTab : setInternalSubTab;

  // Preview and Edit states
  const [selectedPreviewTx, setSelectedPreviewTx] = useState<Transaction | null>(null);
  const [selectedEditTx, setSelectedEditTx] = useState<Transaction | null>(null);
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);

  // Expense states
  const [cariId, setCariId] = useState('');
  const [category, setCategory] = useState('Malzeme Alımı');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [stockCode, setStockCode] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('Adet');
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [showStockSelectorModal, setShowStockSelectorModal] = useState(false);
  const [description, setDescription] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('bank_transfer');
  const [isPaid, setIsPaid] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Filter only expenses
  const expenseTransactions = transactions.filter(t => t.type === 'expense');

  const suppliersOnly = caris.filter(c => c.type === 'supplier' || c.id === 'c1' || c.id === 'c2' || c.id === 'c5' || c.id === 'c6');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Lütfen geçerli bir tutar girin.');
      return;
    }

    const parsedQty = quantity ? parseFloat(quantity) : undefined;

    onAddTransaction({
      cariId: cariId || undefined,
      type: 'expense',
      category,
      paymentType,
      amount: parsedAmount,
      date,
      dueDate: dueDate || undefined,
      stockCode: stockCode || undefined,
      quantity: parsedQty,
      unit: stockCode ? unit : undefined,
      description: description.trim() || 'Harcama / Alış Faturası Ödemesi',
      invoiceNumber: invoiceNumber.trim() || undefined,
      isPaid
    });

    setSuccessMsg('Gider kaydı ve cari borç hareketi başarıyla eklendi!');
    setAmount('');
    setDescription('');
    setInvoiceNumber('');
    setDueDate('');
    setStockCode('');
    setQuantity('');
    setUnit('Adet');
    setTimeout(() => {
      setSuccessMsg('');
      setSubTab('list');
    }, 1200);
  };

  const handleMarkAsPaid = (id: string) => {
    if (onUpdateTransaction) {
      onUpdateTransaction(id, { isPaid: true });
    }
  };

  // Calculations for Expense Reports
  const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
  const paidExpenses = expenseTransactions.filter(t => t.isPaid !== false).reduce((sum, t) => sum + t.amount, 0);
  const unpaidExpenses = expenseTransactions.filter(t => t.isPaid === false).reduce((sum, t) => sum + t.amount, 0);

  // Expenses by category
  const expensesByCategory = expenseTransactions.reduce((acc: { [key: string]: number }, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});

  return (
    <div className="space-y-6" id="expenses-finance-module">
      {/* Module Title & Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Giderler Modülü</h2>
          <p className="text-xs text-slate-400">Şantiye, personel, malzeme ve diğer tüm mali giderlerinizi takip edip ödemeleri planlayın.</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl self-start md:self-auto">
          <button
            onClick={() => setSubTab('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'list' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Gider Faturaları & Alışlar
          </button>
          <button
            onClick={() => setSubTab('add')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'add' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Gider / Alış Faturası Gir
          </button>
          <button
            onClick={() => setSubTab('reports')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              subTab === 'reports' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" />
            Gider Dağılımları
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: EXPENSES LIST */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-rose-50/50 border border-rose-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">TOPLAM GİDER / ALIŞ</span>
                <span className="text-xl font-black text-rose-800">{totalExpenses.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-rose-500 text-white rounded-xl">
                <TrendingUp className="h-5 w-5 animate-pulse" />
              </div>
            </div>

            <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">ÖDENEN (KAPALI FATURA)</span>
                <span className="text-xl font-black text-indigo-800">{paidExpenses.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-indigo-500 text-white rounded-xl">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">ÖDENECEK BORÇ (AÇIK FATURA)</span>
                <span className="text-xl font-black text-amber-800">{unpaidExpenses.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
              </div>
              <div className="p-2.5 bg-amber-500 text-white rounded-xl">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-800">Tüm Alış Kayıtları & Giderler</h4>
              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-lg">{expenseTransactions.length} Gider Belgesi</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    <th className="px-6 py-3">Tarih</th>
                    <th className="px-6 py-3">Cari Hesap (Kime)</th>
                    <th className="px-6 py-3">Fatura No</th>
                    <th className="px-6 py-3">Kategori</th>
                    <th className="px-6 py-3">Ödeme Tipi</th>
                    <th className="px-6 py-3">Durum</th>
                    <th className="px-6 py-3 text-right">Tutar</th>
                    <th className="px-6 py-3 text-center">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
                  {expenseTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-400 font-medium">
                        Henüz hiç gider kaydı bulunmamaktadır.
                      </td>
                    </tr>
                  ) : (
                    expenseTransactions.map((t) => {
                      const cari = caris.find(c => c.id === t.cariId);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition-all">
                          <td className="px-6 py-3.5 whitespace-nowrap font-medium text-slate-400">{t.date}</td>
                          <td className="px-6 py-3.5 font-bold text-slate-700">{cari?.name || 'Genel Şirket Gideri'}</td>
                          <td className="px-6 py-3.5 font-mono text-slate-500">{t.invoiceNumber || 'G-AÇIK'}</td>
                          <td className="px-6 py-3.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-medium">
                              <Tag className="h-2.5 w-2.5 text-slate-400" />
                              {t.category}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-slate-500">
                            {t.paymentType === 'bank_transfer' ? 'Banka EFT/Havale' :
                             t.paymentType === 'cash_hand' ? 'Elden Nakit' :
                             t.paymentType === 'credit_card' ? 'Kredi Kartı' : 'Diğer'}
                          </td>
                          <td className="px-6 py-3.5">
                            {t.isPaid !== false ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                                <Check className="h-3 w-3" /> Ödendi (Kapalı)
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                                  <AlertCircle className="h-3 w-3 animate-pulse" /> Ödenmedi (Açık Borç)
                                </span>
                                <button
                                  onClick={() => handleMarkAsPaid(t.id)}
                                  className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-md transition-all cursor-pointer"
                                >
                                  Ödeme Yap
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right font-black text-rose-600 whitespace-nowrap">
                            -{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                          </td>
                          <td className="px-6 py-3.5 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => setSelectedPreviewTx(t)}
                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="Faturayı Önizle"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setSelectedEditTx(t)}
                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="Faturayı Düzenle"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              {onDeleteTransaction && (
                                <button
                                  onClick={() => setDeleteTxId(t.id)}
                                  className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                  title="İşlemi Sil"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ADD NEW EXPENSE */}
      {subTab === 'add' && (
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-6 max-w-2xl mx-auto">
          <h4 className="text-sm font-bold text-slate-800 border-b border-slate-50 pb-3 mb-4">Yeni Alış / Gider Faturası Kaydı</h4>
          
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Tedarikçi / Cari Hesap (İsteğe Başlı)</label>
                <select
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={cariId}
                  onChange={(e) => setCariId(e.target.value)}
                >
                  <option value="">Genel Bağımsız Şirket Gideri</option>
                  {suppliersOnly.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Gider Fatura No</label>
                <input
                  type="text"
                  placeholder="Örn: FT202610234"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Alış / Gider Kategorisi *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Malzeme Alımı">Malzeme Alımı</option>
                  <option value="Şantiye Giderleri">Şantiye Giderleri</option>
                  <option value="Yol & Nakliye">Yol & Nakliye</option>
                  <option value="Yemek & Mutfak">Yemek & Mutfak</option>
                  <option value="Ofis & Genel Giderler">Ofis & Genel Giderler</option>
                  <option value="Personel Maaşları">Personel Maaşları</option>
                  <option value="Taşeron Ödemesi">Taşeron Ödemesi</option>
                  <option value="Mali / Vergi Ödemesi">Mali / Vergi Ödemesi</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Tutar *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className="w-full pl-7 pr-12 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 font-bold"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400">₺</span>
                  <span className="absolute right-3 top-2.5 text-[10px] text-slate-400">TRY</span>
                </div>
              </div>
            </div>

            {/* STOK BAĞLANTISI VE ARABULUCU PANEL */}
            <div className="p-4 bg-slate-50/70 border border-slate-200/50 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-600">Stok Kartı Bağlantısı (İsteğe Bağlı)</span>
                {stockCode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStockCode('');
                      setQuantity('');
                      setUnit('Adet');
                    }}
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Bağlantıyı Kaldır
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowStockSelectorModal(true)}
                    className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Stok Listesinden Seç
                  </button>
                )}
              </div>

              {stockCode ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs bg-indigo-50 border border-indigo-100 p-2.5 rounded-lg text-indigo-900">
                    <div>
                      <span className="font-extrabold block">
                        {stockItems.find(s => s.code === stockCode)?.name || 'Bilinmeyen Stok Ürünü'}
                      </span>
                      <span className="font-mono text-[10px] opacity-70">Kod: {stockCode}</span>
                    </div>
                    <span className="text-[10px] font-extrabold bg-indigo-200/50 px-2 py-0.5 rounded-md">
                      Mevcut Stok: {stockItems.find(s => s.code === stockCode)?.quantity || 0} {stockItems.find(s => s.code === stockCode)?.unit}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 block">Alınan Miktar *</label>
                      <input
                        type="number"
                        step="any"
                        required={!!stockCode}
                        placeholder="0.00"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 block">Birim *</label>
                      <select
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                      >
                        <option value="Adet">Adet</option>
                        <option value="kg">Kilogram (KG)</option>
                        <option value="Ton">Ton</option>
                        <option value="Metre">Metre</option>
                        <option value="m2">Metrekare (m²)</option>
                        <option value="m3">Metreküp (m³)</option>
                        <option value="Litre">Litre</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2">
                  <p className="text-[11px] text-slate-400">Herhangi bir stok kartı seçilmedi. Girdiğiniz faturanın stok takibini otomatik yapması için stok seçebilirsiniz.</p>
                  <button
                    type="button"
                    onClick={() => setShowStockSelectorModal(true)}
                    className="mt-1 px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-[10px] font-bold text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs"
                  >
                    Stok Bul ve Bağla
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Fatura Tarihi *</label>
                <input
                  type="date"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Vade Tarihi</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 block">Ödeme Yöntemi *</label>
                <select
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value as PaymentType)}
                >
                  <option value="bank_transfer">Banka Havalesi / EFT</option>
                  <option value="cash_hand">Elden Nakit</option>
                  <option value="credit_card">Kredi Kartı / POS</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Borç / Ödeme Durumu *</label>
              <select
                required
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white"
                value={isPaid ? 'paid' : 'unpaid'}
                onChange={(e) => setIsPaid(e.target.value === 'paid')}
              >
                <option value="paid">Hemen Ödendi (Kasa/Bankadan Çıkış Yap)</option>
                <option value="unpaid">Açık Fatura / Ödenmedi (Cariye Borç Kaydı At - Kasa/Bankaya Dokunma)</option>
              </select>
              <p className="text-[10px] text-slate-400">
                Açık fatura seçerseniz ödeme yapılana kadar kasanızdan para çıkmaz, sadece satıcıya borçlu kalırsınız. Bu sayede mükerrer ödeme hataları engellenir.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 block">Açıklama</label>
              <textarea
                rows={2}
                placeholder="Malzeme kalemi detayları, teslim alınan şantiye vb."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer text-center"
            >
              Gideri Onayla & Kaydet
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 3: EXPENSE REPORTS */}
      {subTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-5">
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-4 border-b border-slate-50 pb-2">Kategorilere Göre Harcamalar</h4>
            
            <div className="space-y-3">
              {Object.keys(expensesByCategory).length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">Veri bulunmamaktadır.</div>
              ) : (
                Object.entries(expensesByCategory).map(([cat, val]) => {
                  const percentage = totalExpenses > 0 ? (val / totalExpenses) * 100 : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-600">{cat}</span>
                        <span className="text-slate-800 font-bold">{val.toLocaleString('tr-TR')} ₺ ({percentage.toFixed(1)}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div className="bg-rose-500 h-full rounded-full" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs p-5 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-3 border-b border-slate-50 pb-2">Gider Verimlilik Raporu</h4>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Harcamalarınızın nakit çıkış durumunu gösterir. Açık borçlarınızı vadeli olarak yöneterek sermayenizi optimize edebilirsiniz.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Toplam Taahhüt Edilen Gider</span>
                <span className="font-bold text-slate-700">{totalExpenses.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Ödenmiş Gider / Alışlar</span>
                <span className="font-bold text-rose-600">-{paidExpenses.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Bekleyen Cari Borcu (Vadeli)</span>
                <span className="font-bold text-amber-600">-{unpaidExpenses.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div className="border-t border-slate-200/80 pt-2 flex justify-between text-xs font-bold">
                <span className="text-slate-700">Ödeme Oranı</span>
                <span className="text-indigo-600">{totalExpenses > 0 ? ((paidExpenses / totalExpenses) * 100).toFixed(0) : 0}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STOCK SELECTOR MODAL */}
      {showStockSelectorModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-800 text-sm">Stok Kartı Seçin</h3>
              <button
                type="button"
                onClick={() => setShowStockSelectorModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Stok adı veya kodu ara..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
              {stockItems.filter(item => 
                item.name.toLowerCase().includes(stockSearchQuery.toLowerCase()) || 
                item.code.toLowerCase().includes(stockSearchQuery.toLowerCase())
              ).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">Uyumlu stok kartı bulunamadı.</p>
              ) : (
                stockItems.filter(item => 
                  item.name.toLowerCase().includes(stockSearchQuery.toLowerCase()) || 
                  item.code.toLowerCase().includes(stockSearchQuery.toLowerCase())
                ).map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStockCode(item.code);
                      setUnit(item.unit);
                      setShowStockSelectorModal(false);
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-indigo-50 hover:text-indigo-900 transition-colors flex justify-between items-center text-xs cursor-pointer"
                  >
                    <div>
                      <span className="font-bold block text-slate-700">{item.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">{item.code}</span>
                    </div>
                    <span className="text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-md text-slate-600">
                      Mevcut: {item.quantity} {item.unit}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals for Preview and Edit */}
      <TransactionPreviewModal
        isOpen={selectedPreviewTx !== null}
        onClose={() => setSelectedPreviewTx(null)}
        transaction={selectedPreviewTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <TransactionEditModal
        isOpen={selectedEditTx !== null}
        onClose={() => setSelectedEditTx(null)}
        transaction={selectedEditTx}
        caris={caris}
        stockItems={stockItems}
        onUpdateTransaction={onUpdateTransaction}
      />
      <DeleteConfirmModal
        isOpen={deleteTxId !== null}
        onClose={() => setDeleteTxId(null)}
        onConfirm={() => onDeleteTransaction && deleteTxId && onDeleteTransaction(deleteTxId)}
      />
    </div>
  );
}

// ==========================================
// 3. KASA/BANKA MODÜLÜ (CASH/BANK MODULE)
// ==========================================
export function CashBankModule({ caris, transactions, onAddTransaction, onUpdateTransaction, onDeleteTransaction, activeSubTab = 'summary' }: FinanceModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Preview and Edit states
  const [selectedPreviewTx, setSelectedPreviewTx] = useState<Transaction | null>(null);
  const [selectedEditTx, setSelectedEditTx] = useState<Transaction | null>(null);
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);

  // Add Transaction states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalPaymentType, setAddModalPaymentType] = useState<'cash_hand' | 'bank_transfer'>('cash_hand');

  const renderModals = () => (
    <>
      <TransactionPreviewModal
        isOpen={selectedPreviewTx !== null}
        onClose={() => setSelectedPreviewTx(null)}
        transaction={selectedPreviewTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <TransactionEditModal
        isOpen={selectedEditTx !== null}
        onClose={() => setSelectedEditTx(null)}
        transaction={selectedEditTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <TransactionAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        caris={caris}
        defaultPaymentType={addModalPaymentType}
        onAddTransaction={onAddTransaction}
      />
      <DeleteConfirmModal
        isOpen={deleteTxId !== null}
        onClose={() => setDeleteTxId(null)}
        onConfirm={() => onDeleteTransaction && deleteTxId && onDeleteTransaction(deleteTxId)}
      />
    </>
  );

  // Report filters for Cash Report
  const [cashStartDate, setCashStartDate] = useState('');
  const [cashEndDate, setCashEndDate] = useState('');

  // Report filters for Bank Report
  const [bankStartDate, setBankStartDate] = useState('');
  const [bankEndDate, setBankEndDate] = useState('');

  // Report filters for Check Report
  const [checkIssueStartDate, setCheckIssueStartDate] = useState('');
  const [checkIssueEndDate, setCheckIssueEndDate] = useState('');
  const [checkDueStartDate, setCheckDueStartDate] = useState('');
  const [checkDueEndDate, setCheckDueEndDate] = useState('');
  const [checkStatusFilter, setCheckStatusFilter] = useState('all');

  // Report filters for Note Report
  const [noteIssueStartDate, setNoteIssueStartDate] = useState('');
  const [noteIssueEndDate, setNoteIssueEndDate] = useState('');
  const [noteDueStartDate, setNoteDueStartDate] = useState('');
  const [noteDueEndDate, setNoteDueEndDate] = useState('');
  const [noteStatusFilter, setNoteStatusFilter] = useState('all');

  const todayStr = new Date().toISOString().split('T')[0];

  // Cash flow active items calculations (excludes unpaid and post-dated check/notes because they are pending)
  const paidIncome = transactions.filter(t => t.type === 'income' && t.isPaid !== false);
  const paidExpense = transactions.filter(t => t.type === 'expense' && t.isPaid !== false);

  // Nakit Kasa: cash_hand
  const cashIncome = paidIncome.filter(t => t.paymentType === 'cash_hand').reduce((sum, t) => sum + t.amount, 0);
  const cashExpense = paidExpense.filter(t => t.paymentType === 'cash_hand').reduce((sum, t) => sum + t.amount, 0);
  const cashBalance = cashIncome - cashExpense;

  // Banka Hesapları: bank_transfer
  const bankIncome = paidIncome.filter(t => t.paymentType === 'bank_transfer').reduce((sum, t) => sum + t.amount, 0);
  const bankExpense = paidExpense.filter(t => t.paymentType === 'bank_transfer').reduce((sum, t) => sum + t.amount, 0);
  const bankBalance = bankIncome - bankExpense;

  // Kredi Kartları: credit_card (Harcama limitinden düşer)
  const ccExpense = paidExpense.filter(t => t.paymentType === 'credit_card').reduce((sum, t) => sum + t.amount, 0);
  const ccIncome = paidIncome.filter(t => t.paymentType === 'credit_card').reduce((sum, t) => sum + t.amount, 0);
  const ccBalance = ccIncome - ccExpense;

  const totalActiveCapital = cashBalance + bankBalance + ccBalance;

  // Kasa banka hareketleri listesi
  const cashBankMovements = transactions.filter(t => t.isPaid !== false && !['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(t.paymentType));

  // ------------------------------------------
  // CHECKS & NOTES DATA & LOGIC
  // ------------------------------------------
  const allChecks = transactions.filter(t => t.paymentType === 'check_receivable' || t.paymentType === 'check_payable');
  const allNotes = transactions.filter(t => t.paymentType === 'note_receivable' || t.paymentType === 'note_payable');

  // Filter Checks by search and status
  const filteredChecks = allChecks.filter(c => {
    const matchesSearch = 
      (c.debtorName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.documentNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || (c.documentStatus || 'portfolio') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter Notes by search and status
  const filteredNotes = allNotes.filter(n => {
    const matchesSearch = 
      (n.debtorName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.documentNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || (n.documentStatus || 'portfolio') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Update Status handler
  const handleUpdateStatus = (id: string, newStatus: any) => {
    if (!onUpdateTransaction) return;
    const isCollectedOrPaid = ['collected', 'paid'].includes(newStatus);
    onUpdateTransaction(id, { 
      documentStatus: newStatus,
      isPaid: isCollectedOrPaid
    });
  };

  // Stats for Checks
  const activeAlacakCek = allChecks.filter(t => t.paymentType === 'check_receivable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid' || !t.documentStatus)).reduce((sum, t) => sum + t.amount, 0);
  const activeBorcCek = allChecks.filter(t => t.paymentType === 'check_payable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid' || !t.documentStatus)).reduce((sum, t) => sum + t.amount, 0);
  const totalCompletedCek = allChecks.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).reduce((sum, t) => sum + t.amount, 0);

  // Stats for Notes
  const activeAlacakSenet = allNotes.filter(t => t.paymentType === 'note_receivable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid' || !t.documentStatus)).reduce((sum, t) => sum + t.amount, 0);
  const activeBorcSenet = allNotes.filter(t => t.paymentType === 'note_payable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid' || !t.documentStatus)).reduce((sum, t) => sum + t.amount, 0);
  const totalCompletedSenet = allNotes.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).reduce((sum, t) => sum + t.amount, 0);

  // Reports helper data
  const overdueChecksNotes = [...allChecks, ...allNotes].filter(t => {
    const isPending = ['portfolio', 'unpaid', undefined].includes(t.documentStatus || 'portfolio');
    const isOverdue = t.dueDate && t.dueDate < todayStr;
    return isPending && isOverdue;
  });

  // Upcoming in next 30 days
  const next30DaysStr = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const upcomingChecksNotes = [...allChecks, ...allNotes].filter(t => {
    const isPending = ['portfolio', 'unpaid', undefined].includes(t.documentStatus || 'portfolio');
    const isUpcoming = t.dueDate && t.dueDate >= todayStr && t.dueDate <= next30DaysStr;
    return isPending && isUpcoming;
  });

  const upcomingReceivables = upcomingChecksNotes.filter(t => t.paymentType === 'check_receivable' || t.paymentType === 'note_receivable').reduce((sum, t) => sum + t.amount, 0);
  const upcomingPayables = upcomingChecksNotes.filter(t => t.paymentType === 'check_payable' || t.paymentType === 'note_payable').reduce((sum, t) => sum + t.amount, 0);
  const netUpcomingFlow = upcomingReceivables - upcomingPayables;

  const getStatusBadge = (status?: string) => {
    const val = status || 'portfolio';
    switch (val) {
      case 'portfolio':
        return <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded text-[10px] font-bold">Portföyde</span>;
      case 'endorsed':
        return <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-100 rounded text-[10px] font-bold">Ciro Edildi</span>;
      case 'collected':
        return <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[10px] font-bold">Tahsil Edildi</span>;
      case 'paid':
        return <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[10px] font-bold">Ödendi</span>;
      case 'unpaid':
        return <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded text-[10px] font-bold">Ödenmedi / Gecikmiş</span>;
      default:
        return <span className="px-2 py-0.5 bg-slate-50 text-slate-700 border border-slate-100 rounded text-[10px] font-bold">Bilinmiyor</span>;
    }
  };

  const sanitizeTurkishForPdf = (str: string): string => {
    return str
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
      .replace(/ü/g, 'u').replace(/Ü/g, 'U')
      .replace(/ş/g, 's').replace(/Ş/g, 'S')
      .replace(/ı/g, 'i').replace(/İ/g, 'I')
      .replace(/ö/g, 'o').replace(/Ö/g, 'O')
      .replace(/ç/g, 'c').replace(/Ç/g, 'C');
  };

  const getCariNameForReport = (id?: string) => {
    const c = caris.find(x => x.id === id);
    return c ? c.name : 'Genel Sirket Kaydi';
  };

  const getCNLabelForReport = (pType: string) => {
    if (pType === 'check_receivable') return 'Alacak Ceki';
    if (pType === 'check_payable') return 'Borc Ceki';
    if (pType === 'note_receivable') return 'Alacak Senedi';
    if (pType === 'note_payable') return 'Borc Senedi';
    return 'Evrak';
  };

  const getStatusLabelForReport = (status?: string) => {
    const val = status || 'portfolio';
    switch (val) {
      case 'portfolio': return 'Portfoyde';
      case 'endorsed': return 'Ciro Edildi';
      case 'collected': return 'Tahsil Edildi';
      case 'paid': return 'Odendi';
      case 'unpaid': return 'Odenmedi';
      default: return 'Bilinmiyor';
    }
  };

  // CHECK CALCULATIONS
  const reportFilteredChecks = allChecks.filter(c => {
    const matchesIssueStart = !checkIssueStartDate || c.date >= checkIssueStartDate;
    const matchesIssueEnd = !checkIssueEndDate || c.date <= checkIssueEndDate;
    const checkDueDate = c.dueDate || c.date;
    const matchesDueStart = !checkDueStartDate || checkDueDate >= checkDueStartDate;
    const matchesDueEnd = !checkDueEndDate || checkDueDate <= checkDueEndDate;
    const matchesStatus = checkStatusFilter === 'all' || (c.documentStatus || 'portfolio') === checkStatusFilter;
    return matchesIssueStart && matchesIssueEnd && matchesDueStart && matchesDueEnd && matchesStatus;
  });

  const checkReceivables = reportFilteredChecks.filter(t => t.paymentType === 'check_receivable');
  const checkPayables = reportFilteredChecks.filter(t => t.paymentType === 'check_payable');
  const checkReceivablesTotal = checkReceivables.reduce((sum, t) => sum + t.amount, 0);
  const checkPayablesTotal = checkPayables.reduce((sum, t) => sum + t.amount, 0);

  const checkMetrics = {
    receivablesCount: checkReceivables.length,
    receivablesTotal: checkReceivablesTotal,
    payablesCount: checkPayables.length,
    payablesTotal: checkPayablesTotal,
    portfolioCount: reportFilteredChecks.filter(t => (t.documentStatus || 'portfolio') === 'portfolio').length,
    portfolioAmount: reportFilteredChecks.filter(t => (t.documentStatus || 'portfolio') === 'portfolio').reduce((sum, t) => sum + t.amount, 0),
    collectedPaidCount: reportFilteredChecks.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).length,
    collectedPaidAmount: reportFilteredChecks.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).reduce((sum, t) => sum + t.amount, 0),
    unpaidCount: reportFilteredChecks.filter(t => (t.documentStatus || 'portfolio') === 'unpaid').length,
    unpaidAmount: reportFilteredChecks.filter(t => (t.documentStatus || 'portfolio') === 'unpaid').reduce((sum, t) => sum + t.amount, 0)
  };

  // NOTE CALCULATIONS
  const reportFilteredNotes = allNotes.filter(n => {
    const matchesIssueStart = !noteIssueStartDate || n.date >= noteIssueStartDate;
    const matchesIssueEnd = !noteIssueEndDate || n.date <= noteIssueEndDate;
    const noteDueDate = n.dueDate || n.date;
    const matchesDueStart = !noteDueStartDate || noteDueDate >= noteDueStartDate;
    const matchesDueEnd = !noteDueEndDate || noteDueDate <= noteDueEndDate;
    const matchesStatus = noteStatusFilter === 'all' || (n.documentStatus || 'portfolio') === noteStatusFilter;
    return matchesIssueStart && matchesIssueEnd && matchesDueStart && matchesDueEnd && matchesStatus;
  });

  const noteReceivables = reportFilteredNotes.filter(t => t.paymentType === 'note_receivable');
  const notePayables = reportFilteredNotes.filter(t => t.paymentType === 'note_payable');
  const noteReceivablesTotal = noteReceivables.reduce((sum, t) => sum + t.amount, 0);
  const notePayablesTotal = notePayables.reduce((sum, t) => sum + t.amount, 0);

  const noteMetrics = {
    receivablesCount: noteReceivables.length,
    receivablesTotal: noteReceivablesTotal,
    payablesCount: notePayables.length,
    payablesTotal: notePayablesTotal,
    portfolioCount: reportFilteredNotes.filter(t => (t.documentStatus || 'portfolio') === 'portfolio').length,
    portfolioAmount: reportFilteredNotes.filter(t => (t.documentStatus || 'portfolio') === 'portfolio').reduce((sum, t) => sum + t.amount, 0),
    collectedPaidCount: reportFilteredNotes.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).length,
    collectedPaidAmount: reportFilteredNotes.filter(t => ['collected', 'paid'].includes(t.documentStatus || '')).reduce((sum, t) => sum + t.amount, 0),
    unpaidCount: reportFilteredNotes.filter(t => (t.documentStatus || 'portfolio') === 'unpaid').length,
    unpaidAmount: reportFilteredNotes.filter(t => (t.documentStatus || 'portfolio') === 'unpaid').reduce((sum, t) => sum + t.amount, 0)
  };

  // ------------------------------------------
  // KASA & BANKA REPORT DATA & EXPORTS
  // ------------------------------------------
  const searchedCashMovements = cashBankMovements.filter(t => t.paymentType === 'cash_hand' && (
    (t.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (caris.find(c => c.id === t.cariId)?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  ));

  const searchedBankMovements = cashBankMovements.filter(t => t.paymentType === 'bank_transfer' && (
    (t.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (caris.find(c => c.id === t.cariId)?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  ));

  const reportFilteredCash = cashBankMovements.filter(t => {
    if (t.paymentType !== 'cash_hand') return false;
    const matchesStart = !cashStartDate || t.date >= cashStartDate;
    const matchesEnd = !cashEndDate || t.date <= cashEndDate;
    return matchesStart && matchesEnd;
  });

  const cashReportIncome = reportFilteredCash.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const cashReportExpense = reportFilteredCash.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const cashReportBalance = cashReportIncome - cashReportExpense;

  const reportFilteredBank = cashBankMovements.filter(t => {
    if (t.paymentType !== 'bank_transfer') return false;
    const matchesStart = !bankStartDate || t.date >= bankStartDate;
    const matchesEnd = !bankEndDate || t.date <= bankEndDate;
    return matchesStart && matchesEnd;
  });

  const bankReportIncome = reportFilteredBank.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const bankReportExpense = reportFilteredBank.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const bankReportBalance = bankReportIncome - bankReportExpense;

  // KASA EXPORT
  const handleExportCashPDF = () => {
    const doc = new jsPDF();
    const periodStr = (cashStartDate || cashEndDate)
      ? `Donem: ${cashStartDate ? cashStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${cashEndDate ? cashEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Donem: Tum Zamanlar';

    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(sanitizeTurkishForPdf('DETAYLI RESMI KASA RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`${periodStr}  |  Olusturma: ${new Date().toLocaleDateString('tr-TR')}`), 14, 27);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Finans Otomasyon Sistemi tarafindan uretilmistir.'), 14, 32);

    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 32, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 32);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('RAPORLANAN KASA OZETLERI'), 18, 52);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`Toplam Giris (Tahsilat):`), 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${cashReportIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Cikis (Odeme):`), 18, 66);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${cashReportExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 66);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Kasa Dengesi:`), 125, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(cashReportBalance >= 0 ? 16 : 239, cashReportBalance >= 0 ? 185 : 68, cashReportBalance >= 0 ? 129 : 68);
    doc.text(`${cashReportBalance >= 0 ? '+' : ''}${cashReportBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 165, 60);

    const columns = [
      sanitizeTurkishForPdf('Tarih'),
      sanitizeTurkishForPdf('Cari Unvan / Aciklama'),
      sanitizeTurkishForPdf('Kategori'),
      sanitizeTurkishForPdf('Tip'),
      sanitizeTurkishForPdf('Tutar')
    ];

    const sortedCash = [...reportFilteredCash].sort((a, b) => a.date.localeCompare(b.date));

    const rows = sortedCash.map(tx => [
      tx.date.split('-').reverse().join('.'),
      sanitizeTurkishForPdf(`${getCariNameForReport(tx.cariId)} - ${tx.description}`),
      sanitizeTurkishForPdf(tx.category || '---'),
      tx.type === 'income' ? 'Giris (Tahsilat)' : 'Cikis (Odeme)',
      `${tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} TRY`
    ]);

    autoTable(doc, {
      startY: 84,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [79, 70, 229], // Indigo-600
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 80 },
        2: { cellWidth: 35 },
        3: { cellWidth: 25 },
        4: { cellWidth: 22, halign: 'right' }
      },
      didDrawPage: (data) => {
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Raporu Olusturan'), 14, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Finans & Cari Sorumlusu'), 130, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Imza'), 130, lastY + 25);
    }

    doc.save(`Resmi_Kasa_Raporu_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const handleExportCashExcel = () => {
    const periodText = (cashStartDate || cashEndDate)
      ? `${cashStartDate ? cashStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${cashEndDate ? cashEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Tum Zamanlar';

    const data: any[][] = [
      ["DETAYLI RESMI KASA RAPORU"],
      [`Donem: ${periodText}`],
      [`Olusturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["KASA GENEL OZETLERI"],
      ["Ozet Kalemi", "Tutar (TL)"],
      ["Toplam Kasa Girisi (Tahsilat)", cashReportIncome],
      ["Toplam Kasa Cikisi (Odeme)", cashReportExpense],
      ["Net Kasa Bakiyesi", cashReportBalance],
      [],
      ["KASA HAREKETLERI LISTESI"],
      ["Tarih", "Cari Unvan", "Kategori", "Aciklama", "Tip", "Tutar (TL)"]
    ];

    const sortedCash = [...reportFilteredCash].sort((a, b) => a.date.localeCompare(b.date));

    sortedCash.forEach(tx => {
      data.push([
        tx.date.split('-').reverse().join('.'),
        getCariNameForReport(tx.cariId),
        tx.category || '',
        tx.description || '',
        tx.type === 'income' ? 'Giris' : 'Cikis',
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 30 }, { wch: 15 }, { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kasa Raporu");
    XLSX.writeFile(workbook, `Kasa_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // BANKA EXPORT
  const handleExportBankPDF = () => {
    const doc = new jsPDF();
    const periodStr = (bankStartDate || bankEndDate)
      ? `Donem: ${bankStartDate ? bankStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${bankEndDate ? bankEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Donem: Tum Zamanlar';

    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(sanitizeTurkishForPdf('DETAYLI RESMI BANKA RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`${periodStr}  |  Olusturma: ${new Date().toLocaleDateString('tr-TR')}`), 14, 27);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Finans Otomasyon Sistemi tarafindan uretilmistir.'), 14, 32);

    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 32, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 32);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('RAPORLANAN BANKA OZETLERI'), 18, 52);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`Toplam Giris (Tahsilat):`), 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${bankReportIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Cikis (Odeme):`), 18, 66);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${bankReportExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 66);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Banka Dengesi:`), 125, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(bankReportBalance >= 0 ? 16 : 239, bankReportBalance >= 0 ? 185 : 68, bankReportBalance >= 0 ? 129 : 68);
    doc.text(`${bankReportBalance >= 0 ? '+' : ''}${bankReportBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 165, 60);

    const columns = [
      sanitizeTurkishForPdf('Tarih'),
      sanitizeTurkishForPdf('Cari Unvan / Aciklama'),
      sanitizeTurkishForPdf('Kategori'),
      sanitizeTurkishForPdf('Tip'),
      sanitizeTurkishForPdf('Tutar')
    ];

    const sortedBank = [...reportFilteredBank].sort((a, b) => a.date.localeCompare(b.date));

    const rows = sortedBank.map(tx => [
      tx.date.split('-').reverse().join('.'),
      sanitizeTurkishForPdf(`${getCariNameForReport(tx.cariId)} - ${tx.description}`),
      sanitizeTurkishForPdf(tx.category || '---'),
      tx.type === 'income' ? 'Giris (Tahsilat)' : 'Cikis (Odeme)',
      `${tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} TRY`
    ]);

    autoTable(doc, {
      startY: 84,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [79, 70, 229], // Indigo-600
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 80 },
        2: { cellWidth: 35 },
        3: { cellWidth: 25 },
        4: { cellWidth: 22, halign: 'right' }
      },
      didDrawPage: (data) => {
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Raporu Olusturan'), 14, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Finans & Cari Sorumlusu'), 130, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Imza'), 130, lastY + 25);
    }

    doc.save(`Resmi_Banka_Raporu_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const handleExportBankExcel = () => {
    const periodText = (bankStartDate || bankEndDate)
      ? `${bankStartDate ? bankStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${bankEndDate ? bankEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Tum Zamanlar';

    const data: any[][] = [
      ["DETAYLI RESMI BANKA RAPORU"],
      [`Donem: ${periodText}`],
      [`Olusturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["BANKA GENEL OZETLERI"],
      ["Ozet Kalemi", "Tutar (TL)"],
      ["Toplam Banka Girisi (Tahsilat)", bankReportIncome],
      ["Toplam Banka Cikisi (Odeme)", bankReportExpense],
      ["Net Banka Bakiyesi", bankReportBalance],
      [],
      ["BANKA HAREKETLERI LISTESI"],
      ["Tarih", "Cari Unvan", "Kategori", "Aciklama", "Tip", "Tutar (TL)"]
    ];

    const sortedBank = [...reportFilteredBank].sort((a, b) => a.date.localeCompare(b.date));

    sortedBank.forEach(tx => {
      data.push([
        tx.date.split('-').reverse().join('.'),
        getCariNameForReport(tx.cariId),
        tx.category || '',
        tx.description || '',
        tx.type === 'income' ? 'Giris' : 'Cikis',
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 30 }, { wch: 15 }, { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Banka Raporu");
    XLSX.writeFile(workbook, `Banka_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // CHECKS EXPORT
  const handleExportCheckPDF = () => {
    const doc = new jsPDF();
    const issueRangeStr = (checkIssueStartDate || checkIssueEndDate)
      ? `Islem: ${checkIssueStartDate ? checkIssueStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${checkIssueEndDate ? checkIssueEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Islem: Tum Zamanlar';

    const dueRangeStr = (checkDueStartDate || checkDueEndDate)
      ? `Vade: ${checkDueStartDate ? checkDueStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${checkDueEndDate ? checkDueEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Vade: Tum Zamanlar';

    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(sanitizeTurkishForPdf('DETAYLI CEK RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`${issueRangeStr}  |  ${dueRangeStr}  |  Olusturma: ${new Date().toLocaleDateString('tr-TR')}`), 14, 27);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Cek Otomasyon Sistemi tarafindan uretilmistir.'), 14, 32);

    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 38, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 38);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('RAPORLANAN CEK OZETLERI'), 18, 52);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`Toplam Alacak Cekleri: ${checkMetrics.receivablesCount} adet`), 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${checkMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Borc Cekleri: ${checkMetrics.payablesCount} adet`), 18, 66);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${checkMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 66);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Cek Dengesi:`), 18, 72);
    doc.setFont('helvetica', 'bold');
    const netCheckVal = checkMetrics.receivablesTotal - checkMetrics.payablesTotal;
    doc.setTextColor(netCheckVal >= 0 ? 16 : 239, netCheckVal >= 0 ? 185 : 68, netCheckVal >= 0 ? 129 : 68);
    doc.text(`${netCheckVal >= 0 ? '+' : ''}${netCheckVal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 72);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Portfoydeki Cekler:`), 125, 60);
    doc.setTextColor(30, 41, 59);
    doc.text(`${checkMetrics.portfolioAmount.toLocaleString('tr-TR')} TRY (${checkMetrics.portfolioCount} ad)`, 165, 60);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Tahsil Edilen / Odenen:`), 125, 66);
    doc.setTextColor(30, 41, 59);
    doc.text(`${checkMetrics.collectedPaidAmount.toLocaleString('tr-TR')} TRY (${checkMetrics.collectedPaidCount} ad)`, 165, 66);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Kar karsiliksiz / Odenmeyen:`), 125, 72);
    doc.setTextColor(239, 68, 68);
    doc.text(`${checkMetrics.unpaidAmount.toLocaleString('tr-TR')} TRY (${checkMetrics.unpaidCount} ad)`, 165, 72);

    const columns = [
      sanitizeTurkishForPdf('Vade T.'),
      sanitizeTurkishForPdf('Islem T.'),
      sanitizeTurkishForPdf('Evrak No'),
      sanitizeTurkishForPdf('Cari Kart / Unvan'),
      sanitizeTurkishForPdf('Tur'),
      sanitizeTurkishForPdf('Borclu / Kesideci'),
      sanitizeTurkishForPdf('Durum'),
      sanitizeTurkishForPdf('Tutar')
    ];

    const sortedChecks = [...reportFilteredChecks].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    const rows = sortedChecks.map(tx => [
      (tx.dueDate || tx.date).split('-').reverse().join('.'),
      tx.date ? tx.date.split('-').reverse().join('.') : '---',
      sanitizeTurkishForPdf(tx.documentNo || 'No Yok'),
      sanitizeTurkishForPdf(getCariNameForReport(tx.cariId)),
      sanitizeTurkishForPdf(getCNLabelForReport(tx.paymentType)),
      sanitizeTurkishForPdf(tx.debtorName || '---'),
      sanitizeTurkishForPdf(getStatusLabelForReport(tx.documentStatus)),
      `${tx.paymentType.includes('receivable') ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} TRY`
    ]);

    autoTable(doc, {
      startY: 92,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [79, 70, 229], // Indigo-600
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 16 },
        1: { cellWidth: 16 },
        2: { cellWidth: 18 },
        3: { cellWidth: 38 },
        4: { cellWidth: 16 },
        5: { cellWidth: 30 },
        6: { cellWidth: 18 },
        7: { cellWidth: 30, halign: 'right' }
      },
      didDrawPage: (data) => {
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Raporu Olusturan'), 14, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Finans & Cari Sorumlusu'), 130, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Imza'), 130, lastY + 25);
    }

    doc.save(`Detayli_Cek_Raporu_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const handleExportCheckExcel = () => {
    const issuePeriodText = (checkIssueStartDate || checkIssueEndDate)
      ? `${checkIssueStartDate ? checkIssueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${checkIssueEndDate ? checkIssueEndDate.split('-').reverse().join('.') : 'Bitiş'}`
      : 'Tüm Zamanlar';

    const duePeriodText = (checkDueStartDate || checkDueEndDate)
      ? `${checkDueStartDate ? checkDueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${checkDueEndDate ? checkDueEndDate.split('-').reverse().join('.') : 'Bitiş'}`
      : 'Tüm Zamanlar';

    const data: any[][] = [
      ["DETAYLI ÇEK RAPORU"],
      [`İşlem Tarihi Dönemi: ${issuePeriodText}`],
      [`Vade Tarihi Dönemi: ${duePeriodText}`],
      [`Oluşturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["RAPORLANAN ÇEK ÖZETLERİ"],
      ["Özet Kalemi", "Adet", "Tutar (TL)"],
      ["Toplam Alacak Çekleri", checkMetrics.receivablesCount, checkMetrics.receivablesTotal],
      ["Toplam Borç Çekleri", checkMetrics.payablesCount, checkMetrics.payablesTotal],
      ["Net Çek Dengesi", "", checkMetrics.receivablesTotal - checkMetrics.payablesTotal],
      [],
      ["DURUM DAĞILIMI ÖZETLERİ"],
      ["Durum", "Adet", "Tutar (TL)"],
      ["Portföyde Bekleyen", checkMetrics.portfolioCount, checkMetrics.portfolioAmount],
      ["Tahsil Edilen / Ödenen", checkMetrics.collectedPaidCount, checkMetrics.collectedPaidAmount],
      ["Karşılıksız / Ödenmeyen", checkMetrics.unpaidCount, checkMetrics.unpaidAmount],
      [],
      ["DETAYLI CEK LISTESI"],
      ["Vade Tarihi", "İşlem Tarihi", "Evrak No", "Cari Kart / Ünvan", "Tür", "Borçlu / Keşideci", "Durum", "Tutar (TL)"]
    ];

    const sortedChecks = [...reportFilteredChecks].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    sortedChecks.forEach(tx => {
      data.push([
        (tx.dueDate || tx.date).split('-').reverse().join('.'),
        tx.date ? tx.date.split('-').reverse().join('.') : '---',
        tx.documentNo || '',
        getCariNameForReport(tx.cariId),
        getCNLabelForReport(tx.paymentType),
        tx.debtorName || '',
        getStatusLabelForReport(tx.documentStatus),
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Cek Raporu");
    XLSX.writeFile(workbook, `Cek_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // NOTES EXPORT
  const handleExportNotePDF = () => {
    const doc = new jsPDF();
    const issueRangeStr = (noteIssueStartDate || noteIssueEndDate)
      ? `Islem: ${noteIssueStartDate ? noteIssueStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${noteIssueEndDate ? noteIssueEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Islem: Tum Zamanlar';

    const dueRangeStr = (noteDueStartDate || noteDueEndDate)
      ? `Vade: ${noteDueStartDate ? noteDueStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${noteDueEndDate ? noteDueEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Vade: Tum Zamanlar';

    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(sanitizeTurkishForPdf('DETAYLI SENET RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`${issueRangeStr}  |  ${dueRangeStr}  |  Olusturma: ${new Date().toLocaleDateString('tr-TR')}`), 14, 27);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Senet Otomasyon Sistemi tarafindan uretilmistir.'), 14, 32);

    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 38, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 38);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('RAPORLANAN SENET OZETLERI'), 18, 52);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`Toplam Alacak Senetleri: ${noteMetrics.receivablesCount} adet`), 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${noteMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Borc Senetleri: ${noteMetrics.payablesCount} adet`), 18, 66);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${noteMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 66);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Senet Dengesi:`), 18, 72);
    doc.setFont('helvetica', 'bold');
    const netNoteVal = noteMetrics.receivablesTotal - noteMetrics.payablesTotal;
    doc.setTextColor(netNoteVal >= 0 ? 16 : 239, netNoteVal >= 0 ? 185 : 68, netNoteVal >= 0 ? 129 : 68);
    doc.text(`${netNoteVal >= 0 ? '+' : ''}${netNoteVal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 72);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Portfoydeki Senetler:`), 125, 60);
    doc.setTextColor(30, 41, 59);
    doc.text(`${noteMetrics.portfolioAmount.toLocaleString('tr-TR')} TRY (${noteMetrics.portfolioCount} ad)`, 165, 60);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Tahsil Edilen / Odenen:`), 125, 66);
    doc.setTextColor(30, 41, 59);
    doc.text(`${noteMetrics.collectedPaidAmount.toLocaleString('tr-TR')} TRY (${noteMetrics.collectedPaidCount} ad)`, 165, 66);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Kar karsiliksiz / Odenmeyen:`), 125, 72);
    doc.setTextColor(239, 68, 68);
    doc.text(`${noteMetrics.unpaidAmount.toLocaleString('tr-TR')} TRY (${noteMetrics.unpaidCount} ad)`, 165, 72);

    const columns = [
      sanitizeTurkishForPdf('Vade T.'),
      sanitizeTurkishForPdf('Islem T.'),
      sanitizeTurkishForPdf('Evrak No'),
      sanitizeTurkishForPdf('Cari Kart / Unvan'),
      sanitizeTurkishForPdf('Tur'),
      sanitizeTurkishForPdf('Borclu / Kesideci'),
      sanitizeTurkishForPdf('Durum'),
      sanitizeTurkishForPdf('Tutar')
    ];

    const sortedNotes = [...reportFilteredNotes].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    const rows = sortedNotes.map(tx => [
      (tx.dueDate || tx.date).split('-').reverse().join('.'),
      tx.date ? tx.date.split('-').reverse().join('.') : '---',
      sanitizeTurkishForPdf(tx.documentNo || 'No Yok'),
      sanitizeTurkishForPdf(getCariNameForReport(tx.cariId)),
      sanitizeTurkishForPdf(getCNLabelForReport(tx.paymentType)),
      sanitizeTurkishForPdf(tx.debtorName || '---'),
      sanitizeTurkishForPdf(getStatusLabelForReport(tx.documentStatus)),
      `${tx.paymentType.includes('receivable') ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} TRY`
    ]);

    autoTable(doc, {
      startY: 92,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [79, 70, 229], // Indigo-600
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 16 },
        1: { cellWidth: 16 },
        2: { cellWidth: 18 },
        3: { cellWidth: 38 },
        4: { cellWidth: 16 },
        5: { cellWidth: 30 },
        6: { cellWidth: 18 },
        7: { cellWidth: 30, halign: 'right' }
      },
      didDrawPage: (data) => {
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Raporu Olusturan'), 14, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Finans & Cari Sorumlusu'), 130, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Imza'), 130, lastY + 25);
    }

    doc.save(`Detayli_Senet_Raporu_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const handleExportNoteExcel = () => {
    const issuePeriodText = (noteIssueStartDate || noteIssueEndDate)
      ? `${noteIssueStartDate ? noteIssueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${noteIssueEndDate ? noteIssueEndDate.split('-').reverse().join('.') : 'Bitiş'}`
      : 'Tüm Zamanlar';

    const duePeriodText = (noteDueStartDate || noteDueEndDate)
      ? `${noteDueStartDate ? noteDueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${noteDueEndDate ? noteDueEndDate.split('-').reverse().join('.') : 'Bitiş'}`
      : 'Tüm Zamanlar';

    const data: any[][] = [
      ["DETAYLI SENET RAPORU"],
      [`İşlem Tarihi Dönemi: ${issuePeriodText}`],
      [`Vade Tarihi Dönemi: ${duePeriodText}`],
      [`Oluşturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["RAPORLANAN SENET ÖZETLERİ"],
      ["Özet Kalemi", "Adet", "Tutar (TL)"],
      ["Toplam Alacak Senetleri", noteMetrics.receivablesCount, noteMetrics.receivablesTotal],
      ["Toplam Borç Senetleri", noteMetrics.payablesCount, noteMetrics.payablesTotal],
      ["Net Senet Dengesi", "", noteMetrics.receivablesTotal - noteMetrics.payablesTotal],
      [],
      ["DURUM DAĞILIMI ÖZETLERİ"],
      ["Durum", "Adet", "Tutar (TL)"],
      ["Portföyde Bekleyen", noteMetrics.portfolioCount, noteMetrics.portfolioAmount],
      ["Tahsil Edilen / Ödenen", noteMetrics.collectedPaidCount, noteMetrics.collectedPaidAmount],
      ["Karşılıksız / Ödenmeyen", noteMetrics.unpaidCount, noteMetrics.unpaidAmount],
      [],
      ["DETAYLI SENET LISTESI"],
      ["Vade Tarihi", "İşlem Tarihi", "Evrak No", "Cari Kart / Ünvan", "Tür", "Borçlu / Keşideci", "Durum", "Tutar (TL)"]
    ];

    const sortedNotes = [...reportFilteredNotes].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    sortedNotes.forEach(tx => {
      data.push([
        (tx.dueDate || tx.date).split('-').reverse().join('.'),
        tx.date ? tx.date.split('-').reverse().join('.') : '---',
        tx.documentNo || '',
        getCariNameForReport(tx.cariId),
        getCNLabelForReport(tx.paymentType),
        tx.debtorName || '',
        getStatusLabelForReport(tx.documentStatus),
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Senet Raporu");
    XLSX.writeFile(workbook, `Senet_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // KASA SUB-TAB VIEW
  if (activeSubTab === 'cash') {
    const cashIncome = searchedCashMovements.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const cashExpense = searchedCashMovements.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const cashCurrentBalance = cashIncome - cashExpense;

    return (
      <div className="space-y-6" id="cash-subtab">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">Kasa Hareketleri ve Takibi</h2>
            <p className="text-xs text-slate-400">Elden yapılan tahsilat ve ödemeler ile nakit kasanızın anlık akış durumunu takip edin.</p>
          </div>
          <button
            onClick={() => {
              setAddModalPaymentType('cash_hand');
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/10 cursor-pointer border-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Kasa İşlemi Ekle</span>
          </button>
        </div>

        {/* Cash Stats widgets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Nakit Girişi</span>
              <span className="text-xl font-black text-emerald-600 block">
                {cashIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Nakit Çıkışı</span>
              <span className="text-xl font-black text-rose-600 block">
                {cashExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <ArrowDownRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nakit Kasa Bakiyesi</span>
              <span className={`text-xl font-black block ${cashCurrentBalance >= 0 ? 'text-slate-800' : 'text-rose-600'}`}>
                {cashCurrentBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari adı, kategori veya açıklama ile ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-3">Tarih</th>
                  <th className="px-6 py-3">Cari Unvan / Kart</th>
                  <th className="px-6 py-3">Kategori</th>
                  <th className="px-6 py-3">Açıklama</th>
                  <th className="px-6 py-3 text-right">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {searchedCashMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400 font-medium">
                      Eşleşen herhangi bir kasa hareketi bulunamadı.
                    </td>
                  </tr>
                ) : (
                  searchedCashMovements.map((t) => {
                    const isIncome = t.type === 'income';
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-all">
                        <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-500">{t.date.split('-').reverse().join('.')}</td>
                        <td className="px-6 py-4 font-bold text-slate-800">
                          {caris.find(c => c.id === t.cariId)?.name || 'Genel Şirket Kaydı'}
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-medium">{t.category}</td>
                        <td className="px-6 py-4 text-slate-400 font-medium max-w-[240px] truncate">{t.description}</td>
                        <td className={`px-6 py-4 text-right whitespace-nowrap font-black ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isIncome ? '+' : '-'}{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedPreviewTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Hareketi Önizle"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedEditTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Hareketi Düzenle"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            {onDeleteTransaction && (
                              <button
                                onClick={() => setDeleteTxId(t.id)}
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="İşlemi Sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        {renderModals()}
      </div>
    );
  }

  // BANKA SUB-TAB VIEW
  if (activeSubTab === 'bank') {
    const bankIncome = searchedBankMovements.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const bankExpense = searchedBankMovements.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const bankCurrentBalance = bankIncome - bankExpense;

    return (
      <div className="space-y-6" id="bank-subtab">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">Banka Hesap Hareketleri ve Takibi</h2>
            <p className="text-xs text-slate-400">Banka havalesi, EFT ve FAST ile gerçekleşen tüm giriş/çıkış hareketlerini izleyin.</p>
          </div>
          <button
            onClick={() => {
              setAddModalPaymentType('bank_transfer');
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/10 cursor-pointer border-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Banka İşlemi Ekle</span>
          </button>
        </div>

        {/* Bank Stats widgets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Banka Girişi</span>
              <span className="text-xl font-black text-emerald-600 block">
                {bankIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Banka Çıkışı</span>
              <span className="text-xl font-black text-rose-600 block">
                {bankExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <ArrowDownRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Banka Hesap Bakiyesi</span>
              <span className={`text-xl font-black block ${bankCurrentBalance >= 0 ? 'text-slate-800' : 'text-rose-600'}`}>
                {bankCurrentBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari adı, kategori veya açıklama ile ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-3">Tarih</th>
                  <th className="px-6 py-3">Cari Unvan / Kart</th>
                  <th className="px-6 py-3">Kategori</th>
                  <th className="px-6 py-3">Açıklama</th>
                  <th className="px-6 py-3 text-right">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {searchedBankMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400 font-medium">
                      Eşleşen herhangi bir banka hareketi bulunamadı.
                    </td>
                  </tr>
                ) : (
                  searchedBankMovements.map((t) => {
                    const isIncome = t.type === 'income';
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-all">
                        <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-500">{t.date.split('-').reverse().join('.')}</td>
                        <td className="px-6 py-4 font-bold text-slate-800">
                          {caris.find(c => c.id === t.cariId)?.name || 'Genel Şirket Kaydı'}
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-medium">{t.category}</td>
                        <td className="px-6 py-4 text-slate-400 font-medium max-w-[240px] truncate">{t.description}</td>
                        <td className={`px-6 py-4 text-right whitespace-nowrap font-black ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isIncome ? '+' : '-'}{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedPreviewTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Hareketi Önizle"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedEditTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Hareketi Düzenle"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            {onDeleteTransaction && (
                              <button
                                onClick={() => setDeleteTxId(t.id)}
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="İşlemi Sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        {renderModals()}
      </div>
    );
  }

  // KASA RAPORU SUB-TAB VIEW
  if (activeSubTab === 'cash_report') {
    const sortedCash = [...reportFilteredCash].sort((a, b) => a.date.localeCompare(b.date));
    return (
      <div className="space-y-6" id="cash-report-subtab">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Kasa Raporları ve Ekstre Oluşturma</h2>
          <p className="text-xs text-slate-400">Nakit kasanız için belirli tarih aralıklarında giriş/çıkış ekstreleri ve PDF/Excel raporları hazırlayın.</p>
        </div>

        {/* Filter Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Rapor Filtreleme Kriterleri</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">İşlem Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={cashStartDate}
                    onChange={(e) => setCashStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={cashEndDate}
                    onChange={(e) => setCashEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={handleExportCashExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel Raporu İndir
            </button>
            <button
              onClick={handleExportCashPDF}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Raporu İndir
            </button>
          </div>
        </div>

        {/* Paper Report Layout (A4 Preview) */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-3 text-center tracking-widest">— RESMİ KASA RAPORU ÖNİZLEME (YAZICI & PDF ÇIKTISI) —</span>
          
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 md:p-8 max-w-4xl mx-auto space-y-6">
            
            {/* Header Banner */}
            <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="text-base font-extrabold tracking-tight uppercase">DETAYLI RESMİ KASA RAPORU</h4>
                  <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Finans Otomasyon Sistemi</p>
                </div>
                <div className="text-right text-[11px] text-slate-300 space-y-0.5">
                  <div>Rapor Dönemi: <span className="font-bold text-white">{(cashStartDate || cashEndDate) ? `${cashStartDate ? cashStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${cashEndDate ? cashEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                </div>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN KASA MATRAHLARI</h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM KASA GİRİŞİ (TAHSİLAT)</span>
                  <span className="text-base font-black text-emerald-600 mt-1 block">
                    +{cashReportIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM KASA ÇIKIŞI (ÖDEME)</span>
                  <span className="text-base font-black text-rose-600 mt-1 block">
                    -{cashReportExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">NET DÖNEM DENGESİ</span>
                  <span className={`text-base font-black mt-1 block ${cashReportBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {cashReportBalance >= 0 ? '+' : ''}{cashReportBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
              </div>
            </div>

            {/* Table of records */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN AKTİF KASA HAREKETLERİ LİSTESİ</h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                      <th className="px-4 py-3">İşlem Tarihi</th>
                      <th className="px-4 py-3">Cari Ünvan / Kart</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Açıklama</th>
                      <th className="px-4 py-3">Akış Türü</th>
                      <th className="px-4 py-3 text-right">Tutar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {sortedCash.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-medium">Kriterlere uygun herhangi bir kasa hareketi bulunamadı.</td>
                      </tr>
                    ) : (
                      sortedCash.map((tx) => {
                        const isIncome = tx.type === 'income';
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50/30 transition-all">
                            <td className="px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">
                              {tx.date.split('-').reverse().join('.')}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">{getCariNameForReport(tx.cariId)}</td>
                            <td className="px-4 py-3 text-slate-500 font-medium">{tx.category}</td>
                            <td className="px-4 py-3 text-slate-400 max-w-[200px] truncate">{tx.description}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${isIncome ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                {isIncome ? 'Giriş (Tahsilat)' : 'Çıkış (Ödeme)'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold whitespace-nowrap">
                              <span className={isIncome ? 'text-emerald-600' : 'text-rose-600'}>
                                {isIncome ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signature Area */}
            <div className="pt-12 border-t border-slate-100 flex justify-between text-xs text-slate-400">
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Muhasebe Sorumlusu</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // BANKA RAPORU SUB-TAB VIEW
  if (activeSubTab === 'bank_report') {
    const sortedBank = [...reportFilteredBank].sort((a, b) => a.date.localeCompare(b.date));
    return (
      <div className="space-y-6" id="bank-report-subtab">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Banka Raporları ve Ekstre Oluşturma</h2>
          <p className="text-xs text-slate-400">Ticari banka hesaplarınız için belirli tarih aralıklarında transfer ekstreleri ve PDF/Excel raporları hazırlayın.</p>
        </div>

        {/* Filter Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Rapor Filtreleme Kriterleri</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">İşlem Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={bankStartDate}
                    onChange={(e) => setBankStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={bankEndDate}
                    onChange={(e) => setBankEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={handleExportBankExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel Raporu İndir
            </button>
            <button
              onClick={handleExportBankPDF}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Raporu İndir
            </button>
          </div>
        </div>

        {/* Paper Report Layout (A4 Preview) */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-3 text-center tracking-widest">— RESMİ BANKA RAPORU ÖNİZLEME (YAZICI & PDF ÇIKTISI) —</span>
          
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 md:p-8 max-w-4xl mx-auto space-y-6">
            
            {/* Header Banner */}
            <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="text-base font-extrabold tracking-tight uppercase">DETAYLI RESMİ BANKA RAPORU</h4>
                  <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Finans Otomasyon Sistemi</p>
                </div>
                <div className="text-right text-[11px] text-slate-300 space-y-0.5">
                  <div>Rapor Dönemi: <span className="font-bold text-white">{(bankStartDate || bankEndDate) ? `${bankStartDate ? bankStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${bankEndDate ? bankEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                </div>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN BANKA MATRAHLARI</h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM BANKA GİRİŞİ (TAHSİLAT)</span>
                  <span className="text-base font-black text-emerald-600 mt-1 block">
                    +{bankReportIncome.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM BANKA ÇIKIŞI (ÖDEME)</span>
                  <span className="text-base font-black text-rose-600 mt-1 block">
                    -{bankReportExpense.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">NET DÖNEM DENGESİ</span>
                  <span className={`text-base font-black mt-1 block ${bankReportBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {bankReportBalance >= 0 ? '+' : ''}{bankReportBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
              </div>
            </div>

            {/* Table of records */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN AKTİF BANKA HAREKETLERİ LİSTESİ</h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                      <th className="px-4 py-3">İşlem Tarihi</th>
                      <th className="px-4 py-3">Cari Ünvan / Kart</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Açıklama</th>
                      <th className="px-4 py-3">Akış Türü</th>
                      <th className="px-4 py-3 text-right">Tutar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {sortedBank.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-medium">Kriterlere uygun herhangi bir banka hareketi bulunamadı.</td>
                      </tr>
                    ) : (
                      sortedBank.map((tx) => {
                        const isIncome = tx.type === 'income';
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50/30 transition-all">
                            <td className="px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">
                              {tx.date.split('-').reverse().join('.')}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">{getCariNameForReport(tx.cariId)}</td>
                            <td className="px-4 py-3 text-slate-500 font-medium">{tx.category}</td>
                            <td className="px-4 py-3 text-slate-400 max-w-[200px] truncate">{tx.description}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${isIncome ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                {isIncome ? 'Giriş (Tahsilat)' : 'Çıkış (Ödeme)'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold whitespace-nowrap">
                              <span className={isIncome ? 'text-emerald-600' : 'text-rose-600'}>
                                {isIncome ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signature Area */}
            <div className="pt-12 border-t border-slate-100 flex justify-between text-xs text-slate-400">
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Muhasebe Sorumlusu</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // 1. CHECKS SUB-TAB VIEW
  if (activeSubTab === 'checks') {
    return (
      <div className="space-y-6" id="checks-subtab">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Çek Portföyü ve Takibi</h2>
          <p className="text-xs text-slate-400">Gelen müşteri çekleri ile kesilen kendi borç çeklerinizi ve bunların vade durumlarını takip edin.</p>
        </div>

        {/* Check Stats widgets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Portföydeki Alacak Çekleri</span>
              <span className="text-xl font-black text-emerald-600 block">
                {activeAlacakCek.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kendi Borç Çeklerimiz</span>
              <span className="text-xl font-black text-rose-600 block">
                {activeBorcCek.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <ArrowDownRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kapatılan / Tahsil Edilen</span>
              <span className="text-xl font-black text-slate-700 block">
                {totalCompletedCek.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Keşideci adı, çek seri no veya açıklama ile ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="portfolio">Portföyde</option>
            <option value="endorsed">Ciro Edildi</option>
            <option value="collected">Tahsil Edildi</option>
            <option value="paid">Ödendi</option>
            <option value="unpaid">Ödenmedi / Gecikmiş</option>
          </select>
        </div>

        {/* Checks Table */}
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-3">Vade / Tarih</th>
                  <th className="px-6 py-3">Tür</th>
                  <th className="px-6 py-3">Evrak No / Keşideci</th>
                  <th className="px-6 py-3 text-right">Tutar</th>
                  <th className="px-6 py-3">Durum</th>
                  <th className="px-6 py-3 text-right">İşlem / Güncelle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
                {filteredChecks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400 font-medium">
                      Eşleşen herhangi bir çek kaydı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredChecks.map((t) => {
                    const isReceivable = t.paymentType === 'check_receivable';
                    const isOverdue = t.dueDate && t.dueDate < todayStr && ['portfolio', 'unpaid', undefined].includes(t.documentStatus);
                    return (
                      <tr key={t.id} className={`hover:bg-slate-50/80 transition-all ${isOverdue ? 'bg-rose-50/20' : ''}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{t.dueDate || t.date}</span>
                            {isOverdue && <span className="text-[9px] text-rose-500 font-bold">Vadesi Geçti!</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${isReceivable ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                            {isReceivable ? 'Alınan Çek' : 'Kesilen Çek'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col max-w-[220px]">
                            <span className="font-bold text-slate-800 truncate">{t.debtorName || 'Bilinmiyor'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">No: {t.documentNo || '---'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap font-black text-slate-900 text-sm">
                          {t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(t.documentStatus)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Actions Buttons depending on type */}
                            {isReceivable ? (
                              <>
                                <button
                                  onClick={() => handleUpdateStatus(t.id, 'collected')}
                                  className="px-2 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg text-[10px]"
                                >
                                  Tahsil Et
                                </button>
                                <button
                                  onClick={() => handleUpdateStatus(t.id, 'endorsed')}
                                  className="px-2 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold rounded-lg text-[10px]"
                                >
                                  Ciro Et
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleUpdateStatus(t.id, 'paid')}
                                className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg text-[10px]"
                              >
                                Öde / Kapat
                              </button>
                            )}
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'unpaid')}
                              className="px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold rounded-lg text-[10px]"
                            >
                              Gecikti Yaz
                            </button>
                            <button
                              onClick={() => setSelectedPreviewTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Çeki Önizle"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedEditTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Çeki Düzenle"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            {onDeleteTransaction && (
                              <button
                                onClick={() => setDeleteTxId(t.id)}
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="İşlemi Sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        {renderModals()}
      </div>
    );
  }

  // 2. NOTES SUB-TAB VIEW
  if (activeSubTab === 'notes') {
    return (
      <div className="space-y-6" id="notes-subtab">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Senet Portföyü ve Takibi</h2>
          <p className="text-xs text-slate-400">Vadeli alacak ve borç senetlerinizin durumlarını ve ödeme zamanlamalarını kontrol edin.</p>
        </div>

        {/* Notes Stats widgets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Portföydeki Alacak Senetleri</span>
              <span className="text-xl font-black text-emerald-600 block">
                {activeAlacakSenet.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kesilen Borç Senetlerimiz</span>
              <span className="text-xl font-black text-rose-600 block">
                {activeBorcSenet.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <ArrowDownRight className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kapatılan / Tahsil Edilen</span>
              <span className="text-xl font-black text-slate-700 block">
                {totalCompletedSenet.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl text-slate-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Borçlu adı, senet no veya açıklama ile ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="portfolio">Portföyde</option>
            <option value="collected">Tahsil Edildi / Ödendi</option>
            <option value="unpaid">Ödenmedi / Gecikmiş</option>
          </select>
        </div>

        {/* Notes Table */}
        <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="px-6 py-3">Vade / Tarih</th>
                  <th className="px-6 py-3">Tür</th>
                  <th className="px-6 py-3">Borçlu / Açıklama</th>
                  <th className="px-6 py-3 text-right">Tutar</th>
                  <th className="px-6 py-3">Durum</th>
                  <th className="px-6 py-3 text-right">İşlem / Güncelle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
                {filteredNotes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400 font-medium">
                      Eşleşen herhangi bir senet kaydı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredNotes.map((t) => {
                    const isReceivable = t.paymentType === 'note_receivable';
                    const isOverdue = t.dueDate && t.dueDate < todayStr && ['portfolio', 'unpaid', undefined].includes(t.documentStatus);
                    return (
                      <tr key={t.id} className={`hover:bg-slate-50/80 transition-all ${isOverdue ? 'bg-rose-50/20' : ''}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{t.dueDate || t.date}</span>
                            {isOverdue && <span className="text-[9px] text-rose-500 font-bold">Vadesi Geçti!</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${isReceivable ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                            {isReceivable ? 'Alınan Senet' : 'Borç Senedi'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col max-w-[220px]">
                            <span className="font-bold text-slate-800 truncate">{t.debtorName || 'Bilinmiyor'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">No: {t.documentNo || '---'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap font-black text-slate-900 text-sm">
                          {t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(t.documentStatus)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleUpdateStatus(t.id, isReceivable ? 'collected' : 'paid')}
                              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg text-[10px]"
                            >
                              Tahsil Et / Öde
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'unpaid')}
                              className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold rounded-lg text-[10px]"
                            >
                              Ödenmedi
                            </button>
                            <button
                              onClick={() => setSelectedPreviewTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Seneti Önizle"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelectedEditTx(t)}
                              className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="Seneti Düzenle"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            {onDeleteTransaction && (
                              <button
                                onClick={() => setDeleteTxId(t.id)}
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                                title="İşlemi Sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
        {renderModals()}
      </div>
    );
  }

  // 3. CHECK REPORT SUB-TAB VIEW
  if (activeSubTab === 'check_report') {
    const sortedChecks = [...reportFilteredChecks].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    return (
      <div className="space-y-6" id="check-report-tab">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              Çek Finansal Analiz ve Raporlama
            </h2>
            <p className="text-xs text-slate-400">Şirketinizin çek portföyünü filtreleyin, analiz edin ve resmi döküm çıktıları oluşturun.</p>
          </div>
        </div>

        {/* Filters Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Rapor Filtreleri</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-end">
            <div className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">İşlem Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={checkIssueStartDate}
                    onChange={(e) => setCheckIssueStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={checkIssueEndDate}
                    onChange={(e) => setCheckIssueEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Vade Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={checkDueStartDate}
                    onChange={(e) => setCheckDueStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={checkDueEndDate}
                    onChange={(e) => setCheckDueEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 block uppercase">Evrak Durumu</label>
              <select
                value={checkStatusFilter}
                onChange={(e) => setCheckStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors cursor-pointer"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="portfolio">Portföyde Bekleyen</option>
                <option value="endorsed">Ciro Edilenler</option>
                <option value="collected">Tahsil Edilenler</option>
                <option value="paid">Ödenenler</option>
                <option value="unpaid">Ödenmeyen / Gecikmiş</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={handleExportCheckExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel Raporu İndir
            </button>
            <button
              onClick={handleExportCheckPDF}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Raporu İndir
            </button>
          </div>
        </div>

        {/* Paper Report Layout (A4 Preview) */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-3 text-center tracking-widest">— RESMİ ÇEK RAPORU ÖNİZLEME (YAZICI & PDF ÇIKTISI) —</span>
          
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 md:p-8 max-w-4xl mx-auto space-y-6">
            
            {/* Header Banner */}
            <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="text-base font-extrabold tracking-tight uppercase">DETAYLI RESMİ ÇEK RAPORU</h4>
                  <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Çek Otomasyon Sistemi</p>
                </div>
                <div className="text-right text-[11px] text-slate-300 space-y-0.5">
                  <div>İşlem Dönemi: <span className="font-bold text-white">{(checkIssueStartDate || checkIssueEndDate) ? `${checkIssueStartDate ? checkIssueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${checkIssueEndDate ? checkIssueEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Vade Dönemi: <span className="font-bold text-white">{(checkDueStartDate || checkDueEndDate) ? `${checkDueStartDate ? checkDueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${checkDueEndDate ? checkDueEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                </div>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN ÇEK MATRAHLARI</h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM ALACAK ÇEKLERİ ({checkMetrics.receivablesCount} ad)</span>
                  <span className="text-base font-black text-emerald-600 mt-1 block">
                    +{checkMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM BORÇ ÇEKLERİ ({checkMetrics.payablesCount} ad)</span>
                  <span className="text-base font-black text-rose-600 mt-1 block">
                    -{checkMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">NET EVRAK DENGESİ</span>
                  <span className={`text-base font-black mt-1 block ${checkMetrics.receivablesTotal - checkMetrics.payablesTotal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {(checkMetrics.receivablesTotal - checkMetrics.payablesTotal) >= 0 ? '+' : ''}{(checkMetrics.receivablesTotal - checkMetrics.payablesTotal).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
              </div>
            </div>

            {/* Status Breakdown Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">PORTFÖYDE BEKLEYEN</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{checkMetrics.portfolioAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{checkMetrics.portfolioCount} ad</span>
              </div>
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">TAHSİL EDİLEN / ÖDENDİ</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{checkMetrics.collectedPaidAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">{checkMetrics.collectedPaidCount} ad</span>
              </div>
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">KARŞILIKSIZ / ÖDENMEYEN</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{checkMetrics.unpaidAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">{checkMetrics.unpaidCount} ad</span>
              </div>
            </div>

            {/* Table of records */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN AKTİF ÇEKLER LİSTESİ</h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                      <th className="px-4 py-3">Vade Tarihi</th>
                      <th className="px-4 py-3">İşlem Tarihi</th>
                      <th className="px-4 py-3">Evrak No</th>
                      <th className="px-4 py-3">Cari Unvan / Kart</th>
                      <th className="px-4 py-3">Tür</th>
                      <th className="px-4 py-3">Keşideci / Borçlu</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">Tutar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {sortedChecks.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-medium">Kriterlere uygun herhangi bir çek kaydı bulunamadı.</td>
                      </tr>
                    ) : (
                      sortedChecks.map((tx) => {
                        const isReceivable = tx.paymentType.includes('receivable');
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50/30 transition-all">
                            <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                              {(tx.dueDate || tx.date).split('-').reverse().join('.')}
                            </td>
                            <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                              {tx.date ? tx.date.split('-').reverse().join('.') : '---'}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold text-slate-700">{tx.documentNo || 'No Yok'}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800">{getCariNameForReport(tx.cariId)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{getCNLabelForReport(tx.paymentType)}</td>
                            <td className="px-4 py-3">{tx.debtorName || '---'}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                tx.documentStatus === 'portfolio' ? 'bg-blue-50 text-blue-700' :
                                tx.documentStatus === 'endorsed' ? 'bg-purple-50 text-purple-700' :
                                tx.documentStatus === 'collected' ? 'bg-emerald-50 text-emerald-700' :
                                tx.documentStatus === 'paid' ? 'bg-slate-50 text-slate-700' : 'bg-red-50 text-red-700'
                              }`}>
                                {getStatusLabelForReport(tx.documentStatus)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold whitespace-nowrap">
                              <span className={isReceivable ? 'text-emerald-600' : 'text-rose-600'}>
                                {isReceivable ? '+' : '-'}{tx.amount.toLocaleString('tr-TR')} ₺
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signature Area */}
            <div className="pt-12 border-t border-slate-100 flex justify-between text-xs text-slate-400">
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Muhasebe Sorumlusu</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // 4. NOTE REPORT SUB-TAB VIEW
  if (activeSubTab === 'note_report') {
    const sortedNotes = [...reportFilteredNotes].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    return (
      <div className="space-y-6" id="note-report-tab">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              Senet Finansal Analiz ve Raporlama
            </h2>
            <p className="text-xs text-slate-400">Şirketinizin vadeli senetlerini filtreleyin, analiz edin ve resmi döküm çıktıları oluşturun.</p>
          </div>
        </div>

        {/* Filters Card */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Rapor Filtreleri</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-end">
            <div className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">İşlem Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={noteIssueStartDate}
                    onChange={(e) => setNoteIssueStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={noteIssueEndDate}
                    onChange={(e) => setNoteIssueEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Vade Tarihi Aralığı</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Başlangıç</label>
                  <input
                    type="date"
                    value={noteDueStartDate}
                    onChange={(e) => setNoteDueStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-400 block uppercase">Bitiş</label>
                  <input
                    type="date"
                    value={noteDueEndDate}
                    onChange={(e) => setNoteDueEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 block uppercase">Evrak Durumu</label>
              <select
                value={noteStatusFilter}
                onChange={(e) => setNoteStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden focus:border-indigo-500 transition-colors cursor-pointer"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="portfolio">Portföyde Bekleyen</option>
                <option value="endorsed">Ciro Edilenler</option>
                <option value="collected">Tahsil Edilenler</option>
                <option value="paid">Ödenenler</option>
                <option value="unpaid">Ödenmeyen / Gecikmiş</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              onClick={handleExportNoteExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel Raporu İndir
            </button>
            <button
              onClick={handleExportNotePDF}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Download className="h-3.5 w-3.5" />
              PDF Raporu İndir
            </button>
          </div>
        </div>

        {/* Paper Report Layout (A4 Preview) */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase block mb-3 text-center tracking-widest">— RESMİ SENET RAPORU ÖNİZLEME (YAZICI & PDF ÇIKTISI) —</span>
          
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 md:p-8 max-w-4xl mx-auto space-y-6">
            
            {/* Header Banner */}
            <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="text-base font-extrabold tracking-tight uppercase">DETAYLI RESMİ SENET RAPORU</h4>
                  <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Senet Otomasyon Sistemi</p>
                </div>
                <div className="text-right text-[11px] text-slate-300 space-y-0.5">
                  <div>İşlem Dönemi: <span className="font-bold text-white">{(noteIssueStartDate || noteIssueEndDate) ? `${noteIssueStartDate ? noteIssueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${noteIssueEndDate ? noteIssueEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Vade Dönemi: <span className="font-bold text-white">{(noteDueStartDate || noteDueEndDate) ? `${noteDueStartDate ? noteDueStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${noteDueEndDate ? noteDueEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                  <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                </div>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN SENET MATRAHLARI</h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM ALACAK SENETLERİ ({noteMetrics.receivablesCount} ad)</span>
                  <span className="text-base font-black text-emerald-600 mt-1 block">
                    +{noteMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">TOPLAM BORÇ SENETLERİ ({noteMetrics.payablesCount} ad)</span>
                  <span className="text-base font-black text-rose-600 mt-1 block">
                    -{noteMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 block">NET EVRAK DENGESİ</span>
                  <span className={`text-base font-black mt-1 block ${noteMetrics.receivablesTotal - noteMetrics.payablesTotal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {(noteMetrics.receivablesTotal - noteMetrics.payablesTotal) >= 0 ? '+' : ''}{(noteMetrics.receivablesTotal - noteMetrics.payablesTotal).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                  </span>
                </div>
              </div>
            </div>

            {/* Status Breakdown Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">PORTFÖYDE BEKLEYEN</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{noteMetrics.portfolioAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{noteMetrics.portfolioCount} ad</span>
              </div>
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">TAHSİL EDİLEN / ÖDENDİ</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{noteMetrics.collectedPaidAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">{noteMetrics.collectedPaidCount} ad</span>
              </div>
              <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">KARŞILIKSIZ / ÖDENMEYEN</span>
                  <span className="text-slate-800 font-bold mt-1 block text-sm">{noteMetrics.unpaidAmount.toLocaleString('tr-TR')} ₺</span>
                </div>
                <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">{noteMetrics.unpaidCount} ad</span>
              </div>
            </div>

            {/* Table of records */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">RAPORLANAN AKTİF SENETLER LİSTESİ</h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200">
                      <th className="px-4 py-3">Vade Tarihi</th>
                      <th className="px-4 py-3">İşlem Tarihi</th>
                      <th className="px-4 py-3">Evrak No</th>
                      <th className="px-4 py-3">Cari Unvan / Kart</th>
                      <th className="px-4 py-3">Tür</th>
                      <th className="px-4 py-3">Keşideci / Borçlu</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">Tutar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    {sortedNotes.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-slate-400 font-medium">Kriterlere uygun herhangi bir senet kaydı bulunamadı.</td>
                      </tr>
                    ) : (
                      sortedNotes.map((tx) => {
                        const isReceivable = tx.paymentType.includes('receivable');
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50/30 transition-all">
                            <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                              {(tx.dueDate || tx.date).split('-').reverse().join('.')}
                            </td>
                            <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                              {tx.date ? tx.date.split('-').reverse().join('.') : '---'}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold text-slate-700">{tx.documentNo || 'No Yok'}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800">{getCariNameForReport(tx.cariId)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{getCNLabelForReport(tx.paymentType)}</td>
                            <td className="px-4 py-3">{tx.debtorName || '---'}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                tx.documentStatus === 'portfolio' ? 'bg-blue-50 text-blue-700' :
                                tx.documentStatus === 'endorsed' ? 'bg-purple-50 text-purple-700' :
                                tx.documentStatus === 'collected' ? 'bg-emerald-50 text-emerald-700' :
                                tx.documentStatus === 'paid' ? 'bg-slate-50 text-slate-700' : 'bg-red-50 text-red-700'
                              }`}>
                                {getStatusLabelForReport(tx.documentStatus)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold whitespace-nowrap">
                              <span className={isReceivable ? 'text-emerald-600' : 'text-rose-600'}>
                                {isReceivable ? '+' : '-'}{tx.amount.toLocaleString('tr-TR')} ₺
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Signature Area */}
            <div className="pt-12 border-t border-slate-100 flex justify-between text-xs text-slate-400">
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
              <div className="w-48 text-center space-y-6">
                <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Muhasebe Sorumlusu</span>
                <div className="h-10"></div>
                <span className="text-[10px] block">İmza / Kaşe</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // DEFAULT VIEW: SUMMARY
  return (
    <div className="space-y-6" id="cash-bank-finance-module">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">Kasa & Banka Yönetimi</h2>
        <p className="text-xs text-slate-400">Şirketinizin anlık nakit ve banka likit varlık durumunu tek bir ekrandan görün.</p>
      </div>

      {/* Account Balance Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="bank-accounts-dashboard">
        {/* Total Liquidity */}
        <div className="bg-gradient-to-br from-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-5 text-white shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">TOPLAM LİKİT SERMAYE</span>
            <Coins className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black block tracking-tight">
              {totalActiveCapital.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
            <span className="text-[10px] text-slate-400 block mt-1">Nakit & Bankadaki Aktif Para</span>
          </div>
        </div>

        {/* Nakit Kasa */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TL NAKİT KASASI</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg"><Wallet className="h-4 w-4" /></div>
          </div>
          <div className="mt-4">
            <span className="text-xl font-black text-slate-800 block">
              {cashBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
            <span className="text-[10px] text-slate-400 block mt-1">Elden para hareketleri ve nakit kasa</span>
          </div>
        </div>

        {/* Banka Hesapları */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TİCARİ BANKA HESAPLARI</span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><Building2 className="h-4 w-4" /></div>
          </div>
          <div className="mt-4">
            <span className="text-xl font-black text-slate-800 block">
              {bankBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
            <span className="text-[10px] text-slate-400 block mt-1">Ziraat, Garanti ve Vakıf EFT bakiyesi</span>
          </div>
        </div>

        {/* Kredi Kartı & POS */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">KREDİ KARTI / POS HESABI</span>
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg"><CreditCard className="h-4 w-4" /></div>
          </div>
          <div className="mt-4">
            <span className="text-xl font-black text-slate-800 block">
              {ccBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
            </span>
            <span className="text-[10px] text-slate-400 block mt-1">Şirket kredi kartı borç/limit dengesi</span>
          </div>
        </div>
      </div>

      {/* Cash Flow Movements Table */}
      <div className="bg-white border border-slate-200/60 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-800">Kasa & Banka Ekstre Akışı</h4>
          <span className="text-xs font-semibold px-2.5 py-0.5 bg-slate-100 text-slate-500 rounded-full">{cashBankMovements.length} İşlem</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                <th className="px-6 py-3">Tarih</th>
                <th className="px-6 py-3">Hesap / Kasa</th>
                <th className="px-6 py-3">İlişkili Cari</th>
                <th className="px-6 py-3">Kategori</th>
                <th className="px-6 py-3">Açıklama</th>
                <th className="px-6 py-3 text-right">Tutar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
              {cashBankMovements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                    Kasa veya banka hesabı üzerinden yapılmış bir para hareketi bulunmamaktadır.
                  </td>
                </tr>
              ) : (
                cashBankMovements.map((t) => {
                  const cari = caris.find(c => c.id === t.cariId);
                  const isIncome = t.type === 'income';
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition-all">
                      <td className="px-6 py-3.5 whitespace-nowrap text-slate-400">{t.date}</td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.paymentType === 'cash_hand' ? 'bg-emerald-50 text-emerald-700' :
                          t.paymentType === 'bank_transfer' ? 'bg-blue-50 text-blue-700' : 'bg-indigo-50 text-indigo-700'
                        }`}>
                          {t.paymentType === 'cash_hand' ? <Wallet className="h-3 w-3" /> :
                           t.paymentType === 'bank_transfer' ? <Building2 className="h-3 w-3" /> : <CreditCard className="h-3 w-3" />}
                          {t.paymentType === 'cash_hand' ? 'Nakit Kasa' :
                           t.paymentType === 'bank_transfer' ? 'Banka Hesabı' : 'Kredi Kartı / POS'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-700">{cari?.name || 'Genel Şirket Kaydı'}</td>
                      <td className="px-6 py-3.5 text-slate-500">{t.category}</td>
                      <td className="px-6 py-3.5 max-w-[200px] truncate text-slate-400 font-medium">{t.description}</td>
                      <td className={`px-6 py-3.5 text-right font-black whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isIncome ? '+' : '-'}{t.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </td>
                      <td className="px-6 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setSelectedPreviewTx(t)}
                            className="p-1 hover:bg-slate-100 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                            title="İşlemi Önizle"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setSelectedEditTx(t)}
                            className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                            title="İşlemi Düzenle"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          {onDeleteTransaction && (
                            <button
                              onClick={() => setDeleteTxId(t.id)}
                              className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer bg-transparent border-0"
                              title="İşlemi Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals for Preview and Edit */}
      <TransactionPreviewModal
        isOpen={selectedPreviewTx !== null}
        onClose={() => setSelectedPreviewTx(null)}
        transaction={selectedPreviewTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
      <TransactionEditModal
        isOpen={selectedEditTx !== null}
        onClose={() => setSelectedEditTx(null)}
        transaction={selectedEditTx}
        caris={caris}
        onUpdateTransaction={onUpdateTransaction}
      />
    </div>
  );
}
