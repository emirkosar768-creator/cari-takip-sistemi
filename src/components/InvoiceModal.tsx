import React from 'react';
import { Transaction, Cari } from '../types';
import { FileText, Printer, Download, EyeOff, ShieldCheck, X } from 'lucide-react';

interface InvoiceModalProps {
  transaction: Transaction;
  caris: Cari[];
  onClose: () => void;
}

export default function InvoiceModal({ transaction, caris, onClose }: InvoiceModalProps) {
  const cari = caris.find(c => c.id === transaction.cariId);
  const cariName = cari ? cari.name : 'Genel Şirket Cari Hesabı';
  const invoiceNum = transaction.invoiceNumber || `FT-${transaction.date.replace(/-/g, '')}-${transaction.id.slice(0, 4).toUpperCase()}`;

  // Fake product items based on transaction details to fill the mock invoice
  const getInvoiceItems = () => {
    return [
      {
        description: transaction.description || `${transaction.category} Bedeli`,
        quantity: 1,
        unitPrice: transaction.amount / 1.20, // Back-calculate net amount before 20% tax
        taxRate: 20
      }
    ];
  };

  const items = getInvoiceItems();
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const kdvAmount = subtotal * 0.20;
  const grandTotal = transaction.amount;

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="invoice-modal-overlay">
      <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-100 animate-scale-up" id="invoice-modal-content">
        
        {/* Modal Top Controls */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-400" />
            <span className="font-semibold text-sm">Fatura Görünümü: {invoiceNum}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => window.print()}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition-all text-xs font-semibold flex items-center gap-1 cursor-pointer"
              title="Yazdır"
            >
              <Printer className="h-4 w-4" />
              <span>Yazdır</span>
            </button>
            <button 
              onClick={onClose}
              className="p-1 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition-all"
              id="close-invoice-modal-btn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-100">
          
          {/* 1. Actual Base64 Attached File (Image or Document) */}
          {transaction.invoiceAttachedUrl ? (
            <div className="space-y-4" id="uploaded-invoice-preview">
              <div className="bg-white p-3 rounded-lg border border-slate-200/80 shadow-xs flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" />
                  Kullanıcı Tarafından Yüklenmiş Orijinal Fatura Belgesi
                </span>
                <span>{transaction.invoiceFileName || 'fatura_dosyası'}</span>
              </div>
              
              <div className="bg-white rounded-xl border border-slate-200 p-2 flex justify-center items-center overflow-hidden min-h-[350px]">
                {transaction.invoiceAttachedUrl.startsWith('data:image/') ? (
                  <img 
                    src={transaction.invoiceAttachedUrl} 
                    alt="Fatura" 
                    className="max-w-full max-h-[500px] object-contain rounded-lg shadow-2xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center py-12 text-slate-500 flex flex-col items-center">
                    <FileText className="h-16 w-16 text-indigo-200 mb-2" />
                    <p className="font-semibold text-sm">Yüklenen Belge PDF Formatında</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Web tarayıcısı PDF okuyucusu üzerinden indirip veya yazdırarak görüntüleyebilirsiniz.
                    </p>
                    <a
                      href={transaction.invoiceAttachedUrl}
                      download={transaction.invoiceFileName || 'fatura_belgesi.pdf'}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-all"
                    >
                      <Download className="h-4 w-4" />
                      Dosyayı İndir
                    </a>
                  </div>
                )}
              </div>
            </div>
          ) : (
            
            // 2. High-Fidelity Mock Generated E-Invoice
            <div className="bg-white border border-slate-300 rounded-xl p-8 shadow-sm text-slate-800 space-y-6 select-text max-w-lg mx-auto" id="mock-invoice-paper">
              {/* Invoice Logo and Header */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-5">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">KENDİ ŞİRKETİMİZ A.Ş.</h2>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Merkez Mh. İstiklal Cd. No:34/5 Şişli, İstanbul<br />
                    Mersis: 0123456789012345 | Tel: 0212 999 8877<br />
                    Mecidiyeköy V.D. - 9876543210
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block bg-slate-100 text-slate-800 text-[9px] font-extrabold px-2.5 py-1 rounded-md tracking-wider">
                    E-ARŞİV FATURA
                  </span>
                  <div className="mt-2 text-xs font-bold text-slate-800">
                    {invoiceNum}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Tarih: {transaction.date.split('-').reverse().join('.')}
                  </p>
                </div>
              </div>

              {/* Bill To / Ship To Details */}
              <div className="grid grid-cols-2 gap-4 text-[10px] border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider">ALICI / MÜŞTERİ</span>
                  <div className="font-extrabold text-slate-900 mt-1">{cariName}</div>
                  <p className="text-slate-500 mt-0.5 whitespace-pre-wrap">
                    {cari?.description || 'İlgili Cari Hesap Bilgileri'}
                  </p>
                  {cari?.phone && <p className="text-slate-500 mt-1">Tel: {cari.phone}</p>}
                </div>

                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider">ÖDEME DETAYI</span>
                  <p className="font-bold text-slate-700 mt-1">Yöntem: {
                    transaction.paymentType === 'cash_hand' ? 'Elden Nakit Ödeme' :
                    transaction.paymentType === 'bank_transfer' ? 'Banka Havalesi / EFT' :
                    transaction.paymentType === 'credit_card' ? 'Kredi Kartı' : 'Diğer'
                  }</p>
                  <p className="text-emerald-700 font-bold mt-1.5 flex items-center justify-end gap-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Kayıtlı Ödeme Alındı
                  </p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="space-y-1.5">
                <table className="w-full text-left text-[10px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold">
                      <th className="pb-1 text-left">HİZMET / MAL AÇIKLAMASI</th>
                      <th className="pb-1 text-center w-12">MİKTAR</th>
                      <th className="pb-1 text-right w-20">BİRİM FİYAT</th>
                      <th className="pb-1 text-right w-12">KDV</th>
                      <th className="pb-1 text-right w-24">TUTAR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {items.map((item, idx) => (
                      <tr key={idx} className="align-top py-2">
                        <td className="py-2 pr-2 font-medium">
                          {item.description}
                          <span className="text-[9px] text-slate-400 block font-normal">
                            Kategori: {transaction.category}
                          </span>
                        </td>
                        <td className="py-2 text-center">{item.quantity} Adet</td>
                        <td className="py-2 text-right">{item.unitPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</td>
                        <td className="py-2 text-right">%{item.taxRate}</td>
                        <td className="py-2 text-right font-bold">{(item.quantity * item.unitPrice).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="border-t border-slate-200 pt-3 flex justify-end text-[10px] text-slate-600">
                <div className="w-48 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Ara Toplam:</span>
                    <span className="font-semibold">{subtotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Hesaplanan KDV (%20):</span>
                    <span className="font-semibold">{kdvAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</span>
                  </div>
                  <div className="h-px bg-slate-200 my-1" />
                  <div className="flex justify-between text-slate-900 font-extrabold">
                    <span>Ödenen Genel Toplam:</span>
                    <span className="text-indigo-600 text-xs">{grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</span>
                  </div>
                </div>
              </div>

              {/* Invoice Footer Seal */}
              <div className="border-t border-dashed border-slate-200 pt-4 flex items-center justify-between text-[9px] text-slate-400">
                <div>
                  Sayın cari hesap ortağımız, bu belge ilgili işleme dair resmi cari defter<br />
                  kayıtlarında bulunan faturanın dijital kopyasını temsil etmektedir.
                </div>
                <div className="text-right flex flex-col items-end opacity-45">
                  <div className="w-12 h-12 border-2 border-indigo-700/60 rounded-full flex items-center justify-center text-center font-bold text-indigo-700/60 rotate-12 uppercase text-[7px] leading-tight">
                    E-ARŞİV<br />FATURA<br />ONAYLI
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            Tamam, Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
