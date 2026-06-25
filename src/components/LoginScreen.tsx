import React, { useState } from 'react';
import { 
  auth, 
  db, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  doc, 
  setDoc, 
  getDoc,
  collection,
  writeBatch
} from '../firebase';
import { 
  Building2, 
  Mail, 
  Lock, 
  User, 
  Briefcase, 
  Key, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  EyeOff,
  Users,
  ChevronRight
} from 'lucide-react';
import { INITIAL_CARIS, INITIAL_TRANSACTIONS } from '../data/mockData';

interface LoginScreenProps {
  onLoginSuccess: (userProfile: {
    uid: string;
    email: string;
    name: string;
    role: string;
    tenantId: string;
  }) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [registerType, setRegisterType] = useState<'admin' | 'staff'>('admin');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Initial Waybills, Stock, Mutabakats, and Logs for fresh Admin databases
  const INITIAL_STOCK = [
    { id: 'st1', code: 'STK-001', name: 'Profil Demir (6m)', unit: 'Adet', quantity: 150, purchasePrice: 450, salePrice: 620, minLevel: 10, createdAt: new Date().toISOString() },
    { id: 'st2', code: 'STK-002', name: 'Çimento (50 kg)', unit: 'Adet', quantity: 240, purchasePrice: 125, salePrice: 180, minLevel: 20, createdAt: new Date().toISOString() },
    { id: 'st3', code: 'STK-003', name: 'Beton Çivisi (Koli)', unit: 'Koli', quantity: 18, purchasePrice: 85, salePrice: 140, minLevel: 5, createdAt: new Date().toISOString() }
  ];

  const INITIAL_WAYBILLS = [
    { id: 'w1', cariId: 'c2', documentNo: 'IRS202600012', date: '2026-06-10', description: '50 Kutu Çizim Cetveli ve Teknik Kalem', amount: 4800, status: 'invoiced', invoiceNumber: 'FT-2026-1012', createdAt: '2026-06-10T10:00:00.000Z' },
    { id: 'w2', cariId: 'c1', documentNo: 'IRS202600015', date: '2026-06-18', description: '15 Ton Çimento Sevkiyatı', amount: 18500, status: 'pending', createdAt: '2026-06-18T14:30:00.000Z' },
    { id: 'w3', cariId: 'c2', documentNo: 'IRS202600018', date: '2026-06-22', description: 'Şantiye Denetim Hizmet Raporu Çıktıları', amount: 1500, status: 'pending', createdAt: '2026-06-22T09:00:00.000Z' }
  ];

  const INITIAL_RECURRING = [
    { id: 'r1', cariId: 'c6', name: 'Aylık Merkez Ofis Kirası', category: 'Kira Ödemesi', amount: 15000, paymentType: 'bank_transfer', type: 'expense', interval: 'monthly', nextRunDate: '2026-07-05', lastRunDate: '2026-06-05', isActive: true },
    { id: 'r2', cariId: 'c5', name: 'Aylık Fiber İnternet Ödemesi', category: 'Fatura Ödemesi', amount: 450, paymentType: 'credit_card', type: 'expense', interval: 'monthly', nextRunDate: '2026-07-25', lastRunDate: '2026-05-25', isActive: true }
  ];

  const INITIAL_MUTABAKATS = [
    { id: 'm1', cariId: 'c2', date: '2026-06-01', period: '2026/Mayıs', ourBalance: 85000, status: 'approved', sentAt: '2026-06-01T09:00:00.000Z', respondedAt: '2026-06-02T11:45:00.000Z' },
    { id: 'm2', cariId: 'c1', date: '2026-06-20', period: '2026/Haziran', ourBalance: -45000, status: 'pending', sentAt: '2026-06-20T10:30:00.000Z' }
  ];

