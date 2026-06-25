import React, { useState, useEffect } from 'react';
import { Cari, Transaction, CariType, PaymentType, Waybill, RecurringInvoice, EMutabakat, ActivityLog } from '../types';
import { 
  ArrowLeft, 
  Phone, 
  Mail, 
  FileText, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  Trash2, 
  Download, 
  Paperclip,
  User, 
  Building2, 
  HandCoins,
  HelpCircle,
  FileSpreadsheet,
  FileCheck,
  RefreshCw,
  X,
  Check,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Send,
  Sliders,
  ShieldCheck,
  Info
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '../firebase';
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

interface CariDetailProps {
  cari: Cari;
  transactions: Transaction[];
  onBack: () => void;
  onOpenTransactionWithCari: (cariId: string) => void;
  onDeleteTransaction: (id: string) => void;
  onViewInvoice: (transaction: Transaction) => void;
  onAddTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt'>) => void;
  tenantId?: string;
}

// Map Turkish letters to ASCII counterparts for safe jsPDF rendering
const sanitizeText = (str: string): string => {
  if (!str) return '';
  const charMap: { [key: string]: string } = {
    'ç': 'c', 'Ç': 'C',
    'ğ': 'g', 'Ğ': 'G',
    'ı': 'i', 'İ': 'I',
    'ö': 'o', 'Ö': 'O',
    'ş': 's', 'Ş': 'S',
    'ü': 'u', 'Ü': 'U'
  };
  return str.replace(/[çÇğĞıİöÖşŞüÜ]/g, (match) => charMap[match] || match);
};

export default function CariDetail({
  cari,
  transactions,
  onBack,
  onOpenTransactionWithCari,
  onDeleteTransaction,
  onViewInvoice,
  onAddTransaction,
  tenantId
}: CariDetailProps) {
  
  // --- SUB-TABS ---
  const [activeSubTab, setActiveSubTab] = useState<'transactions' | 'waybills' | 'mutabakat' | 'recurring'>('transactions');

  // --- LOCAL SUB-STATES PERSISTED TO LOCALSTORAGE ---
  const [waybills, setWaybills] = useState<Waybill[]>([]);
  const [recurringInvoices, setRecurringInvoices] = useState<RecurringInvoice[]>([]);
  const [mutabakats, setMutabakats] = useState<EMutabakat[]>([]);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null);

  // Form states inside sub-panels
  const [newWaybillNo, setNewWaybillNo] = useState('');
  const [newWaybillDesc, setNewWaybillDesc] = useState('');
  const [newWaybillAmount, setNewWaybillAmount] = useState('');
  const [newWaybillDate, setNewWaybillDate] = useState(new Date().toISOString().substring(0, 10));

  const [newRecName, setNewRecName] = useState('');
  const [newRecCategory, setNewRecCategory] = useState('Yazılım Gideri');
  const [newRecAmount, setNewRecAmount] = useState('');
  const [newRecInterval, setNewRecInterval] = useState<'monthly' | 'yearly'>('monthly');
  const [newRecType, setNewRecType] = useState<'income' | 'expense'>('expense');
  const [newRecPayType, setNewRecPayType] = useState<PaymentType>('bank_transfer');

  const [newMutPeriod, setNewMutPeriod] = useState('2026/Haziran');

  // Load sub-features on mount and set up real-time listener if tenantId exists
  useEffect(() => {
    if (!tenantId) {
      // Offline fallback
      const savedWaybills = localStorage.getItem('cari_system_waybills');
      const savedRecurring = localStorage.getItem('cari_system_recurring');
      const savedMutabakats = localStorage.getItem('cari_system_mutabakats');

      if (savedWaybills) setWaybills(JSON.parse(savedWaybills));
      if (savedRecurring) setRecurringInvoices(JSON.parse(savedRecurring));
      if (savedMutabakats) setMutabakats(JSON.parse(savedMutabakats));
      return;
    }

    // Waybills sync
    const unsubWaybills = onSnapshot(collection(db, 'tenants', tenantId, 'waybills'), (snapshot) => {
      const items: Waybill[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Waybill);
      });
      setWaybills(items);
      localStorage.setItem('cari_system_waybills', JSON.stringify(items));
    });

    // Recurring Invoices sync
    const unsubRecurring = onSnapshot(collection(db, 'tenants', tenantId, 'recurringInvoices'), (snapshot) => {
      const items: RecurringInvoice[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as RecurringInvoice);
      });
      setRecurringInvoices(items);
      localStorage.setItem('cari_system_recurring', JSON.stringify(items));
    });

    // Mutabakats sync
    const unsubMutabakats = onSnapshot(collection(db, 'tenants', tenantId, 'mutabakats'), (snapshot) => {
      const items: EMutabakat[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as EMutabakat);
      });
      setMutabakats(items);
      localStorage.setItem('cari_system_mutabakats', JSON.stringify(items));
    });

    return () => {
      unsubWaybills();
      unsubRecurring();
      unsubMutabakats();
    };
  }, [tenantId]);

  const saveWaybills = (updated: Waybill[]) => {
    setWaybills(updated);
    localStorage.setItem('cari_system_waybills', JSON.stringify(updated));
  };

  const saveRecurring = (updated: RecurringInvoice[]) => {
    setRecurringInvoices(updated);
    localStorage.setItem('cari_system_recurring', JSON.stringify(updated));
  };

  const saveMutabakats = (updated: EMutabakat[]) => {
    setMutabakats(updated);
    localStorage.setItem('cari_system_mutabakats', JSON.stringify(updated));
  };

  const logAudit = async (action: string, details: string) => {
    const savedLogs = localStorage.getItem('cari_system_logs');
    const currentLogs: ActivityLog[] = savedLogs ? JSON.parse(savedLogs) : [];
    
    const newLog: ActivityLog = {
      id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      timestamp: new Date().toISOString(),
      user: 'Yönetici (Siz)',
      action,
      details,
      ipAddress: '192.168.1.54'
    };

    localStorage.setItem('cari_system_logs', JSON.stringify([newLog, ...currentLogs]));
    
    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'activityLogs', newLog.id), newLog);
      } catch (err) {
        console.error('Error logging audit to Firestore:', err);
      }
    }
  };

  // Filter transactions for this specific Cari
  const cariTrans = transactions
    .filter(t => t.cariId === cari.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalGelir = cariTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalGider = cariTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalGelir - totalGider;

  // Currency Helper
  const cariCurrency = cari.currency || 'TRY';
  const currencySymbol = cariCurrency === 'USD' ? '$' : cariCurrency === 'EUR' ? '€' : '₺';

  // Check if risk limit exceeded
  const hasRiskLimit = cari.riskLimit !== undefined && cari.riskLimit > 0;
  const isOverLimit = hasRiskLimit && Math.abs(netBalance) > (cari.riskLimit || 0);

  // Filter local sub-features for this Cari
  const filteredWaybills = waybills.filter(w => w.cariId === cari.id);
  const filteredRecurring = recurringInvoices.filter(r => r.cariId === cari.id);
  const filteredMutabakats = mutabakats.filter(m => m.cariId === cari.id);

  // Pending check & note receivables and payables for this specific Cari
  const bekleyenAlacaklar = cariTrans
    .filter(t => t && (t.paymentType === 'check_receivable' || t.paymentType === 'note_receivable') && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + t.amount, 0);

  const bekleyenBorclar = cariTrans
    .filter(t => t && (t.paymentType === 'check_payable' || t.paymentType === 'note_payable') && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + t.amount, 0);

  const getCariTypeLabel = (type: CariType) => {
    switch(type) {
      case 'customer': return 'Müşteri';
      case 'supplier': return 'Tedarikçi';
      case 'personal_debt': return 'Bireysel Borç / Elden';
      default: return 'Diğer / Genel';
    }
  };

  const getCariIcon = (type: CariType) => {
    switch(type) {
      case 'customer':
        return <User className="h-6 w-6 text-indigo-600" />;
      case 'supplier':
        return <Building2 className="h-6 w-6 text-amber-600" />;
      case 'personal_debt':
        return <HandCoins className="h-6 w-6 text-emerald-600" />;
      default:
        return <HelpCircle className="h-6 w-6 text-slate-500" />;
    }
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

  const getPaymentBadgeClass = (pType: PaymentType) => {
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

  // Generate individual statement PDF
  const handleExportCariPDF = () => {
    const doc = new jsPDF();

    // Document Title Banner
    doc.setFillColor(79, 70, 229); // indigo header
    doc.rect(0, 0, 210, 42, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(sanitizeText('CARI HESAP EKSTRE RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(sanitizeText(`Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')}  |  Olusturan: Cari Bulut Portal`), 14, 26);
    doc.text(sanitizeText(`Cari Adı: ${cari.name}`), 14, 33);

    // Cari Card Information Box in PDF
    doc.setFillColor(248, 250, 252);
    doc.rect(14, 50, 182, 42, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 50, 182, 42);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeText('CARI KART DETAY BILGILERI'), 18, 56);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeText(`Cari Turu: ${getCariTypeLabel(cari.type)}  |  Hesap Kodu: ${cari.code || '-'}`), 18, 63);
    doc.text(sanitizeText(`Vergi Bilgisi: ${cari.taxOffice || '-'} V.D. / VKN: ${cari.taxNumber || '-'}`), 18, 69);
    doc.text(sanitizeText(`Risk Limiti: ${cari.riskLimit ? cari.riskLimit.toLocaleString('tr-TR') : 'Limitsiz'} ${cariCurrency}`), 18, 75);
    doc.text(sanitizeText(`Adres: ${cari.address || '-'}`), 18, 81);

    // Balance status inside info card
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeText('HESAP BAKİYE DURUMU'), 115, 56);
    doc.setFont('helvetica', 'normal');
    doc.text(sanitizeText(`Toplam Tahsilat (Gelir):`), 115, 63);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129);
    doc.text(`+${totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${cariCurrency}`, 165, 63);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeText(`Toplam Odeme (Gider):`), 115, 69);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68);
    doc.text(`-${totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${cariCurrency}`, 165, 69);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeText(`Net Alacak / Borc:`), 115, 75);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(netBalance >= 0 ? 16 : 239, netBalance >= 0 ? 185 : 68, netBalance >= 0 ? 129 : 68);
    doc.text(`${netBalance >= 0 ? '+' : ''}${netBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ${cariCurrency}`, 165, 75);

    // Columns
    const columns = [
      sanitizeText('Tarih'),
      sanitizeText('Kategori'),
      sanitizeText('Aciklama'),
      sanitizeText('Odeme Yontemi'),
      sanitizeText('Fatura No'),
      sanitizeText('Tutar')
    ];

    const sortedCariTx = [...cariTrans].sort((a, b) => a.date.localeCompare(b.date));

    const rows = sortedCariTx.map(tx => [
      tx.date.split('-').reverse().join('.'),
      sanitizeText(tx.category),
      sanitizeText(tx.description),
      sanitizeText(getPaymentTypeLabel(tx.paymentType)),
      sanitizeText(tx.invoiceNumber || '-'),
      `${tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} ${cariCurrency}`
    ]);

    // Draw transactions table
    autoTable(doc, {
      startY: 98,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [79, 70, 229], // Indigo-600
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 25 },
        2: { cellWidth: 55 },
        3: { cellWidth: 32 },
        4: { cellWidth: 22 },
        5: { cellWidth: 28, halign: 'right' }
      },
      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeText('Alici / Borclu'), 14, lastY + 20);
      doc.text(sanitizeText('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeText('Sirket Yetkilisi'), 130, lastY + 20);
      doc.text(sanitizeText('Imza'), 130, lastY + 25);
    }

    doc.save(`Cari_Ekstre_${sanitizeText(cari.name).replace(/\s+/g, '_')}.pdf`);
    logAudit('Cari Ekstre PDF Çıktısı', `${cari.name} carisi için hesap ekstresi indirildi.`);
  };

  // --- WAYBILL MANAGEMENT ---
  const handleAddWaybill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWaybillNo.trim() || !newWaybillAmount) return;

    const newW: Waybill = {
      id: 'w_' + Date.now(),
      cariId: cari.id,
      documentNo: newWaybillNo.trim(),
      date: newWaybillDate,
      description: newWaybillDesc.trim() || 'Sevk İrsaliyesi Detayı',
      amount: parseFloat(newWaybillAmount),
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const updated = [newW, ...waybills];
    saveWaybills(updated);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'waybills', newW.id), newW);
      } catch (err) {
        console.error('Error saving waybill to Firestore:', err);
      }
    }

    // reset fields
    setNewWaybillNo('');
    setNewWaybillDesc('');
    setNewWaybillAmount('');
    
    setSuccessBanner('Sevk irsaliyesi başarıyla kaydedildi. Sevkiyat gerçekleştiğinde faturaya dönüştürebilirsiniz.');
    logAudit('İrsaliye Oluşturma', `${cari.name} carisi için ${newW.documentNo} no'lu sevk irsaliyesi düzenlendi.`);
  };

  // One-click Waybill to Invoice Conversion
  const handleConvertToInvoice = async (wId: string) => {
    const waybillToConvert = waybills.find(w => w.id === wId);
    if (!waybillToConvert) return;

    // Generate real invoice number
    const invoiceNum = 'E-FT-2026' + String(Math.floor(Math.random() * 90000) + 10000);

    // Commit a real transaction/ledger receipt
    onAddTransaction({
      cariId: cari.id,
      type: cari.type === 'customer' ? 'income' : 'expense', // if customer we earn, supplier we pay
      category: 'İrsaliyeli Mal Satışı / Sevkiyat',
      paymentType: 'bank_transfer',
      amount: waybillToConvert.amount,
      date: new Date().toISOString().substring(0, 10),
      description: `${waybillToConvert.documentNo} nolu İrsaliyeden Dönüştürülen Fatura - Detay: ${waybillToConvert.description}`,
      invoiceNumber: invoiceNum,
    });

    // Mark waybill as invoiced
    const updated = waybills.map(w => {
      if (w.id === wId) {
        return { ...w, status: 'invoiced' as const, invoiceNumber: invoiceNum };
      }
      return w;
    });
    saveWaybills(updated);

    if (tenantId) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'waybills', wId), {
          status: 'invoiced',
          invoiceNumber: invoiceNum
        });
      } catch (err) {
        console.error('Error updating waybill in Firestore:', err);
      }
    }

    setSuccessBanner(`Sevk irsaliyesi başarıyla faturaya dönüştürüldü! Resmi fatura kesildi: ${invoiceNum}`);
    logAudit('İrsaliyeden Fatura Çevrimi', `${cari.name} cari hesabı için ${waybillToConvert.documentNo} no'lu irsaliye tek tıkla resmi e-faturaya çevrildi.`);
  };

  // Delete pending waybill
  const handleDeleteWaybill = async (wId: string) => {
    if (confirm('İrsaliyeyi silmek istediğinize emin misiniz?')) {
      const updated = waybills.filter(w => w.id !== wId);
      saveWaybills(updated);

      if (tenantId) {
        try {
          await deleteDoc(doc(db, 'tenants', tenantId, 'waybills', wId));
        } catch (err) {
          console.error('Error deleting waybill from Firestore:', err);
        }
      }

      logAudit('İrsaliye Silme', `${cari.name} carisine ait bir irsaliye kaydı iptal edildi.`);
    }
  };

  // --- RECURRING BILLING MANAGEMENT ---
  const handleAddRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecName.trim() || !newRecAmount) return;

    const newR: RecurringInvoice = {
      id: 'r_' + Date.now(),
      cariId: cari.id,
      name: newRecName.trim(),
      category: newRecCategory,
      amount: parseFloat(newRecAmount),
      paymentType: newRecPayType,
      type: newRecType,
      interval: newRecInterval,
      nextRunDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10), // +30 days
      isActive: true
    };

    const updated = [newR, ...recurringInvoices];
    saveRecurring(updated);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'recurringInvoices', newR.id), newR);
      } catch (err) {
        console.error('Error saving recurring template to Firestore:', err);
      }
    }

    setNewRecName('');
    setNewRecAmount('');
    setSuccessBanner('Otomatik periyodik fatura şablonu başarıyla kuruldu.');
    logAudit('Tekrarlayan Fatura Şablonu Kurulumu', `${cari.name} için yeni bir ${newR.interval === 'monthly' ? 'aylık' : 'yıllık'} otomatik tahsilat şeması oluşturuldu.`);
  };

  // Execute a scheduled recurring invoice manually
  const handleTriggerRecurring = async (rId: string) => {
    const template = recurringInvoices.find(r => r.id === rId);
    if (!template) return;

    const invoiceNum = 'REC-2026' + String(Math.floor(Math.random() * 90000) + 10000);

    // Commit a real transaction
    onAddTransaction({
      cariId: cari.id,
      type: template.type,
      category: template.category,
      paymentType: template.paymentType,
      amount: template.amount,
      date: new Date().toISOString().substring(0, 10),
      description: `[OTOMATİK PERİYODİK FATURA] - ${template.name}`,
      invoiceNumber: invoiceNum
    });

    // Update last run and next run dates
    const nextDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10);
    const updated = recurringInvoices.map(r => {
      if (r.id === rId) {
        return { ...r, lastRunDate: new Date().toISOString().substring(0, 10), nextRunDate: nextDate };
      }
      return r;
    });
    saveRecurring(updated);

    if (tenantId) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'recurringInvoices', rId), {
          lastRunDate: new Date().toISOString().substring(0, 10),
          nextRunDate: nextDate
        });
      } catch (err) {
        console.error('Error triggering recurring invoice in Firestore:', err);
      }
    }

    setSuccessBanner('Periyodik fatura başarıyla tetiklendi ve cari hesaba resmi olarak işlendi.');
    logAudit('Tekrarlayan Fatura Tetikleme', `${cari.name} için "${template.name}" başlıklı periyodik fatura başarıyla çalıştırıldı.`);
  };

  const handleDeleteRecurring = async (rId: string) => {
    if (confirm('Bu tekrarlayan fatura şablonunu iptal etmek istediğinize emin misiniz?')) {
      const updated = recurringInvoices.filter(r => r.id !== rId);
      saveRecurring(updated);

      if (tenantId) {
        try {
          await deleteDoc(doc(db, 'tenants', tenantId, 'recurringInvoices', rId));
        } catch (err) {
          console.error('Error deleting recurring template from Firestore:', err);
        }
      }

      logAudit('Tekrarlayan Fatura İptali', `${cari.name} carisine ait periyodik şablon kaldırıldı.`);
    }
  };

  // --- E-MUTABAKAT RECONCILIATION HUB ---
  const handleSendMutabakat = async (e: React.FormEvent) => {
    e.preventDefault();

    const newM: EMutabakat = {
      id: 'm_' + Date.now(),
      cariId: cari.id,
      date: new Date().toISOString().substring(0, 10),
      period: newMutPeriod,
      ourBalance: netBalance,
      status: 'pending',
      sentAt: new Date().toISOString()
    };

    const updated = [newM, ...mutabakats];
    saveMutabakats(updated);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'mutabakats', newM.id), newM);
      } catch (err) {
        console.error('Error saving mutabakat to Firestore:', err);
      }
    }

    setSuccessBanner(`e-Mutabakat mektubu başarıyla gönderildi! Cari adresi: ${cari.email || 'tanimsiz@eposta.com'}`);
    logAudit('e-Mutabakat Gönderimi', `${cari.name} carisine ${newMutPeriod} dönemi için ${netBalance.toLocaleString('tr-TR')} ${cariCurrency} bakiye mutabakatı yollandı.`);
  };

  // Simulate Approve/Reject
  const handleSimulateResponse = async (mId: string, status: 'approved' | 'rejected', note?: string) => {
    const updated = mutabakats.map(m => {
      if (m.id === mId) {
        return {
          ...m,
          status,
          responseNote: note,
          respondedAt: new Date().toISOString()
        };
      }
      return m;
    });
    saveMutabakats(updated);

    if (tenantId) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'mutabakats', mId), {
          status,
          responseNote: note || '',
          respondedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error('Error updating mutabakat response in Firestore:', err);
      }
    }

    setSuccessBanner(`e-Mutabakat simülasyon yanıtı alındı! Sonuç: ${status === 'approved' ? 'MUTABIK KALINDI' : 'MUTABIK KALINMADI'}`);
    logAudit('e-Mutabakat Yanıtı Alındı', `${cari.name} cari hesabı mutabakatı ${status === 'approved' ? 'ONAYLADI' : 'REDDETTİ'}. Not: ${note || '-'}`);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="cari-detail-panel">
      {/* Back navigation & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-xs" id="detail-header-panel">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-lg border border-slate-200 transition-all cursor-pointer"
          id="back-to-list-btn"
        >
          <ArrowLeft className="h-4 w-4" />
          Cari Listesine Dön
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="download-statement-pdf-btn"
            onClick={handleExportCariPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-all cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Cari Ekstre PDF İndir
          </button>
          
          <button
            id="add-tx-for-cari-btn"
            onClick={() => onOpenTransactionWithCari(cari.id)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Hızlı Ödeme / Giriş Ekle
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs animate-fade-in" id="success-banner">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner(null)} className="text-emerald-500 hover:text-emerald-700 p-1 font-bold text-sm">
            &times;
          </button>
        </div>
      )}

      {/* Over risk limit warning banner */}
      {isOverLimit && (
        <div className="flex items-center gap-2.5 p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs" id="risk-warning-banner">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 animate-bounce" />
          <div>
            <strong className="font-extrabold block">⚠️ Limit Aşımı ve Risk Uyarısı!</strong>
            <span>Bu cari hesap için tanımlanan {cari.riskLimit?.toLocaleString('tr-TR')} {currencySymbol} borç limiti aşılmıştır. Lütfen tahsilat yapana kadar açık hesap sevkiyat yapmayınız.</span>
          </div>
        </div>
      )}

      {/* Profile Overview Card */}
      <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6" id="detail-profile-summary">
        <div className="md:col-span-2 space-y-4 border-r border-slate-100/50 pr-4">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 bg-slate-50 rounded-lg shrink-0">
              {getCariIcon(cari.type)}
            </span>
            <div>
              <span className="text-[10px] font-bold text-slate-400 tracking-wider block uppercase">CARİ HESAP</span>
              <h1 className="text-lg font-extrabold text-slate-900">{cari.name}</h1>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600" id="detail-profile-fields">
            {cari.code && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-400 shrink-0">Muhasebe Hesap Kodu:</span>
                <span className="font-mono bg-slate-50 px-1.5 py-0.5 border border-slate-200/50 rounded text-[10px] font-bold text-slate-500">{cari.code}</span>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-400 shrink-0">Para Birimi:</span>
              <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase">{cariCurrency} ({currencySymbol})</span>
            </div>

            {cari.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{cari.phone}</span>
              </div>
            )}

            {cari.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate">{cari.email}</span>
              </div>
            )}

            {cari.taxOffice && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-400">Vergi Dairesi:</span>
                <span className="text-slate-800 font-semibold">{cari.taxOffice}</span>
              </div>
            )}

            {cari.taxNumber && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-400">VKN / TCKN:</span>
                <span className="font-mono text-slate-800 font-bold bg-slate-50 px-1 py-0.5 rounded">{cari.taxNumber}</span>
              </div>
            )}

            {hasRiskLimit && (
              <div className="flex items-center gap-2 col-span-1 sm:col-span-2">
                <span className="font-semibold text-slate-400">Açık Hesap Risk Sınırı:</span>
                <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${isOverLimit ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-slate-100 text-slate-700'}`}>
                  {cari.riskLimit?.toLocaleString('tr-TR')} {currencySymbol} {isOverLimit && '(LİMİT AŞILDI!)'}
                </span>
              </div>
            )}

            {cari.address && (
              <div className="flex items-start gap-2 sm:col-span-2 border-t border-slate-50 pt-2.5 mt-1">
                <span className="font-semibold text-slate-400 shrink-0">Resmi Fatura Adresi:</span>
                <span className="leading-relaxed text-slate-700">{cari.address}</span>
              </div>
            )}

            {cari.description && (
              <div className="flex items-start gap-2 sm:col-span-2 border-t border-slate-50 pt-2">
                <FileText className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed text-slate-500 italic">{cari.description}</span>
              </div>
            )}
          </div>
        </div>

        {/* Ledger Balances Breakdown */}
        <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-5 flex flex-col justify-between" id="detail-balances-box">
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-500">
              <span>Toplam Tahsil Edilen</span>
              <span className="font-bold text-emerald-600">+{totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Toplam Ödenen</span>
              <span className="font-bold text-rose-600">-{totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}</span>
            </div>
            {bekleyenAlacaklar > 0 && (
              <div className="flex justify-between items-center text-slate-500 border-t border-slate-100 pt-1.5 mt-1.5">
                <span>Bekleyen Çek/Senet Alacağı</span>
                <span className="font-bold text-amber-600">+{bekleyenAlacaklar.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}</span>
              </div>
            )}
            {bekleyenBorclar > 0 && (
              <div className="flex justify-between items-center text-slate-500 border-t border-slate-100 pt-1.5 mt-1.5">
                <span>Bekleyen Çek/Senet Borcu</span>
                <span className="font-bold text-orange-600">-{bekleyenBorclar.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200/60 pt-4 mt-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Güncel Ekstre Bakiyesi</span>
                <span className={`text-sm font-extrabold mt-0.5 block ${
                  netBalance > 0 ? 'text-emerald-600' : netBalance < 0 ? 'text-rose-600' : 'text-slate-600'
                }`}>
                  {netBalance > 0 ? '+' : ''}{netBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                </span>
              </div>
              <div className={`p-2 rounded-full ${
                netBalance > 0 ? 'bg-emerald-50 text-emerald-600' :
                netBalance < 0 ? 'bg-rose-50 text-rose-600' :
                'bg-slate-100 text-slate-500'
              }`}>
                {netBalance > 0 ? <TrendingUp className="h-4.5 w-4.5" /> : <TrendingDown className="h-4.5 w-4.5" />}
              </div>
            </div>

            {(bekleyenAlacaklar > 0 || bekleyenBorclar > 0) && (
              <div className="border-t border-slate-200/40 pt-3 flex items-center justify-between bg-white/50 p-2.5 rounded-lg border border-slate-100">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Öngörülen Net Bakiye</span>
                  <span className={`text-base font-extrabold mt-0.5 block ${
                    (netBalance + bekleyenAlacaklar - bekleyenBorclar) >= 0 ? 'text-indigo-600' : 'text-amber-700'
                  }`}>
                    {(netBalance + bekleyenAlacaklar - bekleyenBorclar) > 0 ? '+' : ''}{(netBalance + bekleyenAlacaklar - bekleyenBorclar).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- ADVANCED TABS BAR --- */}
      <div className="flex border-b border-slate-200" id="advanced-tabs-bar">
        <button
          onClick={() => setActiveSubTab('transactions')}
          className={`py-3 px-5 text-xs font-semibold cursor-pointer border-b-2 transition-all flex items-center gap-1.5 ${
            activeSubTab === 'transactions' 
              ? 'border-indigo-600 text-indigo-700 font-bold' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText className="h-4 w-4" />
          Hesap Hareketleri ({cariTrans.length})
        </button>
        <button
          onClick={() => setActiveSubTab('waybills')}
          className={`py-3 px-5 text-xs font-semibold cursor-pointer border-b-2 transition-all flex items-center gap-1.5 ${
            activeSubTab === 'waybills' 
              ? 'border-indigo-600 text-indigo-700 font-bold' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Sevk İrsaliyeleri ({filteredWaybills.length})
        </button>
        <button
          onClick={() => setActiveSubTab('mutabakat')}
          className={`py-3 px-5 text-xs font-semibold cursor-pointer border-b-2 transition-all flex items-center gap-1.5 ${
            activeSubTab === 'mutabakat' 
              ? 'border-indigo-600 text-indigo-700 font-bold' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileCheck className="h-4 w-4" />
          e-Mutabakat ({filteredMutabakats.length})
        </button>
        <button
          onClick={() => setActiveSubTab('recurring')}
          className={`py-3 px-5 text-xs font-semibold cursor-pointer border-b-2 transition-all flex items-center gap-1.5 ${
            activeSubTab === 'recurring' 
              ? 'border-indigo-600 text-indigo-700 font-bold' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Sliders className="h-4 w-4" />
          Tekrarlayan Faturalar ({filteredRecurring.length})
        </button>
      </div>

      {/* --- SUB-TAB CONTENTS --- */}

      {/* 1. TRANSACTION LEDGER TAB */}
      {activeSubTab === 'transactions' && (
        <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-xs" id="detail-history-card">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/20">
            <h3 className="text-sm font-bold text-slate-800">Cari Hesap Hareket Geçmişi</h3>
            <span className="text-xs text-slate-400 font-mono">Bakiye hesaplamaları bu tabloya dayanır.</span>
          </div>

          {cariTrans.length === 0 ? (
            <div className="text-center py-12" id="detail-empty-state">
              <div className="inline-flex p-3 bg-indigo-50 text-indigo-600 rounded-full mb-3">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-medium text-slate-900">Hesap Hareketi Bulunmuyor</h3>
              <p className="text-xs text-slate-500 mt-1">
                Bu cari hesaba ait henüz herhangi bir gelir veya gider kaydı girilmemiş.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" id="detail-history-table">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Tür</th>
                    <th className="py-3 px-4">Tarih</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Açıklama</th>
                    <th className="py-3 px-4">Ödeme Yöntemi</th>
                    <th className="py-3 px-4 text-center">Fatura No</th>
                    <th className="py-3 px-4 text-right">Tutar</th>
                    <th className="py-3 px-4 text-center">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {cariTrans.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors" id={`detail-tx-row-${tx.id}`}>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          tx.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {tx.type === 'income' ? 'Alacak/Tahsilat' : 'Borç/Ödeme'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {tx.date.split('-').reverse().join('.')}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {tx.category}
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-[200px]" title={tx.description}>
                        <div className="truncate text-slate-700 font-medium">{tx.description}</div>
                        {['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(tx.paymentType) && (
                          <div className="mt-1 flex flex-wrap gap-1 items-center" id={`detail-tx-metadata-${tx.id}`}>
                            {tx.documentNo && (
                              <span className="bg-slate-100 text-slate-600 px-1 py-0.5 rounded text-[9px] font-mono">
                                No: {tx.documentNo}
                              </span>
                            )}
                            {tx.dueDate && (
                              <span className="bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded text-[9px] font-mono font-bold">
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
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] border font-semibold ${getPaymentBadgeClass(tx.paymentType)}`}>
                          {getPaymentTypeLabel(tx.paymentType)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {tx.invoiceNumber || tx.invoiceFileName || tx.invoiceAttachedUrl ? (
                          <button
                            id={`detail-view-invoice-${tx.id}`}
                            onClick={() => onViewInvoice(tx)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md transition-all font-semibold text-[10px]"
                            title="Faturayı Gör"
                          >
                            <Paperclip className="h-3 w-3 shrink-0" />
                            <span>{tx.invoiceNumber || 'Ek'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className={`py-3 px-4 text-right font-bold text-sm whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-800'
                      }`}>
                        {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          id={`detail-delete-tx-${tx.id}`}
                          onClick={() => setDeleteTxId(tx.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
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
      )}

      {/* 2. WAYBILLS (SEVK İRSALİYELERİ) TAB */}
      {activeSubTab === 'waybills' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="waybills-grid-view">
          {/* Waybill creation form */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase">Yeni Sevk İrsaliyesi Düzenle</h3>
            </div>
            
            <form onSubmit={handleAddWaybill} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">İrsaliye Seri Numarası *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: IRS202600045"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-500 uppercase"
                  value={newWaybillNo}
                  onChange={(e) => setNewWaybillNo(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">Sevkiyat / Düzenleme Tarihi</label>
                <input
                  type="date"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newWaybillDate}
                  onChange={(e) => setNewWaybillDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">İrsaliye Tutarı ({currencySymbol}) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  placeholder="Örn: 8500"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newWaybillAmount}
                  onChange={(e) => setNewWaybillAmount(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">Sevkiyat İçeriği ve Açıklama</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Örn: 100 Adet Çizim Masası ve Ofis Sandalyeleri..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newWaybillDesc}
                  onChange={(e) => setNewWaybillDesc(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1"
              >
                <Plus className="h-4 w-4" />
                Sevk İrsaliyesi Kaydet
              </button>
            </form>
          </div>

          {/* Waybills List */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 uppercase">
              Sevk İrsaliyeleri Kayıtları
            </h3>

            {filteredWaybills.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Bu cari hesaba kesilmiş sevk irsaliyesi kaydı bulunamadı. Sol panelden yeni sevk irsaliyesi oluşturabilirsiniz.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredWaybills.map(w => (
                  <div key={w.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-slate-800">{w.documentNo}</span>
                        <span className="text-[10px] text-slate-400 font-mono">Tarih: {w.date.split('-').reverse().join('.')}</span>
                        {w.status === 'invoiced' ? (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5">
                            <Check className="h-2.5 w-2.5" />
                            Faturalandırıldı
                          </span>
                        ) : (
                          <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5">
                            <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                            Fatura Bekliyor
                          </span>
                        )}
                      </div>
                      
                      <p className="text-xs font-medium text-slate-700">{w.description}</p>
                      
                      {w.invoiceNumber && (
                        <p className="text-[10px] text-indigo-600 font-bold">
                          Oluşan Fatura No: {w.invoiceNumber}
                        </p>
                      )}
                    </div>

                    <div className="text-right flex flex-col items-end gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-slate-800">
                        {w.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                      </span>
                      
                      {w.status === 'pending' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleConvertToInvoice(w.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[10px] font-bold transition-all cursor-pointer shadow-2xs"
                            title="İrsaliyeyi Faturaya Çevir"
                          >
                            Tek Tıkla Faturalandır
                          </button>
                          <button
                            onClick={() => handleDeleteWaybill(w.id)}
                            className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[9px] text-slate-400 italic">Arşiv Kaydı</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. E-MUTABAKAT TAB */}
      {activeSubTab === 'mutabakat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="mutabakat-grid-view">
          {/* Send proposal box */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Send className="h-5 w-5 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase">e-Mutabakat Gönderimi</h3>
            </div>
            
            <form onSubmit={handleSendMutabakat} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">Mutabakat Dönemi</label>
                <select
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newMutPeriod}
                  onChange={(e) => setNewMutPeriod(e.target.value)}
                >
                  <option value="2026/Haziran">2026 - Haziran Dönemi</option>
                  <option value="2026/Mayıs">2026 - Mayıs Dönemi</option>
                  <option value="2026/Nisan">2026 - Nisan Dönemi</option>
                  <option value="2026/Yıllık">2026 - Yıllık Genel</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5 text-xs text-slate-600">
                <span className="font-bold text-slate-700 block">Mutabakata Esas Veriler:</span>
                <div>Bizdeki Bakiye: <strong className={netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'}>{netBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}</strong></div>
                <div>Durum: <span className="font-bold">{netBalance >= 0 ? 'Alacaklıyız' : 'Borçluyuz'}</span></div>
                <div>Alıcı E-posta: <span className="font-bold font-mono">{cari.email || 'Kaydı Yok (Sistem simüle eder)'}</span></div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1"
              >
                <Send className="h-3.5 w-3.5" />
                Resmi e-Mutabakat Gönder
              </button>
            </form>
          </div>

          {/* Sent proposals list */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 uppercase">
              e-Mutabakat ve Onay Geçmişi
            </h3>

            {filteredMutabakats.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Gönderilmiş herhangi bir dijital mutabakat mektubu bulunamadı. Sol kısımdan yeni bir dönem için talep çıkarabilirsiniz.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMutabakats.map(m => (
                  <div key={m.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-xs text-slate-800">Dönem: {m.period}</span>
                        <span className="text-[10px] text-slate-400">Yollanma: {m.date.split('-').reverse().join('.')}</span>
                        {m.status === 'pending' ? (
                          <span className="bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Yanıt Bekleniyor
                          </span>
                        ) : m.status === 'approved' ? (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Mutabık Kalındı (Onaylı)
                          </span>
                        ) : (
                          <span className="bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Reddedildi (Uyuşmazlık)
                          </span>
                        )}
                      </div>

                      <span className="text-xs font-bold text-slate-600">
                        Gönderilen Bakiye: {m.ourBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                      </span>
                    </div>

                    {m.responseNote && (
                      <div className="p-2 bg-white border border-slate-100 rounded-lg text-[11px] text-slate-600 italic">
                        <strong>Alıcı Cevap Notu:</strong> "{m.responseNote}"
                      </div>
                    )}

                    {m.status === 'pending' && (
                      <div className="pt-2 border-t border-slate-200/50 flex flex-wrap items-center justify-between gap-3 bg-white -mx-4 -mb-4 p-3 rounded-b-xl">
                        <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
                          <Info className="h-3.5 w-3.5 text-slate-400" />
                          Müşteri Portal Simülasyonu:
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleSimulateResponse(m.id, 'approved')}
                            className="px-2.5 py-1 bg-emerald-150 hover:bg-emerald-200 text-emerald-800 rounded-md text-[10px] font-bold transition-all cursor-pointer"
                          >
                            Simüle Et: Onayla
                          </button>
                          <button
                            onClick={() => {
                              const note = prompt('Lütfen uyuşmazlık nedenini veya kendi sistem bakiyenizi not olarak yazın:', 'Bizdeki kayda göre borcumuz 82,500 TL\'dir. Kontrol ediniz.');
                              if (note !== null) {
                                handleSimulateResponse(m.id, 'rejected', note || 'Bakiye uyuşmuyor.');
                              }
                            }}
                            className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-md text-[10px] font-bold transition-all cursor-pointer"
                          >
                            Simüle Et: Reddet / Not Gir
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. RECURRING INVOICES TAB */}
      {activeSubTab === 'recurring' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="recurring-grid-view">
          {/* Setup periodic schedule form */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Sliders className="h-5 w-5 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase">Periyodik Şablon Kur</h3>
            </div>
            
            <form onSubmit={handleAddRecurring} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">Şablon İsmi *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Aylık Danışmanlık Ücreti"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newRecName}
                  onChange={(e) => setNewRecName(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block uppercase">Fatura Kategorisi</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Danışmanlık Bedeli, Kira vb."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={newRecCategory}
                  onChange={(e) => setNewRecCategory(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 block uppercase">Şablon Türü</label>
                  <select
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={newRecType}
                    onChange={(e) => setNewRecType(e.target.value as 'income' | 'expense')}
                  >
                    <option value="expense">Gider (Ödeme)</option>
                    <option value="income">Gelir (Tahsilat)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 block uppercase">Fatura Periyodu</label>
                  <select
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={newRecInterval}
                    onChange={(e) => setNewRecInterval(e.target.value as 'monthly' | 'yearly')}
                  >
                    <option value="monthly">Aylık Düzenli</option>
                    <option value="yearly">Yıllık Düzenli</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 block uppercase">Tutar ({currencySymbol}) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Örn: 12000"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={newRecAmount}
                    onChange={(e) => setNewRecAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 block uppercase">Varsayılan Ödeme</label>
                  <select
                    className="w-full px-2 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-indigo-500"
                    value={newRecPayType}
                    onChange={(e) => setNewRecPayType(e.target.value as PaymentType)}
                  >
                    <option value="bank_transfer">Banka Havalesi</option>
                    <option value="credit_card">Kredi Kartı</option>
                    <option value="cash_hand">Elden Nakit</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all shadow-xs flex items-center justify-center gap-1"
              >
                <Plus className="h-4 w-4" />
                Dönemsel Şablonu Kur
              </button>
            </form>
          </div>

          {/* Active templates list */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-800 border-b border-slate-100 pb-3 uppercase">
              Aktif Tekrarlayan Faturalandırma Takvimi
            </h3>

            {filteredRecurring.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Bu cari hesaba kurulmuş otomatik faturalandırma kuralı bulunmuyor. Sol panelden hızlıca kira veya sabit hizmet aidat kuralı oluşturabilirsiniz.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRecurring.map(r => (
                  <div key={r.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-xs text-slate-800">{r.name}</span>
                        <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase">
                          {r.interval === 'monthly' ? 'Aylık' : 'Yıllık'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                          r.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {r.type === 'income' ? 'Gelir/Tahsilat' : 'Gider/Ödeme'}
                        </span>
                      </div>
                      
                      <p className="text-[10px] text-slate-400">
                        Kategori: {r.category}  |  Ödeme Yöntemi: {getPaymentTypeLabel(r.paymentType)}
                      </p>
                      <p className="text-[9px] text-indigo-600 font-semibold flex items-center gap-0.5">
                        <Calendar className="h-3 w-3" />
                        Planlanan Sıradaki Çalışma: {r.nextRunDate.split('-').reverse().join('.')}
                      </p>
                    </div>

                    <div className="text-right flex flex-col items-end gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-slate-800">
                        {r.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {currencySymbol}
                      </span>
                      
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleTriggerRecurring(r.id)}
                          className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold cursor-pointer transition-all shadow-2xs"
                          title="Hemen faturalandırma kaydı yazar"
                        >
                          Hemen Faturalandır
                        </button>
                        <button
                          onClick={() => handleDeleteRecurring(r.id)}
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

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
