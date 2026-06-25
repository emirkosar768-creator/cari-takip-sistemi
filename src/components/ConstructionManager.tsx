import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { 
  Building2, 
  Hammer, 
  Users, 
  Receipt, 
  TrendingUp, 
  Sparkles, 
  Smartphone, 
  Upload, 
  Camera, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  ArrowUpRight, 
  ArrowDownRight, 
  ArrowLeftRight, 
  Check, 
  Play, 
  RefreshCw, 
  Mail, 
  Calendar, 
  MapPin, 
  DollarSign, 
  BarChart3, 
  Search, 
  ChevronRight,
  Info,
  Loader2,
  X,
  PlusCircle,
  Eye,
  Percent
} from 'lucide-react';
import { Cari, Transaction, ActivityLog } from '../types';

interface Project {
  id: string;
  name: string;
  budget: number;
  spent: number;
  location: string;
  mainCategories: {
    Demir: number;
    Beton: number;
    İşçilik: number;
    Diğer: number;
  };
}

interface Hakedis {
  id: string;
  projectId: string;
  subcontractorCariId: string;
  workType: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  date: string;
  status: 'approved' | 'pending';
}

interface MobileExpense {
  id: string;
  projectId: string;
  costCategory: 'Demir' | 'Beton' | 'İşçilik' | 'Diğer';
  supplierName: string;
  materialName: string;
  amount: number;
  vatAmount: number;
  grandTotal: number;
  date: string;
  imageName: string;
  status: 'pending' | 'approved';
  chefName: string;
}

interface MaterialPriceHistory {
  id: string;
  materialName: string;
  supplierName: string;
  unitPrice: number;
  date: string;
  invoiceNo: string;
}

interface ConstructionManagerProps {
  caris: Cari[];
  transactions: Transaction[];
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onAddCari: (cari: Omit<Cari, 'id' | 'createdAt'>) => void;
  onLogActivity: (action: string, details: string) => void;
  onSetBackupMessage: (msg: { text: string; type: 'success' | 'error' }) => void;
  activeSubTab?: 'dashboard' | 'hakedis' | 'compare';
  setActiveSubTab?: (tab: 'dashboard' | 'hakedis' | 'compare') => void;
  tenantId?: string;
}

// Initial construction data
const INITIAL_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'A Blok Konut İnşaatı',
    budget: 15000000,
    spent: 11200000,
    location: 'Kadıköy, İstanbul',
    mainCategories: {
      Demir: 3500000,
      Beton: 4200000,
      İşçilik: 2500000,
      Diğer: 1000000
    }
  },
  {
    id: 'p2',
    name: 'Yelken Rezidans Projesi',
    budget: 45000000,
    spent: 12800000,
    location: 'Kartal, İstanbul',
    mainCategories: {
      Demir: 4000000,
      Beton: 5500000,
      İşçilik: 2100000,
      Diğer: 1200000
    }
  },
  {
    id: 'p3',
    name: 'Kemer Kır Evi Restorasyonu',
    budget: 2500000,
    spent: 2100000,
    location: 'Kemerburgaz, İstanbul',
    mainCategories: {
      Demir: 200000,
      Beton: 300000,
      İşçilik: 1200000,
      Diğer: 400000
    }
  }
];

const INITIAL_HAKEDIS: Hakedis[] = [
  {
    id: 'h1',
    projectId: 'p1',
    subcontractorCariId: 'sub1',
    workType: 'Kalıp Bağlama İşçiliği',
    unit: 'm²',
    unitPrice: 240,
    quantity: 5000,
    totalAmount: 1200000,
    date: '2026-06-10',
    status: 'approved'
  },
  {
    id: 'h2',
    projectId: 'p2',
    subcontractorCariId: 'sub2',
    workType: 'Temel Demir Montajı',
    unit: 'Ton',
    unitPrice: 3500,
    quantity: 120,
    totalAmount: 420000,
    date: '2026-06-15',
    status: 'approved'
  }
];

const INITIAL_MATERIAL_PRICES: MaterialPriceHistory[] = [
  { id: 'm1', materialName: '12\'lik İnşaat Demiri (Ton)', supplierName: 'Özdemir Yapı Malzemeleri', unitPrice: 22000, date: '2026-05-12', invoiceNo: 'FT-2026-0034' },
  { id: 'm2', materialName: '12\'lik İnşaat Demiri (Ton)', supplierName: 'Kaya Metal Sanayi', unitPrice: 22500, date: '2026-05-28', invoiceNo: 'FT-2026-0091' },
  { id: 'm3', materialName: 'C30 Hazır Beton (m³)', supplierName: 'Mesa Hazır Beton A.Ş.', unitPrice: 2100, date: '2026-06-01', invoiceNo: 'FT-2026-0112' },
  { id: 'm4', materialName: 'C30 Hazır Beton (m³)', supplierName: 'Özdemir Yapı Malzemeleri', unitPrice: 1980, date: '2026-05-15', invoiceNo: 'FT-2026-0036' },
  { id: 'm5', materialName: 'Çimento Torba (50kg)', supplierName: 'Özdemir Yapı Malzemeleri', unitPrice: 180, date: '2026-05-20', invoiceNo: 'FT-2026-0044' },
  { id: 'm6', materialName: 'Çimento Torba (50kg)', supplierName: 'Saray Yapı Market', unitPrice: 195, date: '2026-06-05', invoiceNo: 'FT-2026-0151' }
];

const MOCK_RECEIPTS = [
  {
    id: 'rec1',
    supplierName: 'Mesa Hazır Beton A.Ş.',
    materialName: 'C30 Hazır Beton',
    amount: 35000,
    vatAmount: 7000,
    grandTotal: 420000,
    costCategory: 'Beton' as const,
    imageName: 'concrete_invoice.png',
    description: '100 m³ C30 Hazır Beton dökümü şantiye teslimi.'
  },
  {
    id: 'rec2',
    supplierName: 'Özdemir Yapı Malzemeleri',
    materialName: '12\'lik İnşaat Demiri (Ton)',
    amount: 110000,
    vatAmount: 22000,
    grandTotal: 1320000,
    costCategory: 'Demir' as const,
    imageName: 'demir_faturasi.pdf',
    description: '5 Ton İnşaat Demiri sevki.'
  },
  {
    id: 'rec3',
    supplierName: 'Saray Yapı Market',
    materialName: 'İnşaat Çivisi ve Tel',
    amount: 2500,
    vatAmount: 500,
    grandTotal: 3000,
    costCategory: 'Diğer' as const,
    imageName: 'yapimarket_fis.png',
    description: 'İskele çivisi, bağ teli ve el arabası alımları.'
  }
];

