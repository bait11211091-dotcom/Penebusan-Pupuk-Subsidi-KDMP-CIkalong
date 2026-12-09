/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sprout,
  LayoutDashboard,
  ShoppingCart,
  Table2,
  FolderArchive,
  PackagePlus,
  FileSpreadsheet,
  Search,
  PlusCircle,
  Tag,
  Banknote,
  UsersRound,
  AlertTriangle,
  UserCheck,
  UserPlus,
  FileWarning,
  Eraser,
  ShieldCheck,
  Ban,
  Download,
  Printer,
  UploadCloud,
  Files,
  Truck,
  Receipt,
  Edit3,
  Edit2,
  Trash2,
  Eye,
  FolderOpen,
  CheckCircle2,
  XCircle,
  Menu,
  X,
  RotateCcw,
  FileText
} from 'lucide-react';

// =========================================================================
// CONSTANTS & INITIAL DATA
// =========================================================================
const STORAGE_KEY = 'erp_kpl_pupuk_subsidi_v5_pure_empty';
const IDB_NAME = 'ERP_KPL_ArsipDokumen_DB';
const IDB_STORE = 'documents';

const SEASONS: Record<string, { id: string; label: string; fullName: string }> = {
  mt1: { id: 'mt1', label: 'MT-1', fullName: 'Musim Tanam 1 (MT-1)' },
  mt2: { id: 'mt2', label: 'MT-2', fullName: 'Musim Tanam 2 (MT-2)' },
  mt3: { id: 'mt3', label: 'MT-3', fullName: 'Musim Tanam 3 (MT-3)' },
};

const VAULT_CATEGORIES = [
  { id: 'surat_kuasa', name: 'Formulir Surat Kuasa Penebusan', desc: 'Untuk penebusan diwakilkan orang luar RDKK', icon: FileText, color: 'amber' },
  { id: 'laporan_f6', name: 'Formulir Laporan Bulanan F6', desc: 'Rekap bulanan penyaluran ke distributor', icon: FileSpreadsheet, color: 'emerald' },
  { id: 'dokumen_rdkk', name: 'Dokumen e-RDKK Resmi (Poktan/PPL)', desc: 'Salinan RDKK 3 musim yang disahkan PPL', icon: UsersRound, color: 'blue' },
  { id: 'bukti_do', name: 'Bukti DO / BAST Distributor', desc: 'Surat jalan penebusan & serah terima barang', icon: Truck, color: 'purple' },
  { id: 'perizinan_kpl', name: 'SPJB & Perizinan Kios (KPL)', desc: 'Surat perjanjian jual beli & legalitas kios', icon: ShieldCheck, color: 'slate' },
  { id: 'lainnya', name: 'Berkas / Formulir Lainnya', desc: 'Arsip administrasi pendukung kios lainnya', icon: FolderOpen, color: 'rose' }
];

function generateDummySignatureDataUrl(label: string): string {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 90;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(25, 55);
  ctx.bezierCurveTo(45, 20, 65, 70, 95, 42);
  ctx.bezierCurveTo(120, 22, 145, 65, 185, 38);
  ctx.stroke();
  ctx.font = 'italic 11px Inter, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(label, 30, 78);
  return c.toDataURL('image/png');
}

function getInitialSeedData() {
  return {
    prices: {
      urea: 1800,    // Rp 90.000 / 50 kg
      phonska: 1840  // Rp 92.000 / 50 kg
    },
    stock: {
      urea: 0,    // kg
      phonska: 0  // kg
    },
    farmers: [],
    mutations: [],
    transactions: []
  };
}

