import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  Mail, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight, 
  X, 
  Send, 
  Check, 
  Info,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { Cari, Transaction, Waybill, RecurringInvoice } from '../types';

interface DashboardNotificationsProps {
  transactions: Transaction[];
  waybills: Waybill[];
  recurringInvoices: RecurringInvoice[];
  caris: Cari[];
  onLogActivity: (action: string, details: string, staffName?: string) => void;
  onUpdateTransactionStatus?: (id: string, status: any) => void;
}

// Fixed system date context
const SYSTEM_DATE_STR = '2026-06-23';
const SYSTEM_DATE = new Date(SYSTEM_DATE_STR);

export interface AlertItem {
  id: string;
  type: 'payment_in' | 'payment_out' | 'waybill_pending' | 'recurring_invoice';
  title: string;
  cariId: string;
  cariName: string;
  cariEmail: string;
  amount: number;
  date: string; // original transaction/waybill date
  dueDate: string; // due date or nextRunDate
  daysDiff: number; // positive = overdue (days past), negative = upcoming (days left)
  status: 'overdue' | 'upcoming';
  description: string;
  referenceNo?: string;
}

const STAFF_NAMES = [
  'Yönetici (Siz)',
  'Sibel Kaya (Muhasebe)',
  'Hakan Çelik (Müşteri İlişkileri)',
  'Ayşe Yılmaz (Finans Sorumlusu)'
];