export default function ConstructionManager({
  caris,
  transactions,
  onAddTransaction,
  onAddCari,
  onLogActivity,
  onSetBackupMessage,
  activeSubTab: propsActiveSubTab,
  setActiveSubTab: propsSetActiveSubTab,
  tenantId
}: ConstructionManagerProps) {
  // --- STATE ---
  const [projects, setProjects] = useState<Project[]>([]);
  const [hakedisList, setHakedisList] = useState<Hakedis[]>([]);
  const [materialPrices, setMaterialPrices] = useState<MaterialPriceHistory[]>([]);
  const [mobileExpenses, setMobileExpenses] = useState<MobileExpense[]>([]);

  // Sub-tabs in Construction panel
  const [internalSubTab, setInternalSubTab] = useState<'dashboard' | 'hakedis' | 'compare'>('dashboard');
  const activeSubTab = propsActiveSubTab !== undefined ? propsActiveSubTab : internalSubTab;
  const setActiveSubTab = propsSetActiveSubTab !== undefined ? propsSetActiveSubTab : setInternalSubTab;

  // Modals / Creators
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', budget: 0, location: '', dBudget: 0, bBudget: 0, iBudget: 0, diBudget: 0 });

  const [showHakedisModal, setShowHakedisModal] = useState(false);
  const [newHakedis, setNewHakedis] = useState({
    projectId: '',
    subcontractorCariId: '',
    workType: '',
    unit: 'm²',
    unitPrice: 0,
    quantity: 0
  });

  // OCR state
  const [selectedReceipt, setSelectedReceipt] = useState<typeof MOCK_RECEIPTS[0] | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<typeof MOCK_RECEIPTS[0] | null>(null);
  const [selectedProjectForOcr, setSelectedProjectForOcr] = useState('');
  const [isChefSending, setIsChefSending] = useState(false);

  // Price comparison simulator state
  const [searchMaterial, setSearchMaterial] = useState('12\'lik İnşaat Demiri (Ton)');
  const [newPriceCompare, setNewPriceCompare] = useState({ material: '12\'lik İnşaat Demiri (Ton)', supplier: '', price: 0 });
  const [priceWarning, setPriceWarning] = useState<string | null>(null);

  // Load construction data on mount
  useEffect(() => {
    if (!tenantId) {
      const savedProjects = localStorage.getItem('cari_const_projects');
      const savedHakedis = localStorage.getItem('cari_const_hakedis');
      const savedMaterialPrices = localStorage.getItem('cari_const_prices');
      const savedMobileExpenses = localStorage.getItem('cari_const_mobile_expenses');

      if (savedProjects) {
        setProjects(JSON.parse(savedProjects));
      } else {
        setProjects(INITIAL_PROJECTS);
        localStorage.setItem('cari_const_projects', JSON.stringify(INITIAL_PROJECTS));
      }

      if (savedHakedis) {
        setHakedisList(JSON.parse(savedHakedis));
      } else {
        setHakedisList(INITIAL_HAKEDIS);
        localStorage.setItem('cari_const_hakedis', JSON.stringify(INITIAL_HAKEDIS));
      }

      if (savedMaterialPrices) {
        setMaterialPrices(JSON.parse(savedMaterialPrices));
      } else {
        setMaterialPrices(INITIAL_MATERIAL_PRICES);
        localStorage.setItem('cari_const_prices', JSON.stringify(INITIAL_MATERIAL_PRICES));
      }

      if (savedMobileExpenses) {
        setMobileExpenses(JSON.parse(savedMobileExpenses));
      } else {
        setMobileExpenses([]);
        localStorage.setItem('cari_const_mobile_expenses', JSON.stringify([]));
      }
    } else {
      // Real-time synchronization for projects
      const unsubProjects = onSnapshot(collection(db, 'tenants', tenantId, 'projects'), (snapshot) => {
        const items: Project[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() } as Project);
        });
        if (items.length > 0) {
          setProjects(items);
          localStorage.setItem('cari_const_projects', JSON.stringify(items));
        } else {
          INITIAL_PROJECTS.forEach(p => {
            setDoc(doc(db, 'tenants', tenantId, 'projects', p.id), p);
          });
          setProjects(INITIAL_PROJECTS);
        }
      });

      // Real-time synchronization for hakedisList
      const unsubHakedis = onSnapshot(collection(db, 'tenants', tenantId, 'hakedisList'), (snapshot) => {
        const items: Hakedis[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() } as Hakedis);
        });
        if (items.length > 0) {
          setHakedisList(items);
          localStorage.setItem('cari_const_hakedis', JSON.stringify(items));
        } else {
          INITIAL_HAKEDIS.forEach(h => {
            setDoc(doc(db, 'tenants', tenantId, 'hakedisList', h.id), h);
          });
          setHakedisList(INITIAL_HAKEDIS);
        }
      });

      // Real-time synchronization for materialPrices
      const unsubPrices = onSnapshot(collection(db, 'tenants', tenantId, 'materialPrices'), (snapshot) => {
        const items: MaterialPriceHistory[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() } as MaterialPriceHistory);
        });
        if (items.length > 0) {
          setMaterialPrices(items);
          localStorage.setItem('cari_const_prices', JSON.stringify(items));
        } else {
          INITIAL_MATERIAL_PRICES.forEach(m => {
            setDoc(doc(db, 'tenants', tenantId, 'materialPrices', m.id), m);
          });
          setMaterialPrices(INITIAL_MATERIAL_PRICES);
        }
      });

      // Real-time synchronization for mobileExpenses
      const unsubMobile = onSnapshot(collection(db, 'tenants', tenantId, 'mobileExpenses'), (snapshot) => {
        const items: MobileExpense[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() } as MobileExpense);
        });
        setMobileExpenses(items);
        localStorage.setItem('cari_const_mobile_expenses', JSON.stringify(items));
      });

      // Return cleanup listeners
      return () => {
        unsubProjects();
        unsubHakedis();
        unsubPrices();
        unsubMobile();
      };
    }

    // Auto-create initial Subcontractor Caris if they don't exist
    const hasSub1 = caris.some(c => c.id === 'sub1');
    if (!hasSub1) {
      onAddCari({
        code: '320.02.001',
        name: 'Demirci Yaşar Usta (Mesa Taşeron)',
        type: 'supplier',
        phone: '0535 222 3344',
        email: 'yasardemir@mail.com',
        description: 'Demir bağlama ve kalıp işleri taşeronu.',
        currency: 'TRY',
        taxOffice: 'Mesa Vergi Dairesi',
        taxNumber: '1122334455',
        address: 'Kadıköy İnşaat Alanı'
      });
      onAddCari({
        code: '320.02.002',
        name: 'Kalıpçı Ahmet Usta (Mesa Taşeron)',
        type: 'supplier',
        phone: '0543 555 6677',
        email: 'ahmetkalip@mail.com',
        description: 'Kaba şantiye beton kalıbı taşeronu.',
        currency: 'TRY',
        taxOffice: 'Kadıköy V.D.',
        taxNumber: '9988776655',
        address: 'Kartal Rezidans Şantiyesi'
      });
    }
  }, [tenantId]);

  const saveProjects = (updated: Project[]) => {
    setProjects(updated);
    localStorage.setItem('cari_const_projects', JSON.stringify(updated));
  };

  const saveHakedis = (updated: Hakedis[]) => {
    setHakedisList(updated);
    localStorage.setItem('cari_const_hakedis', JSON.stringify(updated));
  };

  const saveMaterialPrices = (updated: MaterialPriceHistory[]) => {
    setMaterialPrices(updated);
    localStorage.setItem('cari_const_prices', JSON.stringify(updated));
  };

  const saveMobileExpenses = (updated: MobileExpense[]) => {
    setMobileExpenses(updated);
    localStorage.setItem('cari_const_mobile_expenses', JSON.stringify(updated));
  };

  // 1. Create a New Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name) return;

    const created: Project = {
      id: 'p_' + Date.now(),
      name: newProject.name,
      budget: Number(newProject.budget),
      spent: 0,
      location: newProject.location || 'Şantiye Adresi Belirtilmemiş',
      mainCategories: {
        Demir: Number(newProject.dBudget),
        Beton: Number(newProject.bBudget),
        İşçilik: Number(newProject.iBudget),
        Diğer: Number(newProject.diBudget)
      }
    };

    const updated = [...projects, created];
    saveProjects(updated);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'projects', created.id), created);
      } catch (err) {
        console.error('Error saving project to Firestore:', err);
      }
    }

    onLogActivity('Proje Oluşturma', `"${created.name}" isimli yeni şantiye bütçe takip kaydı oluşturuldu.`);
    onSetBackupMessage({ text: 'Yeni şantiye bütçe takibi başarıyla açıldı!', type: 'success' });
    
    setShowProjectModal(false);
    setNewProject({ name: '', budget: 0, location: '', dBudget: 0, bBudget: 0, iBudget: 0, diBudget: 0 });
  };

  // 2. Submit a Progress Payment (Hakediş)
  const handleCreateHakedis = async (e: React.FormEvent) => {
    e.preventDefault();
    const { projectId, subcontractorCariId, workType, unit, unitPrice, quantity } = newHakedis;
    if (!projectId || !subcontractorCariId || !workType || !unitPrice || !quantity) return;

    const totalAmount = Number(unitPrice) * Number(quantity);
    const created: Hakedis = {
      id: 'h_' + Date.now(),
      projectId,
      subcontractorCariId,
      workType,
      unit,
      unitPrice: Number(unitPrice),
      quantity: Number(quantity),
      totalAmount,
      date: new Date().toISOString().split('T')[0],
      status: 'approved'
    };

    // Update Hakediş List
    const updatedHakedis = [created, ...hakedisList];
    saveHakedis(updatedHakedis);

    // Update Project Budget Spent
    const updatedProjects = projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          spent: p.spent + totalAmount,
          mainCategories: {
            ...p.mainCategories,
            İşçilik: p.mainCategories.İşçilik + totalAmount
          }
        };
      }
      return p;
    });
    saveProjects(updatedProjects);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'hakedisList', created.id), created);
        const updatedProj = updatedProjects.find(p => p.id === projectId);
        if (updatedProj) {
          await setDoc(doc(db, 'tenants', tenantId, 'projects', projectId), updatedProj);
        }
      } catch (err) {
        console.error('Error saving hakedis to Firestore:', err);
      }
    }

    // Automatically book as an Expense Transaction linked to the subcontractor's Cari Card
    const subCari = caris.find(c => c.id === subcontractorCariId);
    const proj = projects.find(p => p.id === projectId);
    
    onAddTransaction({
      cariId: subcontractorCariId,
      type: 'expense',
      category: 'Taşeron Hakedişi',
      paymentType: 'bank_transfer',
      amount: totalAmount,
      date: created.date,
      description: `${proj?.name || 'Proje'} - ${workType} Hakediş Girişi (${quantity} ${unit} x ${unitPrice} TL)`,
      invoiceNumber: `HKD-${Date.now().toString().slice(-6)}`
    });

    onLogActivity(
      'Hakediş Girişi',
      `"${proj?.name}" şantiyesi için "${subCari?.name}" taşeronuna ${totalAmount.toLocaleString('tr-TR')} ₺ değerli hakediş düzenlendi ve cari hesabına işlendi.`
    );

    onSetBackupMessage({ text: 'Hakediş onaylandı ve cari hesaba borç/alacak olarak işlendi!', type: 'success' });
    
    setShowHakedisModal(false);
    setNewHakedis({ projectId: '', subcontractorCariId: '', workType: '', unit: 'm²', unitPrice: 0, quantity: 0 });
  };

  // Delete Project / Hakedis
  const handleDeleteProject = async (id: string) => {
    if (confirm('Bu projeyi silmek istediğinize emin misiniz? Bütçe verileri arşivlenecektir.')) {
      const p = projects.find(pr => pr.id === id);
      const updated = projects.filter(pr => pr.id !== id);
      saveProjects(updated);

      if (tenantId) {
        try {
          await deleteDoc(doc(db, 'tenants', tenantId, 'projects', id));
        } catch (err) {
          console.error('Error deleting project from Firestore:', err);
        }
      }

      onLogActivity('Proje Silme', `"${p?.name}" projesi sistemden silindi.`);
    }
  };

  const handleDeleteHakedis = async (id: string) => {
    if (confirm('Bu hakediş kaydını silmek istediğinize emin misiniz?')) {
      const h = hakedisList.find(hk => hk.id === id);
      const updated = hakedisList.filter(hk => hk.id !== id);
      saveHakedis(updated);

      if (tenantId) {
        try {
          await deleteDoc(doc(db, 'tenants', tenantId, 'hakedisList', id));
        } catch (err) {
          console.error('Error deleting hakedis from Firestore:', err);
        }
      }

      onLogActivity('Hakediş Silme', `Hakediş kaydı (No: ${id}) silindi.`);
    }
  };

  // 3. OCR Receipt Scanner Simulation
  const handleTriggerOcrScan = (receipt: typeof MOCK_RECEIPTS[0]) => {
    setSelectedReceipt(receipt);
    setIsScanning(true);
    setScanResult(null);

    setTimeout(() => {
      setIsScanning(false);
      setScanResult(receipt);
    }, 1800); // scan time
  };

  const handleChefSubmitExpense = () => {
    if (!scanResult || !selectedProjectForOcr) return;

    setIsChefSending(true);

    setTimeout(async () => {
      const created: MobileExpense = {
        id: 'mob_' + Date.now(),
        projectId: selectedProjectForOcr,
        costCategory: scanResult.costCategory,
        supplierName: scanResult.supplierName,
        materialName: scanResult.materialName,
        amount: scanResult.amount,
        vatAmount: scanResult.vatAmount,
        grandTotal: scanResult.grandTotal,
        date: new Date().toISOString().split('T')[0],
        imageName: scanResult.imageName,
        status: 'pending',
        chefName: 'Kemal Usta (Şantiye Şefi)'
      };

      const updated = [created, ...mobileExpenses];
      saveMobileExpenses(updated);

      if (tenantId) {
        try {
          await setDoc(doc(db, 'tenants', tenantId, 'mobileExpenses', created.id), created);
        } catch (err) {
          console.error('Error saving mobile expense to Firestore:', err);
        }
      }

      onLogActivity(
        'Şantiye Mobil Gider',
        `Kemal Usta (Şantiye Şefi), "${scanResult.supplierName}" fatura fişini OCR ile tarayarak merkeze gönderdi. Onay Bekliyor.`
      );

      setIsChefSending(false);
      setSelectedReceipt(null);
      setScanResult(null);
      
      onSetBackupMessage({ text: 'OCR Fatura başarıyla merkeze gönderildi! Muhasebe onayı bekleniyor.', type: 'success' });
    }, 1200);
  };

  // 4. Accounting Center approves mobile OCR expense
  const handleApproveMobileExpense = async (mobId: string) => {
    const mob = mobileExpenses.find(m => m.id === mobId);
    if (!mob) return;

    // Check if the supplier exists as a Cari Card, if not create one or find existing
    let supplierCari = caris.find(c => c.name.toLowerCase().includes(mob.supplierName.toLowerCase()));
    let cariIdToUse = supplierCari ? supplierCari.id : 'c1'; // Fallback to Ozdemir Yapı if not found

    // Update Project Budget Spent
    const updatedProjects = projects.map(p => {
      if (p.id === mob.projectId) {
        return {
          ...p,
          spent: p.spent + mob.grandTotal,
          mainCategories: {
            ...p.mainCategories,
            [mob.costCategory]: p.mainCategories[mob.costCategory] + mob.grandTotal
          }
        };
      }
      return p;
    });
    saveProjects(updatedProjects);

    // Book as a real transaction
    onAddTransaction({
      cariId: cariIdToUse,
      type: 'expense',
      category: mob.costCategory === 'Diğer' ? 'Şantiye Giderleri' : `Mal Alımı (${mob.costCategory})`,
      paymentType: 'bank_transfer',
      amount: mob.grandTotal,
      date: mob.date,
      description: `[Şantiye Mobil OCR] Kemal Usta Onaylı - ${mob.materialName} alımı.`,
      invoiceNumber: `OCR-${Date.now().toString().slice(-5)}`
    });

    // Also push to Price Comparison history automatically!
    const newPriceRecord: MaterialPriceHistory = {
      id: 'm_' + Date.now(),
      materialName: mob.materialName === 'İnşaat Çivisi ve Tel' ? 'İnşaat Çivisi ve Tel' : `${mob.materialName} (${mob.costCategory === 'Beton' ? 'm³' : 'Ton'})`,
      supplierName: mob.supplierName,
      unitPrice: mob.amount / (mob.materialName.includes('Beton') ? 100 : 5), // quick mock units
      date: mob.date,
      invoiceNo: `OCR-${Date.now().toString().slice(-5)}`
    };
    saveMaterialPrices([newPriceRecord, ...materialPrices]);

    // Update status to approved
    const updatedExpenses = mobileExpenses.map(m => {
      if (m.id === mobId) return { ...m, status: 'approved' as const };
      return m;
    });
    saveMobileExpenses(updatedExpenses);

    if (tenantId) {
      try {
        const updatedP = updatedProjects.find(p => p.id === mob.projectId);
        if (updatedP) {
          await setDoc(doc(db, 'tenants', tenantId, 'projects', mob.projectId), updatedP);
        }
        await setDoc(doc(db, 'tenants', tenantId, 'materialPrices', newPriceRecord.id), newPriceRecord);
        await updateDoc(doc(db, 'tenants', tenantId, 'mobileExpenses', mobId), { status: 'approved' });
      } catch (err) {
        console.error('Error processing mobile expense approval in Firestore:', err);
      }
    }

    onLogActivity(
      'Mobil OCR Gider Onayı',
      `Muhasebe, Şef Kemal Usta'nın gönderdiği ${mob.grandTotal.toLocaleString('tr-TR')} ₺ tutarlı "${mob.supplierName}" faturasını onaylayarak şantiye giderlerine kaydetti.`
    );

    onSetBackupMessage({ text: 'OCR Gider faturası onaylandı ve resmi kayıtlara işlendi!', type: 'success' });
  };

  const handleRejectMobileExpense = async (mobId: string) => {
    if (confirm('Bu fişi reddetmek istediğinize emin misiniz?')) {
      const updated = mobileExpenses.filter(m => m.id !== mobId);
      saveMobileExpenses(updated);

      if (tenantId) {
        try {
          await deleteDoc(doc(db, 'tenants', tenantId, 'mobileExpenses', mobId));
        } catch (err) {
          console.error('Error rejecting mobile expense in Firestore:', err);
        }
      }

      onLogActivity('Mobil OCR Gider Reddi', 'Şantiye şefinin gönderdiği fiş muhasebe tarafından reddedildi ve listeden çıkarıldı.');
    }
  };

  // 5. Supplier and Material Price Comparison Handler
  const handleAddNewPriceCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    const { material, supplier, price } = newPriceCompare;
    if (!material || !supplier || !price) return;

    // Run price intelligence check!
    const history = materialPrices.filter(p => p.materialName === material);
    let warning = null;
    if (history.length > 0) {
      // Find cheapest past price
      const sortedHistory = [...history].sort((a, b) => a.unitPrice - b.unitPrice);
      const cheapest = sortedHistory[0];

      if (Number(price) > cheapest.unitPrice) {
        const diffPercent = Math.round(((Number(price) - cheapest.unitPrice) / cheapest.unitPrice) * 100);
        warning = `Dikkat: Girdiğiniz birim fiyat (${Number(price).toLocaleString('tr-TR')} TL), en ucuz geçmiş alımınızdan (${cheapest.unitPrice.toLocaleString('tr-TR')} TL - ${cheapest.supplierName}) %${diffPercent} daha pahalıdır!`;
        setPriceWarning(warning);
      } else {
        setPriceWarning('Tebrikler! Bu fiyat, en ucuz geçmiş alımınızla uyumlu veya daha avantajlıdır.');
      }
    } else {
      setPriceWarning('Bu malzeme türünde ilk kez fiyat kaydı oluşturuluyor.');
    }

    const created: MaterialPriceHistory = {
      id: 'm_' + Date.now(),
      materialName: material,
      supplierName: supplier,
      unitPrice: Number(price),
      date: new Date().toISOString().split('T')[0],
      invoiceNo: `MAN-${Date.now().toString().slice(-4)}`
    };

    const updated = [created, ...materialPrices];
    saveMaterialPrices(updated);

    if (tenantId) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'materialPrices', created.id), created);
      } catch (err) {
        console.error('Error saving manual price comparison to Firestore:', err);
      }
    }

    onLogActivity('Fiyat Karşılaştırma Kaydı', `"${material}" malzemesi için "${supplier}" firmasından ${price} TL fiyat kaydı alındı.`);
  };

  // Materials list for comparison select
  const uniqueMaterials = Array.from(new Set(materialPrices.map(item => item.materialName)));

  return (
    <div className="space-y-6 animate-fade-in" id="construction-management-panel">
      
      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3" id="construction-sub-nav">
        <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl">
          <button
            onClick={() => { setActiveSubTab('dashboard'); setPriceWarning(null); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'dashboard'
                ? 'bg-white text-indigo-700 shadow-2xs border border-slate-100'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Şantiye & Kârlılık</span>
          </button>

          <button
            onClick={() => { setActiveSubTab('hakedis'); setPriceWarning(null); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'hakedis'
                ? 'bg-white text-indigo-700 shadow-2xs border border-slate-100'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Hammer className="h-4 w-4" />
            <span>Taşeron & Hakediş</span>
          </button>

          <button
            onClick={() => { setActiveSubTab('compare'); setPriceWarning(null); }}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeSubTab === 'compare'
                ? 'bg-white text-indigo-700 shadow-2xs border border-slate-100'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>Malzeme Fiyat Karşılaştırma</span>
          </button>
        </div>

        {/* Quick actions for tabs */}
        <div className="flex items-center gap-2">
          {activeSubTab === 'dashboard' && (
            <button
              onClick={() => setShowProjectModal(true)}
              className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Plus className="h-4 w-4" />
              Yeni Şantiye Projesi Ekle
            </button>
          )}

          {activeSubTab === 'hakedis' && (
            <button
              onClick={() => setShowHakedisModal(true)}
              className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <PlusCircle className="h-4 w-4" />
              Hakediş Girişi Yap
            </button>
          )}
        </div>
      </div>

      {/* --- SUB-TAB PANELS --- */}

      {/* PANEL 1: PROJECT KÂRLILIK DASHBOARD & COST DISTRIBUTION */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6" id="const-dashboard">
          
          <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-start gap-3 text-xs text-indigo-800">
            <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold mb-0.5">Proje & Şantiye Kârlılık Takibi (Müteahhit Özet Paneli)</strong>
              Müteahhitlerin ve inşaat firmalarının en büyük sıkıntısı projelerin maliyet bütçesini anlık takip edememektir. Aşağıda, her şantiyenizin demir, beton, işçilik ve diğer kalem bütçe öngörülerini ve gerçekleşen maliyetlerini anlık izleyebilirsiniz.
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="projects-grid">
            {projects.map((proj) => {
              const percentUsed = Math.min(Math.round((proj.spent / proj.budget) * 100), 100);
              const remainingBudget = proj.budget - proj.spent;
              const isCloseToOver = percentUsed >= 90;

              return (
                <div key={proj.id} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs flex flex-col justify-between space-y-5 hover:shadow-xs transition-all">
                  
                  {/* Title & Location */}
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Building2 className="h-4.5 w-4.5 text-indigo-600" />
                        {proj.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-semibold">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        {proj.location}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteProject(proj.id)}
                      className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                      title="Projeyi Sil"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Profitability Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-500">Bütçe Harcama Oranı</span>
                      <span className={`font-extrabold ${isCloseToOver ? 'text-rose-600' : 'text-indigo-600'}`}>
                        %{percentUsed}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          percentUsed >= 95 ? 'bg-rose-600' : percentUsed >= 80 ? 'bg-amber-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${percentUsed}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Financial Breakdown Grid */}
                  <div className="grid grid-cols-2 gap-3.5 bg-slate-50 p-3 rounded-xl text-xs font-medium">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Öngörülen Bütçe</span>
                      <span className="text-[13px] font-extrabold text-slate-700">{proj.budget.toLocaleString('tr-TR')} ₺</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Gerçekleşen Harcama</span>
                      <span className="text-[13px] font-extrabold text-slate-800">{proj.spent.toLocaleString('tr-TR')} ₺</span>
                    </div>
                    <div className="col-span-2 border-t border-slate-150 pt-2 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Kalan Ödenek</span>
                      <span className={`text-[13px] font-black ${remainingBudget < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {remainingBudget.toLocaleString('tr-TR')} ₺
                      </span>
                    </div>
                  </div>

                  {/* Cost Distribution (Birim ve Dağılım Detayları) */}
                  <div className="space-y-2.5">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Maliyet Kalem Dağılımı</h5>
                    
                    {/* Category bars */}
                    <div className="space-y-2 text-[11px]">
                      {Object.entries(proj.mainCategories).map(([cat, val]) => {
                        const valNum = val as number;
                        const totalSpentVal = Math.max(proj.spent, 1);
                        const percent = Math.round((valNum / totalSpentVal) * 100);
                        
                        let barColor = 'bg-slate-700';
                        if (cat === 'Demir') barColor = 'bg-amber-500';
                        if (cat === 'Beton') barColor = 'bg-indigo-500';
                        if (cat === 'İşçilik') barColor = 'bg-emerald-500';
                        if (cat === 'Diğer') barColor = 'bg-purple-500';

                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                              <span className="flex items-center gap-1.5">
                                <span className={`h-2.5 w-2.5 rounded-full ${barColor}`}></span>
                                {cat}
                              </span>
                              <span>{valNum.toLocaleString('tr-TR')} ₺ ({percent}%)</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div className={`h-full ${barColor} rounded-full`} style={{ width: `${percent}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* PANEL 2: TAŞERON & HAKEDİŞ YÖNETİMİ */}
      {activeSubTab === 'hakedis' && (
        <div className="space-y-6" id="const-hakedis">
          
          <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl flex items-start gap-3 text-xs text-emerald-800">
            <Users className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold mb-0.5">Taşeron (Alt Yüklenici) Hakediş Takip Portalı</strong>
              Sistemdeki demirci, kalıpçı, elektrikçi gibi taşeronları yönetin. Gerçekleştirdikleri imalat miktarlarını (m², Ton, Metre vb.) girerek saniyeler içinde hakediş raporu düzenleyebilirsiniz. Onaylanan hakedişler, anında taşeronun cari kartına borç/alacak bakiye olarak yazılır ve gider olarak şantiyeye kaydedilir.
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6" id="hakedis-main-layout">
            
            {/* Hakedis History Table (2/3 size) */}
            <div className="xl:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Geçmiş Hakediş Girişleri</h4>
              
              {hakedisList.length === 0 ? (
                <div className="text-center py-16 text-slate-400 text-xs">
                  Sistemde onaylı veya bekleyen hakediş bulunmuyor.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-2.5 px-3">Tarih</th>
                        <th className="py-2.5 px-3">Proje</th>
                        <th className="py-2.5 px-3">Taşeron (Alt Yüklenici)</th>
                        <th className="py-2.5 px-3">Yapılan İş</th>
                        <th className="py-2.5 px-3">Miktar / Birim</th>
                        <th className="py-2.5 px-3 text-right">Hakediş Tutarı</th>
                        <th className="py-2.5 px-3 text-center">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {hakedisList.map((h) => {
                        const subCari = caris.find(c => c.id === h.subcontractorCariId);
                        const proj = projects.find(p => p.id === h.projectId);

                        return (
                          <tr key={h.id} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 font-mono text-[10px] whitespace-nowrap text-slate-400">{h.date}</td>
                            <td className="py-2.5 px-3 font-semibold text-indigo-700 whitespace-nowrap">{proj?.name || 'Bilinmeyen Şantiye'}</td>
                            <td className="py-2.5 px-3 font-bold text-slate-800">
                              {subCari?.name || 'Genel Taşeron'}
                              <span className="block text-[9px] text-slate-400 font-medium">Hesap: {subCari?.code || 'Yok'}</span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-600">{h.workType}</td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                              {h.quantity} {h.unit}
                              <span className="block text-[9px] text-slate-400 font-medium">Birim Fiyat: {h.unitPrice.toLocaleString('tr-TR')} ₺</span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-black text-rose-600 whitespace-nowrap">
                              {h.totalAmount.toLocaleString('tr-TR')} ₺
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <button
                                onClick={() => handleDeleteHakedis(h.id)}
                                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-all cursor-pointer"
                                title="Hakedişi Sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Subcontractor lists and summary (1/3 size) */}
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Aktif Taşeron Listesi</h4>
              
              <div className="space-y-3.5">
                {caris.filter(c => c.id?.startsWith('sub') || c.name.toLowerCase().includes('usta') || c.name.toLowerCase().includes('taşeron')).map((sub) => {
                  // Calculate total credit (alacak) by summing up hakedis totals
                  const totalSubHakedis = hakedisList
                    .filter(h => h.subcontractorCariId === sub.id)
                    .reduce((sum, item) => sum + item.totalAmount, 0);

                  return (
                    <div key={sub.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <p className="font-extrabold text-slate-800">{sub.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Kapsam: {sub.description || 'Kaba İnşaat Ustası'}</p>
                        <p className="text-[9px] font-mono text-indigo-600 mt-0.5 font-bold">Tel: {sub.phone}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">Hakediş Alacağı</span>
                        <span className="text-xs font-black text-rose-600">{totalSubHakedis.toLocaleString('tr-TR')} ₺</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* PANEL 3: MOBİL ŞANTİYE GİDER GİRİŞİ (OCR PREVIEW) */}
      {false && (
        <div className="space-y-6" id="const-ocr">
          
          <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl flex items-start gap-3 text-xs border border-slate-800">
            <Smartphone className="h-4.5 w-4.5 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold text-white mb-0.5">Saha Şefleri İçin Mobil-Öncelikli Gider Giriş Ekranı (Yapay Zeka OCR)</strong>
              Şantiye şefleri sahadayken çimento, demir, harçlık ve nalbur harcamalarını kaybetmeden anında cep telefonlarından fotoğraflayıp merkeze yollayabilirler. Aşağıdaki **akıllı telefon simülatörü** üzerinden bu pürüzsüz "Sıfır Eğitim" deneyimini test edebilirsiniz!
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="ocr-simulation-grid">
            
            {/* Left Column: Phone Simulator View (5/12 size) */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-[340px] h-[640px] bg-slate-950 rounded-[40px] border-[10px] border-slate-800 shadow-2xl overflow-hidden flex flex-col justify-between p-3 select-none">
                
                {/* iPhone Dynamic Island */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-20 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-slate-900 absolute right-4"></div>
                </div>

                {/* Mobile Screen Area */}
                <div className="bg-slate-50 w-full h-full rounded-[30px] overflow-hidden flex flex-col justify-between pt-8 pb-3 relative">
                  
                  {/* Status Bar */}
                  <div className="flex justify-between items-center px-6 py-1 text-[10px] font-bold text-slate-800 absolute top-1 left-0 right-0 z-10">
                    <span>15:30</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-2 bg-emerald-500 rounded-xs block"></span>
                    </div>
                  </div>

                  {/* Scrollable content */}
                  <div className="flex-1 overflow-y-auto px-4 py-2 space-y-4">
                    
                    {/* Chef Dashboard Header */}
                    <div className="flex items-center justify-between bg-slate-900 text-white p-3.5 rounded-2xl shadow-xs">
                      <div>
                        <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider block">Şantiye Şefi Paneli</span>
                        <h5 className="text-xs font-black">Şef Kemal Usta</h5>
                      </div>
                      <span className="text-[9px] bg-indigo-600 text-white font-extrabold px-2 py-0.5 rounded-full">Mobil</span>
                    </div>

                    {/* Step wizard hint */}
                    <div className="bg-indigo-50 border border-indigo-100 p-2.5 rounded-xl text-[10px] text-indigo-900 leading-normal flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <p>
                        Aşağıdaki örnek belgelerden birine dokunarak **AI OCR taramasını** başlatın ve 3 saniyede gideri merkeze iletin.
                      </p>
                    </div>

                    {/* Receipts choices */}
                    <div className="space-y-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Fotoğrafı Çekilecek Belgeyi Seçin</label>
                      
                      <div className="grid grid-cols-1 gap-2">
                        {MOCK_RECEIPTS.map((rec) => (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => handleTriggerOcrScan(rec)}
                            className={`p-2.5 bg-white border rounded-xl flex items-center justify-between text-left transition-all hover:bg-slate-100 cursor-pointer ${
                              selectedReceipt?.id === rec.id ? 'border-indigo-600 ring-2 ring-indigo-50' : 'border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="p-1.5 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                                <Receipt className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-extrabold text-slate-800 truncate">{rec.supplierName}</p>
                                <p className="text-[9px] text-slate-500 truncate">{rec.materialName}</p>
                              </div>
                            </div>
                            <span className="text-[11px] font-black text-rose-600">
                              {rec.grandTotal.toLocaleString('tr-TR')} ₺
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Scanning Simulation Screen overlay */}
                    {isScanning && (
                      <div className="bg-slate-900/90 text-white p-6 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 border border-slate-800 relative overflow-hidden h-44">
                        <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                        <span className="text-[11px] font-bold tracking-wider animate-pulse uppercase">OCR Yapay Zeka Belgeyi Okuyor...</span>
                        
                        {/* Scanner visual laser line */}
                        <div className="absolute left-0 right-0 h-0.5 bg-indigo-400 shadow-lg shadow-indigo-500 top-1/2 animate-bounce"></div>
                      </div>
                    )}

                    {/* Scan results and categorization in mobile app */}
                    {scanResult && !isScanning && (
                      <div className="bg-white border border-slate-200 p-3 rounded-2xl space-y-3 animate-fade-in text-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <span className="text-[9px] font-bold text-indigo-600 uppercase">Tarama Tamamlandı</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        </div>

                        {/* OCR Data */}
                        <div className="space-y-1 bg-slate-50 p-2 rounded-xl text-[10px]">
                          <p className="font-bold text-slate-700">Firma: <span className="font-extrabold text-slate-900">{scanResult.supplierName}</span></p>
                          <p className="font-bold text-slate-700">Matrah: <span className="font-extrabold text-slate-900">{scanResult.amount.toLocaleString('tr-TR')} ₺</span></p>
                          <p className="font-bold text-slate-700">KDV (%20): <span className="font-extrabold text-slate-900">{scanResult.vatAmount.toLocaleString('tr-TR')} ₺</span></p>
                          <p className="font-bold text-slate-700">Genel Toplam: <span className="font-extrabold text-rose-600">{scanResult.grandTotal.toLocaleString('tr-TR')} ₺</span></p>
                          <p className="font-bold text-slate-700">Malzeme: <span className="font-extrabold text-slate-900">{scanResult.materialName}</span></p>
                        </div>

                        {/* Assign project and send */}
                        <div className="space-y-2.5">
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Hangi Projeye Ait?</label>
                            <select
                              value={selectedProjectForOcr}
                              onChange={(e) => setSelectedProjectForOcr(e.target.value)}
                              className="w-full text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-bold text-slate-700 focus:outline-none"
                            >
                              <option value="">Proje / Şantiye Seçin</option>
                              {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>

                          <button
                            type="button"
                            onClick={handleChefSubmitExpense}
                            disabled={!selectedProjectForOcr || isChefSending}
                            className={`w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer text-center ${
                              (!selectedProjectForOcr || isChefSending) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'
                            }`}
                          >
                            {isChefSending ? 'İletiliyor...' : 'Muhasebe Merkezine Gönder'}
                          </button>
                        </div>
                      </div>
                    )}

                  </div>

                  {/* Mobile Home indicator */}
                  <div className="w-28 h-1 bg-slate-800 rounded-full mx-auto mt-2"></div>
                </div>

              </div>
            </div>

            {/* Right Column: Muhasebe / Office Center (7/12 size) */}
            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Muhasebe Merkezi (Onay Bekleyen Şantiye Giderleri)</h4>
                <span className="bg-slate-100 text-slate-600 text-[10px] font-extrabold px-2.5 py-1 rounded-lg">Ofis Görünümü</span>
              </div>

              {mobileExpenses.length === 0 ? (
                <div className="text-center py-24 text-slate-400 text-xs">
                  <Smartphone className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  Şu an onay bekleyen mobil saha gideri bulunmuyor. Sol taraftaki cep telefonu simülatöründen fiş gönderip onay talep edin.
                </div>
              ) : (
                <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
                  {mobileExpenses.map((mob) => {
                    const proj = projects.find(p => p.id === mob.projectId);

                    return (
                      <div key={mob.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                              mob.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700 animate-pulse'
                            }`}>
                              {mob.status === 'approved' ? 'Onaylandı & Gider Kaydedildi' : 'Onay Bekliyor'}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">Şef: {mob.chefName}</span>
                          </div>

                          <h5 className="font-extrabold text-slate-800">{mob.supplierName}</h5>
                          <p className="text-slate-500 leading-relaxed font-medium">
                            {mob.materialName} - {mob.amount.toLocaleString('tr-TR')} ₺ + {mob.vatAmount.toLocaleString('tr-TR')} ₺ KDV
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Şantiye: <strong className="text-indigo-600">{proj?.name || 'Proje'}</strong> | Tarih: {mob.date}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 md:self-center">
                          <span className="text-sm font-black text-rose-600 mr-2">{mob.grandTotal.toLocaleString('tr-TR')} ₺</span>
                          
                          {mob.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApproveMobileExpense(mob.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                              >
                                Onayla
                              </button>
                              <button
                                onClick={() => handleRejectMobileExpense(mob.id)}
                                className="px-2.5 py-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold cursor-pointer"
                              >
                                Reddet
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* PANEL 4: TEDARİKÇİ VE MALZEME FİYAT KARŞILAŞTIRMA GEÇMİŞİ */}
      {activeSubTab === 'compare' && (
        <div className="space-y-6" id="const-compare">
          
          <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-start gap-3 text-xs text-indigo-800">
            <TrendingUp className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold mb-0.5">Tedarikçi & Malzeme Fiyat Geçmişi Karşılaştırma</strong>
              İnşaat demiri, beton, çimento gibi yapı malzemelerinde farklı tedarikçilerden aldığınız teklifleri veya geçmiş fatura birim fiyatlarını karşılaştırın. Yeni bir alım fiyatı girerken, eğer geçmişteki en ucuz fiyattan daha pahalıysa sistem sizi **% bazlı doğrudan uyararak** tasarruf etmenizi sağlar.
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8" id="compare-grid-layout">
            
            {/* Price Intelligence Input (5/12 size) */}
            <div className="xl:col-span-5 bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Yeni Malzeme Fiyatı Sorgula / Ekle</h4>
              
              <form onSubmit={handleAddNewPriceCompare} className="space-y-4 text-xs">
                
                {/* Material Select */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Malzeme Türü</label>
                  <select
                    value={newPriceCompare.material}
                    onChange={(e) => {
                      setNewPriceCompare({ ...newPriceCompare, material: e.target.value });
                      setPriceWarning(null);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="12'lik İnşaat Demiri (Ton)">12'lik İnşaat Demiri (Ton)</option>
                    <option value="C30 Hazır Beton (m³)">C30 Hazır Beton (m³)</option>
                    <option value="Çimento Torba (50kg)">Çimento Torba (50kg)</option>
                  </select>
                </div>

                {/* Supplier Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tedarikçi Cari Adı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Saray Yapı, Özdemir Demir Çelik"
                    value={newPriceCompare.supplier}
                    onChange={(e) => {
                      setNewPriceCompare({ ...newPriceCompare, supplier: e.target.value });
                      setPriceWarning(null);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>

                {/* Unit Price Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Birim Fiyat (TL)</label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      placeholder="0.00"
                      value={newPriceCompare.price || ''}
                      onChange={(e) => {
                        setNewPriceCompare({ ...newPriceCompare, price: Number(e.target.value) });
                        setPriceWarning(null);
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-bold"
                    />
                    <span className="absolute right-3 top-2 font-bold text-slate-400">₺</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  Fiyat Analizi Yap ve Kaydet
                </button>
              </form>

              {/* Price warnings output */}
              <AnimatePresence>
                {priceWarning && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`p-3.5 rounded-xl border flex items-start gap-2 text-[11px] leading-relaxed ${
                      priceWarning.includes('pahalıdır') 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    {priceWarning.includes('pahalıdır') ? (
                      <AlertTriangle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <p>{priceWarning}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Historical price lists (7/12 size) */}
            <div className="xl:col-span-7 bg-white border border-slate-100 rounded-2xl p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Malzeme Fiyat Arşivi & En Ucuz Tedarikçiler</h4>
                
                <select
                  value={searchMaterial}
                  onChange={(e) => setSearchMaterial(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="12'lik İnşaat Demiri (Ton)">12'lik İnşaat Demiri (Ton)</option>
                  <option value="C30 Hazır Beton (m³)">C30 Hazır Beton (m³)</option>
                  <option value="Çimento Torba (50kg)">Çimento Torba (50kg)</option>
                </select>
              </div>

              {/* Filtered Material Price History */}
              <div className="space-y-4">
                
                {/* Historical Table */}
                <div className="border border-slate-100 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-2.5 px-3">Tarih</th>
                        <th className="py-2.5 px-3">Tedarikçi</th>
                        <th className="py-2.5 px-3 text-right">Birim Fiyat</th>
                        <th className="py-2.5 px-3 font-mono">Belge/Fiş</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {materialPrices
                        .filter(p => p.materialName === searchMaterial)
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((price) => {
                          const isCheapestForMaterial = !materialPrices
                            .filter(pm => pm.materialName === searchMaterial)
                            .some(pm => pm.unitPrice < price.unitPrice);

                          return (
                            <tr key={price.id} className={`hover:bg-slate-50/50 ${isCheapestForMaterial ? 'bg-emerald-50/20' : ''}`}>
                              <td className="py-2.5 px-3 font-mono text-slate-400">{price.date}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-800">
                                {price.supplierName}
                                {isCheapestForMaterial && (
                                  <span className="ml-1.5 inline-block bg-emerald-100 text-emerald-800 text-[8px] font-black uppercase px-1.5 py-0.5 rounded">
                                    En Ucuz Alım
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right font-black text-slate-800">
                                {price.unitPrice.toLocaleString('tr-TR')} ₺
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">{price.invoiceNo}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

              </div>
            </div>

          </div>

        </div>
      )}

      {/* --- CREATOR MODALS --- */}

      {/* PROJECT CREATOR MODAL */}
      <AnimatePresence>
        {showProjectModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                  Yeni Şantiye / Proje Bütçe Takibi Başlat
                </h3>
                <button
                  onClick={() => setShowProjectModal(false)}
                  className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Proje/Şantiye Adı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: A Blok Konut Projesi, Kemerburgaz Villaları"
                    value={newProject.name}
                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Şantiye Lokasyon / Adres</label>
                  <input
                    type="text"
                    placeholder="Örn: Kadıköy, İstanbul"
                    value={newProject.location}
                    onChange={(e) => setNewProject({ ...newProject, location: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>

                {/* Total Budget */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Öngörülen Proje Bütçesi (TL)</label>
                  <input
                    type="number"
                    required
                    placeholder="0"
                    value={newProject.budget || ''}
                    onChange={(e) => setNewProject({ ...newProject, budget: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-bold"
                  />
                </div>

                {/* Categorized Budgets for Demir, Beton, Isclik, Diger */}
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Birim Kalem Bütçe Dağılımı</label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 font-semibold block">Demir Bütçesi</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={newProject.dBudget || ''}
                        onChange={(e) => setNewProject({ ...newProject, dBudget: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 font-semibold block">Beton Bütçesi</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={newProject.bBudget || ''}
                        onChange={(e) => setNewProject({ ...newProject, bBudget: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 font-semibold block">İşçilik Bütçesi</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={newProject.iBudget || ''}
                        onChange={(e) => setNewProject({ ...newProject, iBudget: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 font-semibold block">Diğer Gider Bütçesi</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={newProject.diBudget || ''}
                        onChange={(e) => setNewProject({ ...newProject, diBudget: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowProjectModal(false)}
                    className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl font-bold cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Bütçe Takibini Başlat
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TAŞERON HAKEDİŞ CREATOR MODAL */}
      <AnimatePresence>
        {showHakedisModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Hammer className="h-5 w-5 text-indigo-600" />
                  Taşeron Hakediş Girişi ve Alacak İşleme
                </h3>
                <button
                  onClick={() => setShowHakedisModal(false)}
                  className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <form onSubmit={handleCreateHakedis} className="space-y-4 text-xs">
                
                {/* Select Project */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">İlgili Şantiye / Proje</label>
                  <select
                    required
                    value={newHakedis.projectId}
                    onChange={(e) => setNewHakedis({ ...newHakedis, projectId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="">Proje Seçin</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Select Subcontractor Cari */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Taşeron Cari Kartı</label>
                  <select
                    required
                    value={newHakedis.subcontractorCariId}
                    onChange={(e) => setNewHakedis({ ...newHakedis, subcontractorCariId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="">Taşeron Seçin</option>
                    {caris
                      .filter(c => c.id?.startsWith('sub') || c.name.toLowerCase().includes('usta') || c.name.toLowerCase().includes('taşeron'))
                      .map(sub => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                  </select>
                </div>

                {/* Work Type Description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Yapılan İmalat/İş Açıklaması</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: 2. Kat Kalıp Çakımı, Grobeton Demir Bağlama"
                    value={newHakedis.workType}
                    onChange={(e) => setNewHakedis({ ...newHakedis, workType: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>

                {/* Quantity and unit price */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-semibold block">Miktar</span>
                    <input
                      type="number"
                      required
                      placeholder="0"
                      value={newHakedis.quantity || ''}
                      onChange={(e) => setNewHakedis({ ...newHakedis, quantity: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-semibold block">Birim</span>
                    <select
                      value={newHakedis.unit}
                      onChange={(e) => setNewHakedis({ ...newHakedis, unit: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-bold text-slate-700 focus:outline-none"
                    >
                      <option value="m²">m²</option>
                      <option value="Ton">Ton</option>
                      <option value="Metre">Metre</option>
                      <option value="Torba">Torba</option>
                      <option value="Adet">Adet</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-semibold block">Birim Fiyat</span>
                    <input
                      type="number"
                      required
                      placeholder="0"
                      value={newHakedis.unitPrice || ''}
                      onChange={(e) => setNewHakedis({ ...newHakedis, unitPrice: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-bold"
                    />
                  </div>
                </div>

                {/* Total amount preview */}
                <div className="bg-slate-50 p-3 rounded-xl flex items-center justify-between font-bold text-xs">
                  <span className="text-slate-500">Hesaplanan Toplam Hakediş Alacağı:</span>
                  <span className="text-sm font-black text-rose-600">
                    {((newHakedis.unitPrice || 0) * (newHakedis.quantity || 0)).toLocaleString('tr-TR')} ₺
                  </span>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowHakedisModal(false)}
                    className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl font-bold cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Hakedişi Kaydet & Alacaklandır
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
