import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, serverTimestamp, query, where, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { 
  ShoppingBasket01Icon, 
  Add01Icon, 
  CheckmarkCircle02Icon, 
  Delete02Icon,
  Money03Icon,
  Edit02Icon,
  Clock01Icon
} from 'hugeicons-react';
import NumberInput from './NumberInput';
import ConfirmationModal from './ConfirmationModal';

const ShoppingListPage = () => {
  const [ingredients, setIngredients] = useState([]);
  const [shoppingList, setShoppingList] = useState([]);
  const [todayExpenses, setTodayExpenses] = useState([]);
  
  // Search, Filter & Pagination States
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all, low, safe
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;
  
  // States
  const [manualItem, setManualItem] = useState({ name: '', price: '' });
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]); // Tanggal belanja sebenarnya
  const [showHistory, setShowHistory] = useState(false);
  
  // Edit State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editItem, setEditItem] = useState({ id: '', name: '', amount: 0 });

  // Confirmation Modal
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    isDanger: false
  });

  useEffect(() => {
    fetchIngredients();
    fetchTodayExpenses();
  }, []);

  const fetchIngredients = async () => {
    const querySnapshot = await getDocs(collection(db, 'pusaka_rasa_ingredients'));
    setIngredients(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  const fetchTodayExpenses = async () => {
    const q = query(collection(db, 'pusaka_rasa_expenses'), orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    
    // Simple client-side filter for "Today"
    const today = new Date().toDateString();
    const todays = querySnapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(item => item.timestamp && item.timestamp.toDate().toDateString() === today);
      
    setTodayExpenses(todays);
  };

  const addToShoppingList = (ingredient) => {
    if (!shoppingList.find(i => i.id === ingredient.id)) {
      setShoppingList([...shoppingList, { ...ingredient, buyPrice: ingredient.estimatedPrice || 0 }]);
    }
  };

  const removeFromShoppingList = (index) => {
    const newList = [...shoppingList];
    newList.splice(index, 1);
    setShoppingList(newList);
  };

  const handleBuyItem = async (item, index) => {
    try {
      // Parse expenseDate ke Date object
      const [year, month, day] = expenseDate.split('-').map(Number);
      const expenseDateObj = new Date(year, month - 1, day, 12, 0, 0);
      
      await addDoc(collection(db, 'pusaka_rasa_expenses'), {
        name: item.name,
        amount: parseInt(item.buyPrice),
        category: 'bahan_baku',
        expenseDate: expenseDateObj, // Tanggal belanja sebenarnya
        timestamp: serverTimestamp()
      });
      
      const newList = [...shoppingList];
      newList.splice(index, 1);
      setShoppingList(newList);
      
      fetchTodayExpenses();
    } catch (error) {
      console.error("Error saving expense:", error);
    }
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    if (!manualItem.price) return;
    try {
      // Parse expenseDate ke Date object
      const [year, month, day] = expenseDate.split('-').map(Number);
      const expenseDateObj = new Date(year, month - 1, day, 12, 0, 0); // Jam 12 siang untuk consistency
      
      await addDoc(collection(db, 'pusaka_rasa_expenses'), {
        name: manualItem.name,
        amount: parseInt(manualItem.price),
        category: 'belanja_dadakan',
        expenseDate: expenseDateObj, // Tanggal belanja sebenarnya
        timestamp: serverTimestamp() // Tanggal dicatat (sekarang)
      });
      setManualItem({ name: '', price: '' });
      fetchTodayExpenses();
    } catch (error) {
      console.error(error);
    }
  };

  // --- EDIT & DELETE HISTORY ---

  const confirmDeleteExpense = (id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Pengeluaran',
      message: 'Yakin ingin menghapus catatan pengeluaran ini?',
      isDanger: true,
      onConfirm: () => handleDeleteExpense(id)
    });
  };

  const handleDeleteExpense = async (id) => {
    try {
      await deleteDoc(doc(db, 'pusaka_rasa_expenses', id));
      setConfirmModal({ ...confirmModal, isOpen: false });
      fetchTodayExpenses();
    } catch (error) {
      console.error(error);
    }
  };

  const openEditExpense = (item) => {
    setEditItem({ id: item.id, name: item.name, amount: item.amount });
    setIsEditModalOpen(true);
  };

  const handleUpdateExpense = async (e) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, 'pusaka_rasa_expenses', editItem.id), {
        name: editItem.name,
        amount: parseInt(editItem.amount)
      });
      setIsEditModalOpen(false);
      fetchTodayExpenses();
    } catch (error) {
      console.error(error);
    }
  };

  // --- Filtered & Paginated Ingredients ---
  const filteredIngredients = ingredients.filter(ing => {
    // Search filter
    if (searchQuery && !ing.name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    // Stock filter
    const isLowStock = (ing.stock || 0) <= (ing.minStock || 5);
    if (stockFilter === 'low' && !isLowStock) return false;
    if (stockFilter === 'safe' && isLowStock) return false;
    
    return true;
  });

  const totalPages = Math.ceil(filteredIngredients.length / ITEMS_PER_PAGE);
  const paginatedIngredients = filteredIngredients.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Stats for quick view
  const lowStockCount = ingredients.filter(i => (i.stock || 0) <= (i.minStock || 5)).length;
  const safeStockCount = ingredients.length - lowStockCount;

  const totalSpent = todayExpenses.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[calc(100vh-100px)]">
      {/* Left: Ingredients Catalog - Enhanced */}
      <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
        
        {/* Header with Stats */}
        <div className="p-4 lg:p-6 border-b border-gray-100 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <ShoppingBasket01Icon size={24} /> Katalog Bahan
            </h2>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-bold rounded-full">
                ⚠️ {lowStockCount} Menipis
              </span>
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-bold rounded-full">
                ✅ {safeStockCount} Aman
              </span>
            </div>
          </div>
          
          {/* Search Input */}
          <div className="mb-4">
            <input 
              type="text"
              placeholder="🔍 Cari bahan..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all"
            />
          </div>
          
          {/* Filter Chips */}
          <div className="flex gap-2 flex-wrap">
            {[
              { key: 'all', label: 'Semua', icon: '📋', count: ingredients.length },
              { key: 'low', label: 'Stok Menipis', icon: '⚠️', count: lowStockCount },
              { key: 'safe', label: 'Stok Aman', icon: '✅', count: safeStockCount },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => { setStockFilter(f.key); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all flex items-center gap-2 ${
                  stockFilter === f.key
                    ? 'bg-primary-600 text-white border-primary-600 shadow-lg shadow-primary-500/20'
                    : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                }`}
              >
                {f.icon} {f.label} <span className="text-xs opacity-70">({f.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Ingredients Grid - Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {paginatedIngredients.map(ing => {
              const isLowStock = (ing.stock || 0) <= (ing.minStock || 5);
              const inCart = shoppingList.find(i => i.id === ing.id);
              
              return (
                <button
                  key={ing.id}
                  onClick={() => addToShoppingList(ing)}
                  disabled={inCart}
                  className={`group p-4 rounded-xl border text-left transition-all relative overflow-hidden hover:shadow-lg ${
                    inCart
                      ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800 opacity-60 cursor-default'
                      : isLowStock 
                         ? 'border-orange-300 dark:border-orange-700 bg-orange-50/50 dark:bg-orange-900/10 hover:shadow-orange-100' 
                         : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary-400'
                  }`}
                >
                  {/* Stock Badge */}
                  <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    inCart 
                      ? 'bg-primary-500 text-white'
                      : isLowStock 
                        ? 'bg-red-500 text-white animate-pulse' 
                        : 'bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-300'
                  }`}>
                    {inCart ? '✓ Ditambah' : isLowStock ? '⚠️ LOW' : '✓ OK'}
                  </div>
                  
                  {/* Content */}
                  <div className="mt-4">
                    <h4 className="font-bold text-sm text-gray-800 dark:text-white truncate">{ing.name}</h4>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      Stok: <span className={isLowStock ? 'text-red-500 font-bold' : 'text-green-600'}>{ing.stock || 0}</span> {ing.unit}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Est. Rp {(ing.estimatedPrice || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                  
                  {/* Add Button Overlay on Hover */}
                  {!inCart && (
                    <div className="absolute inset-0 bg-primary-600/90 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-white font-bold text-sm flex items-center gap-2">
                        <Add01Icon size={16} /> Tambah
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Empty State */}
          {filteredIngredients.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <ShoppingBasket01Icon size={48} className="mx-auto mb-3 opacity-50" />
              <p>Tidak ada bahan ditemukan.</p>
              <p className="text-xs">Coba ubah filter atau kata kunci pencarian.</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                ← Prev
              </button>
              <div className="flex gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let page;
                  if (totalPages <= 5) {
                    page = i + 1;
                  } else if (currentPage <= 3) {
                    page = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i;
                  } else {
                    page = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-9 h-9 rounded-lg text-sm font-bold ${
                        currentPage === page
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Next →
              </button>
            </div>
          )}
        </div>

        {/* Manual Add Section - Redesigned */}
        <div className="p-4 lg:p-6 border-t border-gray-100 dark:border-gray-700 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/30">
              <Add01Icon size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-white">Belanja Dadakan</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Tambah pengeluaran langsung tanpa dari katalog</p>
            </div>
          </div>
          
          <form onSubmit={handleManualAdd} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-green-200 dark:border-green-800 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Name Input */}
              <div className="sm:col-span-4">
                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Nama Barang</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Gas LPG, Es Batu..."
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-all"
                  value={manualItem.name}
                  onChange={e => setManualItem({...manualItem, name: e.target.value})}
                  required
                />
              </div>
              
              {/* Date Input - NEW */}
              <div className="sm:col-span-3">
                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">📅 Tanggal Belanja</label>
                <input 
                  type="date" 
                  className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition-all"
                  value={expenseDate}
                  onChange={e => setExpenseDate(e.target.value)}
                  required
                />
              </div>
              
              {/* Price Input */}
              <div className="sm:col-span-3">
                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Harga (Rp)</label>
                <NumberInput 
                  value={manualItem.price} 
                  onChange={val => setManualItem({...manualItem, price: val})}
                  placeholder="0"
                  required
                />
              </div>
              
              {/* Submit Button */}
              <div className="sm:col-span-2 flex items-end">
                <button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-3 rounded-xl hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/30 font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <Add01Icon size={18} />
                  <span className="sm:hidden">Tambah</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Right: Active Shopping List & History */}
      <div className="w-full lg:w-[450px] flex flex-col gap-6">
        
        {/* Active List */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl flex-col border border-gray-200 dark:border-gray-700 overflow-hidden flex" style={{maxHeight: '500px'}}>
          <div className="p-4 bg-primary-600 text-white flex justify-between items-center">
             <h2 className="font-bold flex items-center gap-2">
               <ShoppingBasket01Icon /> Daftar Belanja ({shoppingList.length})
             </h2>
             <span className="text-xs bg-white/20 px-2 py-1 rounded">Siap ke Pasar?</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
             {shoppingList.length === 0 && (
               <p className="text-center text-gray-400 text-sm py-10">Pilih item di sebelah kiri untuk membuat daftar belanja.</p>
             )}
             
             {shoppingList.map((item, idx) => (
               <div key={idx} className="flex flex-col p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900/30">
                 <div className="flex justify-between mb-2">
                    <span className="font-bold text-gray-800 dark:text-white">{item.name}</span>
                    <button onClick={() => removeFromShoppingList(idx)} className="text-gray-400 hover:text-red-500"><Delete02Icon size={16}/></button>
                 </div>
                 
                 <div className="flex gap-2 items-center">
                   <div className="flex-1">
                     <NumberInput 
                       value={item.buyPrice} 
                       onChange={(val) => {
                         const l = [...shoppingList];
                         l[idx].buyPrice = val;
                         setShoppingList(l);
                       }}
                       placeholder="Harga Beli"
                     />
                   </div>
                   <button 
                     onClick={() => handleBuyItem(item, idx)}
                     className="bg-primary-600 hover:bg-primary-700 text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-1 shadow-md"
                   >
                     <CheckmarkCircle02Icon size={16} /> Beli
                   </button>
                 </div>
               </div>
             ))}
          </div>
        </div>

        {/* Expenses Summary & History */}
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-2xl border border-green-100 dark:border-green-800">
           <div className="flex justify-between items-start">
             <div>
                <h3 className="text-sm text-green-800 dark:text-green-300 font-bold mb-1 flex items-center gap-2">
                  <Money03Icon size={18} /> Pengeluaran Hari Ini
                </h3>
                <div className="text-2xl font-black text-green-700 dark:text-green-400">
                  Rp {totalSpent.toLocaleString('id-ID')}
                </div>
             </div>
             <button 
                onClick={() => setShowHistory(!showHistory)}
                className="text-xs bg-white dark:bg-gray-800 text-green-600 px-3 py-1.5 rounded-lg border border-green-200 font-bold hover:bg-green-100 transition-colors"
             >
               {showHistory ? 'Tutup Riwayat' : 'Lihat Riwayat'}
             </button>
           </div>
           
           {/* Expandable History */}
           {showHistory && (
             <div className="mt-4 pt-4 border-t border-green-200/50 space-y-2 max-h-[300px] overflow-y-auto">
               {todayExpenses.length === 0 && <p className="text-xs text-green-600 italic">Belum ada pengeluaran.</p>}
               {todayExpenses.map(exp => (
                 <div key={exp.id} className="flex justify-between items-center bg-white dark:bg-gray-800 p-2 rounded-lg border border-green-100/50">
                    <div className="flex items-center gap-2">
                        <Clock01Icon size={14} className="text-gray-400" />
                        <div>
                           <div className="text-xs font-bold text-gray-700 dark:text-gray-200">{exp.name}</div>
                           <div className="text-[10px] text-gray-500 dark:text-gray-400">{exp.category === 'belanja_dadakan' ? 'Dadakan' : 'Rutin'}</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-red-500">- {exp.amount.toLocaleString('id-ID')}</span>
                        <button onClick={() => openEditExpense(exp)} className="text-gray-400 hover:text-blue-500"><Edit02Icon size={14} /></button>
                        <button onClick={() => confirmDeleteExpense(exp.id)} className="text-gray-400 hover:text-red-500"><Delete02Icon size={14} /></button>
                    </div>
                 </div>
               ))}
             </div>
           )}
        </div>

      </div>

      {/* Edit Expense Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in-up">
              <h3 className="text-lg font-bold mb-4 text-gray-800 dark:text-white">Edit Pengeluaran</h3>
              <form onSubmit={handleUpdateExpense} className="space-y-3">
                 <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Nama Item</label>
                    <input 
                      type="text" 
                      value={editItem.name}
                      onChange={e => setEditItem({...editItem, name: e.target.value})}
                      className="w-full px-3 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                 </div>
                 <div>
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Harga Real (Rp)</label>
                    <NumberInput 
                       value={editItem.amount}
                       onChange={val => setEditItem({...editItem, amount: val})}
                    />
                 </div>
                 <div className="flex gap-2 mt-4 pt-2">
                    <button type="button" onClick={() => setIsEditModalOpen(false)} className="flex-1 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm font-bold">Batal</button>
                    <button type="submit" className="flex-1 py-2 bg-primary-600 text-white rounded-lg text-sm font-bold">Update</button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal 
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({...confirmModal, isOpen: false})}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        isDanger={confirmModal.isDanger}
      />
    </div>
  );
};

export default ShoppingListPage;