export default function App() {
  const [appState, setAppState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.error(e);
    }
    const seed = getInitialSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; title: string; message: string; type: string }>>([]);

  // Modals state
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [priceForm, setPriceForm] = useState({ urea: appState.prices.urea, phonska: appState.prices.phonska });

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [receiptTxId, setReceiptTxId] = useState<string | null>(null);

  // RDKK modal state
  const [rdkkModalOpen, setRdkkModalOpen] = useState(false);
  const [rdkkEditMode, setRdkkEditMode] = useState<'add' | 'edit'>('add');
  const [rdkkForm, setRdkkForm] = useState({
    nik: '',
    name: '',
    commodity: 'Padi',
    poktan: 'Poktan Tani Subur',
    landArea: 1.0,
    mt1Urea: 150,
    mt1Phonska: 100,
    mt2Urea: 150,
    mt2Phonska: 100,
    mt3Urea: 50,
    mt3Phonska: 50
  });

  // Vault / Documents IndexedDB state
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [vaultCategoryFilter, setVaultCategoryFilter] = useState('');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({ category: 'surat_kuasa', title: '', note: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // POS & RDKK State
  const [posSeason, setPosSeason] = useState('mt1');
  const [posFarmerSearch, setPosFarmerSearch] = useState('');
  const [posFarmerResultsOpen, setPosFarmerResultsOpen] = useState(false);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string | null>(null);
  const [editingFarmerKey, setEditingFarmerKey] = useState<string | null>(null);
  const [redeemerMode, setRedeemerMode] = useState<'direct' | 'proxy'>('direct');
  const [proxyData, setProxyData] = useState({
    nik: '',
    name: '',
    relation: 'Anggota Keluarga (1 Kartu Keluarga)',
    letterNo: '',
    chkOwnerKtp: false,
    chkRepKtp: false,
    chkLetter: false
  });
  const [posQtyUrea, setPosQtyUrea] = useState(50);
  const [posQtyPhonska, setPosQtyPhonska] = useState(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState('Tunai (KTP / Kuasa)');
  const [posKtpVerified, setPosKtpVerified] = useState(false);

  // Signature Pad ref
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const isDrawingRef = useRef(false);

  // RDKK Tab State
  const [rdkkCommodityFilter, setRdkkCommodityFilter] = useState('ALL');
  const [rdkkPoktanFilter, setRdkkPoktanFilter] = useState('ALL');
  const [rdkkSearch, setRdkkSearch] = useState('');

  // Stock DO State
  const [doForm, setDoForm] = useState({
    number: 'DO-PI-2026-0912',
    date: new Date().toISOString().split('T')[0],
    fertilizer: 'urea',
    kgQty: 1000,
    supplier: 'CV. Mitra Tani Distributor'
  });

  // History Tab State
  const [historySearch, setHistorySearch] = useState('');
  const [historySeasonFilter, setHistorySeasonFilter] = useState('');
  const [historyModeFilter, setHistoryModeFilter] = useState('');

  // Save appState changes to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  }, [appState]);

  // Load IndexedDB Vault documents on mount
  useEffect(() => {
    loadVaultDocsFromIDB();
  }, []);

  const showToast = (title: string, message: string, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // IndexedDB helpers
  const openDocumentsDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  };

  const loadVaultDocsFromIDB = async () => {
    try {
      const db = await openDocumentsDB();
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        setVaultDocs(req.result || []);
      };
    } catch (e) {
      console.error(e);
    }
  };

  // Signature Pad listeners setup when POS tab active
  useEffect(() => {
    if (activeTab === 'pos' && sigCanvasRef.current) {
      const canvas = sigCanvasRef.current;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width || 400;
      canvas.height = 140;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [activeTab]);

  const clearSignaturePad = () => {
    if (sigCanvasRef.current) {
      const canvas = sigCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setHasSignature(false);
  };

  const handleSignMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    }
    setHasSignature(true);
  };

  const handleSignMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !sigCanvasRef.current) return;
    const canvas = sigCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
      ctx.stroke();
    }
  };

  const handleSignMouseUp = () => {
    isDrawingRef.current = false;
  };

  const handleSignTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const canvas = sigCanvasRef.current;
    if (!canvas || !e.touches[0]) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
    }
    setHasSignature(true);
  };

  const handleSignTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !sigCanvasRef.current || !e.touches[0]) return;
    const canvas = sigCanvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineTo(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
      ctx.stroke();
    }
  };

  // Selected farmer object
  const selectedFarmer = useMemo(() => {
    return appState.farmers.find((f: any) => f.id === selectedFarmerId || `${f.nik}_${f.commodity}` === selectedFarmerId || f.nik === selectedFarmerId) || appState.farmers[0];
  }, [appState.farmers, selectedFarmerId]);

  const activeSeasonData = selectedFarmer ? selectedFarmer.seasons[posSeason] : { ureaAlloc: 0, ureaUsed: 0, phonskaAlloc: 0, phonskaUsed: 0 };
  const remUrea = Math.max(0, (activeSeasonData.ureaAlloc || 0) - (activeSeasonData.ureaUsed || 0));
  const remPhonska = Math.max(0, (activeSeasonData.phonskaAlloc || 0) - (activeSeasonData.phonskaUsed || 0));

  const subtotalUrea = posQtyUrea * appState.prices.urea;
  const subtotalPhonska = posQtyPhonska * appState.prices.phonska;
  const grandTotal = subtotalUrea + subtotalPhonska;
  const totalKg = posQtyUrea + posQtyPhonska;

  // POS validation rules
  const posValidationRules = useMemo(() => {
    const stockU = appState.stock.urea || 0;
    const stockP = appState.stock.phonska || 0;

    let docValid = false;
    let docBlk = '';
    if (redeemerMode === 'direct') {
      docValid = posKtpVerified;
      docBlk = 'Centang verifikasi KTP asli pemilik RDKK.';
    } else {
      const nikOk = /^\d{16}$/.test(proxyData.nik);
      const nameOk = proxyData.name.trim().length >= 2;
      const letterOk = proxyData.letterNo.trim().length >= 2;
      docValid = nikOk && nameOk && letterOk && proxyData.chkOwnerKtp && proxyData.chkRepKtp && proxyData.chkLetter;
      docBlk = 'Lengkapi NIK perwakilan 16 digit, nama, no surat kuasa & 3 checklist dokumen.';
    }

    const rules = [
      {
        label: 'Petani Pemilik Kuota e-RDKK',
        passed: Boolean(selectedFarmer),
        detail: selectedFarmer ? `${selectedFarmer.name} (${selectedFarmer.commodity})` : 'Pilih petani',
        blocker: 'Pilih petani pemilik kuota RDKK.'
      },
      {
        label: 'Volume Penebusan Minimal > 0 kg',
        passed: totalKg > 0,
        detail: `Urea ${posQtyUrea} kg + Phonska ${posQtyPhonska} kg`,
        blocker: 'Masukkan berat Urea atau Phonska minimal 1 kg.'
      },
      {
        label: `Sisa Kuota ${SEASONS[posSeason].label} Mencukupi`,
        passed: posQtyUrea <= remUrea && posQtyPhonska <= remPhonska,
        detail: `Sisa Urea: ${remUrea} kg, Phonska: ${remPhonska} kg`,
        blocker: `Jumlah tebus melebihi sisa kuota ${SEASONS[posSeason].label}.`
      },
      {
        label: 'Stok Fisik Gudang Kios Mencukupi',
        passed: posQtyUrea <= stockU && posQtyPhonska <= stockP,
        detail: `Gudang Urea: ${stockU} kg, Phonska: ${stockP} kg`,
        blocker: 'Stok fisik gudang kios tidak mencukupi.'
      },
      {
        label: redeemerMode === 'direct' ? 'Verifikasi KTP Pemilik RDKK' : 'Berkas Kuasa & Identitas Perwakilan',
        passed: docValid,
        detail: docValid ? 'Berkas & identitas lengkap' : docBlk,
        blocker: docBlk
      },
      {
        label: 'Tanda Tangan Digital Penerima',
        passed: hasSignature,
        detail: hasSignature ? 'Tanda tangan terisi' : 'Goreskan tanda tangan',
        blocker: 'Tanda tangan digital penerima wajib diisi.'
      }
    ];

    return rules;
  }, [selectedFarmer, totalKg, posQtyUrea, posQtyPhonska, remUrea, remPhonska, appState.stock, redeemerMode, posKtpVerified, proxyData, hasSignature, posSeason]);

  const allPosValid = posValidationRules.every(r => r.passed);
  const firstPosFailed = posValidationRules.find(r => !r.passed);

  const handleSubmitSale = () => {
    if (!allPosValid || !selectedFarmer) return;

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];
    const txId = `TRX-${now.getFullYear()}${String(appState.transactions.length + 1).padStart(3, '0')}`;

    const newTx = {
      id: txId,
      timestamp: `${dateStr} ${timeStr}`,
      date: dateStr,
      season: posSeason,
      farmerNik: selectedFarmer.nik,
      farmerName: selectedFarmer.name,
      poktan: selectedFarmer.poktan,
      commodity: selectedFarmer.commodity,
      redeemerMode,
      proxyInfo: redeemerMode === 'proxy' ? { ...proxyData } : null,
      ureaKg: posQtyUrea,
      ureaPricePerKg: appState.prices.urea,
      phonskaKg: posQtyPhonska,
      phonskaPricePerKg: appState.prices.phonska,
      totalPrice: grandTotal,
      paymentMethod: posPaymentMethod,
      signatureDataUrl: sigCanvasRef.current ? sigCanvasRef.current.toDataURL('image/png') : ''
    };

    // Update farmer used quota & stock
    const updatedFarmers = appState.farmers.map((f: any) => {
      const fKey = f.id || `${f.nik}_${f.commodity}`;
      const selKey = selectedFarmer.id || `${selectedFarmer.nik}_${selectedFarmer.commodity}`;
      if (fKey === selKey || (f.nik === selectedFarmer.nik && f.commodity === selectedFarmer.commodity)) {
        const sData = f.seasons[posSeason];
        return {
          ...f,
          seasons: {
            ...f.seasons,
            [posSeason]: {
              ...sData,
              ureaUsed: sData.ureaUsed + posQtyUrea,
              phonskaUsed: sData.phonskaUsed + posQtyPhonska
            }
          }
        };
      }
      return f;
    });

    const newStock = {
      urea: Math.max(0, appState.stock.urea - posQtyUrea),
      phonska: Math.max(0, appState.stock.phonska - posQtyPhonska)
    };

    const newMutations = [...appState.mutations];
    if (posQtyUrea > 0) {
      newMutations.push({
        id: `MUT-${Date.now()}-U`,
        date: dateStr,
        ref: txId,
        type: 'KELUAR',
        fertilizer: 'urea',
        kg: posQtyUrea,
        note: `Penebusan ${SEASONS[posSeason].label} a.n. ${selectedFarmer.name}${redeemerMode === 'proxy' ? ` (via ${proxyData.name})` : ''}`
      });
    }
    if (posQtyPhonska > 0) {
      newMutations.push({
        id: `MUT-${Date.now()}-P`,
        date: dateStr,
        ref: txId,
        type: 'KELUAR',
        fertilizer: 'phonska',
        kg: posQtyPhonska,
        note: `Penebusan ${SEASONS[posSeason].label} a.n. ${selectedFarmer.name}${redeemerMode === 'proxy' ? ` (via ${proxyData.name})` : ''}`
      });
    }

    setAppState({
      ...appState,
      farmers: updatedFarmers,
      stock: newStock,
      mutations: newMutations,
      transactions: [...appState.transactions, newTx]
    });

    showToast('Transaksi Berhasil!', `Penebusan ${txId} a.n. ${selectedFarmer.name} berhasil disimpan.`, 'success');

    // Reset POS form
    setPosKtpVerified(false);
    setProxyData({ nik: '', name: '', relation: 'Anggota Keluarga (1 Kartu Keluarga)', letterNo: '', chkOwnerKtp: false, chkRepKtp: false, chkLetter: false });
    clearSignaturePad();
    setReceiptTxId(txId);
  };

  return (
    <div className="bg-slate-50 text-slate-800 font-sans antialiased min-h-screen flex flex-col lg:flex-row">
      {/* Toast Notifications Container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`pointer-events-auto p-4 rounded-2xl border shadow-xl flex items-start gap-3 transition-all duration-300 ${
            t.type === 'success' ? 'bg-emerald-900 text-white border-emerald-700' :
            t.type === 'error' ? 'bg-rose-900 text-white border-rose-700' : 'bg-amber-900 text-white border-amber-700'
          }`}>
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs flex-1">
              <p className="font-bold text-sm">{t.title}</p>
              <p className="opacity-90 mt-0.5">{t.message}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Hidden Print Container */}
      <div id="print-container" className="hidden"></div>

      {/* Mobile Top Header */}
      <header className="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-600 p-2 rounded-lg">
            <Sprout className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm leading-tight">ERP KPL Pupuk Subsidi</h1>
            <p className="text-[11px] text-emerald-300">Urea & Phonska • RDKK 3 Musim</p>
          </div>
        </div>
        <button onClick={() => setMobileMenuOpen(true)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white">
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Sidebar Backdrop Mobile */}
      {mobileMenuOpen && (
        <div onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden backdrop-blur-xs"></div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 bg-slate-900 text-slate-200 flex flex-col transition-transform duration-200 border-r border-slate-800 shrink-0 ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-2.5 rounded-xl shadow-lg shadow-emerald-900/40">
              <Sprout className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-white tracking-tight text-base">SIPUPUK KPL</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">v2.0</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Kios Resmi: KPL-JB-320901</p>
            </div>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Price Card */}
        <div className="mx-4 mt-4 p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Harga Kios (Per Kg)</span>
            <button onClick={() => setPriceModalOpen(true)} className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1">
              <Edit3 className="w-3 h-3" /> Edit
            </button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Urea:</span>
            <span className="font-bold text-white">Rp {appState.prices.urea.toLocaleString('id-ID')}/kg</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300">Phonska:</span>
            <span className="font-bold text-white">Rp {appState.prices.phonska.toLocaleString('id-ID')}/kg</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {[
            { id: 'dashboard', label: 'Dashboard Ringkasan', icon: LayoutDashboard },
            { id: 'pos', label: 'Input Penjualan (POS)', icon: ShoppingCart, badge: 'Kg' },
            { id: 'rdkk', label: 'Data RDKK (3 Musim)', icon: Table2 },
            { id: 'vault', label: 'Arsip Berkas & Formulir', icon: FolderArchive, badge: vaultDocs.length },
            { id: 'stock', label: 'Stok Masuk (DO)', icon: PackagePlus },
            { id: 'history', label: 'Riwayat & Laporan F6', icon: FileSpreadsheet }
          ].map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/30' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-semibold ${active ? 'bg-emerald-700 text-white' : 'bg-slate-700 text-slate-200'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Reset */}
        <div className="p-4 border-t border-slate-800">
          <button onClick={() => setResetModalOpen(true)} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 border border-slate-700 hover:border-rose-800 transition-colors">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data Simulasi</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">

        {/* ==================== TAB 1: DASHBOARD ==================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Dashboard Operasional Kios (KPL)</h2>
                <p className="text-sm text-slate-500 mt-0.5">Ringkasan stok gudang (kg), alokasi e-RDKK 3 musim tanam, dan transaksi penebusan.</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setPriceModalOpen(true)} className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs rounded-xl shadow-xs transition-all">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  <span>Atur Harga Pupuk</span>
                </button>
                <button onClick={() => setActiveTab('pos')} className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all">
                  <PlusCircle className="w-4 h-4" />
                  <span>Input Penjualan Baru</span>
                </button>
              </div>
            </div>

            {/* Low stock alert */}
            {(appState.stock.urea < 250 || appState.stock.phonska < 250) && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-amber-900">Peringatan Stok Gudang Menipis!</h4>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Stok gudang {appState.stock.urea < 250 ? `Urea (${appState.stock.urea} kg) ` : ''}
                    {appState.stock.phonska < 250 ? `Phonska (${appState.stock.phonska} kg) ` : ''}
                    di bawah 250 kg. Segera ajukan DO ke distributor.
                  </p>
                </div>
                <button onClick={() => setActiveTab('stock')} className="text-xs font-semibold text-amber-900 underline hover:text-amber-700 shrink-0">Input DO Masuk</button>
              </div>
            )}

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">Stok Urea</span>
                  <span className="text-xs font-semibold text-slate-500">Rp {appState.prices.urea.toLocaleString('id-ID')}/kg</span>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mt-3">{appState.stock.urea.toLocaleString('id-ID')} <span className="text-base font-semibold text-slate-500">kg</span></p>
                <p className="text-xs text-slate-500 mt-1">Setara {(appState.stock.urea / 50).toFixed(1)} karung (50kg)</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">Stok NPK Phonska</span>
                  <span className="text-xs font-semibold text-slate-500">Rp {appState.prices.phonska.toLocaleString('id-ID')}/kg</span>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mt-3">{appState.stock.phonska.toLocaleString('id-ID')} <span className="text-base font-semibold text-slate-500">kg</span></p>
                <p className="text-xs text-slate-500 mt-1">Setara {(appState.stock.phonska / 50).toFixed(1)} karung (50kg)</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Omzet Penebusan</span>
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Banknote className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">
                  Rp {appState.transactions.reduce((acc: number, t: any) => acc + t.totalPrice, 0).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Total tersalur: {appState.transactions.reduce((acc: number, t: any) => acc + (t.ureaKg || 0) + (t.phonskaKg || 0), 0).toLocaleString('id-ID')} kg
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Jumlah Transaksi</span>
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                    <UsersRound className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">{appState.transactions.length} Transaksi</p>
                <p className="text-xs text-amber-700 font-medium mt-1">
                  {appState.transactions.filter((t: any) => t.redeemerMode === 'proxy').length} via Perwakilan / Surat Kuasa
                </p>
              </div>
            </div>

            {/* Season Progress & Recent Transactions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Realisasi Penyaluran e-RDKK per Musim Tanam</h3>
                    <p className="text-xs text-slate-500">Perbandingan volume tertebus terhadap total alokasi petani di MT-1, MT-2, dan MT-3</p>
                  </div>
                  <button onClick={() => setActiveTab('rdkk')} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">Lihat Tabel RDKK →</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {['mt1', 'mt2', 'mt3'].map(sKey => {
                    let uAlloc = 0, uUsed = 0, pAlloc = 0, pUsed = 0;
                    appState.farmers.forEach((f: any) => {
                      const s = f.seasons[sKey];
                      uAlloc += s.ureaAlloc || 0;
                      uUsed += s.ureaUsed || 0;
                      pAlloc += s.phonskaAlloc || 0;
                      pUsed += s.phonskaUsed || 0;
                    });
                    const uPct = uAlloc > 0 ? Math.min(100, Math.round((uUsed / uAlloc) * 100)) : 0;
                    const pPct = pAlloc > 0 ? Math.min(100, Math.round((pUsed / pAlloc) * 100)) : 0;

                    return (
                      <div key={sKey} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-sm text-slate-900">{SEASONS[sKey].label}</span>
                          <span className="text-[11px] font-semibold text-slate-500">{SEASONS[sKey].fullName.split('(')[0]}</span>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="font-semibold text-emerald-800">Urea</span>
                            <span className="text-slate-600">{uUsed}/{uAlloc} kg ({uPct}%)</span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${uPct}%` }}></div>
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="font-semibold text-blue-800">Phonska</span>
                            <span className="text-slate-600">{pUsed}/{pAlloc} kg ({pPct}%)</span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pPct}%` }}></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-slate-900">Penebusan Terakhir</h3>
                  <button onClick={() => setActiveTab('history')} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">Semua</button>
                </div>
                <div className="space-y-3 flex-1">
                  {appState.transactions.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">Belum ada transaksi tercatat.</p>
                  ) : (
                    [...appState.transactions].reverse().slice(0, 4).map((tx: any) => (
                      <div key={tx.id} onClick={() => setReceiptTxId(tx.id)} className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 cursor-pointer transition-colors space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900 truncate">{tx.farmerName}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tx.redeemerMode === 'proxy' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {tx.redeemerMode === 'proxy' ? 'Diwakilkan' : 'Langsung'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{SEASONS[tx.season].label} • {tx.ureaKg > 0 ? `Urea ${tx.ureaKg}kg` : ''} {tx.phonskaKg > 0 ? `Phonska ${tx.phonskaKg}kg` : ''}</span>
                          <strong className="text-emerald-700">Rp {tx.totalPrice.toLocaleString('id-ID')}</strong>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: POS (INPUT PENJUALAN) ==================== */}
        {activeTab === 'pos' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900">Input Penjualan Pupuk Subsidi (Satuan Kg)</h2>
                  <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">Urea & Phonska</span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">Mendukung penebusan langsung maupun penebusan oleh orang luar RDKK atas nama petani terdaftar.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column Form */}
              <div className="xl:col-span-7 space-y-5">
                {/* Step 1: Musim & Petani */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                      <span>Musim Tanam & Pemilik Kuota RDKK</span>
                    </h3>
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                      {['mt1', 'mt2', 'mt3'].map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setPosSeason(s)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                            posSeason === s ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {SEASONS[s].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-600">Pilih Petani Pemilik Kuota e-RDKK *</label>
                    <select
                      value={selectedFarmerId || ''}
                      onChange={(e) => setSelectedFarmerId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-slate-900"
                    >
                      {appState.farmers.map((f: any) => {
                        const fKey = f.id || `${f.nik}_${f.commodity}`;
                        return (
                          <option key={fKey} value={fKey}>
                            {f.name} — NIK: {f.nik} [Komoditas: {f.commodity} | Poktan: {f.poktan}]
                          </option>
                        );
                      })}
                    </select>
                    <p className="text-[11px] text-slate-500">Nama petani terdaftar di e-RDKK kios (mendukung multi-komoditas per NIK).</p>
                  </div>

                  {/* Selected Farmer Quota Card */}
                  {selectedFarmer && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200 pb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-base">{selectedFarmer.name}</h4>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white">{selectedFarmer.commodity}</span>
                          </div>
                          <p className="text-xs text-slate-600 font-mono mt-0.5">NIK Pemilik: <strong>{selectedFarmer.nik}</strong></p>
                        </div>
                        <div className="text-left sm:text-right text-xs text-slate-600">
                          <p>Poktan: <strong className="text-slate-800">{selectedFarmer.poktan}</strong></p>
                          <p>Luas Lahan: <strong className="text-slate-800">{selectedFarmer.landArea} Ha</strong></p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-700 mb-2 flex items-center justify-between">
                          <span>Sisa Kuota Tersedia pada <span className="text-emerald-700 uppercase">{SEASONS[posSeason].fullName}</span>:</span>
                          <span className="text-[11px] font-normal text-slate-500">Dalam Kilogram (kg)</span>
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-white p-3 rounded-xl border border-emerald-200">
                            <span className="text-[11px] font-semibold text-emerald-700 block">Urea (Rp {appState.prices.urea.toLocaleString('id-ID')}/kg)</span>
                            <div className="flex items-baseline justify-between mt-1">
                              <strong className="text-lg font-extrabold text-slate-900">{remUrea} kg</strong>
                              <span className="text-[11px] text-slate-400">Alokasi: {activeSeasonData.ureaAlloc} kg</span>
                            </div>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-blue-200">
                            <span className="text-[11px] font-semibold text-blue-700 block">Phonska (Rp {appState.prices.phonska.toLocaleString('id-ID')}/kg)</span>
                            <div className="flex items-baseline justify-between mt-1">
                              <strong className="text-lg font-extrabold text-slate-900">{remPhonska} kg</strong>
                              <span className="text-[11px] text-slate-400">Alokasi: {activeSeasonData.phonskaAlloc} kg</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2: Redeemer Mode */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                    <span>Identitas Orang yang Menebus Pupuk</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRedeemerMode('direct')}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                        redeemerMode === 'direct' ? 'border-emerald-600 bg-emerald-50/70' : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">A. Penebus Langsung</span>
                        <UserCheck className="w-4 h-4 text-emerald-600" />
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">Petani pemilik nama di RDKK datang menebus sendiri.</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRedeemerMode('proxy')}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                        redeemerMode === 'proxy' ? 'border-amber-500 bg-amber-50/80' : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-800">B. Diwakilkan (Orang Luar RDKK)</span>
                        <UserPlus className="w-4 h-4 text-amber-600" />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">Orang luar tidak terdaftar RDKK menebus atas nama pemilik RDKK.</p>
                    </button>
                  </div>

                  {redeemerMode === 'proxy' && (
                    <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-300 space-y-4">
                      <div className="flex items-start gap-2.5 border-b border-amber-200 pb-3">
                        <FileWarning className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-amber-950">Aturan Penebusan Diwakilkan:</p>
                          <p className="text-amber-800 mt-0.5">Wajib mencatat NIK & identitas pengambil serta melampirkan KTP pemilik RDKK + Surat Kuasa sah.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">NIK Perwakilan (16 Digit) *</label>
                          <input
                            type="text"
                            maxLength={16}
                            value={proxyData.nik}
                            onChange={(e) => setProxyData({ ...proxyData, nik: e.target.value })}
                            placeholder="320901xxxxxxxxxx"
                            className="w-full px-3 py-2 text-xs font-mono bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap Perwakilan *</label>
                          <input
                            type="text"
                            value={proxyData.name}
                            onChange={(e) => setProxyData({ ...proxyData, name: e.target.value })}
                            placeholder="Nama pengambil pupuk"
                            className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Hubungan / Dasar Kuasa *</label>
                          <select
                            value={proxyData.relation}
                            onChange={(e) => setProxyData({ ...proxyData, relation: e.target.value })}
                            className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                          >
                            <option value="Anggota Keluarga (1 Kartu Keluarga)">Anggota Keluarga (1 Kartu Keluarga)</option>
                            <option value="Penerima Surat Kuasa Resmi">Penerima Surat Kuasa Bermaterai / Desa</option>
                            <option value="Pengurus Poktan (Penebusan Kolektif)">Pengurus Poktan (Kuasa Kolektif)</option>
                            <option value="Penggarap Lahan / Penyewa Sah">Penggarap Lahan (Dengan Kuasa Pemilik)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">No. Surat Kuasa / Keterangan *</label>
                          <input
                            type="text"
                            value={proxyData.letterNo}
                            onChange={(e) => setProxyData({ ...proxyData, letterNo: e.target.value })}
                            placeholder="Contoh: SK-012/POKTAN/2026"
                            className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <p className="text-xs font-bold text-amber-950">Checklist Verifikasi Berkas Fisik Wajib:</p>
                        <label className="flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={proxyData.chkOwnerKtp}
                            onChange={(e) => setProxyData({ ...proxyData, chkOwnerKtp: e.target.checked })}
                            className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                          />
                          <span>KTP Asli / Fotokopi Petani Pemilik RDKK telah diperiksa</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={proxyData.chkRepKtp}
                            onChange={(e) => setProxyData({ ...proxyData, chkRepKtp: e.target.checked })}
                            className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                          />
                          <span>KTP Asli Perwakilan / Orang yang Menebus telah dicocokkan</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={proxyData.chkLetter}
                            onChange={(e) => setProxyData({ ...proxyData, chkLetter: e.target.checked })}
                            className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                          />
                          <span>Surat Kuasa Penebusan / Bukti 1 KK telah diserahkan ke kios</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 3: Quantity */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-bold">3</span>
                    <span>Jumlah Penebusan (Satuan Kilogram / kg)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-emerald-950">Pupuk Urea</span>
                        <span className="text-xs font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">Rp {appState.prices.urea.toLocaleString('id-ID')} / kg</span>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jumlah Tebus Urea (kg)</label>
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            value={posQtyUrea}
                            onChange={(e) => setPosQtyUrea(Math.max(0, parseInt(e.target.value, 10) || 0))}
                            className="w-full pl-3.5 pr-12 py-2.5 text-base font-extrabold bg-white border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">kg</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-500">Subtotal Urea:</span>
                        <strong className="text-emerald-800">Rp {subtotalUrea.toLocaleString('id-ID')}</strong>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-blue-950">NPK Phonska</span>
                        <span className="text-xs font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">Rp {appState.prices.phonska.toLocaleString('id-ID')} / kg</span>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jumlah Tebus Phonska (kg)</label>
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            value={posQtyPhonska}
                            onChange={(e) => setPosQtyPhonska(Math.max(0, parseInt(e.target.value, 10) || 0))}
                            className="w-full pl-3.5 pr-12 py-2.5 text-base font-extrabold bg-white border border-blue-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">kg</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-500">Subtotal Phonska:</span>
                        <strong className="text-blue-800">Rp {subtotalPhonska.toLocaleString('id-ID')}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Quick Preset Kg */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400 font-medium">Isi Cepat:</span>
                    <button type="button" onClick={() => { setPosQtyUrea(25); setPosQtyPhonska(0); }} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">25 kg Urea</button>
                    <button type="button" onClick={() => { setPosQtyUrea(50); setPosQtyPhonska(0); }} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">50 kg Urea</button>
                    <button type="button" onClick={() => { setPosQtyUrea(0); setPosQtyPhonska(50); }} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">50 kg Phonska</button>
                    <button type="button" onClick={() => { setPosQtyUrea(50); setPosQtyPhonska(50); }} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">50 kg Urea + 50 kg Phonska</button>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">Metode Pembayaran</label>
                      <div className="flex items-center gap-3">
                        {['Tunai (KTP / Kuasa)', 'Kartu Tani (EDC)'].map(m => (
                          <label key={m} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="radio"
                              name="payment_method"
                              checked={posPaymentMethod === m}
                              onChange={() => setPosPaymentMethod(m)}
                              className="text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="font-semibold text-slate-700">{m}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-900 text-white px-5 py-3 rounded-xl text-right">
                      <span className="text-[11px] uppercase tracking-wider text-emerald-300 block">Total Berat: {totalKg} kg</span>
                      <span className="text-2xl font-extrabold">Rp {grandTotal.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>

                {/* Step 4: Verification & Signature */}
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-bold">4</span>
                    <span>Verifikasi KTP & Tanda Tangan Digital Penerima</span>
                  </h3>

                  {redeemerMode === 'direct' && (
                    <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70 transition-colors">
                      <input
                        type="checkbox"
                        checked={posKtpVerified}
                        onChange={(e) => setPosKtpVerified(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block">KTP Asli Petani Pemilik RDKK telah diperiksa & sesuai</span>
                        <span className="text-slate-500">Wajib dicentang sebagai bukti serah terima barang bersubsidi.</span>
                      </div>
                    </label>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-600">
                        {redeemerMode === 'direct' ? 'Tanda Tangan Digital Petani Penerima' : 'Tanda Tangan Digital Perwakilan / Pengambil Pupuk'}
                      </label>
                      <button type="button" onClick={clearSignaturePad} className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1">
                        <Eraser className="w-3.5 h-3.5" /> Hapus TTD
                      </button>
                    </div>
                    <div className="relative rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 overflow-hidden h-36">
                      <canvas
                        ref={sigCanvasRef}
                        onMouseDown={handleSignMouseDown}
                        onMouseMove={handleSignMouseMove}
                        onMouseUp={handleSignMouseUp}
                        onTouchStart={handleSignTouchStart}
                        onTouchMove={handleSignTouchMove}
                        onTouchEnd={handleSignMouseUp}
                        className="w-full h-full touch-none cursor-crosshair block"
                      ></canvas>
                      {!hasSignature && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                          Goreskan tanda tangan penerima di sini...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Validation Engine */}
              <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-6">
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-emerald-600" />
                        <span>Validasi Penebusan RDKK</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Pemeriksaan otomatis kuota musim & berkas</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      allPosValid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {allPosValid ? '✔ Siap Diproses' : 'Belum Lengkap'}
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-xs">
                    {posValidationRules.map((rule, idx) => (
                      <li key={idx} className={`p-2.5 rounded-xl border ${rule.passed ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-200'} flex items-start gap-2.5`}>
                        <div className={`mt-0.5 shrink-0 ${rule.passed ? 'text-emerald-600' : 'text-rose-500'}`}>
                          {rule.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-800">{rule.label}</p>
                          <p className={`text-[11px] ${rule.passed ? 'text-emerald-700' : 'text-slate-500'} mt-0.5`}>{rule.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {!allPosValid && firstPosFailed && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <Ban className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Transaksi Belum Dapat Diproses:</span>
                      </p>
                      <p className="pl-5 text-rose-700">{firstPosFailed.blocker}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleSubmitSale}
                    disabled={!allPosValid}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all ${
                      allPosValid ? 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 cursor-pointer' : 'bg-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Simpan Transaksi & Cetak Struk</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: RDKK 3 MUSIM ==================== */}
        {activeTab === 'rdkk' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Data e-RDKK per Komoditas (Alokasi 3 Musim Tanam)</h2>
                <p className="text-sm text-slate-500 mt-0.5">Rincian NIK, Nama Petani, Komoditas, serta alokasi Urea & NPK Phonska (kg) dibagi ke MT-1, MT-2, dan MT-3.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const headers = [
                      'NIK', 'Nama_Petani', 'Poktan', 'Komoditas', 'Luas_Ha',
                      'MT1_Urea_Alok', 'MT1_Urea_Sisa', 'MT1_Ph_Alok', 'MT1_Ph_Sisa',
                      'MT2_Urea_Alok', 'MT2_Urea_Sisa', 'MT2_Ph_Alok', 'MT2_Ph_Sisa',
                      'MT3_Urea_Alok', 'MT3_Urea_Sisa', 'MT3_Ph_Alok', 'MT3_Ph_Sisa'
                    ];
                    const rows = appState.farmers.map((f: any) => {
                      const s = f.seasons;
                      return [
                        `"${f.nik}"`, `"${f.name}"`, `"${f.poktan}"`, `"${f.commodity}"`, f.landArea,
                        s.mt1.ureaAlloc, Math.max(0, s.mt1.ureaAlloc - s.mt1.ureaUsed),
                        s.mt1.phonskaAlloc, Math.max(0, s.mt1.phonskaAlloc - s.mt1.phonskaUsed),
                        s.mt2.ureaAlloc, Math.max(0, s.mt2.ureaAlloc - s.mt2.ureaUsed),
                        s.mt2.phonskaAlloc, Math.max(0, s.mt2.phonskaAlloc - s.mt2.phonskaUsed),
                        s.mt3.ureaAlloc, Math.max(0, s.mt3.ureaAlloc - s.mt3.ureaUsed),
                        s.mt3.phonskaAlloc, Math.max(0, s.mt3.phonskaAlloc - s.mt3.phonskaUsed)
                      ].join(',');
                    });
                    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Data_RDKK_3Musim_${new Date().toISOString().split('T')[0]}.csv`;
                    a.click();
                    showToast('Export RDKK Berhasil', 'File CSV RDKK berhasil diunduh.', 'success');
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs rounded-xl shadow-xs transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Export RDKK (CSV)</span>
                </button>
                <button
                  onClick={() => {
                    setRdkkEditMode('add');
                    setRdkkForm({
                      nik: '', name: '', commodity: 'Padi', poktan: 'Poktan Tani Subur', landArea: 1.0,
                      mt1Urea: 150, mt1Phonska: 100, mt2Urea: 150, mt2Phonska: 100, mt3Urea: 50, mt3Phonska: 50
                    });
                    setRdkkModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Tambah Petani RDKK</span>
                </button>
              </div>
            </div>

            {/* Filter bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 mr-1">Komoditas:</span>
                  {(['ALL', ...Array.from(new Set<string>(appState.farmers.map((f: any) => f.commodity as string)))] as string[]).map((com: string) => (
                    <button
                      key={com}
                      onClick={() => setRdkkCommodityFilter(com)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        rdkkCommodityFilter === com ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {com === 'ALL' ? 'Semua Komoditas' : com}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Kelompok Tani (Poktan / KDMP):</span>
                  <select
                    value={rdkkPoktanFilter}
                    onChange={(e) => setRdkkPoktanFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="ALL">Semua Kelompok Tani (Poktan)</option>
                    {(Array.from(new Set<string>(appState.farmers.map((f: any) => f.poktan as string))) as string[]).map((pok: string) => (
                      <option key={pok} value={pok}>{pok}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative pt-1 border-t border-slate-100">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 translate-y-0.5" />
                <input
                  type="text"
                  value={rdkkSearch}
                  onChange={(e) => setRdkkSearch(e.target.value)}
                  placeholder="Cari NIK, Nama Petani, atau Kelompok Tani..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* RDKK Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1050px]">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
                      <th rowSpan={2} className="py-3 px-4 border-r border-slate-700">NIK & Nama Petani</th>
                      <th rowSpan={2} className="py-3 px-3 border-r border-slate-700">Komoditas & Lahan</th>
                      <th colSpan={2} className="py-2 px-3 text-center border-r border-slate-700 bg-slate-800">Musim Tanam 1 (MT-1)</th>
                      <th colSpan={2} className="py-2 px-3 text-center border-r border-slate-700 bg-slate-800">Musim Tanam 2 (MT-2)</th>
                      <th colSpan={2} className="py-2 px-3 text-center border-r border-slate-700 bg-slate-800">Musim Tanam 3 (MT-3)</th>
                      <th colSpan={2} className="py-2 px-3 text-center border-r border-slate-700 bg-emerald-950">Total Sisa / Tahun</th>
                      <th rowSpan={2} className="py-3 px-3 text-center">Aksi</th>
                    </tr>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                      <th className="py-2 px-2.5 text-right text-emerald-800 border-r border-slate-200">Urea (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-blue-800 border-r border-slate-300">Phonska (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-emerald-800 border-r border-slate-200">Urea (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-blue-800 border-r border-slate-300">Phonska (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-emerald-800 border-r border-slate-200">Urea (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-blue-800 border-r border-slate-300">Phonska (Sisa/Alok)</th>
                      <th className="py-2 px-2.5 text-right text-emerald-900 bg-emerald-50 border-r border-slate-200">Urea (kg)</th>
                      <th className="py-2 px-2.5 text-right text-blue-900 bg-blue-50 border-r border-slate-300">Phonska (kg)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {appState.farmers
                      .filter((f: any) => {
                        const mCom = rdkkCommodityFilter === 'ALL' || f.commodity === rdkkCommodityFilter;
                        const mPok = rdkkPoktanFilter === 'ALL' || f.poktan === rdkkPoktanFilter;
                        const mTxt = f.nik.includes(rdkkSearch) || f.name.toLowerCase().includes(rdkkSearch.toLowerCase()) || f.poktan.toLowerCase().includes(rdkkSearch.toLowerCase());
                        return mCom && mPok && mTxt;
                      })
                      .map((f: any) => {
                        const s1 = f.seasons.mt1;
                        const s2 = f.seasons.mt2;
                        const s3 = f.seasons.mt3;
                        const uRem1 = Math.max(0, s1.ureaAlloc - s1.ureaUsed);
                        const pRem1 = Math.max(0, s1.phonskaAlloc - s1.phonskaUsed);
                        const uRem2 = Math.max(0, s2.ureaAlloc - s2.ureaUsed);
                        const pRem2 = Math.max(0, s2.phonskaAlloc - s2.phonskaUsed);
                        const uRem3 = Math.max(0, s3.ureaAlloc - s3.ureaUsed);
                        const pRem3 = Math.max(0, s3.phonskaAlloc - s3.phonskaUsed);
                        const totURem = uRem1 + uRem2 + uRem3;
                        const totUAlloc = s1.ureaAlloc + s2.ureaAlloc + s3.ureaAlloc;
                        const totPRem = pRem1 + pRem2 + pRem3;
                        const totPAlloc = s1.phonskaAlloc + s2.phonskaAlloc + s3.phonskaAlloc;

                        return (
                          <tr key={f.nik} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-4 border-r border-slate-100">
                              <p className="font-bold text-slate-900">{f.name}</p>
                              <p className="font-mono text-[11px] text-slate-500">{f.nik}</p>
                              <p className="text-[10px] text-slate-400">{f.poktan}</p>
                            </td>
                            <td className="py-3 px-3 border-r border-slate-200">
                              <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">{f.commodity}</span>
                              <p className="text-[11px] text-slate-500 mt-1">Luas: {f.landArea} Ha</p>
                            </td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-100 font-bold text-emerald-800">{uRem1}<span className="font-normal text-slate-400">/{s1.ureaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-200 font-bold text-blue-800">{pRem1}<span className="font-normal text-slate-400">/{s1.phonskaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-100 font-bold text-emerald-800">{uRem2}<span className="font-normal text-slate-400">/{s2.ureaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-200 font-bold text-blue-800">{pRem2}<span className="font-normal text-slate-400">/{s2.phonskaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-100 font-bold text-emerald-800">{uRem3}<span className="font-normal text-slate-400">/{s3.ureaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right border-r border-slate-200 font-bold text-blue-800">{pRem3}<span className="font-normal text-slate-400">/{s3.phonskaAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right bg-emerald-50/40 border-r border-slate-100 font-bold text-emerald-900">{totURem}<span className="font-normal text-slate-400">/{totUAlloc}</span></td>
                            <td className="py-3 px-2.5 text-right bg-blue-50/40 border-r border-slate-200 font-bold text-blue-900">{totPRem}<span className="font-normal text-slate-400">/{totPAlloc}</span></td>
                            <td className="py-3 px-3 text-center">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => {
                                    setRdkkEditMode('edit');
                                    setEditingFarmerKey(f.id || `${f.nik}_${f.commodity}`);
                                    setRdkkForm({
                                      nik: f.nik,
                                      name: f.name,
                                      commodity: f.commodity,
                                      poktan: f.poktan,
                                      landArea: f.landArea,
                                      mt1Urea: s1.ureaAlloc,
                                      mt1Phonska: s1.phonskaAlloc,
                                      mt2Urea: s2.ureaAlloc,
                                      mt2Phonska: s2.phonskaAlloc,
                                      mt3Urea: s3.ureaAlloc,
                                      mt3Phonska: s3.phonskaAlloc
                                    });
                                    setRdkkModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedFarmerId(f.id || `${f.nik}_${f.commodity}`);
                                    setActiveTab('pos');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                                >
                                  Tebus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: ARSIP BERKAS & FORMULIR ==================== */}
        {activeTab === 'vault' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Arsip Berkas & Formulir Penting Kios</h2>
                <p className="text-sm text-slate-500 mt-0.5">Simpan formulir surat kuasa, laporan F6, dokumen RDKK, dan surat jalan DO secara permanen di browser.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const printBox = document.getElementById('print-container');
                    if (printBox) {
                      printBox.classList.remove('hidden');
                      printBox.innerHTML = `
                        <div style="font-family: Arial, sans-serif; max-width: 720px; margin: 0 auto; color: #000; line-height: 1.5; font-size: 13px;">
                          <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 18px;">
                            <h2 style="margin: 0; font-size: 16px; text-transform: uppercase;">SURAT KUASA PENEBUSAN PUPUK BERSUBSIDI</h2>
                            <p style="margin: 2px 0 0 0; font-size: 12px;">Kios Pupuk Lengkap (KPL) Resmi • Kelompok Tani (POKTAN)</p>
                          </div>
                          <p>Yang bertanda tangan di bawah ini (<strong>Pemilik Kuota e-RDKK</strong>):</p>
                          <table style="width: 100%; margin-bottom: 12px; border-collapse: collapse;">
                            <tr><td style="width: 180px; padding: 3px 0;">Nama Lengkap (Sesuai KTP)</td><td>: ....................................................................................</td></tr>
                            <tr><td style="padding: 3px 0;">NIK (16 Digit)</td><td>: ....................................................................................</td></tr>
                            <tr><td style="padding: 3px 0;">Kelompok Tani / Komoditas</td><td>: ........................................... / .....................................</td></tr>
                            <tr><td style="padding: 3px 0;">Alamat Desa / Kecamatan</td><td>: ....................................................................................</td></tr>
                          </table>
                          <p>Dengan ini memberikan kuasa penuh kepada (<strong>Penerima Kuasa / Perwakilan Penebus</strong>):</p>
                          <table style="width: 100%; margin-bottom: 12px; border-collapse: collapse;">
                            <tr><td style="width: 180px; padding: 3px 0;">Nama Lengkap Perwakilan</td><td>: ....................................................................................</td></tr>
                            <tr><td style="padding: 3px 0;">NIK Perwakilan (16 Digit)</td><td>: ....................................................................................</td></tr>
                            <tr><td style="padding: 3px 0;">Hubungan dengan Pemberi Kuasa</td><td>: ....................................................................................</td></tr>
                            <tr><td style="padding: 3px 0;">Alamat</td><td>: ....................................................................................</td></tr>
                          </table>
                          <p>Untuk melakukan penebusan dan pengambilan pupuk bersubsidi sesuai alokasi e-RDKK saya pada <strong>Musim Tanam (MT-1 / MT-2 / MT-3)</strong> di Kios Pupuk Lengkap (KPL).</p>
                          <table style="width: 100%; border: 1px solid #000; border-collapse: collapse; margin-bottom: 14px;">
                            <tr style="background: #f2f2f2;">
                              <th style="border: 1px solid #000; padding: 6px; text-align: left;">Jenis Pupuk Subsidi</th>
                              <th style="border: 1px solid #000; padding: 6px; text-align: center;">Jumlah Tebus (kg)</th>
                              <th style="border: 1px solid #000; padding: 6px; text-align: left;">Keterangan</th>
                            </tr>
                            <tr><td style="border: 1px solid #000; padding: 8px;">1. Pupuk Urea</td><td style="border: 1px solid #000; padding: 8px; text-align: center;">................... kg</td><td style="border: 1px solid #000; padding: 8px;"></td></tr>
                            <tr><td style="border: 1px solid #000; padding: 8px;">2. Pupuk NPK Phonska</td><td style="border: 1px solid #000; padding: 8px; text-align: center;">................... kg</td><td style="border: 1px solid #000; padding: 8px;"></td></tr>
                          </table>
                          <table style="width: 100%; margin-top: 28px; text-align: center;">
                            <tr>
                              <td style="width: 33%;">Penerima Kuasa,<br><br><br><br>( .................................... )</td>
                              <td style="width: 33%;">Mengetahui Ketua Poktan,<br><br><br><br>( .................................... )</td>
                              <td style="width: 33%;">Pemberi Kuasa,<br><span style="font-size: 10px; color: #555;">Materai Rp 10.000</span><br><br><br>( .................................... )</td>
                            </tr>
                          </table>
                        </div>
                      `;
                      window.print();
                      printBox.classList.add('hidden');
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold text-xs rounded-xl transition-all"
                >
                  <Printer className="w-4 h-4 text-amber-700" />
                  <span>Cetak Template Blanko Surat Kuasa</span>
                </button>
                <button
                  onClick={() => setUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Berkas / Formulir</span>
                </button>
              </div>
            </div>

            {/* Folder Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {VAULT_CATEGORIES.map(cat => {
                const count = vaultDocs.filter((d: any) => d.category === cat.id).length;
                const Icon = cat.icon;
                return (
                  <div
                    key={cat.id}
                    onClick={() => setVaultCategoryFilter(cat.id)}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-400 shadow-xs cursor-pointer transition-all flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{cat.name}</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">{cat.desc}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${count > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'} shrink-0`}>
                      {count} file
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Files List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Files className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-sm">Daftar Berkas Tersimpan</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                    {VAULT_CATEGORIES.find(c => c.id === vaultCategoryFilter)?.name || 'Semua Kategori'}
                  </span>
                </div>
                <select
                  value={vaultCategoryFilter}
                  onChange={(e) => setVaultCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Semua Kategori Formulir</option>
                  {VAULT_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100">
                {vaultDocs.filter((d: any) => !vaultCategoryFilter || d.category === vaultCategoryFilter).length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <FolderOpen className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-700">Belum ada berkas tersimpan di folder ini</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">Klik tombol <strong>"Upload Berkas / Formulir"</strong> di kanan atas untuk menyimpan scan formulir atau dokumen RDKK.</p>
                  </div>
                ) : (
                  vaultDocs
                    .filter((d: any) => !vaultCategoryFilter || d.category === vaultCategoryFilter)
                    .map((doc: any) => {
                      const cat = VAULT_CATEGORIES.find(c => c.id === doc.category);
                      const canPreview = doc.mimeType?.startsWith('image/') || doc.mimeType === 'application/pdf';
                      return (
                        <div key={doc.id} className="p-4 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-bold text-sm text-slate-900 truncate">{doc.title}</h4>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">{cat?.name || doc.category}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                File: <span className="font-mono">{doc.fileName}</span> • {(doc.fileSize / 1024).toFixed(1)} KB • Diunggah {doc.uploadDate}
                              </p>
                              {doc.note && <p className="text-xs text-slate-600 mt-1 italic">"{doc.note}"</p>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            {canPreview && (
                              <button
                                onClick={() => {
                                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                                  const url = URL.createObjectURL(doc.fileBlob);
                                  setPreviewUrl(url);
                                  setPreviewDoc(doc);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5" /> Lihat
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const url = URL.createObjectURL(doc.fileBlob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = doc.fileName;
                                document.body.appendChild(a);
                                a.click();
                                document.body.removeChild(a);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" /> Unduh
                            </button>
                            <button
                              onClick={async () => {
                                const db = await openDocumentsDB();
                                const tx = db.transaction(IDB_STORE, 'readwrite');
                                tx.objectStore(IDB_STORE).delete(doc.id);
                                tx.oncomplete = () => {
                                  loadVaultDocsFromIDB();
                                  showToast('Berkas Dihapus', 'Dokumen berhasil dihapus dari arsip.', 'warning');
                                };
                              }}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: STOK MASUK (DO) ==================== */}
        {activeTab === 'stock' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Stok Gudang & Penerimaan Barang Masuk (DO)</h2>
              <p className="text-sm text-slate-500 mt-0.5">Input penerimaan pupuk Urea dan NPK Phonska dari distributor dalam satuan kilogram (kg).</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Input Penerimaan DO Masuk</h3>
                    <p className="text-xs text-slate-500">Menambah stok fisik gudang kios (kg)</p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (doForm.kgQty <= 0) return;
                    const newStock = {
                      ...appState.stock,
                      [doForm.fertilizer]: (appState.stock[doForm.fertilizer] || 0) + doForm.kgQty
                    };
                    const newMutations = [
                      ...appState.mutations,
                      {
                        id: `MUT-${Date.now()}`,
                        date: doForm.date,
                        ref: doForm.number,
                        type: 'MASUK',
                        fertilizer: doForm.fertilizer,
                        kg: doForm.kgQty,
                        note: `DO Masuk dari ${doForm.supplier}`
                      }
                    ];
                    setAppState({ ...appState, stock: newStock, mutations: newMutations });
                    showToast('Stok Bertambah', `Penerimaan ${doForm.number} (+${doForm.kgQty} kg) berhasil disimpan.`, 'success');
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nomor DO / Surat Jalan</label>
                    <input
                      type="text"
                      required
                      value={doForm.number}
                      onChange={(e) => setDoForm({ ...doForm, number: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Terima</label>
                    <input
                      type="date"
                      required
                      value={doForm.date}
                      onChange={(e) => setDoForm({ ...doForm, date: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Jenis Pupuk</label>
                    <select
                      value={doForm.fertilizer}
                      onChange={(e) => setDoForm({ ...doForm, fertilizer: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="urea">Pupuk Urea</option>
                      <option value="phonska">NPK Phonska</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah Berat Masuk (kg)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        value={doForm.kgQty}
                        onChange={(e) => setDoForm({ ...doForm, kgQty: parseInt(e.target.value, 10) || 0 })}
                        required
                        className="w-full pl-3.5 pr-12 py-2.5 text-base font-extrabold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">kg</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Distributor / Ekspedisi</label>
                    <input
                      type="text"
                      required
                      value={doForm.supplier}
                      onChange={(e) => setDoForm({ ...doForm, supplier: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <button type="submit" className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2">
                    <PlusCircle className="w-4 h-4" />
                    <span>Simpan Stok Masuk</span>
                  </button>
                </form>
              </div>

              {/* Mutations Ledger */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h3 className="font-bold text-slate-900">Buku Mutasi Stok Gudang (kg)</h3>
                  <p className="text-xs text-slate-500">Riwayat barang masuk (DO) dan keluar (penebusan)</p>
                </div>
                <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-3 px-4">Tanggal & Ref</th>
                        <th className="py-3 px-4">Mutasi</th>
                        <th className="py-3 px-4">Pupuk</th>
                        <th className="py-3 px-4 text-right">Berat (kg)</th>
                        <th className="py-3 px-4">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {[...appState.mutations].reverse().map((m: any) => {
                        const isIn = m.type === 'MASUK';
                        return (
                          <tr key={m.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-800">{m.date}</p>
                              <p className="font-mono text-[11px] text-slate-400">{m.ref}</p>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isIn ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                {isIn ? '+ DO MASUK' : '- PENJUALAN'}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-800">{m.fertilizer === 'urea' ? 'Pupuk Urea' : 'NPK Phonska'}</td>
                            <td className={`py-3 px-4 text-right font-extrabold ${isIn ? 'text-emerald-700' : 'text-slate-700'}`}>
                              {isIn ? '+' : '-'}{m.kg.toLocaleString('id-ID')} kg
                            </td>
                            <td className="py-3 px-4 text-slate-500">{m.note}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 6: RIWAYAT & LAPORAN F6 ==================== */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Riwayat Penyaluran & Laporan Bulanan (Format F6)</h2>
                <p className="text-sm text-slate-500 mt-0.5">Arsip transaksi lengkap dengan catatan penebus langsung maupun perwakilan surat kuasa.</p>
              </div>
              <button
                onClick={() => {
                  if (appState.transactions.length === 0) {
                    showToast('Data Kosong', 'Belum ada transaksi untuk diekspor.', 'warning');
                    return;
                  }
                  const headers = [
                    'No_Struk', 'Waktu', 'Musim', 'NIK_Pemilik', 'Nama_Pemilik',
                    'Komoditas', 'Jenis_Penebus', 'NIK_Perwakilan', 'Nama_Perwakilan', 'No_Surat_Kuasa',
                    'Urea_kg', 'Phonska_kg', 'Total_Bayar_Rp'
                  ];
                  const rows = appState.transactions.map((tx: any) => [
                    tx.id, tx.timestamp, SEASONS[tx.season].label,
                    `"${tx.farmerNik}"`, `"${tx.farmerName}"`, `"${tx.commodity}"`,
                    tx.redeemerMode === 'proxy' ? 'Diwakilkan' : 'Langsung',
                    tx.proxyInfo ? `"${tx.proxyInfo.nik}"` : '-',
                    tx.proxyInfo ? `"${tx.proxyInfo.name}"` : '-',
                    tx.proxyInfo ? `"${tx.proxyInfo.letterNo}"` : '-',
                    tx.ureaKg, tx.phonskaKg, tx.totalPrice
                  ].join(','));
                  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `Laporan_F6_KPL_${new Date().toISOString().split('T')[0]}.csv`;
                  a.click();
                  showToast('Export F6 Berhasil', 'Laporan penyaluran F6 berhasil diunduh.', 'success');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-sm transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Export Laporan F6 (CSV)</span>
              </button>
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari No. Struk, NIK/Nama Pemilik, atau Perwakilan..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
              <div>
                <select
                  value={historySeasonFilter}
                  onChange={(e) => setHistorySeasonFilter(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Semua Musim (MT-1/2/3)</option>
                  <option value="mt1">Musim Tanam 1 (MT-1)</option>
                  <option value="mt2">Musim Tanam 2 (MT-2)</option>
                  <option value="mt3">Musim Tanam 3 (MT-3)</option>
                </select>
              </div>
              <div>
                <select
                  value={historyModeFilter}
                  onChange={(e) => setHistoryModeFilter(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Semua Jenis Penebus</option>
                  <option value="direct">Penebus Langsung</option>
                  <option value="proxy">Diwakilkan (Orang Luar RDKK)</option>
                </select>
              </div>
            </div>

            {/* History Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">No. Struk & Musim</th>
                      <th className="py-3.5 px-4">Pemilik RDKK & Komoditas</th>
                      <th className="py-3.5 px-4">Status Penebus</th>
                      <th className="py-3.5 px-4 text-right">Urea (kg)</th>
                      <th className="py-3.5 px-4 text-right">Phonska (kg)</th>
                      <th className="py-3.5 px-4 text-right">Total Bayar</th>
                      <th className="py-3.5 px-4 text-center">Struk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {appState.transactions
                      .filter((tx: any) => {
                        const mTxt = tx.id.toLowerCase().includes(historySearch.toLowerCase()) ||
                          tx.farmerNik.includes(historySearch) ||
                          tx.farmerName.toLowerCase().includes(historySearch.toLowerCase()) ||
                          (tx.proxyInfo && (tx.proxyInfo.name.toLowerCase().includes(historySearch.toLowerCase()) || tx.proxyInfo.nik.includes(historySearch)));
                        const mSeason = !historySeasonFilter || tx.season === historySeasonFilter;
                        const mMode = !historyModeFilter || tx.redeemerMode === historyModeFilter;
                        return mTxt && mSeason && mMode;
                      })
                      .reverse()
                      .map((tx: any) => (
                        <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-slate-900">{tx.id}</span>
                            <span className="ml-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">{SEASONS[tx.season].label}</span>
                            <p className="text-[11px] text-slate-400 mt-0.5">{tx.timestamp}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">{tx.farmerName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{tx.farmerNik}</p>
                            <span className="text-[10px] font-semibold text-emerald-700">{tx.commodity}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            {tx.redeemerMode === 'proxy' && tx.proxyInfo ? (
                              <div>
                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">Diwakilkan</span>
                                <p className="font-semibold text-slate-800 mt-0.5">{tx.proxyInfo.name}</p>
                                <p className="font-mono text-[10px] text-slate-500">NIK: {tx.proxyInfo.nik}</p>
                              </div>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Penebus Langsung</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-emerald-800">{tx.ureaKg > 0 ? `${tx.ureaKg} kg` : '-'}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-blue-800">{tx.phonskaKg > 0 ? `${tx.phonskaKg} kg` : '-'}</td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">Rp {tx.totalPrice.toLocaleString('id-ID')}</td>
                          <td className="py-3.5 px-4 text-center">
                            <button onClick={() => setReceiptTxId(tx.id)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors">
                              <Printer className="w-3.5 h-3.5" />
                              <span>Struk</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ==================== MODAL: STRUK PENEBUSAN ==================== */}
      {receiptTxId && (() => {
        const tx = appState.transactions.find((t: any) => t.id === receiptTxId);
        if (!tx) return null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
                <span className="font-bold text-sm flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  <span>Struk Bukti Penebusan Pupuk</span>
                </span>
                <button onClick={() => setReceiptTxId(null)} className="text-slate-400 hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div id="receipt-printable" className="p-6 overflow-y-auto space-y-4 text-xs text-slate-800">
                <div className="text-center border-b-2 border-dashed border-slate-300 pb-3">
                  <p className="font-extrabold text-base text-slate-900 uppercase">KIOS PUPUK LENGKAP (KPL)</p>
                  <p className="font-bold text-emerald-700">KPL AGRO MAKMUR SEJAHTERA</p>
                  <p className="text-slate-500 text-[11px]">Kode Kios: KPL-JB-320901 • Bukti Penebusan Subsidi</p>
                </div>

                <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5">
                  <div className="flex justify-between"><span className="text-slate-500">No. Struk:</span><span className="font-mono font-bold">{tx.id}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Waktu:</span><span>{tx.timestamp}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Musim Tanam:</span><span className="font-bold">{SEASONS[tx.season].fullName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Pembayaran:</span><span>{tx.paymentMethod}</span></div>
                </div>

                <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5">
                  <p className="font-bold text-slate-900 uppercase text-[11px]">Pemilik Kuota e-RDKK:</p>
                  <div className="flex justify-between"><span className="text-slate-500">Nama Petani:</span><span className="font-bold">{tx.farmerName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">NIK Pemilik:</span><span className="font-mono">{tx.farmerNik}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Komoditas / Poktan:</span><span>{tx.commodity} / {tx.poktan}</span></div>
                </div>

                {tx.redeemerMode === 'proxy' && tx.proxyInfo && (
                  <div className="space-y-1 border-b border-dashed border-amber-300 bg-amber-50/70 p-2.5 rounded-lg my-2">
                    <p className="font-bold text-amber-950 uppercase text-[11px]">Identitas Perwakilan / Penerima Kuasa:</p>
                    <div className="flex justify-between"><span className="text-amber-800">Nama Pengambil:</span><span className="font-bold text-amber-950">{tx.proxyInfo.name}</span></div>
                    <div className="flex justify-between"><span className="text-amber-800">NIK Pengambil:</span><span className="font-mono">{tx.proxyInfo.nik}</span></div>
                    <div className="flex justify-between"><span className="text-amber-800">Dasar Kuasa:</span><span>{tx.proxyInfo.relation}</span></div>
                    <div className="flex justify-between"><span className="text-amber-800">No. Surat Kuasa:</span><span className="font-mono">{tx.proxyInfo.letterNo}</span></div>
                  </div>
                )}

                <div className="space-y-2 border-b border-dashed border-slate-300 py-2.5">
                  <p className="font-bold text-slate-900 uppercase text-[11px]">Rincian Penebusan (Satuan Kg):</p>
                  {tx.ureaKg > 0 && (
                    <div className="flex justify-between">
                      <span>Pupuk Urea ({tx.ureaKg} kg × Rp {tx.ureaPricePerKg.toLocaleString('id-ID')})</span>
                      <span className="font-bold">Rp {(tx.ureaKg * tx.ureaPricePerKg).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {tx.phonskaKg > 0 && (
                    <div className="flex justify-between">
                      <span>NPK Phonska ({tx.phonskaKg} kg × Rp {tx.phonskaPricePerKg.toLocaleString('id-ID')})</span>
                      <span className="font-bold">Rp {(tx.phonskaKg * tx.phonskaPricePerKg).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-sm font-extrabold text-slate-900">
                    <span>TOTAL DIBAYAR</span>
                    <span className="text-emerald-700">Rp {tx.totalPrice.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div>
                    <p className="font-bold text-emerald-700">✔ Berkas & Kuota Sah</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{tx.redeemerMode === 'proxy' ? 'Penebusan via Surat Kuasa' : 'Penebusan Langsung'}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 mb-1">TTD {tx.redeemerMode === 'proxy' ? 'Perwakilan' : 'Petani'}</p>
                    {tx.signatureDataUrl && (
                      <img src={tx.signatureDataUrl} alt="TTD" className="h-14 w-28 object-contain border border-slate-200 rounded bg-slate-50 mx-auto" />
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2">
                <button
                  onClick={() => {
                    const printBox = document.getElementById('print-container');
                    const printable = document.getElementById('receipt-printable');
                    if (printBox && printable) {
                      printBox.classList.remove('hidden');
                      printBox.innerHTML = `<div style="max-width: 380px; margin: 0 auto; font-size: 12px;">${printable.innerHTML}</div>`;
                      window.print();
                      printBox.classList.add('hidden');
                    }
                  }}
                  className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Struk</span>
                </button>
                <button onClick={() => setReceiptTxId(null)} className="py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== MODAL: PENGATURAN HARGA KIOS ==================== */}
      {priceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-400" />
                <span>Pengaturan Harga Pupuk Kios (Per Kg)</span>
              </h3>
              <button onClick={() => setPriceModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppState({
                  ...appState,
                  prices: { urea: priceForm.urea, phonska: priceForm.phonska }
                });
                setPriceModalOpen(false);
                showToast('Harga Diperbarui', `Urea Rp ${priceForm.urea}/kg & Phonska Rp ${priceForm.phonska}/kg diterapkan.`, 'success');
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                Catatan: Harga default kios adalah <strong>Rp 1.800/kg</strong> untuk Urea dan <strong>Rp 1.840/kg</strong> untuk NPK Phonska.
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Harga Urea per Kilogram (Rp/kg)</label>
                <input
                  type="number"
                  min={100}
                  step={10}
                  required
                  value={priceForm.urea}
                  onChange={(e) => setPriceForm({ ...priceForm, urea: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3.5 py-2.5 text-sm font-extrabold bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">Setara Rp {(priceForm.urea * 50).toLocaleString('id-ID')} per 50 kg</p>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Harga NPK Phonska per Kilogram (Rp/kg)</label>
                <input
                  type="number"
                  min={100}
                  step={10}
                  required
                  value={priceForm.phonska}
                  onChange={(e) => setPriceForm({ ...priceForm, phonska: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3.5 py-2.5 text-sm font-extrabold bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <p className="text-[11px] text-blue-700 font-semibold mt-1">Setara Rp {(priceForm.phonska * 50).toLocaleString('id-ID')} per 50 kg</p>
              </div>
              <div className="flex justify-between items-center pt-2">
                <button type="button" onClick={() => setPriceForm({ urea: 1800, phonska: 1840 })} className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline">Kembalikan Default (1.800 & 1.840)</button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setPriceModalOpen(false)} className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 rounded-xl">Batal</button>
                  <button type="submit" className="px-4 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl">Simpan Harga</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: TAMBAH / EDIT RDKK ==================== */}
      {rdkkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UsersRound className="w-4 h-4 text-emerald-400" />
                <span>{rdkkEditMode === 'add' ? 'Tambah Petani Baru ke RDKK (3 Musim)' : 'Edit Alokasi RDKK 3 Musim'}</span>
              </h3>
              <button onClick={() => setRdkkModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (rdkkEditMode === 'add') {
                  if (!/^\d{16}$/.test(rdkkForm.nik)) {
                    showToast('NIK Tidak Valid', 'NIK KTP wajib tepat 16 digit angka.', 'error');
                    return;
                  }
                  if (appState.farmers.some((f: any) => f.nik === rdkkForm.nik)) {
                    showToast('NIK Sudah Ada', 'Petani dengan NIK ini sudah terdaftar di e-RDKK.', 'error');
                    return;
                  }
                  const newFarmer = {
                    nik: rdkkForm.nik,
                    name: rdkkForm.name,
                    poktan: rdkkForm.poktan,
                    commodity: rdkkForm.commodity,
                    landArea: rdkkForm.landArea,
                    seasons: {
                      mt1: { ureaAlloc: rdkkForm.mt1Urea, ureaUsed: 0, phonskaAlloc: rdkkForm.mt1Phonska, phonskaUsed: 0 },
                      mt2: { ureaAlloc: rdkkForm.mt2Urea, ureaUsed: 0, phonskaAlloc: rdkkForm.mt2Phonska, phonskaUsed: 0 },
                      mt3: { ureaAlloc: rdkkForm.mt3Urea, ureaUsed: 0, phonskaAlloc: rdkkForm.mt3Phonska, phonskaUsed: 0 }
                    }
                  };
                  setAppState({ ...appState, farmers: [newFarmer, ...appState.farmers] });
                  showToast('Petani Ditambahkan', `${rdkkForm.name} berhasil masuk ke RDKK.`, 'success');
                } else {
                  const updated = appState.farmers.map((f: any) => {
                    if (f.nik === rdkkForm.nik) {
                      return {
                        ...f,
                        name: rdkkForm.name,
                        commodity: rdkkForm.commodity,
                        poktan: rdkkForm.poktan,
                        landArea: rdkkForm.landArea,
                        seasons: {
                          mt1: { ...f.seasons.mt1, ureaAlloc: rdkkForm.mt1Urea, phonskaAlloc: rdkkForm.mt1Phonska },
                          mt2: { ...f.seasons.mt2, ureaAlloc: rdkkForm.mt2Urea, phonskaAlloc: rdkkForm.mt2Phonska },
                          mt3: { ...f.seasons.mt3, ureaAlloc: rdkkForm.mt3Urea, phonskaAlloc: rdkkForm.mt3Phonska }
                        }
                      };
                    }
                    return f;
                  });
                  setAppState({ ...appState, farmers: updated });
                  showToast('RDKK Diperbarui', `Alokasi untuk ${rdkkForm.name} diperbarui.`, 'success');
                }
                setRdkkModalOpen(false);
              }}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">NIK KTP (Wajib 16 Digit) *</label>
                  <input
                    type="text"
                    maxLength={16}
                    required
                    disabled={rdkkEditMode === 'edit'}
                    value={rdkkForm.nik}
                    onChange={(e) => setRdkkForm({ ...rdkkForm, nik: e.target.value })}
                    placeholder="320901xxxxxxxxxx"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Nama Lengkap Petani *</label>
                  <input
                    type="text"
                    required
                    value={rdkkForm.name}
                    onChange={(e) => setRdkkForm({ ...rdkkForm, name: e.target.value })}
                    placeholder="Nama sesuai KTP"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Komoditas *</label>
                  <select
                    value={rdkkForm.commodity}
                    onChange={(e) => setRdkkForm({ ...rdkkForm, commodity: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 font-semibold"
                  >
                    {['Padi', 'Jagung', 'Kedelai', 'Cabai', 'Bawang Merah', 'Bawang Putih', 'Tebu Rakyat', 'Kakao', 'Kopi'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Kelompok Tani (Poktan) *</label>
                  <input
                    type="text"
                    required
                    value={rdkkForm.poktan}
                    onChange={(e) => setRdkkForm({ ...rdkkForm, poktan: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Luas Lahan (Ha) *</label>
                  <input
                    type="number"
                    min={0.1}
                    max={5.0}
                    step={0.05}
                    required
                    value={rdkkForm.landArea}
                    onChange={(e) => setRdkkForm({ ...rdkkForm, landArea: parseFloat(e.target.value) || 1.0 })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <p className="font-bold text-slate-800 text-sm">Alokasi Pupuk Bersubsidi per Musim Tanam (kg):</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[11px]">Musim Tanam 1 (MT-1)</span>
                    <div>
                      <label className="block text-[11px] text-emerald-800 font-semibold mb-1">Urea (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt1Urea} onChange={(e) => setRdkkForm({ ...rdkkForm, mt1Urea: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-blue-800 font-semibold mb-1">Phonska (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt1Phonska} onChange={(e) => setRdkkForm({ ...rdkkForm, mt1Phonska: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[11px]">Musim Tanam 2 (MT-2)</span>
                    <div>
                      <label className="block text-[11px] text-emerald-800 font-semibold mb-1">Urea (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt2Urea} onChange={(e) => setRdkkForm({ ...rdkkForm, mt2Urea: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-blue-800 font-semibold mb-1">Phonska (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt2Phonska} onChange={(e) => setRdkkForm({ ...rdkkForm, mt2Phonska: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[11px]">Musim Tanam 3 (MT-3)</span>
                    <div>
                      <label className="block text-[11px] text-emerald-800 font-semibold mb-1">Urea (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt3Urea} onChange={(e) => setRdkkForm({ ...rdkkForm, mt3Urea: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-blue-800 font-semibold mb-1">Phonska (kg)</label>
                      <input type="number" min={0} value={rdkkForm.mt3Phonska} onChange={(e) => setRdkkForm({ ...rdkkForm, mt3Phonska: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 font-bold bg-white border border-slate-300 rounded-lg" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setRdkkModalOpen(false)} className="px-4 py-2.5 font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl">Batal</button>
                <button type="submit" className="px-5 py-2.5 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm">Simpan Data RDKK</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: UPLOAD BERKAS VAULT ==================== */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-emerald-400" />
                <span>Upload Berkas / Formulir ke Arsip Kios</span>
              </h3>
              <button onClick={() => setUploadModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!uploadFile) return;
                try {
                  const arrayBuffer = await uploadFile.arrayBuffer();
                  const blob = new Blob([arrayBuffer], { type: uploadFile.type });
                  const docRecord = {
                    id: `DOC-${Date.now()}`,
                    category: uploadForm.category,
                    title: uploadForm.title,
                    note: uploadForm.note,
                    fileName: uploadFile.name,
                    fileSize: uploadFile.size,
                    mimeType: uploadFile.type || 'application/octet-stream',
                    uploadDate: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
                    uploadedAt: Date.now(),
                    fileBlob: blob
                  };
                  const db = await openDocumentsDB();
                  const tx = db.transaction(IDB_STORE, 'readwrite');
                  tx.objectStore(IDB_STORE).put(docRecord);
                  tx.oncomplete = () => {
                    loadVaultDocsFromIDB();
                    setUploadModalOpen(false);
                    setUploadFile(null);
                    setUploadForm({ category: 'surat_kuasa', title: '', note: '' });
                    showToast('Berkas Tersimpan', 'Dokumen berhasil diunggah ke arsip.', 'success');
                  };
                } catch (err) {
                  console.error(err);
                  showToast('Gagal', 'Terjadi kesalahan saat mengunggah.', 'error');
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Kategori / Folder Formulir *</label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  {VAULT_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Judul / Nama Berkas *</label>
                <input
                  type="text"
                  required
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                  placeholder="Contoh: Blanko Surat Kuasa Poktan Subur"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Pilih File (PDF, JPG, PNG, DOC) *</label>
                <input
                  type="file"
                  required
                  onChange={(e) => setUploadFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full px-3 py-2 bg-slate-50 border border-dashed border-slate-300 rounded-xl file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  value={uploadForm.note}
                  onChange={(e) => setUploadForm({ ...uploadForm, note: e.target.value })}
                  placeholder="Catatan singkat..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setUploadModalOpen(false)} className="px-4 py-2.5 font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl">Batal</button>
                <button type="submit" className="px-5 py-2.5 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm">Simpan ke Arsip</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: PREVIEW BERKAS ==================== */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col h-[88vh]">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-bold text-sm truncate">{previewDoc.title}</h3>
                <p className="text-[11px] text-slate-400 truncate">{previewDoc.fileName} ({(previewDoc.fileSize / 1024).toFixed(1)} KB)</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    if (!previewUrl) return;
                    const a = document.createElement('a');
                    a.href = previewUrl;
                    a.download = previewDoc.fileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh
                </button>
                <button onClick={() => { setPreviewDoc(null); if (previewUrl) URL.revokeObjectURL(previewUrl); }} className="text-slate-400 hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4">
              {previewDoc.mimeType?.startsWith('image/') ? (
                <img src={previewUrl || ''} alt={previewDoc.title} className="max-h-full max-w-full object-contain rounded-lg shadow" />
              ) : previewDoc.mimeType === 'application/pdf' ? (
                <iframe src={previewUrl || ''} className="w-full h-full rounded-lg border border-slate-300"></iframe>
              ) : (
                <p className="text-sm text-slate-600">Pratinjau tidak tersedia untuk format ini.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: RESET CONFIRM ==================== */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-slate-900 text-base">Reset Data Simulasi?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">Data transaksi, stok, dan RDKK akan dikembalikan ke data awal. (Arsip berkas di IndexedDB tetap aman).</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setResetModalOpen(false)} className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl">Batal</button>
              <button
                onClick={() => {
                  const seed = getInitialSeedData();
                  setAppState(seed);
                  setResetModalOpen(false);
                  setActiveTab('dashboard');
                  showToast('Data Direset', 'Data simulasi dikembalikan ke awal.', 'success');
                }}
                className="flex-1 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
