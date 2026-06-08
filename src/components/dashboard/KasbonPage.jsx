import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { 
  CreditCardValidationIcon, 
  Add01Icon, 
  Delete02Icon, 
  CheckmarkCircle02Icon, 
  UserCircleIcon,
  Briefcase01Icon,
  Note01Icon,
  Calendar01Icon
} from 'hugeicons-react';
import NumberInput from './NumberInput';
import ConfirmationModal from './ConfirmationModal';

const KasbonPage = () => {
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('unpaid'); // 'unpaid', 'paid'
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'customer', 'employee'
  
  // Form State - Enhanced with more detail fields
  const [newDebt, setNewDebt] = useState({
    name: '',
    type: 'customer', // 'customer' or 'employee'
    amount: 0,
    notes: '',
    // NEW: Detail pesanan
    orderDetails: '',      // Apa yang dipesan (nasi + soto, ketoprak, dll)
    spicyLevel: 'biasa',   // biasa, pedas, tidak_pedas
    withRice: true,        // Pakai nasi atau tidak
    dueDate: '',           // Kapan mau bayar (tanggal janji bayar)
    quantity: 1            // Jumlah porsi
  });

  // Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    isDanger: false,
    isSuccess: false
  });

  const COLLECTION_NAME = 'pusaka_rasa_kasbon';

  // Real-time listener
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, COLLECTION_NAME), orderBy('timestamp', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDebts(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching debts: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddDebt = async (e) => {
    e.preventDefault();
    if (newDebt.amount <= 0 || !newDebt.name.trim()) return;

    try {
      // Normalize name (capitalize first letter of each word)
      const normalizedName = newDebt.name.trim()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');

      await addDoc(collection(db, COLLECTION_NAME), {
        name: normalizedName,
        type: newDebt.type,
        amount: parseInt(newDebt.amount),
        notes: newDebt.notes,
        // NEW: Detail fields
        orderDetails: newDebt.orderDetails || '',
        spicyLevel: newDebt.spicyLevel,
        withRice: newDebt.withRice,
        dueDate: newDebt.dueDate || null,
        quantity: parseInt(newDebt.quantity) || 1,
        // Status & timestamps
        status: 'unpaid',
        timestamp: serverTimestamp(),
        date: new Date().toISOString(),
        customerName: normalizedName // For analytics compatibility
      });
      
      // Reset form
      setNewDebt({ 
        name: '', 
        type: 'customer', 
        amount: 0, 
        notes: '',
        orderDetails: '',
        spicyLevel: 'biasa',
        withRice: true,
        dueDate: '',
        quantity: 1
      });
      
      // Success Feedback
      setConfirmModal({
        isOpen: true,
        title: 'Berhasil Disimpan! ✅',
        message: `Kasbon atas nama "${normalizedName}" senilai Rp ${parseInt(newDebt.amount).toLocaleString()} berhasil dicatat.`,
        isSuccess: true,
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
        confirmText: 'Oke, Siip!'
      });
    } catch (error) {
      console.error("Error adding debt: ", error);
    }
  };

  const handleMarkAsPaid = async (id) => {
    try {
      await updateDoc(doc(db, COLLECTION_NAME, id), {
        status: 'paid',
        paidAt: new Date().toISOString()
      });
      setConfirmModal({ ...confirmModal, isOpen: false });
    } catch (error) {
      console.error("Error updating debt: ", error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
      setConfirmModal({ ...confirmModal, isOpen: false });
    } catch (error) {
      console.error("Error deleting debt: ", error);
    }
  };

  const confirmAction = (action, item) => {
    if (action === 'delete') {
      setConfirmModal({
        isOpen: true,
        title: 'Hapus Catatan',
        message: `Hapus catatan kasbon atas nama "${item.name}"?`,
        isDanger: true,
        isSuccess: false,
        onConfirm: () => handleDelete(item.id)
      });
    } else if (action === 'pay') {
      setConfirmModal({
        isOpen: true,
        title: 'Tandai Lunas',
        message: `Pastikan ${item.name} sudah membayar sejumlah Rp ${item.amount.toLocaleString('id-ID')}?`,
        isDanger: false,
        isSuccess: false,
        confirmText: 'Ya, Lunas',
        onConfirm: () => handleMarkAsPaid(item.id)
      });
    }
  };

  // Filtered Debts with Search and Type Filter
  const filteredDebts = debts.filter(d => {
    if (activeFilter === 'unpaid' && d.status !== 'unpaid') return false;
    if (activeFilter === 'paid' && d.status !== 'paid') return false;
    if (typeFilter !== 'all' && d.type !== typeFilter) return false;
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchName = d.name?.toLowerCase().includes(query);
      const matchNotes = d.notes?.toLowerCase().includes(query);
      const matchOrder = d.orderDetails?.toLowerCase().includes(query);
      if (!matchName && !matchNotes && !matchOrder) return false;
    }
    
    return true;
  });

  const totalUnpaid = debts.filter(d => d.status === 'unpaid').reduce((acc, curr) => acc + curr.amount, 0);
  
  // Aggregated Stats per unique person
  const getUniqueUnpaidCustomers = () => {
    const uniqueNames = new Set();
    debts.filter(d => d.status === 'unpaid' && d.type === 'customer')
      .forEach(d => uniqueNames.add(d.name.toLowerCase()));
    return uniqueNames.size;
  };
  
  const getUniqueUnpaidEmployees = () => {
    const uniqueNames = new Set();
    debts.filter(d => d.status === 'unpaid' && d.type === 'employee')
      .forEach(d => uniqueNames.add(d.name.toLowerCase()));
    return uniqueNames.size;
  };

  const customerCount = getUniqueUnpaidCustomers();
  const employeeCount = getUniqueUnpaidEmployees();
  const totalNotes = debts.filter(d => d.status === 'unpaid').length;

  // Helper: Format spicy level
  const getSpicyLabel = (level) => {
    switch(level) {
      case 'pedas': return '🌶️ Pedas';
      case 'tidak_pedas': return '🥬 Tidak Pedas';
      default: return '😋 Biasa';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Manajemen Kasbon</h2>
          <p className="text-gray-500 text-sm">Catat Utang Pelanggan & Kasbon Karyawan</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 px-4 py-3 rounded-2xl border border-red-100 dark:border-red-800 flex items-center gap-3">
           <div className="p-2 bg-red-100 dark:bg-red-800 rounded-full text-red-600 dark:text-red-200">
             <CreditCardValidationIcon size={20} variant="bulk" />
           </div>
           <div>
             <p className="text-xs text-red-600 dark:text-red-300 font-bold uppercase tracking-wider">Total Belum Dibayar</p>
             <p className="text-xl font-black text-red-700 dark:text-red-400">Rp {totalUnpaid.toLocaleString('id-ID')}</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Section - ENHANCED */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 sticky top-6">
            <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <Add01Icon size={20} /> Buat Catatan Baru
            </h3>
            <form onSubmit={handleAddDebt} className="space-y-4">
              {/* Nama Peminjam */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Nama Peminjam *</label>
                <input 
                  type="text" 
                  value={newDebt.name}
                  onChange={e => setNewDebt({...newDebt, name: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                  placeholder="Contoh: Iwan Grab, Pak Budi"
                  required
                />
              </div>

              {/* Tipe */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Tipe</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDebt({...newDebt, type: 'customer'})}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                      newDebt.type === 'customer'
                        ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    👤 Pelanggan
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDebt({...newDebt, type: 'employee'})}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                      newDebt.type === 'employee'
                        ? 'bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/30 dark:border-purple-800 dark:text-purple-300'
                        : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    💼 Karyawan
                  </button>
                </div>
              </div>

              {/* Detail Pesanan - NEW */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  🍜 Detail Pesanan
                </label>
                <input 
                  type="text" 
                  value={newDebt.orderDetails}
                  onChange={e => setNewDebt({...newDebt, orderDetails: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500 text-sm"
                  placeholder="Contoh: Nasi + Soto + Kopi"
                />
              </div>

              {/* Porsi & Level Pedas - NEW */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Jumlah Porsi</label>
                  <input 
                    type="number" 
                    min="1"
                    value={newDebt.quantity}
                    onChange={e => setNewDebt({...newDebt, quantity: parseInt(e.target.value) || 1})}
                    className="w-full px-4 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500 text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                    🌶️ Level Pedas
                  </label>
                  <select 
                    value={newDebt.spicyLevel}
                    onChange={e => setNewDebt({...newDebt, spicyLevel: e.target.value})}
                    className="w-full px-3 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500 text-sm"
                  >
                    <option value="biasa">😋 Biasa</option>
                    <option value="pedas">🌶️ Pedas</option>
                    <option value="tidak_pedas">🥬 Tidak Pedas</option>
                  </select>
                </div>
              </div>

              {/* Pakai Nasi - NEW */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Pakai Nasi?</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDebt({...newDebt, withRice: true})}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                      newDebt.withRice
                        ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300'
                        : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    🍚 Pakai Nasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDebt({...newDebt, withRice: false})}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                      !newDebt.withRice
                        ? 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/30 dark:border-orange-800 dark:text-orange-300'
                        : 'border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    🚫 Tanpa Nasi
                  </button>
                </div>
              </div>

              {/* Nominal */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Nominal (Rp) *</label>
                <NumberInput 
                  value={newDebt.amount}
                  onChange={val => setNewDebt({...newDebt, amount: val})}
                  required
                />
              </div>

              {/* Tanggal Janji Bayar - NEW */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  <Calendar01Icon size={12} className="inline mr-1" /> Janji Bayar Tanggal
                </label>
                <input 
                  type="date" 
                  value={newDebt.dueDate}
                  onChange={e => setNewDebt({...newDebt, dueDate: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500 text-sm"
                />
              </div>

              {/* Catatan */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Catatan Tambahan</label>
                <textarea 
                  value={newDebt.notes}
                  onChange={e => setNewDebt({...newDebt, notes: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500 text-sm"
                  rows="2"
                  placeholder="Contoh: Gajian dipotong, bayar besok Jumat"
                />
              </div>

              <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-primary-500/10 transition-all active:scale-95">
                💾 Simpan Catatan
              </button>
            </form>
          </div>

          {/* Risk Legend - Responsive Grid */}
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
             <h4 className="font-bold text-gray-700 dark:text-gray-300 text-xs uppercase mb-3 text-center sm:text-left">Indikator Risiko Pelanggan</h4>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-2 p-2 rounded-lg bg-green-100/50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                   <span className="w-3 h-3 rounded-full bg-green-500 shrink-0 ring-2 ring-green-200 dark:ring-green-900"></span>
                   <div>
                      <span className="font-bold text-gray-800 dark:text-white block">Aman</span>
                      <p className="text-green-700 dark:text-green-400 text-[10px]">&lt; Rp 100rb</p>
                   </div>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-yellow-100/50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
                   <span className="w-3 h-3 rounded-full bg-yellow-500 shrink-0 ring-2 ring-yellow-200 dark:ring-yellow-900"></span>
                   <div>
                      <span className="font-bold text-gray-800 dark:text-white block">Waspada</span>
                      <p className="text-yellow-700 dark:text-yellow-400 text-[10px]">Rp 100-250rb</p>
                   </div>
                </div>
                <div className="flex items-center gap-2 p-2 rounded-lg bg-red-100/50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                   <span className="w-3 h-3 rounded-full bg-red-500 shrink-0 ring-2 ring-red-200 dark:ring-red-900"></span>
                   <div>
                      <span className="font-bold text-gray-800 dark:text-white block">Bahaya</span>
                      <p className="text-red-700 dark:text-red-400 text-[10px]">&gt; Rp 250rb</p>
                   </div>
                </div>
             </div>
          </div>
        </div>

        {/* List Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs */}
          <div className="flex gap-4 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            <button 
              onClick={() => setActiveFilter('unpaid')}
              className={`pb-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
                activeFilter === 'unpaid' ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-400 dark:text-gray-500'
              }`}
            >
              Belum Lunas
              <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">
                {totalNotes}
              </span>
            </button>
            <button 
              onClick={() => setActiveFilter('paid')}
              className={`pb-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                activeFilter === 'paid' ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-400 dark:text-gray-500'
              }`}
            >
              Riwayat Lunas
              <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full">
                {debts.filter(d => d.status === 'paid').length}
              </span>
            </button>
          </div>

          {/* Search & Type Filter */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <input 
                  type="text"
                  placeholder="🔍 Cari nama, pesanan, atau catatan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
                />
              </div>
              <div className="flex gap-2">
                {[
                  { key: 'all', label: 'Semua', icon: '📋' },
                  { key: 'customer', label: 'Pelanggan', icon: '👤' },
                  { key: 'employee', label: 'Karyawan', icon: '💼' },
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => setTypeFilter(f.key)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all flex items-center gap-2 whitespace-nowrap ${
                      typeFilter === f.key
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                    }`}
                  >
                    {f.icon} {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span>Menampilkan {filteredDebts.length} nota</span>
              {activeFilter === 'unpaid' && (
                <>
                  <span className="w-px h-4 bg-gray-300 dark:bg-gray-600"></span>
                  <span className="text-blue-600 dark:text-blue-400">👤 {customerCount} Pelanggan</span>
                  <span className="text-purple-600 dark:text-purple-400">💼 {employeeCount} Karyawan</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3">
             {loading ? (
               <div className="text-center py-10 text-gray-400 dark:text-gray-500">Loading data...</div>
             ) : filteredDebts.length === 0 ? (
               <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
                 <CreditCardValidationIcon size={40} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                 <p className="text-gray-500 dark:text-gray-400">Tidak ada data ditemukan.</p>
                 <p className="text-gray-400 dark:text-gray-500 text-xs">Coba ubah filter atau kata kunci.</p>
               </div>
             ) : (
               filteredDebts.map(item => {
                  // Risk Logic Calculation - Aggregate by name
                  const userDebts = debts.filter(d => 
                    d.name.toLowerCase() === item.name.toLowerCase() && d.status === 'unpaid'
                  );
                  const totalDebtAmount = userDebts.reduce((sum, d) => sum + d.amount, 0);
                  const unpaidCount = userDebts.length;
                  
                  let riskColor = 'bg-green-500';
                  let riskLabel = 'Aman';
                  let riskTextClass = 'text-green-600 dark:text-green-400';
                  let riskBgClass = 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
                  
                  if (totalDebtAmount > 250000 || unpaidCount > 5) {
                     riskColor = 'bg-red-500';
                     riskLabel = 'Bahaya';
                     riskTextClass = 'text-red-600 dark:text-red-400';
                     riskBgClass = 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
                  } else if (totalDebtAmount > 100000 || unpaidCount > 3) {
                     riskColor = 'bg-yellow-500';
                     riskLabel = 'Waspada';
                     riskTextClass = 'text-yellow-600 dark:text-yellow-400';
                     riskBgClass = 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
                  }

                  // Due date warning
                  const isDuePassed = item.dueDate && new Date(item.dueDate) < new Date();
                  const isDueSoon = item.dueDate && !isDuePassed && 
                    (new Date(item.dueDate) - new Date()) / (1000 * 60 * 60 * 24) <= 3;

                  return (
                  <div key={item.id} className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group hover:border-primary-200 transition-colors">
                     <div className="flex items-start gap-4 flex-1">
                        <div className="relative">
                           <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                              item.type === 'customer' 
                              ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' 
                              : 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                           }`}>
                              {item.type === 'customer' ? <UserCircleIcon size={24} variant="bulk" /> : <Briefcase01Icon size={24} variant="bulk" />}
                           </div>
                           {item.status === 'unpaid' && (
                              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center ${riskColor}`} title={`Status: ${riskLabel}`}>
                                 <span className="sr-only">{riskLabel}</span>
                              </div>
                           )}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h4 className="font-bold text-gray-800 dark:text-white text-lg leading-none">{item.name}</h4>
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-[10px] text-gray-500 border border-gray-200 dark:border-gray-600">
                              {item.type === 'customer' ? 'Pelanggan' : 'Karyawan'}
                            </span>
                          </div>

                          {/* Total Debt Summary per Person */}
                          {item.status === 'unpaid' && (
                             <div className={`inline-flex items-center gap-2 px-2 py-1 rounded-lg border mb-2 ${riskBgClass}`}>
                                <span className={`text-xs font-bold ${riskTextClass}`}>
                                   Total Utang: Rp {totalDebtAmount.toLocaleString('id-ID')}
                                </span>
                                <span className="text-[10px] text-gray-400 dark:text-gray-500 border-l border-gray-300 dark:border-gray-600 pl-2">
                                   {unpaidCount} Nota
                                </span>
                             </div>
                          )}

                          {/* Order Details - NEW */}
                          {item.orderDetails && (
                            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 mb-1">
                              <span className="text-orange-500">🍜</span>
                              <span className="font-medium">{item.orderDetails}</span>
                              {item.quantity > 1 && <span className="text-xs text-gray-400">({item.quantity}x)</span>}
                            </div>
                          )}

                          {/* Tags: Spicy & Rice - NEW */}
                          <div className="flex flex-wrap gap-1 mb-2">
                            {item.spicyLevel && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                item.spicyLevel === 'pedas' 
                                  ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' 
                                  : item.spicyLevel === 'tidak_pedas'
                                  ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                              }`}>
                                {getSpicyLabel(item.spicyLevel)}
                              </span>
                            )}
                            {item.withRice !== undefined && (
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                item.withRice 
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' 
                                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                              }`}>
                                {item.withRice ? '🍚 Pakai Nasi' : '🚫 Tanpa Nasi'}
                              </span>
                            )}
                          </div>
                          
                          {/* Due Date Warning - NEW */}
                          {item.dueDate && item.status === 'unpaid' && (
                            <div className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-lg mb-2 ${
                              isDuePassed 
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                : isDueSoon
                                ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                                : 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}>
                              <Calendar01Icon size={12} />
                              <span>
                                {isDuePassed ? '⚠️ Lewat tanggal janji: ' : isDueSoon ? '⏰ Segera: ' : 'Janji bayar: '}
                                {new Date(item.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          )}

                          {/* Notes */}
                          <div className="flex flex-col gap-1">
                             <div className="flex items-center gap-2 text-xs text-gray-500">
                                <Note01Icon size={14} className="text-gray-400"/>
                                {item.notes ? (
                                   <span className="italic">"{item.notes}"</span>
                                ) : (
                                   <span className="text-gray-300 italic">Tidak ada catatan tambahan</span>
                                )}
                             </div>
                             <div className="flex items-center gap-2 text-xs text-gray-400">
                                <span>📅 {new Date(item.timestamp?.toDate()).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                                <span>•</span>
                                <span>⏰ {new Date(item.timestamp?.toDate()).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit'})}</span>
                             </div>
                          </div>
                        </div>
                     </div>
                    
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4 sm:mt-0 w-full sm:w-auto pl-0 sm:pl-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-700 pt-4 sm:pt-0">
                       <div className="text-right">
                         <div className={`font-black text-xl ${item.status === 'unpaid' ? 'text-red-600 dark:text-red-400' : 'text-green-600'}`}>
                           Rp {item.amount.toLocaleString('id-ID')}
                         </div>
                         <div className={`text-xs font-bold text-right py-1 px-2 rounded-lg inline-block ${
                            item.status === 'unpaid' 
                            ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' 
                            : 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                         }`}>
                            {item.status === 'unpaid' ? 'BELUM LUNAS' : 'LUNAS'}
                         </div>
                       </div>
                       
                       {item.status === 'unpaid' && (
                         <div className="flex gap-2">
                           <button 
                              onClick={() => confirmAction('delete', item)}
                              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                              title="Hapus"
                           >
                              <Delete02Icon size={20} />
                           </button>
                           <button 
                              onClick={() => confirmAction('pay', item)}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-sm shadow-md flex items-center gap-1 active:scale-95 transition-all"
                           >
                              <CheckmarkCircle02Icon size={16} /> Tandai Lunas
                           </button>
                         </div>
                       )}
                    </div>
                 </div>
               )
                })
             )}
          </div>
        </div>
      </div>
      
      <ConfirmationModal 
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({...confirmModal, isOpen: false})}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        isDanger={confirmModal.isDanger}
        isSuccess={confirmModal.isSuccess}
        confirmText={confirmModal.confirmText}
      />
    </div>
  );
};

export default KasbonPage;
