import React, { useState, useEffect } from 'react';
import { Cari, Transaction, Waybill, RecurringInvoice, EMutabakat, ActivityLog, TrashItem, StockItem } from './types';
import { INITIAL_CARIS, INITIAL_TRANSACTIONS } from './data/mockData';
import { 
  auth, 
  db, 
  onAuthStateChanged, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  onSnapshot, 
  writeBatch,
  signOut 
} from './firebase';
import LoginScreen from './components/LoginScreen';
import CariList from './components/CariList';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import Reports from './components/Reports';
import CariDetail from './components/CariDetail';
import InvoiceModal from './components/InvoiceModal';
import DashboardNotifications from './components/DashboardNotifications';
import ConstructionManager from './components/ConstructionManager';
import SifirEgitimDashboard from './components/SifirEgitimDashboard';
import AIChatBot from './components/AIChatBot';
import StockTracker from './components/StockTracker';
import { SalesModule, ExpensesModule, CashBankModule } from './components/FinanceModules';
import { SettingsModule } from './components/SettingsModule';

// Initial values for advanced features
const INITIAL_WAYBILLS: Waybill[] = [
  { id: 'w1', cariId: 'c2', documentNo: 'IRS202600012', date: '2026-06-10', description: '50 Kutu Çizim Cetveli ve Teknik Kalem', amount: 4800, status: 'invoiced', invoiceNumber: 'FT-2026-1012', createdAt: '2026-06-10T10:00:00.000Z' },
  { id: 'w2', cariId: 'c1', documentNo: 'IRS202600015', date: '2026-06-18', description: '15 Ton Çimento Sevkiyatı', amount: 18500, status: 'pending', createdAt: '2026-06-18T14:30:00.000Z' },
  { id: 'w3', cariId: 'c2', documentNo: 'IRS202600018', date: '2026-06-22', description: 'Şantiye Denetim Hizmet Raporu Çıktıları', amount: 1500, status: 'pending', createdAt: '2026-06-22T09:00:00.000Z' }
];

const INITIAL_RECURRING: RecurringInvoice[] = [
  { id: 'r1', cariId: 'c6', name: 'Aylık Merkez Ofis Kirası', category: 'Kira Ödemesi', amount: 15000, paymentType: 'bank_transfer', type: 'expense', interval: 'monthly', nextRunDate: '2026-07-05', lastRunDate: '2026-06-05', isActive: true },
  { id: 'r2', cariId: 'c5', name: 'Aylık Fiber İnternet Ödemesi', category: 'Fatura Ödemesi', amount: 450, paymentType: 'credit_card', type: 'expense', interval: 'monthly', nextRunDate: '2026-07-25', lastRunDate: '2026-05-25', isActive: true }
];

const INITIAL_MUTABAKATS: EMutabakat[] = [
  { id: 'm1', cariId: 'c2', date: '2026-06-01', period: '2026/Mayıs', ourBalance: 85000, status: 'approved', sentAt: '2026-06-01T09:00:00.000Z', respondedAt: '2026-06-02T11:45:00.000Z' },
  { id: 'm2', cariId: 'c1', date: '2026-06-20', period: '2026/Haziran', ourBalance: -45000, status: 'pending', sentAt: '2026-06-20T10:30:00.000Z' }
];

const INITIAL_LOGS: ActivityLog[] = [
  { id: 'log_1', timestamp: '2026-06-23T08:00:00.000Z', user: 'Yönetici (Siz)', action: 'Sistem Girişi', details: 'Güvenli bulut portalına başarılı kimlik doğrulama yapıldı.', ipAddress: '192.168.1.100' },
  { id: 'log_2', timestamp: '2026-06-23T09:15:00.000Z', user: 'Yönetici (Siz)', action: 'Cari Kart Güncelleme', details: 'Yıldız Mimarlık vergi ve risk limiti bilgileri güncellendi.', ipAddress: '192.168.1.100' }
];

// Icons
import { 
  LayoutDashboard, 
  Users, 
  ArrowLeftRight, 
  PieChart, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  DollarSign, 
  Wallet, 
  CreditCard,
  Bell,
  HardDriveUpload,
  HardDriveDownload,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ShieldCheck,
  History,
  Undo2,
  Trash2,
  Search,
  Activity,
  Building2,
  Sparkles,
  Smartphone,
  Zap,
  Boxes,
  FileText,
  Menu,
  ChevronDown,
  ChevronRight,
  Coins,
  LogOut,
  Eye,
  Settings
} from 'lucide-react';

// Simulated Personnel List for Delete Actions Traceability
const STAFF_NAMES = [
  'Sibel Kaya (Muhasebe)',
  'Hakan Çelik (Müşteri İlişkileri)',
  'Ayşe Yılmaz (Finans Sorumlusu)',
  'Yönetici (Siz)'
];