export default function DashboardNotifications({
  transactions,
  waybills,
  recurringInvoices,
  caris,
  onLogActivity,
  onUpdateTransactionStatus
}: DashboardNotificationsProps) {
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [selectedStaff, setSelectedStaff] = useState(STAFF_NAMES[0]);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'overdue' | 'upcoming'>('all');

  // Helper to find date differences in days
  const getDaysDiff = (date1: Date, date2: Date) => {
    const diffTime = date1.getTime() - date2.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Compile Alerts
  const getAlerts = (): AlertItem[] => {
    const alerts: AlertItem[] = [];

    // 1. Checks/Notes (Transactions)
    transactions.forEach(tx => {
      if (!tx.dueDate) return;
      // Skip already settled checks/notes
      if (tx.documentStatus === 'paid' || tx.documentStatus === 'collected' || tx.documentStatus === 'endorsed') {
        return;
      }

      const dueDateObj = new Date(tx.dueDate);
      const daysDiff = getDaysDiff(SYSTEM_DATE, dueDateObj); // positive means past due, negative means in future
      const relatedCari = caris.find(c => c.id === tx.cariId);
      const cariName = relatedCari ? relatedCari.name : 'Belirtilmemiş Cari';
      const cariEmail = relatedCari?.email || 'muhasebe@sirket.com';

      const isOverdue = daysDiff > 0;
      const isUpcoming = daysDiff <= 0 && daysDiff >= -7;

      if (isOverdue || isUpcoming) {
        const type: AlertItem['type'] = tx.type === 'income' ? 'payment_in' : 'payment_out';
        const docName = tx.paymentType.includes('check') ? 'Çek' : 'Senet';
        const title = `${tx.type === 'income' ? 'Alacak' : 'Borç'} Evrağı (${docName} - No: ${tx.documentNo || 'Yok'})`;

        alerts.push({
          id: `alert-tx-${tx.id}`,
          type,
          title,
          cariId: tx.cariId || '',
          cariName,
          cariEmail,
          amount: tx.amount,
          date: tx.date,
          dueDate: tx.dueDate,
          daysDiff,
          status: isOverdue ? 'overdue' : 'upcoming',
          description: tx.description,
          referenceNo: tx.documentNo
        });
      }
    });

    // 2. Pending Waybills (Sevk İrsaliyeleri)
    // Under VUK rules, waybill must be invoiced in 7 days.
    waybills.forEach(w => {
      if (w.status !== 'pending') return;

      const wDate = new Date(w.date);
      // Waybill deadline is date + 7 days
      const deadlineDate = new Date(wDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      const daysDiff = getDaysDiff(SYSTEM_DATE, deadlineDate);

      const isOverdue = daysDiff > 0; // system date is past the 7 day deadline
      const isUpcoming = daysDiff <= 0 && daysDiff >= -7; // deadline within 7 days

      if (isOverdue || isUpcoming) {
        const relatedCari = caris.find(c => c.id === w.cariId);
        const cariName = relatedCari ? relatedCari.name : 'Belirtilmemiş Cari';
        const cariEmail = relatedCari?.email || 'muhasebe@sirket.com';
        const formattedDeadline = deadlineDate.toISOString().split('T')[0];

        alerts.push({
          id: `alert-wb-${w.id}`,
          type: 'waybill_pending',
          title: `Faturalandırılacak İrsaliye (${w.documentNo})`,
          cariId: w.cariId,
          cariName,
          cariEmail,
          amount: w.amount,
          date: w.date,
          dueDate: formattedDeadline,
          daysDiff: isOverdue ? daysDiff : -Math.abs(daysDiff), // if overdue: positive days past, if upcoming: negative days left
          status: isOverdue ? 'overdue' : 'upcoming',
          description: `${w.description}. Yasal 7 günlük fatura kesme süresi takibi.`,
          referenceNo: w.documentNo
        });
      }
    });

    // 3. Recurring Invoices (Tekrarlayan Faturalar)
    recurringInvoices.forEach(r => {
      if (!r.isActive) return;

      const runDate = new Date(r.nextRunDate);
      const daysDiff = getDaysDiff(SYSTEM_DATE, runDate);

      const isOverdue = daysDiff > 0;
      const isUpcoming = daysDiff <= 0 && daysDiff >= -7;

      if (isOverdue || isUpcoming) {
        const relatedCari = caris.find(c => c.id === r.cariId);
        const cariName = relatedCari ? relatedCari.name : 'Belirtilmemiş Cari';
        const cariEmail = relatedCari?.email || 'muhasebe@sirket.com';

        alerts.push({
          id: `alert-rc-${r.id}`,
          type: 'recurring_invoice',
          title: `Otomatik Tekrarlayan Fatura (${r.name})`,
          cariId: r.cariId,
          cariName,
          cariEmail,
          amount: r.amount,
          date: r.lastRunDate || r.nextRunDate,
          dueDate: r.nextRunDate,
          daysDiff,
          status: isOverdue ? 'overdue' : 'upcoming',
          description: `${r.category} faturası otomatik tekerrür vadesidir.`,
          referenceNo: r.id
        });
      }
    });

    // Sort: Overdue first (largest days past first), then upcoming (closest first)
    return alerts.sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'overdue' ? -1 : 1;
      }
      return b.daysDiff - a.daysDiff;
    });
  };

  const allAlerts = getAlerts();
  const filteredAlerts = allAlerts.filter(alert => {
    if (activeFilter === 'all') return true;
    return alert.status === activeFilter;
  });

  const overdueCount = allAlerts.filter(a => a.status === 'overdue').length;
  const upcomingCount = allAlerts.filter(a => a.status === 'upcoming').length;

  // Trigger Email Simulation Modal
  const handleOpenEmailReminder = (alert: AlertItem) => {
    setSelectedAlert(alert);
    setSendSuccess(false);
    setIsSending(false);

    // Build default subject & template
    const relativeText = alert.status === 'overdue' 
      ? `vadesi ${alert.daysDiff} gün geciken` 
      : `vadesine ${Math.abs(alert.daysDiff)} gün kalan`;

    const subject = `[Bakiye Hatırlatma] ${alert.title} Ödeme Bilgilendirmesi`;
    
    let docType = 'belge';
    if (alert.type === 'payment_in') docType = 'çek/senet tahsilatı';
    if (alert.type === 'payment_out') docType = 'çek/senet ödemesi';
    if (alert.type === 'waybill_pending') docType = 'sevk irsaliyesi faturası';
    if (alert.type === 'recurring_invoice') docType = 'tekrarlayan ödeme planı';

    const body = `Sayın Yetkili,\n\n` +
      `${alert.cariName} ile olan cari hesabımızda, ${relativeText} ve kayıtlarımızda açık görünen detaylar aşağıda belirtilmiştir:\n\n` +
      `📌 Belge/Eylem: ${alert.title}\n` +
      `💰 Tutar: ${alert.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺\n` +
      `📅 Vade Tarihi: ${alert.dueDate.split('-').reverse().join('.')}\n` +
      `📝 Açıklama: ${alert.description}\n\n` +
      `Bu bilgilendirme mutabakat ve cari ödeme akışı doğruluğu sağlamak amacıyla otomatik mühürlü olarak oluşturulmuştur. Ödemenin gerçekleşmesi veya gerekli faturalandırmanın yapılması hususunu bilgilerinize rica ederiz.\n\n` +
      `Saygılarımızla,\n` +
      `Finans ve Cari Operasyon Departmanı\n` +
      `Şirketiniz Ltd. Şti.`;

    setEmailSubject(subject);
    setEmailBody(body);
    setShowEmailModal(true);
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlert) return;

    setIsSending(true);

    // Simulate sending time
    setTimeout(() => {
      setIsSending(false);
      setSendSuccess(true);

      // Log into Audit Trail
      onLogActivity(
        'E-posta Hatırlatma',
        `"${selectedAlert.cariName}" muhatabına ${selectedAlert.amount.toLocaleString('tr-TR')} ₺ tutarlı ${selectedAlert.title} için e-posta hatırlatması gönderildi.`,
        selectedStaff
      );

      // Show toast / status close in 1.5s
      setTimeout(() => {
        setShowEmailModal(false);
        setSelectedAlert(null);
      }, 1500);
    }, 1200);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-4" id="dashboard-notification-center">
      
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
            <Bell className="h-5 w-5 animate-bounce" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              Mali Uyarı ve Akıllı Bildirim Sistemi (7 Günlük Vade)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Vadesi geçen ödemeler, bekleyen irsaliyelerin yasal 7 günlük fatura limitleri ve yaklaşan nakit akışı kontrolleri.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 self-start sm:self-center">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeFilter === 'all' 
                ? 'bg-slate-800 text-white' 
                : 'bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            Tümü ({allAlerts.length})
          </button>
          <button
            onClick={() => setActiveFilter('overdue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeFilter === 'overdue' 
                ? 'bg-rose-600 text-white' 
                : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
            }`}
          >
            Gecikenler ({overdueCount})
          </button>
          <button
            onClick={() => setActiveFilter('upcoming')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeFilter === 'upcoming' 
                ? 'bg-amber-600 text-white' 
                : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
            }`}
          >
            Yaklaşanlar ({upcomingCount})
          </button>
        </div>
      </div>

      {/* Main List */}
      {filteredAlerts.length === 0 ? (
        <div className="text-center py-8 text-slate-400 text-xs flex flex-col items-center justify-center space-y-2">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <p className="font-semibold text-slate-600">Her şey yolunda!</p>
          <p className="text-[10px] text-slate-400">Gecikmiş bir fatura, irsaliye veya 7 gün içinde vadesi gelen ödeme bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="notification-alerts-grid">
          <AnimatePresence mode="popLayout">
            {filteredAlerts.map((alert) => {
              const isOverdue = alert.status === 'overdue';
              
              // Define specific alert style elements
              let badgeColor = '';
              let cardBorder = '';
              let statusText = '';
              let iconWrapper = null;

              if (isOverdue) {
                badgeColor = 'bg-rose-50 text-rose-700 border-rose-200';
                cardBorder = 'hover:border-rose-300 border-slate-100/80 bg-rose-50/10';
                statusText = `${alert.daysDiff} Gün Gecikti`;
                iconWrapper = <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />;
              } else {
                badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
                cardBorder = 'hover:border-amber-300 border-slate-100/80';
                statusText = `${Math.abs(alert.daysDiff)} Gün Kaldı`;
                iconWrapper = <Clock className="h-4.5 w-4.5 text-amber-600" />;
              }

              return (
                <motion.div
                  key={alert.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className={`bg-white border rounded-2xl p-4.5 shadow-2xs transition-all flex flex-col justify-between space-y-3.5 ${cardBorder}`}
                >
                  {/* Top Row: Type Badge and Due status */}
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border ${badgeColor}`}>
                      {iconWrapper}
                      {statusText}
                    </span>

                    <span className="text-[10px] font-mono text-slate-400">
                      Vade: {alert.dueDate.split('-').reverse().join('.')}
                    </span>
                  </div>

                  {/* Document Title & Description */}
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{alert.title}</h4>
                    <p className="text-[11px] font-bold text-indigo-700 truncate">{alert.cariName}</p>
                    <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed" title={alert.description}>
                      {alert.description}
                    </p>
                  </div>

                  {/* Footer Tutar and Action */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Tutar</span>
                      <span className="text-sm font-extrabold text-slate-800">
                        {alert.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                    </div>

                    <button
                      onClick={() => handleOpenEmailReminder(alert)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      E-Posta Gönder
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* --- EMAIL REMINDER MODAL (Simulated via overlay) --- */}
      <AnimatePresence>
        {showEmailModal && selectedAlert && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-3xl w-full max-w-2xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Akıllı E-Posta Mutabakat ve Bakiye Hatırlatıcı</h3>
                    <p className="text-[10px] text-slate-300">Yasal uyarı ve borç/alacak takibi için anında mutabakat mektubu gönderimi.</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSendEmail} className="p-6 space-y-4 flex-1">
                
                {/* Meta Inputs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Sender Select */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Gönderen Personel</label>
                    <select
                      value={selectedStaff}
                      onChange={(e) => setSelectedStaff(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                    >
                      {STAFF_NAMES.map((name, idx) => (
                        <option key={idx} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Recipient Email Info */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Alıcı E-Posta (Müşteri/Tedarikçi)</label>
                    <input
                      type="email"
                      value={selectedAlert.cariEmail}
                      disabled
                      className="w-full text-xs bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Email Subject */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">E-Posta Konusu (Subject)</label>
                  <input
                    type="text"
                    required
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Email Body Textarea */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mektup İçeriği</label>
                    <span className="text-[9px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-bold uppercase">Akıllı Şablon</span>
                  </div>
                  <textarea
                    rows={10}
                    required
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed resize-none"
                  />
                </div>

                {/* Simulated Notification Box */}
                <div className="p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-start gap-2.5 text-[11px] text-indigo-800">
                  <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                  <p className="leading-normal">
                    <strong>Gönderim İpuçları:</strong> "E-Posta Gönder" butonuna bastığınızda, sistem arka planda SMTP simülasyonu yapacak ve bu işlemi IP damgasıyla <strong>Güvenlik ve Denetim Günlüğü</strong> (Audit Trail) paneline mühürlü olarak kaydedecektir.
                  </p>
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowEmailModal(false)}
                    className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Vazgeç
                  </button>

                  <button
                    type="submit"
                    disabled={isSending || sendSuccess}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-md cursor-pointer ${
                      sendSuccess 
                        ? 'bg-emerald-600' 
                        : isSending 
                          ? 'bg-indigo-500 cursor-not-allowed' 
                          : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg active:scale-95'
                    }`}
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Gönderiliyor...
                      </>
                    ) : sendSuccess ? (
                      <>
                        <Check className="h-4 w-4" />
                        Gönderildi!
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Hatırlatma E-Postasını Gönder
                      </>
                    )}
                  </button>
                </div>

              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