  const INITIAL_LOGS = [
    { id: 'log_1', timestamp: new Date().toISOString(), user: 'Yönetici (Siz)', action: 'Şirket Veritabanı Kurulumu', details: 'Bulut altyapısında yeni şirket kayıtları başarıyla oluşturuldu ve şifrelendi.', ipAddress: '192.168.1.1' }
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      // 1. Authenticate with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Fetch User Profile Doc from Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        throw new Error('Kullanıcı profil kaydı bulunamadı. Lütfen tekrar kaydolun.');
      }

      const userData = userDocSnap.data();

      // Check status
      if (userData.status === 'inactive') {
        throw new Error('Hesabınız dondurulmuştur. Lütfen şirket yöneticiniz ile iletişime geçin.');
      }

      // Success Callback
      onLoginSuccess({
        uid: user.uid,
        email: user.email || email,
        name: userData.name || 'Bilinmeyen Kullanıcı',
        role: userData.role || 'Muhasebe',
        tenantId: userData.tenantId || user.uid,
      });

    } catch (err: any) {
      console.error(err);
      let turkishError = err.message || 'Giriş yapılamadı.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        turkishError = 'E-posta adresi veya şifre hatalı. Lütfen kontrol edin.';
      } else if (err.code === 'auth/invalid-email') {
        turkishError = 'Geçersiz bir e-posta adresi girdiniz.';
      }
      setErrorMsg(turkishError);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // Validations
    if (!email || !password || !name) {
      setErrorMsg('Lütfen tüm zorunlu alanları doldurun.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Şifreniz en az 6 karakter uzunluğunda olmalıdır.');
      return;
    }

    if (registerType === 'admin' && !companyName) {
      setErrorMsg('Lütfen şirketinizin adını girin.');
      return;
    }

    if (registerType === 'staff' && !companyCode) {
      setErrorMsg('Lütfen katılmak istediğiniz Şirket Kodunu girin.');
      return;
    }

    setLoading(true);

    try {
      let linkedTenantId = '';

      if (registerType === 'staff') {
        // Validate Company Code (it must exist in tenants collection)
        const tenantRef = doc(db, 'tenants', companyCode.trim());
        const tenantSnap = await getDoc(tenantRef);
        if (!tenantSnap.exists()) {
          throw new Error('Girdiğiniz Şirket Kodu bulunamadı veya geçersiz. Lütfen yöneticinizden doğru kodu talep edin.');
        }
        linkedTenantId = companyCode.trim();
      }

      // 1. Create User in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      if (registerType === 'admin') {
        linkedTenantId = user.uid; // Admin's tenant ID is their UID

        // Create Tenant Document with Company and Personal Info
        const tenantRef = doc(db, 'tenants', linkedTenantId);
        await setDoc(tenantRef, {
          companyInfo: {
            companyName: companyName,
            taxOffice: '',
            taxNumber: '',
            address: '',
            phone: '',
            email: email,
            createdAt: new Date().toISOString()
          },
          personalInfo: {
            fullName: name,
            title: 'Yönetici',
            email: email,
            phone: ''
          }
        });

        // Initialize Firestore subcollections with sample mock data so user has starting data
        const batch = writeBatch(db);

        // Subcollection: caris
        INITIAL_CARIS.forEach((c) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'caris', c.id);
          batch.set(docRef, { ...c, createdAt: new Date().toISOString() });
        });

        // Subcollection: transactions
        INITIAL_TRANSACTIONS.forEach((t) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'transactions', t.id);
          batch.set(docRef, { ...t, createdAt: new Date().toISOString() });
        });

        // Subcollection: stockItems
        INITIAL_STOCK.forEach((st) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'stockItems', st.id);
          batch.set(docRef, st);
        });

        // Subcollection: waybills
        INITIAL_WAYBILLS.forEach((w) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'waybills', w.id);
          batch.set(docRef, w);
        });

        // Subcollection: recurringInvoices
        INITIAL_RECURRING.forEach((r) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'recurringInvoices', r.id);
          batch.set(docRef, r);
        });

        // Subcollection: mutabakats
        INITIAL_MUTABAKATS.forEach((m) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'mutabakats', m.id);
          batch.set(docRef, m);
        });

        // Subcollection: activityLogs
        INITIAL_LOGS.forEach((l) => {
          const docRef = doc(db, 'tenants', linkedTenantId, 'activityLogs', l.id);
          batch.set(docRef, l);
        });

        await batch.commit();
      }

      // 2. Create User Profile Document
      const role = registerType === 'admin' ? 'Yönetici' : 'Muhasebe'; // Employees join as 'Muhasebe' first, can be upgraded
      const userProfileRef = doc(db, 'users', user.uid);
      await setDoc(userProfileRef, {
        uid: user.uid,
        name: name,
        email: email,
        role: role,
        tenantId: linkedTenantId,
        status: 'active',
        createdAt: new Date().toISOString()
      });

      setSuccessMsg(
        registerType === 'admin' 
          ? 'Şirketiniz başarıyla kuruldu! Giriş yapılıyor...' 
          : 'Kullanıcı kaydı başarıyla tamamlandı ve şirkete dahil olundu! Giriş yapılıyor...'
      );

      // Log activity in background if registered successfully
      setTimeout(() => {
        onLoginSuccess({
          uid: user.uid,
          email: email,
          name: name,
          role: role,
          tenantId: linkedTenantId,
        });
      }, 1500);

    } catch (err: any) {
      console.error(err);
      let turkishError = err.message || 'Kayıt yapılırken bir hata oluştu.';
      if (err.code === 'auth/email-already-in-use') {
        turkishError = 'Bu e-posta adresi zaten kullanımda. Giriş yapmayı deneyin.';
      } else if (err.code === 'auth/weak-password') {
        turkishError = 'Şifre çok zayıf. En az 6 karakter olmalıdır.';
      } else if (err.code === 'auth/invalid-email') {
        turkishError = 'Geçersiz bir e-posta adresi girdiniz.';
      }
      setErrorMsg(turkishError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans" id="login-container">
      <div className="max-w-5xl w-full mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[640px]">
        
        {/* Left Side: Modern Interactive Info Panel */}
        <div className="md:col-span-5 bg-gradient-to-tr from-indigo-700 via-indigo-600 to-blue-500 p-8 md:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Ambient circles */}
          <div className="absolute -top-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
          <div className="absolute -bottom-24 -right-12 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/15 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <span className="font-black text-xl tracking-tight text-white">Cari Defter PRO</span>
            </div>
            
            <div className="mt-12 space-y-2">
              <h1 className="text-3xl font-black tracking-tight leading-none text-white">
                Ortak Finansal Altyapı
              </h1>
              <p className="text-sm text-indigo-100 font-medium">
                Sınırsız kullanıcı, anlık eşitleme ve tam kontrol.
              </p>
            </div>
          </div>

          <div className="space-y-6 my-8 relative z-10">
            <div className="flex gap-4 items-start">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center shrink-0 border border-white/10">
                <Users className="h-4 w-4 text-indigo-200" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Çoklu Personel Yönetimi</h4>
                <p className="text-xs text-indigo-100 mt-1">Muhasebe, Finans ve Müşteri İlişkileri personellerinizi farklı yetkilerle davet edin.</p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center shrink-0 border border-white/10">
                <Sparkles className="h-4 w-4 text-indigo-200" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Gerçek Zamanlı Bulut Senkronizasyonu</h4>
                <p className="text-xs text-indigo-100 mt-1">Herhangi bir personelin girdiği işlem, tüm şubeler ve cihazlarda saniyeler içinde güncellenir.</p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center shrink-0 border border-white/10">
                <Key className="h-4 w-4 text-indigo-200" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">Güvenli Yetkilendirme ve Günlük</h4>
                <p className="text-xs text-indigo-100 mt-1">Kimin hangi işlemi, ne zaman, hangi cihazdan sildiğini veya güncellediğini geriye dönük izleyin.</p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 relative z-10 text-xs text-indigo-200 flex justify-between items-center">
            <span>© 2026 Cari Defter Cloud</span>
            <span className="flex items-center gap-1">Bulut Sunucu Aktif <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" /></span>
          </div>
        </div>

        {/* Right Side: Tabbed Login / Sign Up Forms */}
        <div className="md:col-span-7 p-8 md:p-12 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            {/* Tabs Selector */}
            <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8">
              <button
                type="button"
                onClick={() => { setActiveTab('login'); setErrorMsg(null); }}
                className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all ${
                  activeTab === 'login' 
                    ? 'bg-white text-slate-800 shadow-md shadow-slate-200/50' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('register'); setErrorMsg(null); }}
                className={`flex-1 py-2.5 text-xs font-black rounded-xl transition-all ${
                  activeTab === 'register' 
                    ? 'bg-white text-slate-800 shadow-md shadow-slate-200/50' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Kayıt Ol (Şirket Kur / Katıl)
              </button>
            </div>

            {/* Error and Success Banners */}
            {errorMsg && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 text-rose-700 animate-in fade-in duration-200">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-500" />
                <span className="text-xs font-semibold">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-3 text-emerald-700 animate-in fade-in duration-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-500" />
                <span className="text-xs font-semibold">{successMsg}</span>
              </div>
            )}

            {activeTab === 'login' ? (
              /* LOGIN FORM */
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-800">Hoş Geldiniz</h2>
                  <p className="text-slate-500 text-xs mt-1">Şirket hesabınıza giriş yapmak için bilgilerinizi girin.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-700 text-xs font-black mb-1.5">E-posta Adresi</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ornek@sirketiniz.com"
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-slate-700 text-xs font-black">Şifre</label>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-12 py-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-black text-xs rounded-xl shadow-lg shadow-indigo-100 hover:shadow-xl transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer border-0"
                >
                  {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                  {!loading && <ChevronRight className="h-4 w-4" />}
                </button>
              </form>
            ) : (
              /* REGISTER FORM */
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-800">Yeni Hesap Oluştur</h2>
                  <p className="text-slate-500 text-xs mt-1">Lütfen sistemdeki rolünüzü seçerek formu doldurun.</p>
                </div>

                {/* Account Type Selector */}
                <div className="grid grid-cols-2 gap-3 mb-2">
                  <button
                    type="button"
                    onClick={() => setRegisterType('admin')}
                    className={`py-3 px-4 border text-center rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      registerType === 'admin'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    <span className="text-[10px] font-black uppercase tracking-wider">Şirket Sahibi (Yönetici)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegisterType('staff')}
                    className={`py-3 px-4 border text-center rounded-xl flex flex-col items-center gap-1.5 transition-all ${
                      registerType === 'staff'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <Briefcase className="h-4 w-4" />
                    <span className="text-[10px] font-black uppercase tracking-wider">Personel (Çalışan)</span>
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-700 text-xs font-black mb-1">Adınız Soyadınız</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ahmet Yılmaz"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 text-xs font-black mb-1">E-posta Adresi</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ornek@sirketiniz.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {registerType === 'admin' ? (
                    <div>
                      <label className="block text-slate-700 text-xs font-black mb-1">Şirket / Firma Adı</label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Merkez Ticaret A.Ş."
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                          required={registerType === 'admin'}
                          disabled={loading}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-slate-700 text-xs font-black mb-1">Şirket Giriş Kodu (Yöneticiden Alınan Kodu Girin)</label>
                      <div className="relative">
                        <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={companyCode}
                          onChange={(e) => setCompanyCode(e.target.value)}
                          placeholder="Yöneticinin Settings panelindeki kod"
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                          required={registerType === 'staff'}
                          disabled={loading}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-slate-700 text-xs font-black mb-1">Şifre</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 6 Karakter"
                        className="w-full pl-10 pr-12 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 rounded-xl text-sm transition-all outline-none"
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-black text-xs rounded-xl shadow-lg shadow-indigo-100 hover:shadow-xl transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer border-0"
                >
                  {loading ? 'Hesap Oluşturuluyor...' : 'Hesap Oluştur'}
                  {!loading && <ChevronRight className="h-4 w-4" />}
                </button>
              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