export default function App() {
  // --- STATE ---
  const [currentUser, setCurrentUser] = useState<{
    uid: string;
    email: string;
    name: string;
    role: string;
    tenantId: string;
  } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [caris, setCaris] = useState<Cari[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [waybills, setWaybills] = useState<Waybill[]>([]);
  const [recurringInvoices, setRecurringInvoices] = useState<RecurringInvoice[]>([]);
  const [mutabakats, setMutabakats] = useState<EMutabakat[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'caris' | 'sales' | 'expenses' | 'cashbank' | 'stock' | 'reports' | 'construction' | 'settings'>('dashboard');
  
  // Dynamic company/personal states
  const [dynCompany, setDynCompany] = useState('Merkez Ticaret A.Ş.');
  const [dynPersonal, setDynPersonal] = useState({ fullName: 'Yönetici', email: 'admin@caridefter.com' });

  // 1. Firebase Authentication State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            const profile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: userData.name || 'Kullanıcı',
              role: userData.role || 'Muhasebe',
              tenantId: userData.tenantId || firebaseUser.uid,
            };
            setCurrentUser(profile);
            setDynPersonal({
              fullName: profile.name,
              email: profile.email
            });
            // Fetch company name from tenant if available
            const tenantDocRef = doc(db, 'tenants', profile.tenantId);
            const tenantSnap = await getDoc(tenantDocRef);
            if (tenantSnap.exists()) {
              const tenantData = tenantSnap.data();
              if (tenantData.companyName) {
                setDynCompany(tenantData.companyName);
              }
            }
          } else {
            setCurrentUser(null);
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadDynData = () => {
      if (currentUser) return; // Prioritize cloud config over local storage if logged in
      const savedCompany = localStorage.getItem('cari_settings_company');
      if (savedCompany) {
        try {
          const parsed = JSON.parse(savedCompany);
          if (parsed.companyName) setDynCompany(parsed.companyName);
        } catch(e){}
      }
      const savedPersonal = localStorage.getItem('cari_settings_personal');
      if (savedPersonal) {
        try {
          const parsed = JSON.parse(savedPersonal);
          if (parsed.fullName) {
            setDynPersonal({
              fullName: parsed.fullName,
              email: parsed.email || 'admin@caridefter.com'
            });
          }
        } catch(e){}
      }
    };

    loadDynData();
    window.addEventListener('company_info_updated', loadDynData);
    return () => {
      window.removeEventListener('company_info_updated', loadDynData);
    };
  }, []);
  const [salesSubTab, setSalesSubTab] = useState<'list' | 'add' | 'reports'>('list');
  const [expensesSubTab, setExpensesSubTab] = useState<'list' | 'add' | 'reports'>('list');
  const [cashBankSubTab, setCashBankSubTab] = useState<'summary' | 'cash' | 'bank' | 'checks' | 'notes' | 'cash_report' | 'bank_report' | 'check_report' | 'note_report'>('summary');
  const [reportsSubTab, setReportsSubTab] = useState<'general' | 'cari_custom'>('general');
  const [constructionSubTab, setConstructionSubTab] = useState<'dashboard' | 'hakedis' | 'compare'>('dashboard');
  const [selectedCari, setSelectedCari] = useState<Cari | null>(null);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  
  // Modals
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionModalType, setTransactionModalType] = useState<'income' | 'expense'>('expense');
  const [prefilledCariId, setPrefilledCariId] = useState<string | undefined>(undefined);
  const [viewingInvoiceTx, setViewingInvoiceTx] = useState<Transaction | null>(null);

  // 60-Saniye "Sıfır Eğitim" Sihirbazları ve e-Dönüşüm Durumu
  const [showQuickInvoiceModal, setShowQuickInvoiceModal] = useState(false);
  const [showQuickCariModal, setShowQuickCariModal] = useState(false);
  const [showEDonusumModal, setShowEDonusumModal] = useState(false);
  const [generatedQuickInvoice, setGeneratedQuickInvoice] = useState<any>(null);
  const [gibPingState, setGibPingState] = useState<'idle' | 'testing' | 'success'>('idle');
  
  // App Notifications
  const [backupMessage, setBackupMessage] = useState({ text: '', type: 'success' });
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [portfolioSort, setPortfolioSort] = useState<'near-due' | 'oldest' | 'amount-high'>('near-due');

  // Helper inside component to log actions
  const logActivity = (action: string, details: string, staffName?: string) => {
    const newLog: ActivityLog = {
      id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      user: staffName || (currentUser ? currentUser.name : 'Yönetici (Siz)'),
      action,
      details,
      ipAddress: '192.168.1.54'
    };
    const updated = [newLog, ...activityLogs];
    setActivityLogs(updated);
    localStorage.setItem('cari_system_logs', JSON.stringify(updated));

    if (currentUser) {
      setDoc(doc(db, 'tenants', currentUser.tenantId, 'activityLogs', newLog.id), newLog);
    }
  };

  // --- LOCAL STORAGE EFFECTS ---
  useEffect(() => {
    if (currentUser) return; // Skip if logged in (Firestore takes care of it)

    const savedCaris = localStorage.getItem('cari_system_caris');
    const savedTransactions = localStorage.getItem('cari_system_transactions');
    const savedWaybills = localStorage.getItem('cari_system_waybills');
    const savedRecurring = localStorage.getItem('cari_system_recurring');
    const savedMutabakats = localStorage.getItem('cari_system_mutabakats');
    const savedLogs = localStorage.getItem('cari_system_logs');
    const savedTrash = localStorage.getItem('cari_system_trash');

    if (savedCaris) {
      setCaris(JSON.parse(savedCaris));
    } else {
      setCaris(INITIAL_CARIS);
      localStorage.setItem('cari_system_caris', JSON.stringify(INITIAL_CARIS));
    }

    if (savedTransactions) {
      setTransactions(JSON.parse(savedTransactions));
    } else {
      setTransactions(INITIAL_TRANSACTIONS);
      localStorage.setItem('cari_system_transactions', JSON.stringify(INITIAL_TRANSACTIONS));
    }

    if (savedWaybills) {
      setWaybills(JSON.parse(savedWaybills));
    } else {
      setWaybills(INITIAL_WAYBILLS);
      localStorage.setItem('cari_system_waybills', JSON.stringify(INITIAL_WAYBILLS));
    }

    if (savedRecurring) {
      setRecurringInvoices(JSON.parse(savedRecurring));
    } else {
      setRecurringInvoices(INITIAL_RECURRING);
      localStorage.setItem('cari_system_recurring', JSON.stringify(INITIAL_RECURRING));
    }

    if (savedMutabakats) {
      setMutabakats(JSON.parse(savedMutabakats));
    } else {
      setMutabakats(INITIAL_MUTABAKATS);
      localStorage.setItem('cari_system_mutabakats', JSON.stringify(INITIAL_MUTABAKATS));
    }

    if (savedLogs) {
      setActivityLogs(JSON.parse(savedLogs));
    } else {
      setActivityLogs(INITIAL_LOGS);
      localStorage.setItem('cari_system_logs', JSON.stringify(INITIAL_LOGS));
    }

    if (savedTrash) {
      setTrashItems(JSON.parse(savedTrash));
    } else {
      setTrashItems([]);
      localStorage.setItem('cari_system_trash', JSON.stringify([]));
    }

    const savedStock = localStorage.getItem('cari_system_stock');
    if (savedStock) {
      setStockItems(JSON.parse(savedStock));
    } else {
      const initialStock: StockItem[] = [
        { id: 'st1', code: 'STK-001', name: 'Profil Demir (6m)', unit: 'Adet', quantity: 150, purchasePrice: 450, salePrice: 620, minLevel: 10, createdAt: new Date().toISOString() },
        { id: 'st2', code: 'STK-002', name: 'Çimento (50 kg)', unit: 'Adet', quantity: 240, purchasePrice: 125, salePrice: 180, minLevel: 20, createdAt: new Date().toISOString() },
        { id: 'st3', code: 'STK-003', name: 'Beton Çivisi (Koli)', unit: 'Koli', quantity: 18, purchasePrice: 85, salePrice: 140, minLevel: 5, createdAt: new Date().toISOString() }
      ];
      setStockItems(initialStock);
      localStorage.setItem('cari_system_stock', JSON.stringify(initialStock));
    }
  }, [currentUser]);

  // --- FIRESTORE REAL-TIME SYNC ---
  useEffect(() => {
    if (!currentUser) return;
    const tenantId = currentUser.tenantId;

    // 1. Caris sync
    const unsubCaris = onSnapshot(collection(db, 'tenants', tenantId, 'caris'), (snapshot) => {
      const items: Cari[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Cari);
      });
      if (items.length > 0) {
        setCaris(items);
        localStorage.setItem('cari_system_caris', JSON.stringify(items));
      } else {
        INITIAL_CARIS.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'caris', item.id), item);
        });
        setCaris(INITIAL_CARIS);
      }
    });

    // 2. Transactions sync
    const unsubTransactions = onSnapshot(collection(db, 'tenants', tenantId, 'transactions'), (snapshot) => {
      const items: Transaction[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Transaction);
      });
      if (items.length > 0) {
        setTransactions(items);
        localStorage.setItem('cari_system_transactions', JSON.stringify(items));
      } else {
        INITIAL_TRANSACTIONS.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'transactions', item.id), item);
        });
        setTransactions(INITIAL_TRANSACTIONS);
      }
    });

    // 3. Waybills sync
    const unsubWaybills = onSnapshot(collection(db, 'tenants', tenantId, 'waybills'), (snapshot) => {
      const items: Waybill[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Waybill);
      });
      if (items.length > 0) {
        setWaybills(items);
        localStorage.setItem('cari_system_waybills', JSON.stringify(items));
      } else {
        INITIAL_WAYBILLS.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'waybills', item.id), item);
        });
        setWaybills(INITIAL_WAYBILLS);
      }
    });

    // 4. Recurring invoices sync
    const unsubRecurring = onSnapshot(collection(db, 'tenants', tenantId, 'recurringInvoices'), (snapshot) => {
      const items: RecurringInvoice[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as RecurringInvoice);
      });
      if (items.length > 0) {
        setRecurringInvoices(items);
        localStorage.setItem('cari_system_recurring', JSON.stringify(items));
      } else {
        INITIAL_RECURRING.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'recurringInvoices', item.id), item);
        });
        setRecurringInvoices(INITIAL_RECURRING);
      }
    });

    // 5. Mutabakats sync
    const unsubMutabakats = onSnapshot(collection(db, 'tenants', tenantId, 'mutabakats'), (snapshot) => {
      const items: EMutabakat[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as EMutabakat);
      });
      if (items.length > 0) {
        setMutabakats(items);
        localStorage.setItem('cari_system_mutabakats', JSON.stringify(items));
      } else {
        INITIAL_MUTABAKATS.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'mutabakats', item.id), item);
        });
        setMutabakats(INITIAL_MUTABAKATS);
      }
    });

    // 6. Activity logs sync
    const unsubLogs = onSnapshot(collection(db, 'tenants', tenantId, 'activityLogs'), (snapshot) => {
      const items: ActivityLog[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as ActivityLog);
      });
      if (items.length > 0) {
        setActivityLogs(items);
        localStorage.setItem('cari_system_logs', JSON.stringify(items));
      } else {
        INITIAL_LOGS.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'activityLogs', item.id), item);
        });
        setActivityLogs(INITIAL_LOGS);
      }
    });

    // 7. Trash items sync
    const unsubTrash = onSnapshot(collection(db, 'tenants', tenantId, 'trashItems'), (snapshot) => {
      const items: TrashItem[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as TrashItem);
      });
      setTrashItems(items);
      localStorage.setItem('cari_system_trash', JSON.stringify(items));
    });

    // 8. Stock items sync
    const unsubStock = onSnapshot(collection(db, 'tenants', tenantId, 'stockItems'), (snapshot) => {
      const items: StockItem[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as StockItem);
      });
      if (items.length > 0) {
        setStockItems(items);
        localStorage.setItem('cari_system_stock', JSON.stringify(items));
      } else {
        const initialStock: StockItem[] = [
          { id: 'st1', code: 'STK-001', name: 'Profil Demir (6m)', unit: 'Adet', quantity: 150, purchasePrice: 450, salePrice: 620, minLevel: 10, createdAt: new Date().toISOString() },
          { id: 'st2', code: 'STK-002', name: 'Çimento (50 kg)', unit: 'Adet', quantity: 240, purchasePrice: 125, salePrice: 180, minLevel: 20, createdAt: new Date().toISOString() },
          { id: 'st3', code: 'STK-003', name: 'Beton Çivisi (Koli)', unit: 'Koli', quantity: 18, purchasePrice: 85, salePrice: 140, minLevel: 5, createdAt: new Date().toISOString() }
        ];
        initialStock.forEach(item => {
          setDoc(doc(db, 'tenants', tenantId, 'stockItems', item.id), item);
        });
        setStockItems(initialStock);
      }
    });

    return () => {
      unsubCaris();
      unsubTransactions();
      unsubWaybills();
      unsubRecurring();
      unsubMutabakats();
      unsubLogs();
      unsubTrash();
      unsubStock();
    };
  }, [currentUser]);

  // Synchronize state from localStorage when returning to dashboard or tabs change (only when offline)
  useEffect(() => {
    if (currentUser) return;
    if (!selectedCari) {
      const savedWaybills = localStorage.getItem('cari_system_waybills');
      const savedRecurring = localStorage.getItem('cari_system_recurring');
      const savedTransactions = localStorage.getItem('cari_system_transactions');
      
      if (savedWaybills) setWaybills(JSON.parse(savedWaybills));
      if (savedRecurring) setRecurringInvoices(JSON.parse(savedRecurring));
      if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    }
  }, [selectedCari, activeTab, currentUser]);

  const saveCarisToStorage = (newCaris: Cari[]) => {
    setCaris(newCaris);
    localStorage.setItem('cari_system_caris', JSON.stringify(newCaris));
  };

  const saveTransactionsToStorage = (newTransactions: Transaction[]) => {
    setTransactions(newTransactions);
    localStorage.setItem('cari_system_transactions', JSON.stringify(newTransactions));
  };

  const saveStockToStorage = (newStock: StockItem[]) => {
    setStockItems(newStock);
    localStorage.setItem('cari_system_stock', JSON.stringify(newStock));
  };

  const handleAddStockItem = (item: Omit<StockItem, 'id' | 'createdAt'>) => {
    const newItem: StockItem = {
      ...item,
      id: 'st_' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    const updated = [...stockItems, newItem];
    saveStockToStorage(updated);
    logActivity('Stok Tanımlama', `${item.name} (${item.code}) ürünü yeni stok kartı olarak eklendi.`);

    if (currentUser) {
      setDoc(doc(db, 'tenants', currentUser.tenantId, 'stockItems', newItem.id), newItem);
    }
  };

  const handleUpdateStockItem = (id: string, updates: Partial<StockItem>) => {
    const updated = stockItems.map(item => item.id === id ? { ...item, ...updates } : item);
    saveStockToStorage(updated);
    const item = stockItems.find(i => i.id === id);
    if (item) {
      logActivity('Stok Güncelleme', `${item.name} ürünü stok hareketi veya bilgileri güncellendi.`);
    }

    if (currentUser) {
      updateDoc(doc(db, 'tenants', currentUser.tenantId, 'stockItems', id), updates);
    }
  };

  const handleDeleteStockItem = (id: string) => {
    const item = stockItems.find(i => i.id === id);
    const updated = stockItems.filter(item => item.id !== id);
    saveStockToStorage(updated);
    if (item) {
      logActivity('Stok Kartı Silme', `${item.name} ürünü stok listesinden kaldırıldı.`);
    }

    if (currentUser) {
      deleteDoc(doc(db, 'tenants', currentUser.tenantId, 'stockItems', id));
    }
  };

  const saveWaybillsToStorage = (newWaybills: Waybill[]) => {
    setWaybills(newWaybills);
    localStorage.setItem('cari_system_waybills', JSON.stringify(newWaybills));
  };

  const saveRecurringToStorage = (newRecurring: RecurringInvoice[]) => {
    setRecurringInvoices(newRecurring);
    localStorage.setItem('cari_system_recurring', JSON.stringify(newRecurring));
  };

  const saveMutabakatsToStorage = (newMutabakats: EMutabakat[]) => {
    setMutabakats(newMutabakats);
    localStorage.setItem('cari_system_mutabakats', JSON.stringify(newMutabakats));
  };

  // --- HANDLERS ---
  
  // 1. Add Cari Card
  const handleAddCari = (newCariData: Omit<Cari, 'id' | 'createdAt'>) => {
    const newCari: Cari = {
      ...newCariData,
      id: 'c_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    const updated = [...caris, newCari];
    saveCarisToStorage(updated);

    if (currentUser) {
      setDoc(doc(db, 'tenants', currentUser.tenantId, 'caris', newCari.id), newCari);
    }
  };

  // 2. Delete Cari Card (Moves to recycling bin)
  const handleDeleteCari = (id: string) => {
    const deletedCari = caris.find(c => c.id === id);
    if (!deletedCari) return;

    const staff = currentUser ? currentUser.name : STAFF_NAMES[Math.floor(Math.random() * STAFF_NAMES.length)];
    
    // Save to Trash Item
    const trashItem: TrashItem = {
      id: 'trash_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      type: 'cari',
      originalId: id,
      name: `${deletedCari.name} (${deletedCari.type === 'customer' ? 'Müşteri' : 'Tedarikçi'} Cari Kartı)`,
      deletedBy: staff,
      deletedAt: new Date().toISOString(),
      payload: JSON.stringify(deletedCari)
    };

    const newTrash = [trashItem, ...trashItems];
    setTrashItems(newTrash);
    localStorage.setItem('cari_system_trash', JSON.stringify(newTrash));

    // Re-link transactions of this deleted Cari to the General company expense cari 'c6'
    const updatedTransactions = transactions.map(t => {
      if (t.cariId === id) {
        return { ...t, cariId: 'c6' }; // Move to General Cari
      }
      return t;
    });
    
    const updatedCaris = caris.filter(c => c.id !== id);
    
    saveCarisToStorage(updatedCaris);
    saveTransactionsToStorage(updatedTransactions);

    logActivity(
      'Cari Kart Arşivleme (Silme)', 
      `"${deletedCari.name}" cari kartı ${staff} tarafından silindi ve Çöp Kutusu'na taşındı.`
    );

    if (currentUser) {
      const tenantId = currentUser.tenantId;
      deleteDoc(doc(db, 'tenants', tenantId, 'caris', id));
      setDoc(doc(db, 'tenants', tenantId, 'trashItems', trashItem.id), trashItem);

      const batch = writeBatch(db);
      updatedTransactions.forEach(t => {
        if (t.cariId === 'c6' && transactions.find(orig => orig.id === t.id)?.cariId === id) {
          batch.update(doc(db, 'tenants', tenantId, 'transactions', t.id), { cariId: 'c6' });
        }
      });
      batch.commit().catch(err => console.error('Error committing transactions re-link batch:', err));
    }
    
    if (selectedCari && selectedCari.id === id) {
      setSelectedCari(null);
    }
  };

  // 3. Add Transaction
  const handleAddTransaction = (newTxData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...newTxData,
      id: 't_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    const updated = [newTx, ...transactions];
    saveTransactionsToStorage(updated);

    let updatedStockItems: StockItem[] = [];

    // Otomatik stok takibi güncellemesi
    if (newTx.stockCode && newTx.quantity) {
      const stockCodeToFind = newTx.stockCode;
      const amountToChange = newTx.type === 'expense' ? newTx.quantity : -newTx.quantity;
      
      updatedStockItems = stockItems.map(item => {
        if (item.code === stockCodeToFind) {
          const updatedQty = Math.max(0, item.quantity + amountToChange);
          return {
            ...item,
            quantity: updatedQty,
            purchasePrice: newTx.type === 'expense' ? (newTx.amount / newTx.quantity) : item.purchasePrice,
            salePrice: newTx.type === 'income' ? (newTx.amount / newTx.quantity) : item.salePrice
          };
        }
        return item;
      });
      setStockItems(updatedStockItems);
      localStorage.setItem('cari_system_stock', JSON.stringify(updatedStockItems));
    }

    if (currentUser) {
      const tenantId = currentUser.tenantId;
      setDoc(doc(db, 'tenants', tenantId, 'transactions', newTx.id), newTx);
      if (newTx.stockCode && newTx.quantity && updatedStockItems.length > 0) {
        const stockToUpdate = updatedStockItems.find(s => s.code === newTx.stockCode);
        if (stockToUpdate) {
          setDoc(doc(db, 'tenants', tenantId, 'stockItems', stockToUpdate.id), stockToUpdate);
        }
      }
    }
  };

  // 4. Delete Transaction (Moves to recycling bin)
  const handleDeleteTransaction = (id: string) => {
    const deletedTx = transactions.find(t => t.id === id);
    if (!deletedTx) return;

    const staff = currentUser ? currentUser.name : STAFF_NAMES[Math.floor(Math.random() * STAFF_NAMES.length)];

    const trashItem: TrashItem = {
      id: 'trash_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      type: 'transaction',
      originalId: id,
      name: `${deletedTx.amount.toLocaleString('tr-TR')} TL tutarında ${deletedTx.type === 'income' ? 'Alacak' : 'Borç'} Hareketi (${deletedTx.category})`,
      deletedBy: staff,
      deletedAt: new Date().toISOString(),
      payload: JSON.stringify(deletedTx)
    };

    const newTrash = [trashItem, ...trashItems];
    setTrashItems(newTrash);
    localStorage.setItem('cari_system_trash', JSON.stringify(newTrash));

    const updated = transactions.filter(t => t.id !== id);
    saveTransactionsToStorage(updated);

    logActivity(
      'İşlem Silme', 
      `${deletedTx.amount.toLocaleString('tr-TR')} TL değerli işlem kaydı ${staff} tarafından silindi ve Çöp Kutusu'na taşındı.`
    );

    if (currentUser) {
      const tenantId = currentUser.tenantId;
      deleteDoc(doc(db, 'tenants', tenantId, 'transactions', id));
      setDoc(doc(db, 'tenants', tenantId, 'trashItems', trashItem.id), trashItem);
    }
  };

  const handleUpdateTransaction = (id: string, updates: Partial<Transaction>) => {
    const updated = transactions.map(t => t.id === id ? { ...t, ...updates } : t);
    saveTransactionsToStorage(updated);
    logActivity('İşlem Güncelleme', 'Bir cari hareket kaydı güncellendi.');

    if (currentUser) {
      updateDoc(doc(db, 'tenants', currentUser.tenantId, 'transactions', id), updates);
    }
  };

  // Trash Restoration & Purge Actions
  const handleRestoreTrashItem = (trashId: string) => {
    const item = trashItems.find(t => t.id === trashId);
    if (!item) return;

    let restoredCari: Cari | null = null;
    let restoredTx: Transaction | null = null;

    if (item.type === 'cari') {
      restoredCari = JSON.parse(item.payload) as Cari;
      // Avoid duplicate IDs
      if (caris.some(c => c.id === restoredCari!.id)) {
        restoredCari.id = 'c_' + Date.now();
      }
      const updatedCaris = [...caris, restoredCari];
      saveCarisToStorage(updatedCaris);
      logActivity('Güvenli Geri Yükleme', `"${restoredCari.name}" cari kartı Çöp Kutusu'ndan başarıyla geri yüklendi.`);
    } else if (item.type === 'transaction') {
      restoredTx = JSON.parse(item.payload) as Transaction;
      if (transactions.some(t => t.id === restoredTx!.id)) {
        restoredTx.id = 't_' + Date.now();
      }
      const updatedTx = [restoredTx, ...transactions];
      saveTransactionsToStorage(updatedTx);
      logActivity('Güvenli Geri Yükleme', `${restoredTx.amount.toLocaleString('tr-TR')} TL değerli mali işlem kaydı Çöp Kutusu'ndan başarıyla kurtarıldı.`);
    }

    const updatedTrash = trashItems.filter(t => t.id !== trashId);
    setTrashItems(updatedTrash);
    localStorage.setItem('cari_system_trash', JSON.stringify(updatedTrash));
    
    setBackupMessage({ text: 'Kayıt başarıyla geri yüklendi!', type: 'success' });
    setTimeout(() => setBackupMessage({ text: '', type: 'success' }), 3000);

    if (currentUser) {
      const tenantId = currentUser.tenantId;
      deleteDoc(doc(db, 'tenants', tenantId, 'trashItems', trashId));
      if (item.type === 'cari' && restoredCari) {
        setDoc(doc(db, 'tenants', tenantId, 'caris', restoredCari.id), restoredCari);
      } else if (item.type === 'transaction' && restoredTx) {
        setDoc(doc(db, 'tenants', tenantId, 'transactions', restoredTx.id), restoredTx);
      }
    }
  };

  const handlePermanentlyDeleteTrashItem = (trashId: string) => {
    if (confirm('Bu kaydı KALICI olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
      const updatedTrash = trashItems.filter(t => t.id !== trashId);
      setTrashItems(updatedTrash);
      localStorage.setItem('cari_system_trash', JSON.stringify(updatedTrash));
      
      logActivity('Kalıcı İmha', 'Bir kayıt Çöp Kutusu\'ndan kalıcı olarak silindi ve imha edildi.');
      setBackupMessage({ text: 'Kayıt kalıcı olarak imha edildi.', type: 'error' });
      setTimeout(() => setBackupMessage({ text: '', type: 'success' }), 3000);

      if (currentUser) {
        deleteDoc(doc(db, 'tenants', currentUser.tenantId, 'trashItems', trashId));
      }
    }
  };

  // 4b. Update Document Status (for check/note)
  const handleUpdateDocumentStatus = (txId: string, newStatus: 'portfolio' | 'endorsed' | 'collected' | 'paid' | 'unpaid') => {
    const updated = transactions.map(t => {
      if (t.id === txId) {
        return { ...t, documentStatus: newStatus };
      }
      return t;
    });
    saveTransactionsToStorage(updated);
    
    setBackupMessage({ text: 'Evrak durumu başarıyla güncellendi.', type: 'success' });
    setTimeout(() => setBackupMessage({ text: '', type: 'success' }), 3000);

    if (currentUser) {
      updateDoc(doc(db, 'tenants', currentUser.tenantId, 'transactions', txId), { documentStatus: newStatus });
    }
  };

  // 5. Open transaction form prefilled for a Cari
  const handleOpenTransactionWithCari = (cariId: string) => {
    setPrefilledCariId(cariId);
    setShowTransactionModal(true);
  };

  // --- DATA BACKUP & RESTORE UTILITY ---
  const handleExportBackup = () => {
    try {
      const dataStr = JSON.stringify({ caris, transactions }, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Cari_Hesap_Yedek_${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setBackupMessage({ text: 'Veriler başarıyla dosyaya yedeklendi.', type: 'success' });
      setTimeout(() => setBackupMessage({ text: '', type: 'success' }), 4000);
    } catch (err) {
      setBackupMessage({ text: 'Yedekleme sırasında bir hata oluştu.', type: 'error' });
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.caris && Array.isArray(data.caris) && data.transactions && Array.isArray(data.transactions)) {
          saveCarisToStorage(data.caris);
          saveTransactionsToStorage(data.transactions);
          setBackupMessage({ text: 'Yedek dosyasındaki cari kayıtlar ve işlemler başarıyla geri yüklendi!', type: 'success' });
          setTimeout(() => setBackupMessage({ text: '', type: 'success' }), 5000);
        } else {
          setFormAndBackupError('Dosya formatı uyumsuz veya geçersiz veri içeriyor.');
        }
      } catch (err) {
        setFormAndBackupError('Yedek dosyası okunamadı. Lütfen geçerli bir yedek .json dosyası seçin.');
      }
    };
    reader.readAsText(file);
  };

  const setFormAndBackupError = (msg: string) => {
    setBackupMessage({ text: msg, type: 'error' });
    setTimeout(() => setBackupMessage({ text: '', type: 'error' }), 5000);
  };

  // --- CORE METRICS CALCULATIONS ---
  const totalGelir = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalGider = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netCariBakiye = totalGelir - totalGider;

  // Cash on hand vs Bank deposits
  const cashHandTotal = transactions.filter(t => t.paymentType === 'cash_hand');
  const cashIn = cashHandTotal.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const cashOut = cashHandTotal.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const activeNakitKasa = cashIn - cashOut;

  const bankDepositTotal = transactions.filter(t => t.paymentType === 'bank_transfer' || t.paymentType === 'credit_card');
  const bankIn = bankDepositTotal.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const bankOut = bankDepositTotal.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const activeBankaHesap = bankIn - bankOut;

  // Çek & Senet Portföy Metrikleri
  const activeChecksReceivable = transactions
    .filter(t => t && t.paymentType === 'check_receivable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const activeChecksPayable = transactions
    .filter(t => t && t.paymentType === 'check_payable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const activeNotesReceivable = transactions
    .filter(t => t && t.paymentType === 'note_receivable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const activeNotesPayable = transactions
    .filter(t => t && t.paymentType === 'note_payable' && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  // Specific Debts and Receivables Alert list (All Caris)
  // Calculate total money outstanding, including pending checks and notes
  const getPersonalDebtsList = () => {
    // Exclude general company expenses cari c6
    return caris.filter(c => c.id !== 'c6').map(cari => {
      const txs = transactions.filter(t => t.cariId === cari.id);
      const income = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      const pendingReceivables = txs
        .filter(t => t && (t.paymentType === 'check_receivable' || t.paymentType === 'note_receivable') && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
        .reduce((sum, t) => sum + t.amount, 0);
      const pendingPayables = txs
        .filter(t => t && (t.paymentType === 'check_payable' || t.paymentType === 'note_payable') && (t.documentStatus === 'portfolio' || t.documentStatus === 'unpaid'))
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        ...cari,
        balance: income - expense,
        pendingReceivables,
        pendingPayables
      };
    }).filter(item => item.balance !== 0 || item.pendingReceivables !== 0 || item.pendingPayables !== 0);
  };

  const activeDebts = getPersonalDebtsList();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center font-sans" id="auth-loading-overlay">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="h-12 w-12 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"></div>
          <p className="text-sm font-semibold text-slate-300">Cari Defter Bulut Sistemi yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen 
        onLoginSuccess={(profile) => {
          setCurrentUser(profile);
          setDynPersonal({
            fullName: profile.name,
            email: profile.email
          });
        }} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col md:flex-row font-sans" id="app-root">
      
      {/* 1. Left Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col md:sticky md:top-0 md:h-screen shrink-0 border-r border-slate-800" id="main-navigation">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0">
              <ArrowLeftRight className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-none">MODERN PORTAL</span>
              <span className="text-sm font-extrabold text-white tracking-tight font-display">Cari Defter</span>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto" id="nav-tabs">
          <button
            id="tab-dashboard"
            onClick={() => { setActiveTab('dashboard'); setSelectedCari(null); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'dashboard' && !selectedCari
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Özet Panel</span>
          </button>

          <button
            id="tab-caris"
            onClick={() => { setActiveTab('caris'); setSelectedCari(null); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'caris' || selectedCari
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Cari Kartlar</span>
          </button>

          <div className="space-y-1">
            <button
              id="tab-sales"
              onClick={() => { setActiveTab('sales'); setSelectedCari(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'sales'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <ArrowUpRight className="h-4 w-4 text-emerald-400" />
              <span>Satışlar</span>
            </button>
            {activeTab === 'sales' && (
              <div className="pl-6 space-y-1 mt-1 mb-2">
                <button
                  onClick={() => setSalesSubTab('list')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    salesSubTab === 'list' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Satış Faturaları</span>
                </button>
                <button
                  onClick={() => setSalesSubTab('add')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    salesSubTab === 'add' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Yeni Satış Faturası</span>
                </button>
                <button
                  onClick={() => setSalesSubTab('reports')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    salesSubTab === 'reports' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Satış Raporları</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              id="tab-expenses"
              onClick={() => { setActiveTab('expenses'); setSelectedCari(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'expenses'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <ArrowDownRight className="h-4 w-4 text-rose-400" />
              <span>Alış ve Giderler</span>
            </button>
            {activeTab === 'expenses' && (
              <div className="pl-6 space-y-1 mt-1 mb-2">
                <button
                  onClick={() => setExpensesSubTab('list')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    expensesSubTab === 'list' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Gider Faturaları</span>
                </button>
                <button
                  onClick={() => setExpensesSubTab('add')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    expensesSubTab === 'add' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Yeni Gider Faturası</span>
                </button>
                <button
                  onClick={() => setExpensesSubTab('reports')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    expensesSubTab === 'reports' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Gider Raporları</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              id="tab-cashbank"
              onClick={() => { setActiveTab('cashbank'); setSelectedCari(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'cashbank'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Wallet className="h-4 w-4 text-amber-400" />
              <span>Kasa / Banka</span>
            </button>
            {activeTab === 'cashbank' && (
              <div className="pl-6 space-y-1 mt-1 mb-2">
                <button
                  onClick={() => setCashBankSubTab('summary')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'summary' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Kasa & Banka Özet</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('cash')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'cash' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Kasa İşlemleri</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('bank')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'bank' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Banka İşlemleri</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('checks')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'checks' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Çekler</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('notes')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'notes' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Senetler</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('cash_report')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'cash_report' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Kasa Raporu</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('bank_report')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'bank_report' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Banka Raporu</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('check_report')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'check_report' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Çek Raporu</span>
                </button>
                <button
                  onClick={() => setCashBankSubTab('note_report')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    cashBankSubTab === 'note_report' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Senet Raporu</span>
                </button>
              </div>
            )}
          </div>

          <button
            id="tab-stock"
            onClick={() => { setActiveTab('stock'); setSelectedCari(null); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'stock'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Boxes className="h-4 w-4 text-cyan-400" />
            <span>Stok Takibi</span>
          </button>

          <div className="space-y-1">
            <button
              id="tab-reports"
              onClick={() => { setActiveTab('reports'); setSelectedCari(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <PieChart className="h-4 w-4" />
              <span>Raporlama & PDF</span>
            </button>
            {activeTab === 'reports' && (
              <div className="pl-6 space-y-1 mt-1 mb-2">
                <button
                  onClick={() => setReportsSubTab('general')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    reportsSubTab === 'general' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Genel Finansal Rapor</span>
                </button>
                <button
                  onClick={() => setReportsSubTab('cari_custom')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    reportsSubTab === 'cari_custom' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Cari Mutabakat Raporu</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              id="tab-construction"
              onClick={() => { setActiveTab('construction'); setSelectedCari(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'construction'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>Şantiye & Proje</span>
            </button>
            {activeTab === 'construction' && (
              <div className="pl-6 space-y-1 mt-1 mb-2">
                <button
                  onClick={() => setConstructionSubTab('dashboard')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    constructionSubTab === 'dashboard' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Proje & Şantiye Özeti</span>
                </button>
                <button
                  onClick={() => setConstructionSubTab('hakedis')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    constructionSubTab === 'hakedis' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Taşeron Hakediş Takibi</span>
                </button>
                <button
                  onClick={() => setConstructionSubTab('compare')}
                  className={`w-full flex items-center gap-2 py-1.5 px-3 text-[11px] font-bold rounded-lg transition-all text-left cursor-pointer ${
                    constructionSubTab === 'compare' ? 'text-white bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                  }`}
                >
                  <span>- Maliyet Karşılaştırma</span>
                </button>
              </div>
            )}
          </div>

          <button
            id="tab-settings"
            onClick={() => { setActiveTab('settings'); setSelectedCari(null); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 text-left ${
              activeTab === 'settings'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60 bg-transparent'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Ayarlar</span>
          </button>
        </nav>

        {/* Quick Add Button & User Info in Sidebar footer */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <button
            id="top-quick-add-btn"
            onClick={() => { setPrefilledCariId(undefined); setTransactionModalType('expense'); setShowTransactionModal(true); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-600/15 cursor-pointer border-0"
          >
            <Plus className="h-4 w-4" />
            Yeni İşlem Ekle
          </button>
          
          <div className="flex items-center justify-between gap-2 px-2">
            <div className="flex items-center gap-2.5 truncate">
              <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-black text-indigo-400 shrink-0">
                {dynPersonal.fullName ? dynPersonal.fullName.charAt(0).toUpperCase() : 'Y'}
              </div>
              <div className="truncate">
                <p className="text-[11px] font-black text-slate-200 leading-tight">{dynPersonal.fullName}</p>
                <p className="text-[9px] text-slate-500 truncate leading-none">{dynPersonal.email}</p>
              </div>
            </div>
            <button
              onClick={() => {
                signOut(auth);
              }}
              title="Güvenli Çıkış"
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800/40 transition-all border-0 cursor-pointer bg-transparent"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0" id="main-content-section">
        
        {/* Top Sticky bar for Context Title & Time */}
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between sticky top-0 z-35" id="context-header">
          <h1 className="text-sm font-black text-slate-800 tracking-tight uppercase">
            {selectedCari ? `Cari Kart Detayı: ${selectedCari.name}` :
             activeTab === 'dashboard' ? 'Genel Özet Panel' :
             activeTab === 'caris' ? 'Cari Hesap Kartları' :
             activeTab === 'sales' ? 'Satış ve Gelir Yönetimi' :
             activeTab === 'expenses' ? 'Gider ve Maliyet Yönetimi' :
             activeTab === 'cashbank' ? 'Kasa ve Banka Hesapları' :
             activeTab === 'stock' ? 'Stok ve Envanter Takibi' :
             activeTab === 'reports' ? 'Finansal Analiz ve Raporlama' :
             activeTab === 'construction' ? 'Şantiye ve Proje Defteri' : 'Sistem Ayarları'}
          </h1>
          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
            Sistem Tarihi: {new Date().toLocaleDateString('tr-TR')}
          </span>
        </header>

        <div className="flex-1 p-6 md:p-8 overflow-y-auto w-full max-w-full space-y-6">
        
        {/* Backup message banner */}
        {backupMessage.text && (
          <div className={`p-4 rounded-xl mb-6 border flex items-center gap-3 animate-fade-in ${
            backupMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`} id="global-backup-message">
            {backupMessage.type === 'success' ? <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" /> : <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />}
            <span className="text-xs font-semibold">{backupMessage.text}</span>
          </div>
        )}

        {/* --- ROUTING SWITCHBOARD --- */}
        
        {/* A. If a specific Cari ledger is opened */}
        {selectedCari ? (
          <CariDetail
            cari={selectedCari}
            transactions={transactions}
            onBack={() => setSelectedCari(null)}
            onOpenTransactionWithCari={handleOpenTransactionWithCari}
            onDeleteTransaction={handleDeleteTransaction}
            onViewInvoice={setViewingInvoiceTx}
            onAddTransaction={handleAddTransaction}
            tenantId={currentUser?.tenantId}
          />
        ) : (
          
          // Else render standard tab panels
          <>
            {/* PANEL 1: DASHBOARD OVERVIEW */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6" id="panel-dashboard">
                
                {/* SIFIR EĞİTİM & PREDICTIVE CASH FLOW WIDGETS */}
                <SifirEgitimDashboard
                  caris={caris}
                  transactions={transactions}
                  onAddTransaction={handleAddTransaction}
                  onAddCari={handleAddCari}
                  onLogActivity={logActivity}
                  onSetBackupMessage={setBackupMessage}
                  onOpenAIChat={() => setIsAIChatOpen(true)}
                />
                
                {/* Metrics Widget Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-metric-cards">
                  
                  {/* Top-level asset balance */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-all hover:border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">TOPLAM GELİR (TAHSİLATLAR)</span>
                      <span className="text-xl font-bold font-display text-emerald-600 mt-1 block">
                        +{totalGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block">Toplam para girişleri</span>
                    </div>
                    <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-xl text-emerald-600 shrink-0">
                      <ArrowUpRight className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Top-level liability balance */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-all hover:border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">TOPLAM GİDER (ÖDEMELER)</span>
                      <span className="text-xl font-bold font-display text-rose-600 mt-1 block">
                        -{totalGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block">Toplam ödeme çıkışları</span>
                    </div>
                    <div className="p-2.5 bg-rose-50/50 border border-rose-100 rounded-xl text-rose-600 shrink-0">
                      <ArrowDownRight className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Nakit Kasa Balance (Elden alınanlar vs) */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-all hover:border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ELDEN NAKİT KASASI</span>
                      <span className={`text-xl font-bold font-display mt-1 block ${activeNakitKasa >= 0 ? 'text-slate-800' : 'text-rose-700'}`}>
                        {activeNakitKasa.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block">Elden alınan / ödenen nakitler</span>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-600 shrink-0">
                      <Wallet className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Bank Deposit Assets */}
                  <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs flex items-center justify-between transition-all hover:border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">BANKA VE KREDİ KARTI</span>
                      <span className={`text-xl font-bold font-display mt-1 block ${activeBankaHesap >= 0 ? 'text-slate-800' : 'text-rose-700'}`}>
                        {activeBankaHesap.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block">Banka hesabı & kart bakiyesi</span>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-600 shrink-0">
                      <CreditCard className="h-5 w-5" />
                    </div>
                  </div>

                </div>

                {/* --- ÇEK & SENET PORTFÖYÜ VE TAKİP MERKEZİ --- */}
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6" id="check-note-portfolio-dashboard">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100/50 pb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                        Çek & Senet Portföy Yönetim Paneli
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Portföyünüzdeki tüm aktif alacak/borç çeklerini ve senetleri takip edin, vadelerini görün ve durumlarını güncelleyin.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        id="portfolio-sort-dropdown"
                        value={portfolioSort}
                        onChange={(e) => setPortfolioSort(e.target.value as any)}
                        className="bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                      >
                        <option value="near-due">Vadesi En Yakın (Near Due Date)</option>
                        <option value="oldest">En Eski (Oldest)</option>
                        <option value="amount-high">Tutar (Yüksekten Düşüğe)</option>
                      </select>
                      <button
                        onClick={() => { setPrefilledCariId(undefined); setShowTransactionModal(true); }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        Evrak / Çek-Senet Kaydet
                      </button>
                    </div>
                  </div>

                  {/* Portfolio Sub-Metrics Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* 1. Alacak Çekleri */}
                    <div className="bg-amber-50/35 border border-amber-100/50 rounded-xl p-4">
                      <span className="text-[9px] font-extrabold text-amber-600 uppercase tracking-wider block">ALACAK ÇEKLERİ (MÜŞTERİ)</span>
                      <span className="text-base font-extrabold text-amber-800 mt-1 block">
                        {activeChecksReceivable.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[9px] text-amber-500/80 mt-0.5 block">Tahsil bekleyen müşteri çekleri</span>
                    </div>

                    {/* 2. Borç Çekleri */}
                    <div className="bg-orange-50/35 border border-orange-100/50 rounded-xl p-4">
                      <span className="text-[9px] font-extrabold text-orange-600 uppercase tracking-wider block">BORÇ ÇEKLERİ (KENDİ)</span>
                      <span className="text-base font-extrabold text-orange-800 mt-1 block">
                        {activeChecksPayable.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[9px] text-orange-500/80 mt-0.5 block">Ödeme bekleyen kendi çeklerimiz</span>
                    </div>

                    {/* 3. Alacak Senetleri */}
                    <div className="bg-teal-50/35 border border-teal-100/50 rounded-xl p-4">
                      <span className="text-[9px] font-extrabold text-teal-600 uppercase tracking-wider block">ALACAK SENETLERİ (MÜŞTERİ)</span>
                      <span className="text-base font-extrabold text-teal-800 mt-1 block">
                        {activeNotesReceivable.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[9px] text-teal-500/80 mt-0.5 block">Vadesi bekleyen müşteri senetleri</span>
                    </div>

                    {/* 4. Borç Senetleri */}
                    <div className="bg-cyan-50/35 border border-cyan-100/50 rounded-xl p-4">
                      <span className="text-[9px] font-extrabold text-cyan-600 uppercase tracking-wider block">BORÇ SENETLERİ (KENDİ)</span>
                      <span className="text-base font-extrabold text-cyan-800 mt-1 block">
                        {activeNotesPayable.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                      </span>
                      <span className="text-[9px] text-cyan-500/80 mt-0.5 block">Vadesi bekleyen borç senetlerimiz</span>
                    </div>
                  </div>

                  {/* Interactive Ledger of Active Docs */}
                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50/60 border-b border-slate-100 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                          <th className="py-2.5 px-3">Cari Kart</th>
                          <th className="py-2.5 px-3">Tür / Evrak No</th>
                          <th className="py-2.5 px-3">Asıl Borçlu / Keşideci</th>
                          <th className="py-2.5 px-3">Ciro Bilgisi</th>
                          <th className="py-2.5 px-3">Vade Tarihi</th>
                          <th className="py-2.5 px-3 text-right">Tutar</th>
                          <th className="py-2.5 px-3 text-center">Mevcut Durum</th>
                          <th className="py-2.5 px-3 text-center w-[120px]">Durum Güncelle</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-[11px] text-slate-600">
                        {(() => {
                          const filtered = transactions.filter(t => 
                            t && t.paymentType && ['check_receivable', 'check_payable', 'note_receivable', 'note_payable'].includes(t.paymentType)
                          );
                          if (filtered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={8} className="py-8 text-center text-slate-400">
                                  Portföyünüzde henüz kayıtlı aktif çek veya senet bulunmamaktadır. "Yeni İşlem Ekle" butonundan ödeme yöntemini çek veya senet seçerek ekleyebilirsiniz.
                                </td>
                              </tr>
                            );
                          }

                          const sorted = [...filtered].sort((a, b) => {
                            if (portfolioSort === 'near-due') {
                              if (!a.dueDate) return 1;
                              if (!b.dueDate) return -1;
                              return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
                            } else if (portfolioSort === 'oldest') {
                              const timeA = a.date ? new Date(a.date).getTime() : 0;
                              const timeB = b.date ? new Date(b.date).getTime() : 0;
                              return timeA - timeB;
                            } else if (portfolioSort === 'amount-high') {
                              return b.amount - a.amount;
                            }
                            return 0;
                          });

                          return sorted.map(tx => {
                            const relatedCari = caris.find(c => c.id === tx.cariId);
                            
                            // Check if overdue: due date is passed and not settled/collected
                            const isOverdue = tx.dueDate && 
                              (new Date(tx.dueDate).getTime() < Date.now()) &&
                              (tx.documentStatus === 'portfolio' || tx.documentStatus === 'unpaid');

                            // Highlight due date if it's within next 7 days and not collected/paid (and not already overdue)
                            const isNearDue = tx.dueDate && !isOverdue &&
                              ((new Date(tx.dueDate).getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000) &&
                              (tx.documentStatus === 'portfolio' || tx.documentStatus === 'unpaid');

                            return (
                              <tr 
                                key={tx.id} 
                                className={`transition-colors ${
                                  isOverdue 
                                    ? 'bg-rose-50/50 hover:bg-rose-100/60' 
                                    : 'hover:bg-slate-50/40'
                                }`}
                              >
                                <td className="py-2.5 px-3 font-semibold text-slate-800">
                                  {relatedCari ? relatedCari.name : 'Genel Şirket/Bağımsız'}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex flex-col">
                                    <span className="font-bold text-slate-700">
                                      {tx.paymentType === 'check_receivable' && 'Alacak Çeki (Müşteri)'}
                                      {tx.paymentType === 'check_payable' && 'Borç Çeki (Kendi)'}
                                      {tx.paymentType === 'note_receivable' && 'Alacak Senedi'}
                                      {tx.paymentType === 'note_payable' && 'Borç Senedi'}
                                    </span>
                                    <span className="text-[9px] text-slate-400 font-mono">{tx.documentNo || 'No Belirtilmedi'}</span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 italic text-slate-500">
                                  {tx.debtorName || '-'}
                                </td>
                                <td className="py-2.5 px-3 text-slate-500">
                                  {tx.endorserName || '-'}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <div className="flex flex-col gap-1">
                                    <span className={`px-1.5 py-0.5 rounded-md font-bold font-mono text-[10px] w-fit ${
                                      isOverdue
                                        ? 'bg-rose-100 border border-rose-300 text-rose-800'
                                        : isNearDue 
                                          ? 'bg-rose-50 border border-rose-200 text-rose-700 animate-pulse' 
                                          : 'bg-slate-100 text-slate-700'
                                    }`}>
                                      {tx.dueDate ? tx.dueDate.split('-').reverse().join('.') : '-'}
                                    </span>
                                    {isOverdue && (
                                      <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-rose-700 uppercase tracking-wider">
                                        <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse"></span>
                                        Vadesi Geçti
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-right font-extrabold text-slate-800">
                                  {tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] border inline-block whitespace-nowrap ${
                                    tx.documentStatus === 'portfolio' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                                    tx.documentStatus === 'endorsed' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                                    tx.documentStatus === 'collected' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                                    tx.documentStatus === 'paid' ? 'bg-slate-100 text-slate-800 border-slate-200' :
                                    'bg-rose-100 text-rose-800 border-rose-200'
                                  }`}>
                                    {tx.documentStatus === 'portfolio' && 'PORTFÖYDE'}
                                    {tx.documentStatus === 'endorsed' && 'CİRO EDİLDİ'}
                                    {tx.documentStatus === 'collected' && 'TAHSİL EDİLDİ'}
                                    {tx.documentStatus === 'paid' && 'ÖDENDİ'}
                                    {tx.documentStatus === 'unpaid' && 'KARŞILIKSIZ/PROTESTOLU'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <select
                                    className="w-full text-[10px] bg-slate-50 border border-slate-200 rounded px-1.5 py-1 font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer bg-white"
                                    value={tx.documentStatus || 'portfolio'}
                                    onChange={(e) => handleUpdateDocumentStatus(tx.id, e.target.value as any)}
                                  >
                                    <option value="portfolio">Portföyde</option>
                                    <option value="endorsed">Ciro Et</option>
                                    <option value="collected">Tahsil Edildi</option>
                                    <option value="paid">Ödendi (Kapat)</option>
                                    <option value="unpaid">Protestolu / Karşılıksız</option>
                                  </select>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Main Dashboard Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-workspace-grid">
                  
                  {/* Left Column (2-Span): Quick shortcuts and Recent Transactions */}
                  <div className="lg:col-span-2 space-y-6">
                    
                    {/* Action Hub Panel */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
                      <h3 className="text-sm font-bold text-slate-800 mb-4">Hızlı İşlem Kısayolları</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        
                        <button
                          id="dash-add-income"
                          onClick={() => { setPrefilledCariId(undefined); setFormAndType('income'); }}
                          className="flex flex-col items-center justify-center p-4 bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 rounded-xl transition-all cursor-pointer text-center group"
                        >
                          <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg group-hover:scale-105 transition-transform mb-2">
                            <ArrowUpRight className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-emerald-900">Gelir Gir</span>
                          <span className="text-[9px] text-emerald-600 mt-0.5">Tahsilat / Sermaye</span>
                        </button>

                        <button
                          id="dash-add-expense"
                          onClick={() => { setPrefilledCariId(undefined); setFormAndType('expense'); }}
                          className="flex flex-col items-center justify-center p-4 bg-rose-50/50 hover:bg-rose-50 border border-rose-100 rounded-xl transition-all cursor-pointer text-center group"
                        >
                          <div className="p-2.5 bg-rose-100 text-rose-700 rounded-lg group-hover:scale-105 transition-transform mb-2">
                            <ArrowDownRight className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-rose-900">Gider Gir</span>
                          <span className="text-[9px] text-rose-600 mt-0.5">Ödeme / Faturalar</span>
                        </button>

                        <button
                          id="dash-new-cari"
                          onClick={() => { setActiveTab('caris'); }}
                          className="flex flex-col items-center justify-center p-4 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 rounded-xl transition-all cursor-pointer text-center group"
                        >
                          <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-lg group-hover:scale-105 transition-transform mb-2">
                            <Users className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-indigo-900">Yeni Cari Kart</span>
                          <span className="text-[9px] text-indigo-600 mt-0.5">Müşteri / Borçlu</span>
                        </button>

                        <button
                          id="dash-get-report"
                          onClick={() => setActiveTab('reports')}
                          className="flex flex-col items-center justify-center p-4 bg-amber-50/50 hover:bg-amber-50 border border-amber-100 rounded-xl transition-all cursor-pointer text-center group"
                        >
                          <div className="p-2.5 bg-amber-100 text-amber-700 rounded-lg group-hover:scale-105 transition-transform mb-2">
                            <PieChart className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-amber-900">Rapor Al</span>
                          <span className="text-[9px] text-amber-600 mt-0.5">PDF Rapor Oluştur</span>
                        </button>

                      </div>
                    </div>

                    {/* Latest ledger transactions list */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-800">Son Yapılan Hareketler</h3>
                        <button
                          id="dash-view-all-txs"
                          onClick={() => setActiveTab('transactions')}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                        >
                          Tümünü Gör &rarr;
                        </button>
                      </div>

                      {transactions.length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-xs">
                          Henüz hiçbir gelir veya gider hareketi kaydedilmedi.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {transactions.slice(0, 5).map(tx => {
                            const relatedCari = caris.find(c => c.id === tx.cariId);
                            return (
                              <div 
                                key={tx.id} 
                                className="py-3 flex items-center justify-between gap-4 text-xs"
                                id={`recent-tx-row-${tx.id}`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className={`p-1.5 rounded-full shrink-0 ${
                                    tx.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                                  }`}>
                                    {tx.type === 'income' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-800 truncate" title={tx.description}>
                                      {tx.description}
                                    </p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">
                                      {relatedCari ? relatedCari.name : 'Genel Şirket Cari'}  |  {tx.date.split('-').reverse().join('.')}
                                    </p>
                                  </div>
                                </div>

                                <div className="text-right whitespace-nowrap">
                                  <span className={`font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-800'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{tx.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                                  </span>
                                  <p className="text-[9px] text-slate-400 mt-0.5 font-semibold uppercase">
                                    {tx.paymentType === 'cash_hand' ? 'ELDEN NAKİT' : 'BANKA/KART'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Right Column (1-Span): Personal Debts Warnings & Data Backup */}
                  <div className="space-y-6">
                    
                    {/* Borç ve Alacak Takip Uyarıları (Debt & Receivables Alerts Panel) */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <Bell className="h-4 w-4 text-indigo-600" />
                        <h3 className="text-sm font-bold text-slate-800">Borç ve Alacak Takip Uyarıları</h3>
                      </div>

                      {activeDebts.length === 0 ? (
                        <div className="text-center py-6 text-slate-400 text-xs">
                          Aktif duran herhangi bir borç veya alacak kalmadı. Kasa dengeli!
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {activeDebts.slice(0, 8).map(debt => {
                            const isWeOweThem = (debt.type === 'personal_debt' && debt.balance > 0) ||
                                                (debt.type === 'supplier' && debt.balance < 0) ||
                                                (debt.type === 'customer' && debt.balance > 0);
                            
                            return (
                              <div 
                                key={debt.id} 
                                onClick={() => setSelectedCari(debt)}
                                className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/50 transition-all cursor-pointer flex justify-between items-center text-xs"
                                id={`debt-alert-item-${debt.id}`}
                              >
                                <div className="min-w-0 pr-2">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-800 truncate block max-w-[120px]">{debt.name}</span>
                                    <span className={`px-1 py-0.2 text-[8px] font-bold rounded-sm uppercase tracking-wide shrink-0 ${
                                      debt.type === 'customer' ? 'bg-indigo-50 text-indigo-600' :
                                      debt.type === 'supplier' ? 'bg-amber-50 text-amber-600' :
                                      'bg-emerald-50 text-emerald-600'
                                    }`}>
                                      {debt.type === 'customer' ? 'Müşteri' : debt.type === 'supplier' ? 'Tedarikçi' : 'Elden'}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                                    {debt.type === 'personal_debt' ? (debt.balance > 0 ? 'Kendisine Elden Borçluyuz' : 'Bize Elden Borçlu') :
                                     debt.type === 'customer' ? (debt.balance < 0 ? 'Kendisinden Alacaklıyız' : 'Bize Fazla Ödeme Yaptı') :
                                     debt.type === 'supplier' ? (debt.balance < 0 ? 'Kendisine Borçluyuz' : 'Kendisinden Alacaklıyız') :
                                     (debt.balance > 0 ? 'Alacaklıyız' : 'Borçluyuz')}
                                  </span>
                                  {(debt.pendingReceivables > 0 || debt.pendingPayables > 0) && (
                                    <span className="text-[9px] text-amber-600 font-bold block mt-0.5">
                                      {debt.pendingReceivables > 0 && `Bky. Alacak: ${debt.pendingReceivables.toLocaleString('tr-TR')} ₺`}
                                      {debt.pendingReceivables > 0 && debt.pendingPayables > 0 && ' | '}
                                      {debt.pendingPayables > 0 && `Bky. Borç: ${debt.pendingPayables.toLocaleString('tr-TR')} ₺`}
                                    </span>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <span className={`font-extrabold block ${isWeOweThem ? 'text-amber-600' : 'text-emerald-600'}`}>
                                    {Math.abs(debt.balance).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
                                  </span>
                                  <span className="text-[9px] text-slate-400">Ekstre &rarr;</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Data Import/Export Safety Panel */}
                    <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-4">
                      <h3 className="text-sm font-bold text-slate-800">Çevrimdışı Veri Güvenliği</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Verileriniz tarayıcınızın yerel depolama alanında güvenle tutulur. Tarayıcı önbelleğinizi temizlerken veri kaybı yaşamamak için düzenli olarak yedek indirebilirsiniz.
                      </p>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          id="export-backup-btn"
                          onClick={handleExportBackup}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all cursor-pointer border border-slate-200"
                        >
                          <HardDriveDownload className="h-4 w-4 text-slate-500" />
                          Yedek İndir
                        </button>

                        <div className="relative">
                          <input
                            type="file"
                            id="import-backup-input"
                            accept=".json"
                            className="hidden"
                            onChange={handleImportBackup}
                          />
                          <button
                            id="import-backup-trigger"
                            onClick={() => document.getElementById('import-backup-input')?.click()}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-all cursor-pointer border border-slate-200"
                          >
                            <HardDriveUpload className="h-4 w-4 text-slate-500" />
                            Geri Yükle
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>

                {/* Visual Notification System for Overdue and Upcoming items */}
                <DashboardNotifications 
                  transactions={transactions} 
                  waybills={waybills} 
                  recurringInvoices={recurringInvoices} 
                  caris={caris}
                  onLogActivity={logActivity}
                  onUpdateTransactionStatus={handleUpdateDocumentStatus}
                />

              </div>
            )}

            {/* PANEL 2: CARI LIST */}
            {activeTab === 'caris' && (
              <CariList
                caris={caris}
                transactions={transactions}
                onAddCari={handleAddCari}
                onDeleteCari={handleDeleteCari}
                onSelectCari={setSelectedCari}
              />
            )}

            {/* PANEL 3: TRANSACTIONS LEDGER */}
            {activeTab === 'transactions' && (
              <TransactionList
                transactions={transactions}
                caris={caris}
                onDeleteTransaction={handleDeleteTransaction}
                onViewInvoice={setViewingInvoiceTx}
              />
            )}

            {/* PANEL 3.1: SALES MODULE */}
            {activeTab === 'sales' && (
              <SalesModule
                caris={caris}
                transactions={transactions}
                onAddTransaction={handleAddTransaction}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                activeSubTab={salesSubTab}
                setActiveSubTab={setSalesSubTab}
                stockItems={stockItems}
              />
            )}

            {/* PANEL 3.2: EXPENSES MODULE */}
            {activeTab === 'expenses' && (
              <ExpensesModule
                caris={caris}
                transactions={transactions}
                onAddTransaction={handleAddTransaction}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                activeSubTab={expensesSubTab}
                setActiveSubTab={setExpensesSubTab}
                stockItems={stockItems}
              />
            )}

            {/* PANEL 3.3: CASH BANK MODULE */}
            {activeTab === 'cashbank' && (
              <CashBankModule
                caris={caris}
                transactions={transactions}
                onAddTransaction={handleAddTransaction}
                onUpdateTransaction={handleUpdateTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                activeSubTab={cashBankSubTab}
                setActiveSubTab={setCashBankSubTab}
              />
            )}

            {/* PANEL 3.4: STOCK MANAGEMENT MODULE */}
            {activeTab === 'stock' && (
              <StockTracker
                stockItems={stockItems}
                onAddStockItem={handleAddStockItem}
                onUpdateStockItem={handleUpdateStockItem}
                onDeleteStockItem={handleDeleteStockItem}
              />
            )}

            {/* PANEL 4: REPORTS CENTER */}
            {activeTab === 'reports' && (
              <Reports
                transactions={transactions}
                caris={caris}
                activeSubTab={reportsSubTab}
                setActiveSubTab={setReportsSubTab}
              />
            )}

            {/* PANEL 4.5: CONSTRUCTION AND PROJECT CENTRE */}
            {activeTab === 'construction' && (
              <ConstructionManager
                caris={caris}
                transactions={transactions}
                onAddTransaction={handleAddTransaction}
                onAddCari={handleAddCari}
                onLogActivity={logActivity}
                onSetBackupMessage={setBackupMessage}
                activeSubTab={constructionSubTab}
                setActiveSubTab={setConstructionSubTab}
                tenantId={currentUser?.tenantId}
              />
            )}

            {/* PANEL 5: SYSTEM SETTINGS */}
            {activeTab === 'settings' && (
              <div className="space-y-6 animate-fade-in" id="panel-settings">
                <SettingsModule 
                  onLogActivity={logActivity}
                  onSetBackupMessage={setBackupMessage}
                  userProfile={currentUser}
                />
              </div>
            )}
          </>
        )}

        </div>

        {/* 3. Global Footer */}
        <footer className="bg-white border-t border-slate-100 py-6 mt-auto text-center text-xs text-slate-400" id="global-footer">
          <div className="max-w-full px-6 md:px-8">
            <p>© 2026 Cari Hesap ve Borç Takip Sistemi. Çevrimdışı-Öncelikli, Güvenli ve Hatasız Cari Takip.</p>
          </div>
        </footer>
      </main>

      {/* --- FLOATING & CONDITIONAL MODALS --- */}

      {/* Transaction Addition Modal */}
      {showTransactionModal && (
        <TransactionForm
          caris={caris}
          transactions={transactions}
          selectedCariId={prefilledCariId}
          defaultType={transactionModalType}
          onAddTransaction={handleAddTransaction}
          onClose={() => setShowTransactionModal(false)}
        />
      )}

      {/* Invoice Attachment Visualizer Modal */}
      {viewingInvoiceTx && (
        <InvoiceModal
          transaction={viewingInvoiceTx}
          caris={caris}
          onClose={() => setViewingInvoiceTx(null)}
        />
      )}

      {/* AIChatBot Component */}
      <AIChatBot 
        isOpen={isAIChatOpen} 
        onClose={() => setIsAIChatOpen(false)} 
        onOpen={() => setIsAIChatOpen(true)} 
      />

    </div>
  );

  // Helper inside component to set transaction form pre-filled and open it directly
  function setFormAndType(txType: 'income' | 'expense') {
    setPrefilledCariId(undefined);
    setTransactionModalType(txType);
    setShowTransactionModal(true);
  }
}
