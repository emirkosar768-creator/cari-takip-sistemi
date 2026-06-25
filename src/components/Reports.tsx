import React, { useState } from 'react';
import { Transaction, Cari, PaymentType } from '../types';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Award, 
  Calendar, 
  Printer, 
  Download, 
  CreditCard, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  FileText,
  Search,
  Clock,
  Filter,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Eye,
  X,
  FileSpreadsheet,
  Users
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface ReportsProps {
  transactions: Transaction[];
  caris: Cari[];
  activeSubTab?: 'general' | 'cari_custom';
  setActiveSubTab?: (tab: 'general' | 'cari_custom') => void;
}

// Map Turkish letters to ASCII counterparts to prevent jsPDF font rendering errors (Helvetica safe)
const sanitizeTurkishForPdf = (str: string): string => {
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

export default function Reports({ transactions, caris, activeSubTab, setActiveSubTab }: ReportsProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1); // 1-12
  const [reportRange, setReportRange] = useState<'monthly' | 'yearly'>('monthly');

  // Sub tab: General Report or Custom Cari report
  const [internalSubTab, setInternalSubTab] = useState<'general' | 'cari_custom'>('general');
  const subTab = activeSubTab !== undefined ? activeSubTab : internalSubTab;
  const setSubTab = setActiveSubTab !== undefined ? setActiveSubTab : setInternalSubTab;

  // Cari Custom Report states
  const [rcSelectedCariId, setRcSelectedCariId] = useState<string>('');
  const [rcStartDate, setRcStartDate] = useState<string>('');
  const [rcEndDate, setRcEndDate] = useState<string>('');

  // Report Preview states
  const [generalPreviewOpen, setGeneralPreviewOpen] = useState(false);
  const [cnPreviewOpen, setCnPreviewOpen] = useState(false);
  
  // Cheque & Note report states
  const [cnSubTab, setCnSubTab] = useState<'all' | 'receivables' | 'payables'>('all');
  const [cnSearch, setCnSearch] = useState('');
  const [cnStartDate, setCnStartDate] = useState('');
  const [cnEndDate, setCnEndDate] = useState('');
  const [cnDateBasis, setCnDateBasis] = useState<'dueDate' | 'date'>('dueDate');
  const [cnDocType, setCnDocType] = useState<'all' | 'check' | 'note'>('all');
  const [cnStatus, setCnStatus] = useState<'all' | 'portfolio' | 'endorsed' | 'collected' | 'paid' | 'unpaid'>('all');

  const getCariNameForPdf = (id?: string) => {
    if (!id) return 'Genel Gider';
    const c = caris.find(x => x.id === id);
    return c ? c.name : 'Genel';
  };

  const getStatusLabelForPdf = (status?: string) => {
    switch(status) {
      case 'portfolio': return 'Cüzdanda';
      case 'endorsed': return 'Ciro Edildi';
      case 'collected': return 'Tahsil Edildi';
      case 'paid': return 'Ödendi';
      case 'unpaid': return 'Karşılıksız';
      default: return 'Bilinmiyor';
    }
  };

  const getCNLabelForPdf = (pType: string) => {
    switch(pType) {
      case 'check_receivable': return 'Alacak Çeki';
      case 'check_payable': return 'Borç Çeki';
      case 'note_receivable': return 'Alacak Senedi';
      case 'note_payable': return 'Borç Senedi';
      default: return 'C/S';
    }
  };

  const getPaymentLabelForPdf = (t: PaymentType) => {
    switch(t) {
      case 'cash_hand': return 'Elden Nakit';
      case 'bank_transfer': return 'Banka Havalesi';
      case 'credit_card': return 'Kredi Kartı';
      case 'check_receivable': return 'Alacak Çeki';
      case 'check_payable': return 'Borç Çeki';
      case 'note_receivable': return 'Alacak Senedi';
      case 'note_payable': return 'Borç Senedi';
      default: return 'Diğer';
    }
  };

  const monthsTurkish = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  // Helper: Get transactions for chosen month and year
  const getFilteredTransactions = () => {
    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      const sameYear = txDate.getFullYear() === selectedYear;
      if (reportRange === 'yearly') return sameYear;
      const sameMonth = (txDate.getMonth() + 1) === selectedMonth;
      return sameYear && sameMonth;
    });
  };

  const filteredTx = getFilteredTransactions();

  // Metrics calculation
  const totalGelir = filteredTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalGider = filteredTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netFark = totalGelir - totalGider;

  // Breakdown by payment methods for filtered transactions
  const cashHandTotal = filteredTx.filter(t => t.paymentType === 'cash_hand');
  const cashIncome = cashHandTotal.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const cashExpense = cashHandTotal.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

  const bankTotal = filteredTx.filter(t => t.paymentType === 'bank_transfer' || t.paymentType === 'credit_card');
  const bankIncome = bankTotal.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const bankExpense = bankTotal.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

  // Check & Note metrics
  const checkReceivableTotal = filteredTx.filter(t => t.paymentType === 'check_receivable').reduce((sum, t) => sum + t.amount, 0);
  const checkPayableTotal = filteredTx.filter(t => t.paymentType === 'check_payable').reduce((sum, t) => sum + t.amount, 0);
  const noteReceivableTotal = filteredTx.filter(t => t.paymentType === 'note_receivable').reduce((sum, t) => sum + t.amount, 0);
  const notePayableTotal = filteredTx.filter(t => t.paymentType === 'note_payable').reduce((sum, t) => sum + t.amount, 0);

  // Category summary for Recharts Pie Chart
  const getCategoryExpenseData = () => {
    const expenseTx = filteredTx.filter(t => t.type === 'expense');
    const categoriesMap: { [key: string]: number } = {};
    
    expenseTx.forEach(tx => {
      categoriesMap[tx.category] = (categoriesMap[tx.category] || 0) + tx.amount;
    });

    return Object.keys(categoriesMap).map(cat => ({
      name: cat,
      value: categoriesMap[cat]
    })).sort((a, b) => b.value - a.value);
  };

  const categoryExpenseData = getCategoryExpenseData();

  // Category summary for Recharts Pie Chart (Income)
  const getCategoryIncomeData = () => {
    const incomeTx = filteredTx.filter(t => t.type === 'income');
    const categoriesMap: { [key: string]: number } = {};
    
    incomeTx.forEach(tx => {
      categoriesMap[tx.category] = (categoriesMap[tx.category] || 0) + tx.amount;
    });

    return Object.keys(categoriesMap).map(cat => ({
      name: cat,
      value: categoriesMap[cat]
    })).sort((a, b) => b.value - a.value);
  };

  const categoryIncomeData = getCategoryIncomeData();

  // Monthly breakdown for bar chart (when viewing yearly)
  const getMonthlyBreakdownData = () => {
    const monthsData = Array.from({ length: 12 }, (_, i) => ({
      name: monthsTurkish[i],
      Gelir: 0,
      Gider: 0
    }));

    transactions.forEach(tx => {
      const txDate = new Date(tx.date);
      if (txDate.getFullYear() === selectedYear) {
        const monthIndex = txDate.getMonth();
        if (tx.type === 'income') {
          monthsData[monthIndex].Gelir += tx.amount;
        } else {
          monthsData[monthIndex].Gider += tx.amount;
        }
      }
    });

    return monthsData;
  };

  const monthlyBreakdownData = getMonthlyBreakdownData();

  // COLORS for charts
  const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ec4899', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6', '#64748b'];

  // PDF Export Generator
  const handleExportPDF = () => {
    const doc = new jsPDF();
    const rangeText = reportRange === 'monthly' 
      ? `${monthsTurkish[selectedMonth - 1]} ${selectedYear}` 
      : `${selectedYear} Yili`;

    // Report Title Block
    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(sanitizeTurkishForPdf('CARI HESAP RAPORU & CARI EKSTRE'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(sanitizeTurkishForPdf(`Donem: ${rangeText}  |  Olusturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`), 14, 26);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Borc Takip Sistemi tarafindan otomatik uretilmistir.'), 14, 32);

    // Summary Statistics Cards in PDF
    doc.setFillColor(248, 250, 252);
    doc.rect(14, 48, 182, 36, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 48, 182, 36);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('FINANSAL OZET GOSTERGELERI'), 18, 54);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(sanitizeTurkishForPdf(`Toplam Gelir (Giris):`), 18, 62);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 70, 62);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Gider (Cikis):`), 18, 68);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 70, 68);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Kasa / Fark:`), 18, 74);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(netFark >= 0 ? 16 : 239, netFark >= 0 ? 185 : 68, netFark >= 0 ? 129 : 68);
    doc.text(`${netFark >= 0 ? '+' : ''}${netFark.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 70, 74);

    // Payment method breakdown in PDF
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Elden Nakit Giris/Cikis:`), 120, 62);
    doc.setTextColor(30, 41, 59);
    doc.text(`${cashIncome.toLocaleString('tr-TR')} / ${cashExpense.toLocaleString('tr-TR')} TRY`, 162, 62);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Banka/Kart Giris/Cikis:`), 120, 68);
    doc.setTextColor(30, 41, 59);
    doc.text(`${bankIncome.toLocaleString('tr-TR')} / ${bankExpense.toLocaleString('tr-TR')} TRY`, 162, 68);

    // Create table columns and rows
    const columns = [
      sanitizeTurkishForPdf('Tarih'),
      sanitizeTurkishForPdf('Cari Hesap'),
      sanitizeTurkishForPdf('Tur'),
      sanitizeTurkishForPdf('Kategori'),
      sanitizeTurkishForPdf('Aciklama'),
      sanitizeTurkishForPdf('Odeme T.'),
      sanitizeTurkishForPdf('Tutar')
    ];

    const sortedReportTx = [...filteredTx].sort((a, b) => a.date.localeCompare(b.date));

    const rows = sortedReportTx.map(tx => [
      tx.date.split('-').reverse().join('.'),
      sanitizeTurkishForPdf(getCariNameForPdf(tx.cariId)),
      tx.type === 'income' ? 'Giris' : 'Cikis',
      sanitizeTurkishForPdf(tx.category),
      sanitizeTurkishForPdf(tx.description),
      sanitizeTurkishForPdf(getPaymentLabelForPdf(tx.paymentType)),
      `${tx.type === 'income' ? '+' : '-'}${tx.amount.toLocaleString('tr-TR')} TRY`
    ]);

    // Draw transactions table
    autoTable(doc, {
      startY: 90,
      head: [columns],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [71, 85, 105], // Slate-600
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7.5,
        textColor: [51, 65, 85]
      },
      columnStyles: {
        0: { cellWidth: 18 },
        1: { cellWidth: 35 },
        2: { cellWidth: 12 },
        3: { cellWidth: 20 },
        4: { cellWidth: 45 },
        5: { cellWidth: 22 },
        6: { cellWidth: 25, halign: 'right' }
      },
      didDrawPage: (data) => {
        // Footer: Page Numbering
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        const pageText = `Sayfa ${data.pageNumber}`;
        doc.text(pageText, 190, 287);
      }
    });

    // Add Signature Blocks at the end
    const lastY = (doc as any).lastAutoTable.finalY + 15;
    if (lastY < 250) {
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.setDrawColor(203, 213, 225);
      
      doc.line(14, lastY + 15, 74, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Raporu Hazirlayan'), 14, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Kase / Imza'), 14, lastY + 25);

      doc.line(130, lastY + 15, 190, lastY + 15);
      doc.text(sanitizeTurkishForPdf('Finans Sorumlusu'), 130, lastY + 20);
      doc.text(sanitizeTurkishForPdf('Imza'), 130, lastY + 25);
    }

    doc.save(`Cari_Hesap_Raporu_${rangeText.replace(/\s+/g, '_')}.pdf`);
  };

  const handleExportExcel = () => {
    const rangeText = reportRange === 'monthly'
      ? `${monthsTurkish[selectedMonth - 1]} ${selectedYear}`
      : `${selectedYear} Yili`;

    const data: any[][] = [
      ["CARİ HESAP RAPORU & CARİ EKSTRE"],
      [`Dönem: ${rangeText}`],
      [`Oluşturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["FİNANSAL ÖZET GÖSTERGELERİ"],
      ["Gösterge", "Tutar (TL)", "Açıklama"],
      ["Toplam Gelir (Giriş)", totalGelir, `${filteredTx.filter(t => t.type === 'income').length} adet tahsilat`],
      ["Toplam Gider (Çıkış)", totalGider, `${filteredTx.filter(t => t.type === 'expense').length} adet ödeme`],
      ["Net Kasa / Fark", netFark, "Gelir - Gider dengesi"],
      [],
      ["ÖDEME TÜRÜ DENGE DETAYLARI"],
      ["Ödeme Yöntemi Grubu", "Tahsilat (Giriş)", "Ödeme (Çıkış)", "Net Dengesi"],
      ["Elden Nakit Dengesi", cashIncome, cashExpense, cashIncome - cashExpense],
      ["Banka & Kart Dengesi", bankIncome, bankExpense, bankIncome - bankExpense],
      [],
      ["DETAYLI İŞLEM LİSTESİ"],
      ["Tarih", "Cari Hesap / Ünvan", "Tür", "Kategori", "Açıklama", "Ödeme Yöntemi", "Tutar (TL)"]
    ];

    const sortedReportTx = [...filteredTx].sort((a, b) => a.date.localeCompare(b.date));
    sortedReportTx.forEach(tx => {
      data.push([
        tx.date.split('-').reverse().join('.'),
        getCariNameForPdf(tx.cariId),
        tx.type === 'income' ? 'Giriş' : 'Çıkış',
        tx.category,
        tx.description || '',
        getPaymentLabelForPdf(tx.paymentType),
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 20 },
      { wch: 30 },
      { wch: 20 },
      { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Genel Analiz");
    XLSX.writeFile(workbook, `Cari_Hesap_Raporu_${rangeText.replace(/\s+/g, '_')}.xlsx`);
  };

  const setCnDatePreset = (preset: 'thisMonth' | 'next30Days' | 'thisYear' | 'allTime') => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    
    if (preset === 'thisMonth') {
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0);
      setCnStartDate(start.toISOString().split('T')[0]);
      setCnEndDate(end.toISOString().split('T')[0]);
    } else if (preset === 'next30Days') {
      const start = today;
      const end = new Date();
      end.setDate(today.getDate() + 30);
      setCnStartDate(start.toISOString().split('T')[0]);
      setCnEndDate(end.toISOString().split('T')[0]);
    } else if (preset === 'thisYear') {
      setCnStartDate(`${y}-01-01`);
      setCnEndDate(`${y}-12-31`);
    } else if (preset === 'allTime') {
      setCnStartDate('');
      setCnEndDate('');
    }
  };

  const getFilteredChecksNotes = () => {
    return transactions.filter(tx => {
      const isCN = tx.paymentType === 'check_receivable' || 
                   tx.paymentType === 'check_payable' || 
                   tx.paymentType === 'note_receivable' || 
                   tx.paymentType === 'note_payable';
      if (!isCN) return false;

      if (cnSubTab === 'receivables') {
        if (tx.paymentType !== 'check_receivable' && tx.paymentType !== 'note_receivable') return false;
      } else if (cnSubTab === 'payables') {
        if (tx.paymentType !== 'check_payable' && tx.paymentType !== 'note_payable') return false;
      }

      if (cnDocType === 'check') {
        if (tx.paymentType !== 'check_receivable' && tx.paymentType !== 'check_payable') return false;
      } else if (cnDocType === 'note') {
        if (tx.paymentType !== 'note_receivable' && tx.paymentType !== 'note_payable') return false;
      }

      if (cnStatus !== 'all') {
        if (tx.documentStatus !== cnStatus) return false;
      }

      const targetDateStr = cnDateBasis === 'dueDate' ? (tx.dueDate || tx.date) : tx.date;
      if (cnStartDate && targetDateStr < cnStartDate) return false;
      if (cnEndDate && targetDateStr > cnEndDate) return false;

      if (cnSearch.trim()) {
        const query = cnSearch.toLowerCase();
        const relatedCari = caris.find(c => c.id === tx.cariId);
        const cariName = relatedCari ? relatedCari.name.toLowerCase() : 'genel';
        const debtor = (tx.debtorName || '').toLowerCase();
        const endorser = (tx.endorserName || '').toLowerCase();
        const docNo = (tx.documentNo || '').toLowerCase();
        const category = (tx.category || '').toLowerCase();
        const desc = (tx.description || '').toLowerCase();

        const matches = cariName.includes(query) || 
                        debtor.includes(query) || 
                        endorser.includes(query) || 
                        docNo.includes(query) || 
                        category.includes(query) || 
                        desc.includes(query);
        if (!matches) return false;
      }

      return true;
    });
  };

  const filteredCNList = getFilteredChecksNotes();

  const cnMetrics = {
    totalCount: filteredCNList.length,
    receivablesCount: filteredCNList.filter(tx => tx.paymentType === 'check_receivable' || tx.paymentType === 'note_receivable').length,
    payablesCount: filteredCNList.filter(tx => tx.paymentType === 'check_payable' || tx.paymentType === 'note_payable').length,
    receivablesTotal: filteredCNList
      .filter(tx => tx.paymentType === 'check_receivable' || tx.paymentType === 'note_receivable')
      .reduce((sum, tx) => sum + tx.amount, 0),
    payablesTotal: filteredCNList
      .filter(tx => tx.paymentType === 'check_payable' || tx.paymentType === 'note_payable')
      .reduce((sum, tx) => sum + tx.amount, 0),
    portfolioAmount: filteredCNList.filter(tx => tx.documentStatus === 'portfolio').reduce((sum, tx) => sum + tx.amount, 0),
    collectedPaidAmount: filteredCNList.filter(tx => tx.documentStatus === 'collected' || tx.documentStatus === 'paid').reduce((sum, tx) => sum + tx.amount, 0),
    endorsedAmount: filteredCNList.filter(tx => tx.documentStatus === 'endorsed').reduce((sum, tx) => sum + tx.amount, 0),
    unpaidAmount: filteredCNList.filter(tx => tx.documentStatus === 'unpaid').reduce((sum, tx) => sum + tx.amount, 0),
    portfolioCount: filteredCNList.filter(tx => tx.documentStatus === 'portfolio').length,
    collectedPaidCount: filteredCNList.filter(tx => tx.documentStatus === 'collected' || tx.documentStatus === 'paid').length,
    endorsedCount: filteredCNList.filter(tx => tx.documentStatus === 'endorsed').length,
    unpaidCount: filteredCNList.filter(tx => tx.documentStatus === 'unpaid').length,
  };

  const handleExportCNPDF = () => {
    const doc = new jsPDF();
    const dateRangeStr = (cnStartDate || cnEndDate)
      ? `${cnStartDate ? cnStartDate.split('-').reverse().join('.') : 'Baslangic'} - ${cnEndDate ? cnEndDate.split('-').reverse().join('.') : 'Bitis'}`
      : 'Tum Zamanlar';
      
    const filterBasisStr = cnDateBasis === 'dueDate' ? 'Vade Tarihi' : 'Islem Tarihi';

    doc.setFillColor(30, 41, 59); // deep slate
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(sanitizeTurkishForPdf('DETAYLI CEK & SENET RAPORU'), 14, 18);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(sanitizeTurkishForPdf(`Tarih Esasi: ${filterBasisStr}  |  Aralik: ${dateRangeStr}  |  Olusturma: ${new Date().toLocaleDateString('tr-TR')}`), 14, 26);
    doc.text(sanitizeTurkishForPdf('Cari Hesap ve Cek/Senet Otomasyon Sistemi tarafindan uretilmistir.'), 14, 32);

    doc.setFillColor(248, 250, 252);
    doc.rect(14, 46, 182, 38, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, 46, 182, 38);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizeTurkishForPdf('RAPORLANAN EVRAK OZETLERI'), 18, 52);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sanitizeTurkishForPdf(`Toplam Alacak Evraklari: ${cnMetrics.receivablesCount} adet`), 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129); // Green
    doc.text(`+${cnMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Toplam Borc Evraklari: ${cnMetrics.payablesCount} adet`), 18, 66);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`-${cnMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 66);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(sanitizeTurkishForPdf(`Net Evrak Dengesi:`), 18, 72);
    doc.setFont('helvetica', 'bold');
    const netCnd = cnMetrics.receivablesTotal - cnMetrics.payablesTotal;
    doc.setTextColor(netCnd >= 0 ? 16 : 239, netCnd >= 0 ? 185 : 68, netCnd >= 0 ? 129 : 68);
    doc.text(`${netCnd >= 0 ? '+' : ''}${netCnd.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TRY`, 75, 72);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Portfoydeki Bekleyenler:`), 125, 60);
    doc.setTextColor(30, 41, 59);
    doc.text(`${cnMetrics.portfolioAmount.toLocaleString('tr-TR')} TRY (${cnMetrics.portfolioCount} ad)`, 165, 60);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Tahsil Edilen / Odenen:`), 125, 66);
    doc.setTextColor(30, 41, 59);
    doc.text(`${cnMetrics.collectedPaidAmount.toLocaleString('tr-TR')} TRY (${cnMetrics.collectedPaidCount} ad)`, 165, 66);

    doc.setTextColor(100, 116, 139);
    doc.text(sanitizeTurkishForPdf(`Kar karsiliksiz / Odenmeyen:`), 125, 72);
    doc.setTextColor(239, 68, 68);
    doc.text(`${cnMetrics.unpaidAmount.toLocaleString('tr-TR')} TRY (${cnMetrics.unpaidCount} ad)`, 165, 72);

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

    const sortedCN = [...filteredCNList].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    const rows = sortedCN.map(tx => [
      (tx.dueDate || tx.date).split('-').reverse().join('.'),
      tx.date ? tx.date.split('-').reverse().join('.') : '---',
      sanitizeTurkishForPdf(tx.documentNo || 'No Yok'),
      sanitizeTurkishForPdf(getCariNameForPdf(tx.cariId)),
      sanitizeTurkishForPdf(getCNLabelForPdf(tx.paymentType)),
      sanitizeTurkishForPdf(tx.debtorName || '---'),
      sanitizeTurkishForPdf(getStatusLabelForPdf(tx.documentStatus)),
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

    doc.save(`Cek_Senet_Raporu_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const handleExportCNExcel = () => {
    const dateBasisText = cnDateBasis === 'dueDate' ? 'Vade Tarihi' : 'İşlem Tarihi';
    const periodText = (cnStartDate || cnEndDate)
      ? `${cnStartDate ? cnStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${cnEndDate ? cnEndDate.split('-').reverse().join('.') : 'Bitiş'}`
      : 'Tüm Zamanlar';

    const data: any[][] = [
      ["DETAYLI ÇEK & SENET RAPORU"],
      [`Tarih Esası: ${dateBasisText}`],
      [`Dönem: ${periodText}`],
      [`Oluşturma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`],
      [],
      ["RAPORLANAN EVRAK ÖZETLERİ"],
      ["Özet Kalemi", "Adet", "Tutar (TL)"],
      ["Toplam Alacak Evrakları", cnMetrics.receivablesCount, cnMetrics.receivablesTotal],
      ["Toplam Borç Evrakları", cnMetrics.payablesCount, cnMetrics.payablesTotal],
      ["Net Evrak Dengesi", "", cnMetrics.receivablesTotal - cnMetrics.payablesTotal],
      [],
      ["DURUM DAĞILIMI ÖZETLERİ"],
      ["Durum", "Adet", "Tutar (TL)"],
      ["Portföyde Bekleyen", cnMetrics.portfolioCount, cnMetrics.portfolioAmount],
      ["Tahsil Edilen / Ödenen", cnMetrics.collectedPaidCount, cnMetrics.collectedPaidAmount],
      ["Karşılıksız / Ödenmeyen", cnMetrics.unpaidCount, cnMetrics.unpaidAmount],
      [],
      ["DETAYLI EVRAK LİSTESİ"],
      ["Vade Tarihi", "İşlem Tarihi", "Evrak No", "Cari Kart / Ünvan", "Tür", "Borçlu / Keşideci", "Durum", "Tutar (TL)"]
    ];

    const sortedCN = [...filteredCNList].sort((a, b) => {
      const dateA = a.dueDate || a.date;
      const dateB = b.dueDate || b.date;
      return dateA.localeCompare(dateB);
    });

    sortedCN.forEach(tx => {
      data.push([
        (tx.dueDate || tx.date).split('-').reverse().join('.'),
        tx.date ? tx.date.split('-').reverse().join('.') : '---',
        tx.documentNo || '',
        getCariNameForPdf(tx.cariId),
        getCNLabelForPdf(tx.paymentType),
        tx.debtorName || '',
        getStatusLabelForPdf(tx.documentStatus),
        tx.amount
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 25 },
      { wch: 15 },
      { wch: 15 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Cek-Senet Raporu");
    XLSX.writeFile(workbook, `Cek_Senet_Raporu_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6" id="reports-container">

      {/* Sub-tab Navigation */}
      <div className="bg-white border border-slate-200/65 rounded-xl p-1.5 shadow-3xs flex gap-2 w-full max-w-xl" id="reports-subtab-navigation">
        <button
          onClick={() => setSubTab('general')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
            subTab === 'general'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Genel Finansal Analiz
        </button>
        <button
          onClick={() => setSubTab('cari_custom')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
            subTab === 'cari_custom'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4" />
          Cari Hesap Ekstresi
        </button>
      </div>

      {subTab === 'general' ? (
        <>
          {/* Selector bar */}
          <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4" id="reports-selector">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-800">Rapor ve PDF Çıktı Dönemi</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Range Mode Switcher */}
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  onClick={() => setReportRange('monthly')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    reportRange === 'monthly' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Aylık Rapor
                </button>
                <button
                  onClick={() => setReportRange('yearly')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    reportRange === 'yearly' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Yıllık Rapor
                </button>
              </div>

              {/* Month Dropdown (Conditional) */}
              {reportRange === 'monthly' && (
                <select
                  id="report-month-select"
                  className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 bg-white"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                >
                  {monthsTurkish.map((m, idx) => (
                    <option key={m} value={idx + 1}>{m}</option>
                  ))}
                </select>
              )}

              {/* Year Dropdown */}
              <select
                id="report-year-select"
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 bg-white"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              >
                <option value={currentYear}>{currentYear}</option>
                <option value={currentYear - 1}>{currentYear - 1}</option>
                <option value={currentYear - 2}>{currentYear - 2}</option>
              </select>

              {/* Preview Report Button */}
              <button
                id="preview-pdf-report-btn"
                onClick={() => setGeneralPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-3xs"
              >
                <Eye className="h-3.5 w-3.5" />
                Raporu Önizle
              </button>

              {/* Export Excel Button */}
              <button
                id="download-excel-report-btn"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel İndir
              </button>

              {/* Export PDF Button */}
              <button
                id="download-pdf-report-btn"
                onClick={handleExportPDF}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <Download className="h-3.5 w-3.5" />
                PDF İndir
              </button>
            </div>
          </div>

          {/* Main stats overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="reports-quick-stats">
            {/* Income Card */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOPLAM GELİR (GİRİŞ)</span>
                <span className="text-xl font-extrabold text-emerald-600 mt-1 block">
                  +{totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                </span>
                <span className="text-[10px] text-slate-400 mt-1.5 block">
                  {filteredTx.filter(t => t.type === 'income').length} tahsilat kaydı
                </span>
              </div>
              <div className="p-4 bg-emerald-50 rounded-full text-emerald-600">
                <ArrowUpRight className="h-6 w-6" />
              </div>
            </div>

            {/* Expense Card */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOPLAM GIDER (ÇIKIŞ)</span>
                <span className="text-xl font-extrabold text-rose-600 mt-1 block">
                  -{totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                </span>
                <span className="text-[10px] text-slate-400 mt-1.5 block">
                  {filteredTx.filter(t => t.type === 'expense').length} ödeme kaydı
                </span>
              </div>
              <div className="p-4 bg-rose-50 rounded-full text-rose-600">
                <ArrowDownRight className="h-6 w-6" />
              </div>
            </div>

            {/* Net Profit Card */}
            <div className={`border rounded-xl p-5 shadow-xs flex items-center justify-between ${
              netFark >= 0 ? 'bg-emerald-50/10 border-emerald-100' : 'bg-rose-50/10 border-rose-100'
            }`}>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">NET KASA / KAR</span>
                <span className={`text-xl font-extrabold mt-1 block ${netFark >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {netFark >= 0 ? '+' : ''}{netFark.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                </span>
                <span className="text-[10px] text-slate-505 mt-1.5 block">
                  Gelir - Gider dengesi
                </span>
              </div>
              <div className={`p-4 rounded-full ${netFark >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                <Award className="h-6 w-6" />
              </div>
            </div>
          </div>

          {/* Advanced analysis - Cash, Bank vs Checks & Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="reports-cashflow-split">
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <Wallet className="h-4 w-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-800">Elden Alınan / Elden Ödenen Nakit Dengesi</h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Elden Tahsil Edilen Gelir</span>
                  <span className="font-bold text-emerald-600 font-semibold">+{cashIncome.toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Elden Yapılan Giderler (Borç Ödeme vb.)</span>
                  <span className="font-bold text-rose-600 font-semibold">-{cashExpense.toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="h-px bg-slate-100 my-2" />
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">Net Elden Nakit Dengesi</span>
                  <span className={cashIncome - cashExpense >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                    {(cashIncome - cashExpense).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold text-slate-800">Banka Havalesi & Kredi Kartı Dengesi</h3>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Banka Tahsilatları</span>
                  <span className="font-bold text-emerald-600 font-semibold">+{bankIncome.toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Banka & Kredi Kartı Giderleri</span>
                  <span className="font-bold text-rose-600 font-semibold font-semibold">-{bankExpense.toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="h-px bg-slate-100 my-2" />
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">Net Banka Dengesi</span>
                  <span className={bankIncome - bankExpense >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                    {(bankIncome - bankExpense).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-amber-600" />
                <h3 className="text-xs font-bold text-slate-800">Çek & Senet Borç / Alacak Dengesi</h3>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Alacak Çek ve Senetleri</span>
                  <span className="font-bold text-emerald-600 font-semibold">+{(checkReceivableTotal + noteReceivableTotal).toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Borç Çek ve Senetlerimiz</span>
                  <span className="font-bold text-rose-600 font-semibold">-{(checkPayableTotal + notePayableTotal).toLocaleString('tr-TR')} ₺</span>
                </div>
                <div className="h-px bg-slate-100 my-2" />
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">Net Çek & Senet Dengesi</span>
                  <span className={(checkReceivableTotal + noteReceivableTotal) - (checkPayableTotal + notePayableTotal) >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                    {((checkReceivableTotal + noteReceivableTotal) - (checkPayableTotal + notePayableTotal)).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Charts Center */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="reports-charts-grid">
            
            {/* Income vs Expenses Chart over Time */}
            {reportRange === 'yearly' && (
              <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
                <h3 className="text-xs font-bold text-slate-800 mb-4">{selectedYear} Yılı Aylık Gelir & Gider Karşılaştırması</h3>
                <div className="h-[260px]" id="monthly-bar-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyBreakdownData}>
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} />
                      <YAxis stroke="#94a3b8" fontSize={9} />
                      <Tooltip formatter={(value) => `${value.toLocaleString('tr-TR')} ₺`} />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Bar dataKey="Gelir" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Gider" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Category Expense Pie Chart */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 mb-4">Ödemeler ve Gider Kategorileri Dağılımı</h3>
              {categoryExpenseData.length === 0 ? (
                <div className="h-[260px] flex flex-col items-center justify-center text-slate-400 text-xs" id="no-chart-expense">
                  <FileText className="h-8 w-8 text-slate-300 mb-2" />
                  <span>Seçilen dönemde herhangi bir gider bulunmuyor.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
                  <div className="h-[220px]" id="expense-pie-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryExpenseData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryExpenseData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value.toLocaleString('tr-TR')} ₺`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Legend with percentages */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2" id="expense-pie-legend">
                    {categoryExpenseData.slice(0, 5).map((item, index) => {
                      const percentage = ((item.value / totalGider) * 100).toFixed(1);
                      return (
                        <div key={item.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                            <span className="text-slate-600 truncate font-semibold">{item.name}</span>
                          </div>
                          <span className="font-bold text-slate-800 whitespace-nowrap">%{percentage}</span>
                        </div>
                      );
                    })}
                    {categoryExpenseData.length > 5 && (
                      <div className="text-[10px] text-slate-400 text-center pt-1 italic">
                        + Diğer {categoryExpenseData.length - 5} kategori listelenmedi
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Category Income Pie Chart */}
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-800 mb-4">Gelir ve Tahsilat Kategorileri Dağılımı</h3>
              {categoryIncomeData.length === 0 ? (
                <div className="h-[260px] flex flex-col items-center justify-center text-slate-400 text-xs" id="no-chart-income">
                  <FileText className="h-8 w-8 text-slate-300 mb-2" />
                  <span>Seçilen dönemde herhangi bir gelir bulunmuyor.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
                  <div className="h-[220px]" id="income-pie-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryIncomeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryIncomeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${value.toLocaleString('tr-TR')} ₺`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Legend with percentages */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2" id="income-pie-legend">
                    {categoryIncomeData.slice(0, 5).map((item, index) => {
                      const percentage = ((item.value / totalGelir) * 100).toFixed(1);
                      return (
                        <div key={item.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[(index + 3) % COLORS.length] }} />
                            <span className="text-slate-600 truncate font-semibold">{item.name}</span>
                          </div>
                          <span className="font-bold text-slate-800 whitespace-nowrap font-bold">%{percentage}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6 animate-fade-in" id="cari-custom-report-view">
          {/* Custom Cari Filter Bar */}
          <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Search className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Cari Hesap Ekstresi Sorgulama</h3>
                  <p className="text-[11px] text-slate-400 font-medium">İstediğiniz şahıs veya firma kartını seçerek belirli tarih aralığındaki ekstresini (hesap dökümünü) anında çıkarın.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">Cari Kart Seçin *</label>
                <select
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500 bg-white font-bold"
                  value={rcSelectedCariId}
                  onChange={(e) => setRcSelectedCariId(e.target.value)}
                >
                  <option value="">Cari Seçiniz...</option>
                  {caris.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({
                        c.type === 'customer' ? 'Müşteri' :
                        c.type === 'supplier' ? 'Tedarikçi' : 'Diğer'
                      })
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">Başlangıç Tarihi (İsteğe Bağlı)</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={rcStartDate}
                  onChange={(e) => setRcStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">Bitiş Tarihi (İsteğe Bağlı)</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  value={rcEndDate}
                  onChange={(e) => setRcEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Conditional content based on selection */}
          {!rcSelectedCariId ? (
            <div className="bg-white border border-slate-200/60 rounded-xl p-10 text-center text-slate-400 font-medium">
              <Search className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              Rapor oluşturmak için lütfen yukarıdan bir Cari Kart seçiniz.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Cari Custom Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200/60 rounded-xl p-4 flex items-center justify-between shadow-3xs">
                  <div>
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">TOPLAM SATIŞ / GELİR</span>
                    <span className="text-lg font-black text-emerald-600 block mt-1">
                      {transactions
                        .filter(t => t.cariId === rcSelectedCariId && t.type === 'income' && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate))
                        .reduce((sum, t) => sum + t.amount, 0)
                        .toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </span>
                  </div>
                  <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
                    <ArrowUpRight className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/60 rounded-xl p-4 flex items-center justify-between shadow-3xs">
                  <div>
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">TOPLAM ALIM / GIDER</span>
                    <span className="text-lg font-black text-rose-600 block mt-1">
                      {transactions
                        .filter(t => t.cariId === rcSelectedCariId && t.type === 'expense' && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate))
                        .reduce((sum, t) => sum + t.amount, 0)
                        .toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                    </span>
                  </div>
                  <div className="p-2.5 bg-rose-50 rounded-xl text-rose-600">
                    <ArrowDownRight className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white border border-slate-200/60 rounded-xl p-4 flex items-center justify-between shadow-3xs">
                  {(() => {
                    const inc = transactions
                      .filter(t => t.cariId === rcSelectedCariId && t.type === 'income' && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate))
                      .reduce((sum, t) => sum + t.amount, 0);
                    const exp = transactions
                      .filter(t => t.cariId === rcSelectedCariId && t.type === 'expense' && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate))
                      .reduce((sum, t) => sum + t.amount, 0);
                    const diff = inc - exp;
                    return (
                      <>
                        <div>
                          <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">MUTABAKAT BAKİYESİ</span>
                          <span className={`text-lg font-black block mt-1 ${diff >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {diff.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                          </span>
                        </div>
                        <div className={`p-2.5 rounded-xl ${diff >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          <FileText className="h-5 w-5" />
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Transactions Ledger Table */}
              <div className="bg-white border border-slate-200/60 rounded-xl shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Cari Ekstre / Hesap Döküm Listesi</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">
                    {transactions.filter(t => t.cariId === rcSelectedCariId && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate)).length} Hareket
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                        <th className="px-5 py-3">Tarih</th>
                        <th className="px-5 py-3">Kategori</th>
                        <th className="px-5 py-3">Fatura No</th>
                        <th className="px-5 py-3">Ödeme Tipi</th>
                        <th className="px-5 py-3">Açıklama</th>
                        <th className="px-5 py-3">Ödeme Durumu</th>
                        <th className="px-5 py-3 text-right">Tutar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-600">
                      {transactions.filter(t => t.cariId === rcSelectedCariId && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate)).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-8 text-center text-slate-400 font-medium">Bu cari hesaba ait seçilen kriterlerde hareket bulunmuyor.</td>
                        </tr>
                      ) : (
                        transactions
                          .filter(t => t.cariId === rcSelectedCariId && (!rcStartDate || t.date >= rcStartDate) && (!rcEndDate || t.date <= rcEndDate))
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map((tx) => {
                            const isIncome = tx.type === 'income';
                            return (
                              <tr key={tx.id} className="hover:bg-slate-50/50">
                                <td className="px-5 py-3 text-slate-400 whitespace-nowrap">{tx.date.split('-').reverse().join('.')}</td>
                                <td className="px-5 py-3 font-semibold text-slate-700">{tx.category}</td>
                                <td className="px-5 py-3 font-mono text-slate-500">{tx.invoiceNumber || 'GİRİLMEDİ'}</td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  {tx.paymentType === 'cash_hand' ? 'Elden Nakit' :
                                   tx.paymentType === 'bank_transfer' ? 'Banka EFT/Havale' :
                                   tx.paymentType === 'credit_card' ? 'Kredi Kartı' : 'Çek / Senet'}
                                </td>
                                <td className="px-5 py-3 max-w-[200px] truncate text-slate-500 font-medium">{tx.description}</td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  {tx.isPaid !== false ? (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                      Ödendi (Kapalı)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                                      Açık Fatura (Borç)
                                    </span>
                                  )}
                                </td>
                                <td className={`px-5 py-3 text-right font-black whitespace-nowrap ${isIncome ? 'text-emerald-600' : 'text-rose-600'}`}>
                                  {isIncome ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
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
        </div>
      )}

      {/* General Report Preview Modal */}
      {generalPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in" id="general-report-preview-modal">
          <div className="bg-slate-50 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800">Cari Hesap Raporu Önizleme</h3>
              </div>
              <button
                type="button"
                onClick={() => setGeneralPreviewOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body (Simulating A4 Formal Report) */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1 bg-slate-150/40">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 shadow-sm space-y-6 max-w-4xl mx-auto">
                
                {/* Header Banner */}
                <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <h4 className="text-base font-extrabold tracking-tight uppercase">CARİ HESAP RAPORU & CARİ EKSTRE</h4>
                      <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Borç Takip Sistemi</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-300">
                      <div>Dönem: <span className="font-bold text-white">{reportRange === 'monthly' ? `${monthsTurkish[selectedMonth - 1]} ${selectedYear}` : `${selectedYear} Yılı`}</span></div>
                      <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                    </div>
                  </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">FİNANSAL ÖZET GÖSTERGELERİ</h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">TOPLAM GELİR (GİRİŞ)</span>
                      <span className="text-lg font-black text-emerald-600 mt-1 block">
                        +{totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                    <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">TOPLAM GİDER (ÇIKIŞ)</span>
                      <span className="text-lg font-black text-rose-600 mt-1 block">
                        -{totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">NET KASA / FARK</span>
                      <span className={`text-lg font-black mt-1 block ${netFark >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {netFark >= 0 ? '+' : ''}{netFark.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                  </div>
                </div>

                {/* Breakdowns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30">
                    <span className="font-bold text-slate-700 block mb-2 uppercase text-[10px]">Elden Nakit Dengesi</span>
                    <div className="space-y-1.5 text-slate-600">
                      <div className="flex justify-between">
                        <span>Elden Tahsil Edilen:</span>
                        <span className="font-bold text-emerald-600">+{cashIncome.toLocaleString('tr-TR')} ₺</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Elden Yapılan Gider:</span>
                        <span className="font-bold text-rose-600">-{cashExpense.toLocaleString('tr-TR')} ₺</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30">
                    <span className="font-bold text-slate-700 block mb-2 uppercase text-[10px]">Banka & Kredi Kartı Dengesi</span>
                    <div className="space-y-1.5 text-slate-600">
                      <div className="flex justify-between">
                        <span>Banka Tahsilatları:</span>
                        <span className="font-bold text-emerald-600">+{bankIncome.toLocaleString('tr-TR')} ₺</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Banka & Kart Giderleri:</span>
                        <span className="font-bold text-rose-600">-{bankExpense.toLocaleString('tr-TR')} ₺</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ledger Table */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">DETAYLI İŞLEM EKSTRESİ</h5>
                  <div className="border border-slate-150 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-150">
                          <th className="px-4 py-2.5">Tarih</th>
                          <th className="px-4 py-2.5">Cari Hesap</th>
                          <th className="px-4 py-2.5">Tür</th>
                          <th className="px-4 py-2.5">Kategori</th>
                          <th className="px-4 py-2.5">Açıklama</th>
                          <th className="px-4 py-2.5">Ödeme Yöntemi</th>
                          <th className="px-4 py-2.5 text-right">Tutar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {filteredTx.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-400">Bu döneme ait işlem kaydı bulunmuyor.</td>
                          </tr>
                        ) : (
                          [...filteredTx]
                            .sort((a, b) => a.date.localeCompare(b.date))
                            .map((tx) => (
                              <tr key={tx.id} className="hover:bg-slate-50/40">
                                <td className="px-4 py-2.5 whitespace-nowrap">{tx.date.split('-').reverse().join('.')}</td>
                                <td className="px-4 py-2.5 font-semibold text-slate-800">{getCariNameForPdf(tx.cariId)}</td>
                                <td className="px-4 py-2.5">
                                  <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                    {tx.type === 'income' ? 'Giriş' : 'Çıkış'}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5">{tx.category}</td>
                                <td className="px-4 py-2.5 truncate max-w-[150px]" title={tx.description}>{tx.description || '---'}</td>
                                <td className="px-4 py-2.5 text-slate-500">{getPaymentLabelForPdf(tx.paymentType)}</td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold whitespace-nowrap">
                                  <span className={tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}>
                                    {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString('tr-TR')} ₺
                                  </span>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Signatures */}
                <div className="pt-8 border-t border-slate-100 flex justify-between text-xs text-slate-400">
                  <div className="w-48 text-center space-y-6">
                    <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                    <div className="h-10"></div>
                    <span className="text-[10px] block">İmza / Kaşe</span>
                  </div>
                  <div className="w-48 text-center space-y-6">
                    <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Cari Sorumlusu</span>
                    <div className="h-10"></div>
                    <span className="text-[10px] block">İmza / Kaşe</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGeneralPreviewOpen(false)}
                className="px-4 py-2 bg-slate-150 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer bg-slate-100"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportExcel();
                  setGeneralPreviewOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel Raporu İndir
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportPDF();
                  setGeneralPreviewOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <Download className="h-3.5 w-3.5" />
                PDF Raporu İndir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cheque & Note Report Preview Modal */}
      {false && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in" id="cn-report-preview-modal">
          <div className="bg-slate-50 rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800">Çek & Senet Raporu Önizleme</h3>
              </div>
              <button
                type="button"
                onClick={() => setCnPreviewOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body (Simulating A4 Formal Report) */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1 bg-slate-150/40">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-6 md:p-8 shadow-sm space-y-6 max-w-4xl mx-auto">
                
                {/* Header Banner */}
                <div className="bg-slate-900 text-white p-6 rounded-xl space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <h4 className="text-base font-extrabold tracking-tight uppercase">DETAYLI ÇEK & SENET RAPORU</h4>
                      <p className="text-[11px] text-slate-300 font-medium">Cari Hesap ve Çek/Senet Otomasyon Sistemi</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-300">
                      <div>Tarih Esası: <span className="font-bold text-white">{cnDateBasis === 'dueDate' ? 'Vade Tarihi' : 'İşlem Tarihi'}</span></div>
                      <div>Dönem: <span className="font-bold text-white">{(cnStartDate || cnEndDate) ? `${cnStartDate ? cnStartDate.split('-').reverse().join('.') : 'Başlangıç'} - ${cnEndDate ? cnEndDate.split('-').reverse().join('.') : 'Bitiş'}` : 'Tüm Zamanlar'}</span></div>
                      <div>Oluşturma: <span className="font-bold text-white">{new Date().toLocaleDateString('tr-TR')}</span></div>
                    </div>
                  </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">RAPORLANAN EVRAK ÖZETLERİ</h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">TOPLAM ALACAK EVRAKLARI ({cnMetrics.receivablesCount} ad)</span>
                      <span className="text-base font-black text-emerald-600 mt-1 block">
                        +{cnMetrics.receivablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                    <div className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">TOPLAM BORÇ EVRAKLARI ({cnMetrics.payablesCount} ad)</span>
                      <span className="text-base font-black text-rose-600 mt-1 block">
                        -{cnMetrics.payablesTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold text-slate-500 block">NET EVRAK DENGESİ</span>
                      <span className={`text-base font-black mt-1 block ${cnMetrics.receivablesTotal - cnMetrics.payablesTotal >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {(cnMetrics.receivablesTotal - cnMetrics.payablesTotal) >= 0 ? '+' : ''}{(cnMetrics.receivablesTotal - cnMetrics.payablesTotal).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Breakdowns */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">PORTFÖYDE BEKLEYEN</span>
                      <span className="text-slate-800 font-bold mt-1 block text-sm">{cnMetrics.portfolioAmount.toLocaleString('tr-TR')} ₺</span>
                    </div>
                    <span className="font-extrabold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{cnMetrics.portfolioCount} ad</span>
                  </div>
                  <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">TAHSİL EDİLEN / ÖDENEN</span>
                      <span className="text-slate-800 font-bold mt-1 block text-sm">{cnMetrics.collectedPaidAmount.toLocaleString('tr-TR')} ₺</span>
                    </div>
                    <span className="font-extrabold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">{cnMetrics.collectedPaidCount} ad</span>
                  </div>
                  <div className="p-4 border border-slate-150 rounded-xl bg-slate-50/30 flex justify-between items-center">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">KARŞILIKSIZ / ÖDENMEYEN</span>
                      <span className="text-slate-800 font-bold mt-1 block text-sm">{cnMetrics.unpaidAmount.toLocaleString('tr-TR')} ₺</span>
                    </div>
                    <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">{cnMetrics.unpaidCount} ad</span>
                  </div>
                </div>

                {/* Ledger Table */}
                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">RAPORLANAN EVRAK DETAY LISTESI</h5>
                  <div className="border border-slate-150 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-150">
                          <th className="px-4 py-2.5">Vade Tarihi</th>
                          <th className="px-4 py-2.5">İşlem Tarihi</th>
                          <th className="px-4 py-2.5">Evrak No</th>
                          <th className="px-4 py-2.5">Cari Kart / Ünvan</th>
                          <th className="px-4 py-2.5">Tür</th>
                          <th className="px-4 py-2.5">Borçlu / Keşideci</th>
                          <th className="px-4 py-2.5">Durum</th>
                          <th className="px-4 py-2.5 text-right">Tutar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-600">
                        {filteredCNList.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-8 text-center text-slate-400">Seçilen kriterlere uygun çek veya senet kaydı bulunmuyor.</td>
                          </tr>
                        ) : (
                          [...filteredCNList]
                            .sort((a, b) => {
                              const dateA = a.dueDate || a.date;
                              const dateB = b.dueDate || b.date;
                              return dateA.localeCompare(dateB);
                            })
                            .map((tx) => {
                              const isReceivable = tx.paymentType.includes('receivable');
                              return (
                                <tr key={tx.id} className="hover:bg-slate-50/40">
                                  <td className="px-4 py-2.5 font-bold text-slate-800 whitespace-nowrap">
                                    {(tx.dueDate || tx.date).split('-').reverse().join('.')}
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                                    {tx.date ? tx.date.split('-').reverse().join('.') : '---'}
                                  </td>
                                  <td className="px-4 py-2.5 font-semibold font-mono text-slate-700">{tx.documentNo || 'No Yok'}</td>
                                  <td className="px-4 py-2.5 font-semibold text-slate-800">{getCariNameForPdf(tx.cariId)}</td>
                                  <td className="px-4 py-2.5 whitespace-nowrap">{getCNLabelForPdf(tx.paymentType)}</td>
                                  <td className="px-4 py-2.5">{tx.debtorName || '---'}</td>
                                  <td className="px-4 py-2.5">
                                    <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                      tx.documentStatus === 'portfolio' ? 'bg-blue-50 text-blue-700' :
                                      tx.documentStatus === 'endorsed' ? 'bg-purple-50 text-purple-700' :
                                      tx.documentStatus === 'collected' ? 'bg-emerald-50 text-emerald-700' :
                                      tx.documentStatus === 'paid' ? 'bg-slate-50 text-slate-700' : 'bg-red-50 text-red-700'
                                    }`}>
                                      {getStatusLabelForPdf(tx.documentStatus)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-mono font-bold whitespace-nowrap">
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

                {/* Signatures */}
                <div className="pt-8 border-t border-slate-100 flex justify-between text-xs text-slate-400">
                  <div className="w-48 text-center space-y-6">
                    <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Raporu Hazırlayan</span>
                    <div className="h-10"></div>
                    <span className="text-[10px] block">İmza / Kaşe</span>
                  </div>
                  <div className="w-48 text-center space-y-6">
                    <span className="font-semibold block text-slate-600 border-b border-slate-100 pb-1">Finans & Cari Sorumlusu</span>
                    <div className="h-10"></div>
                    <span className="text-[10px] block">İmza / Kaşe</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCnPreviewOpen(false)}
                className="px-4 py-2 bg-slate-150 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer bg-slate-100"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportCNExcel();
                  setCnPreviewOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel Raporu İndir
              </button>
              <button
                type="button"
                onClick={() => {
                  handleExportCNPDF();
                  setCnPreviewOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs"
              >
                <Download className="h-3.5 w-3.5" />
                PDF Raporu İndir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
