import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  User, 
  Users, 
  Save, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Key, 
  AlertCircle,
  Crown,
  Copy
} from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, query, collection, where, onSnapshot, writeBatch } from 'firebase/firestore';

interface SettingsModuleProps {
  onLogActivity: (action: string, details: string) => void;
  onSetBackupMessage: (message: { text: string; type: 'success' | 'error' }) => void;
  userProfile: {
    uid: string;
    email: string;
    name: string;
    role: string;
    tenantId: string;
  } | null;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export function SettingsModule({ onLogActivity, onSetBackupMessage, userProfile }: SettingsModuleProps) {
  const [activeSubTab, setActiveSubTab] = useState<'company' | 'personal' | 'users'>('company');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // --- 1. Firma Bilgileri States ---
  const [companyInfo, setCompanyInfo] = useState({
    companyName: 'Merkez Ticaret A.Ş.',
    taxOffice: 'Beşiktaş V.D.',
    taxNumber: '8930491039',
    address: 'Nispetiye Cd. No: 44, Beşiktaş / İstanbul',
    phone: '+90 212 555 1234',
    email: 'info@merkezticaret.com',
    website: 'www.merkezticaret.com'
  });

  // --- 2. Kişisel Bilgiler States ---
  const [personalInfo, setPersonalInfo] = useState({
    fullName: 'Yönetici',
    email: 'admin@caridefter.com',
    phone: '+90 532 123 4567'
  });

  const [passwordState, setPasswordState] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // --- 3. Kayıtlı Kullanıcılar States ---
  const [usersList, setUsersList] = useState<RegisteredUser[]>([]);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'Muhasebe'
  });

  // Load settings on mount and listen to changes
  useEffect(() => {
    if (!userProfile?.tenantId) return;

    const loadSettings = async () => {
      try {
        const docRef = doc(db, 'tenants', userProfile.tenantId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.companyInfo) setCompanyInfo(data.companyInfo);
          if (data.personalInfo) setPersonalInfo(data.personalInfo);
        } else {
          // Initialize tenant document if empty
          await setDoc(docRef, {
            companyInfo,
            personalInfo: {
              fullName: userProfile.name,
              email: userProfile.email,
              phone: ''
            }
          }, { merge: true });
        }
      } catch (err) {
        console.error('Error loading settings:', err);
      }
    };

    loadSettings();

    // Set personalInfo name to match profile initially
    setPersonalInfo(prev => ({
      ...prev,
      fullName: userProfile.name,
      email: userProfile.email
    }));

    // Real-time listener for users in this tenant
    const q = query(collection(db, 'users'), where('tenantId', '==', userProfile.tenantId));
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const list: RegisteredUser[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          name: data.name || 'İsimsiz Kullanıcı',
          email: data.email || '',
          role: data.role || 'Muhasebe',
          status: data.status || 'active',
          createdAt: data.createdAt ? data.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]
        });
      });
      setUsersList(list);
    }, (err) => {
      console.error('Error listening to users:', err);
    });

    return () => unsubscribeUsers();
  }, [userProfile?.tenantId]);

  const triggerFeedback = (message: string) => {
    setSuccessMsg(message);
    setTimeout(() => {
      setSuccessMsg(null);
    }, 4000);
  };

  // --- 1. Save Company Info ---
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (userProfile?.tenantId) {
        await setDoc(doc(db, 'tenants', userProfile.tenantId), {
          companyInfo: companyInfo
        }, { merge: true });
        
        // Dispatch a custom event to let other components know the company name might have changed
        window.dispatchEvent(new Event('company_info_updated'));
        
        onLogActivity('Firma Bilgileri Güncelleme', `Firma unvanı "${companyInfo.companyName}" olarak güncellendi.`);
        triggerFeedback('Firma bilgileri başarıyla kaydedildi.');
      }
    } catch (err) {
      console.error('Error saving company:', err);
      alert('Firma bilgileri kaydedilemedi.');
    }
  };

  // --- 2. Save Personal Info ---
  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (userProfile?.tenantId) {
        const batch = writeBatch(db);
        
        // Update user profile doc
        batch.update(doc(db, 'users', userProfile.uid), {
          name: personalInfo.fullName
        });

        // Update tenant settings doc
        batch.set(doc(db, 'tenants', userProfile.tenantId), {
          personalInfo: personalInfo
        }, { merge: true });

        await batch.commit();

        onLogActivity('Kişisel Bilgiler Güncelleme', `Kişisel bilgiler güncellendi: ${personalInfo.fullName} (${personalInfo.email})`);
        triggerFeedback('Kişisel bilgileriniz başarıyla kaydedildi.');
      }
    } catch (err) {
      console.error('Error saving personal:', err);
      alert('Kişisel bilgiler kaydedilemedi.');
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Şifre güncelleme işlemi için lütfen hesap giriş ekranındaki şifre sıfırlama yönergelerini kullanınız.');
  };

  // --- 4. User Actions ---
  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
      onLogActivity('Kullanıcı Rolü Güncelleme', `Kullanıcı rolü "${newRole}" olarak güncellendi.`);
      triggerFeedback('Kullanıcı yetki rolü başarıyla güncellendi.');
    } catch (err) {
      console.error('Error updating role:', err);
      alert('Kullanıcı rolü güncellenemedi.');
    }
  };

  const toggleUserStatus = async (id: string) => {
    const target = usersList.find(u => u.id === id);
    if (!target) return;
    if (target.role === 'Yönetici') {
      alert('Yönetici hesabının durumu pasife alınamaz!');
      return;
    }

    try {
      const nextStatus = target.status === 'active' ? 'inactive' : 'active';
      await updateDoc(doc(db, 'users', id), { status: nextStatus });
      onLogActivity('Kullanıcı Durumu Değiştirme', `"${target.name}" isimli personelin durumu "${nextStatus === 'active' ? 'Aktif' : 'Pasif'}" olarak güncellendi.`);
      triggerFeedback('Kullanıcı durumu başarıyla güncellendi.');
    } catch (err) {
      console.error('Error toggling status:', err);
      alert('Kullanıcı durumu güncellenemedi.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    const target = usersList.find(u => u.id === id);
    if (!target) return;
    if (target.role === 'Yönetici') {
      alert('Ana yönetici hesabı sistemden silinemez!');
      return;
    }

    if (confirm(`"${target.name}" isimli kullanıcının yetkilerini iptal edip sistemden tamamen silmek istediğinize emin misiniz?`)) {
      try {
        await deleteDoc(doc(db, 'users', id));
        onLogActivity('Kullanıcı Silme', `"${target.name}" (${target.role}) personeli sistemden silindi.`);
        triggerFeedback('Kullanıcı sistemden güvenle kaldırıldı.');
      } catch (err) {
        console.error('Error deleting user:', err);
        alert('Kullanıcı silinemedi.');
      }
    }
  };

  return (
    <div className="space-y-6" id="settings-module-root">
      {/* Toast Notification */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl flex items-center gap-3 animate-fade-in border border-emerald-500/30">
          <CheckCircle2 className="h-5 w-5 text-emerald-100 shrink-0" />
          <span className="text-xs font-black tracking-tight">{successMsg}</span>
        </div>
      )}

      {/* Page Description Banner */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-indigo-600" />
            Sistem Ayarları ve Şirket Yönetimi
          </h2>
          <p className="text-[11px] text-slate-400 mt-1">
            Firma profili, kişisel hesap ve sisteme erişim yetkisi olan personelleri buradan yönetebilirsiniz.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5 text-indigo-500" />
            PROFESYONEL LİSANS
          </span>
        </div>
      </div>

      {/* Main Grid Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Sidebar Navigation */}
        <div className="lg:col-span-1 bg-white border border-slate-100 rounded-2xl p-4 shadow-xs h-fit space-y-1">
          <button
            onClick={() => setActiveSubTab('company')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 text-left ${
              activeSubTab === 'company'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4.5 w-4.5" />
            <span>Firma Bilgileri</span>
          </button>

          <button
            onClick={() => setActiveSubTab('personal')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 text-left ${
              activeSubTab === 'personal'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <User className="h-4.5 w-4.5" />
            <span>Kişisel Bilgiler</span>
          </button>

          <button
            onClick={() => setActiveSubTab('users')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition-all cursor-pointer border-0 text-left ${
              activeSubTab === 'users'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Users className="h-4.5 w-4.5" />
            <span>Kayıtlı Kullanıcılar</span>
          </button>
        </div>

        {/* Right Form/Content Panel */}
        <div className="lg:col-span-3">
          
          {/* TAB 1: FIRMA BILGILERI */}
          {activeSubTab === 'company' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-800">Firma Profil Bilgileri</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Oluşturulan irsaliye, teklif ve fatura çıktıları üzerinde bu bilgiler yer alacaktır.</p>
              </div>

              <form onSubmit={handleSaveCompany} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Firma Resmi Unvanı <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-semibold"
                      value={companyInfo.companyName}
                      onChange={e => setCompanyInfo({ ...companyInfo, companyName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Vergi Dairesi</label>
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                      value={companyInfo.taxOffice}
                      onChange={e => setCompanyInfo({ ...companyInfo, taxOffice: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Vergi No / TCKN</label>
                    <input
                      type="text"
                      maxLength={11}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-mono font-medium"
                      value={companyInfo.taxNumber}
                      onChange={e => setCompanyInfo({ ...companyInfo, taxNumber: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Telefon Numarası</label>
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                      value={companyInfo.phone}
                      onChange={e => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">E-Posta Adresi</label>
                    <input
                      type="email"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                      value={companyInfo.email}
                      onChange={e => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5 col-span-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Web Adresi</label>
                    <input
                      type="text"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                      value={companyInfo.website}
                      onChange={e => setCompanyInfo({ ...companyInfo, website: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5 col-span-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Resmi Adres</label>
                    <textarea
                      rows={3}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                      value={companyInfo.address}
                      onChange={e => setCompanyInfo({ ...companyInfo, address: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-50">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-600/15 cursor-pointer border-0"
                  >
                    <Save className="h-4 w-4" />
                    Bilgileri Kaydet
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: KISISEL BILGILER */}
          {activeSubTab === 'personal' && (
            <div className="space-y-6">
              {/* Account Settings */}
              <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Kişisel Hesap Ayarları</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Sisteme giriş yaptığınız profil bilgilerini güncelleyin.</p>
                </div>

                <form onSubmit={handleSavePersonal} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Ad Soyad</label>
                      <input
                        type="text"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-semibold"
                        value={personalInfo.fullName}
                        onChange={e => setPersonalInfo({ ...personalInfo, fullName: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">E-posta (Giriş Kimliği)</label>
                      <input
                        type="email"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                        value={personalInfo.email}
                        onChange={e => setPersonalInfo({ ...personalInfo, email: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Cep Telefonu</label>
                      <input
                        type="text"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                        value={personalInfo.phone}
                        onChange={e => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-50">
                    <button
                      type="submit"
                      className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-600/15 cursor-pointer border-0"
                    >
                      <Save className="h-4 w-4" />
                      Profilimi Kaydet
                    </button>
                  </div>
                </form>
              </div>

              {/* Password Change Card */}
              <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-100 pb-3 flex items-center gap-2 text-amber-800">
                  <Key className="h-4 w-4 text-amber-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Giriş Şifresini Değiştir</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Güvenliğiniz için şifrenizi düzenli aralıklarla yenilemeniz önerilir.</p>
                  </div>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Mevcut Şifre</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                        value={passwordState.currentPassword}
                        onChange={e => setPasswordState({ ...passwordState, currentPassword: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Yeni Şifre</label>
                      <input
                        type="password"
                        placeholder="En az 6 karakter"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                        value={passwordState.newPassword}
                        onChange={e => setPasswordState({ ...passwordState, newPassword: e.target.value })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Yeni Şifre (Tekrar)</label>
                      <input
                        type="password"
                        placeholder="Yeniden yazın"
                        className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 bg-slate-50/20 font-medium"
                        value={passwordState.confirmPassword}
                        onChange={e => setPasswordState({ ...passwordState, confirmPassword: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-50">
                    <button
                      type="submit"
                      className="flex items-center gap-2 px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-amber-600/15 cursor-pointer border-0"
                    >
                      <Key className="h-4 w-4" />
                      Şifreyi Güncelle
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: KAYITLI KULLANICILAR */}
          {activeSubTab === 'users' && (
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
              
              {/* Şirket Kodu Davet Widget */}
              <div className="bg-indigo-50/40 border border-indigo-100/80 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-black uppercase text-indigo-600 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md">ŞİRKET GİRİŞ KODU (TENANT ID)</span>
                  <h4 className="text-xs font-black text-slate-800">Personellerinizi Bu Kod ile Davet Edin</h4>
                  <p className="text-[10px] text-slate-500 leading-normal max-w-xl font-medium">
                    Personelleriniz sisteme kayıt olurken bu kodu girerek doğrudan firmanızın ortak bulut veritabanına bağlanır. Onları davet etmek için kodu kopyalayıp paylaşın.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-white border border-slate-200/80 rounded-xl p-1.5 shrink-0 w-full md:w-auto justify-between shadow-xs">
                  <span className="font-mono text-xs font-bold text-indigo-600 px-3 truncate select-all">
                    {userProfile?.tenantId}
                  </span>
                  <button
                    onClick={() => {
                      if (userProfile?.tenantId) {
                        navigator.clipboard.writeText(userProfile.tenantId);
                        triggerFeedback('Şirket davet kodu panoya kopyalandı!');
                      }
                    }}
                    className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors border-0 cursor-pointer flex items-center gap-1.5 text-[11px] font-black shadow-sm"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Kopyala
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Sistem Kullanıcıları ve Yetkilendirme</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Sisteme erişebilen, cari kartlar ve işlemler üzerinde rol düzeylerine göre yetkili olan aktif çalışma arkadaşlarınız.</p>
                </div>
                <button
                  onClick={() => setShowAddUserModal(true)}
                  className="flex items-center justify-center gap-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-600/15 cursor-pointer border-0"
                >
                  <Plus className="h-4 w-4" />
                  Davet Yönergelerini Gör
                </button>
              </div>

              {/* Users Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {usersList.map((usr) => {
                  const isManager = usr.role === 'Yönetici';
                  const isCurrentUser = usr.id === userProfile?.uid;
                  return (
                    <div 
                      key={usr.id} 
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs transition-all ${
                        usr.status === 'active' 
                          ? 'bg-slate-50/50 border-slate-150' 
                          : 'bg-slate-100/50 border-slate-200/60 opacity-70'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isManager ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-indigo-600 text-white">
                              Yönetici
                            </span>
                          ) : (
                            <select
                              value={usr.role}
                              onChange={(e) => handleUpdateUserRole(usr.id, e.target.value)}
                              disabled={userProfile?.role !== 'Yönetici'}
                              className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-slate-200 text-slate-700 border border-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
                            >
                              <option value="Muhasebe">Muhasebe</option>
                              <option value="Finans Sorumlusu">Finans Sorumlusu</option>
                              <option value="Müşteri İlişkileri">Müşteri İlişkileri</option>
                            </select>
                          )}
                          
                          <span className={`inline-flex items-center gap-0.5 text-[9px] font-bold ${
                            usr.status === 'active' ? 'text-emerald-600' : 'text-slate-400'
                          }`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${usr.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                            {usr.status === 'active' ? 'Aktif' : 'Pasif'}
                          </span>

                          {isCurrentUser && (
                            <span className="text-[8px] font-bold px-1.5 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded">
                              Siz
                            </span>
                          )}
                        </div>

                        <p className="font-extrabold text-slate-800 truncate text-[13px]">{usr.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono truncate leading-none">{usr.email}</p>
                        <p className="text-[9px] text-slate-400 leading-none">Eklenme: {usr.createdAt}</p>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0 items-end">
                        <button
                          onClick={() => toggleUserStatus(usr.id)}
                          className={`px-2 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer border-0 ${
                            isManager || isCurrentUser || userProfile?.role !== 'Yönetici'
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                              : usr.status === 'active'
                              ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                          disabled={isManager || isCurrentUser || userProfile?.role !== 'Yönetici'}
                          title={isManager ? 'Yönetici hesabı pasife alınamaz' : 'Kullanıcı Durumunu Değiştir'}
                        >
                          {usr.status === 'active' ? 'Pasif Yap' : 'Aktif Yap'}
                        </button>

                        <button
                          onClick={() => handleDeleteUser(usr.id)}
                          className={`p-1.5 rounded-lg border-0 transition-colors ${
                            isManager || isCurrentUser || userProfile?.role !== 'Yönetici'
                              ? 'bg-slate-100 text-slate-300 cursor-not-allowed' 
                              : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer'
                          }`}
                          disabled={isManager || isCurrentUser || userProfile?.role !== 'Yönetici'}
                          title={isManager ? 'Yönetici hesabı silinemez' : 'Kullanıcıyı Sil'}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

        </div>

      </div>

      {/* --- ADD USER MODAL (REPLACED WITH INSTRUCTIONS) --- */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-indigo-50/40">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                <Users className="h-4.5 w-4.5 text-indigo-600" />
                Yeni Personel Davet Yönergesi
              </h3>
              <button 
                onClick={() => setShowAddUserModal(false)}
                className="text-slate-400 hover:text-slate-600 text-base font-black border-0 bg-transparent cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                Yeni bir çalışanı/personeli firmanıza davet etmek çok kolaydır. Aşağıdaki yönergeleri uygulayarak personellerinizin sisteme giriş yapmasını sağlayabilirsiniz:
              </p>

              <div className="space-y-3">
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
                  <h4 className="text-[11px] font-black text-slate-700 uppercase">1. Şirket Kodunu Paylaşın</h4>
                  <p className="text-[10px] text-slate-500 leading-normal font-medium">
                    Personelinizin firmanıza bağlanması için bu kod gereklidir.
                  </p>
                  <div className="flex items-center justify-between bg-white border border-slate-200 p-2 rounded-lg font-mono text-xs text-indigo-600 font-bold select-all">
                    {userProfile?.tenantId}
                    <button
                      onClick={() => {
                        if (userProfile?.tenantId) {
                          navigator.clipboard.writeText(userProfile.tenantId);
                          triggerFeedback('Şirket davet kodu panoya kopyalandı!');
                        }
                      }}
                      className="p-1 text-[10px] text-indigo-600 hover:text-indigo-800 border-0 bg-transparent font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Kopyala
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
                  <h4 className="text-[11px] font-black text-slate-700 uppercase">2. Personelin Kayıt Olması</h4>
                  <p className="text-[10px] text-slate-500 leading-normal font-medium">
                    Personeliniz, uygulamanın giriş ekranında yer alan <strong>"Kayıt Ol"</strong> sekmesinden <strong>"Personel (Çalışan)"</strong> seçeneğini seçmeli, adını, e-postasını ve bu Şirket Kodunu girerek kendi şifresiyle kaydolmalıdır.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2">
                  <h4 className="text-[11px] font-black text-slate-700 uppercase">3. Rol & Yetki Tanımlama</h4>
                  <p className="text-[10px] text-slate-500 leading-normal font-medium">
                    Personel başarıyla kayıt olduktan sonra yukarıdaki <strong>Kayıtlı Kullanıcılar</strong> listesinde belirecektir. Yönetici olarak bu listeden personelin yetki rolünü (Muhasebe, Finans Sorumlusu vb.) güncelleyebilirsiniz.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl cursor-pointer border-0 shadow-md shadow-indigo-600/10"
                >
                  Anladım, Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
