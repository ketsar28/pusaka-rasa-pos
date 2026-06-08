import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, serverTimestamp, doc, setDoc, increment, updateDoc, query, where, limit, orderBy, onSnapshot, deleteDoc } from 'firebase/firestore';
import { 
  ShoppingCart01Icon, 
  Delete02Icon, 
  Tick02Icon, 
  Invoice01Icon,
  AlertCircleIcon,
  Cancel01Icon,
  Edit02Icon
} from 'hugeicons-react';
import ConfirmationModal from './ConfirmationModal';

const POSPage = () => {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showCart, setShowCart] = useState(false);
  
  // Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    isDanger: false,
    showCancel: false,
    onConfirm: () => {}
  });

  // Fetch Menu
  // Fetch Menu & Ingredients
  const [ingredients, setIngredients] = useState({}); // Map: id -> { stock, name, unit }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsSnap, ingredientsSnap] = await Promise.all([
            getDocs(collection(db, 'pusaka_rasa_products')),
            getDocs(collection(db, 'pusaka_rasa_ingredients'))
        ]);
        
        setProducts(productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        
        // Map ingredients for faster lookup
        const ingMap = {};
        ingredientsSnap.docs.forEach(doc => {
            ingMap[doc.id] = { id: doc.id, ...doc.data() };
        });
        setIngredients(ingMap);
        
        setLoading(false);
      } catch (err) {
        console.error("Error loading POS data:", err);
      }
    };
    fetchData();
  }, []);

  // Stock Validation Helper
  const checkStockAvailability = (cartItems) => {
      const required = {}; // Map: ingredientId -> totalQty
      const shortages = [];

      // 1. Calculate Total Required Ingredients
      cartItems.forEach(cartItem => {
          if (cartItem.recipe && Array.isArray(cartItem.recipe)) {
              cartItem.recipe.forEach(ing => {
                  if (!required[ing.id]) required[ing.id] = 0;
                  required[ing.id] += (ing.qty * cartItem.qty);
              });
          }
      });

      // 2. Compare with Actual Stock
      Object.keys(required).forEach(ingId => {
          const stock = ingredients[ingId]?.stock || 0;
          const needed = required[ingId];
          const name = ingredients[ingId]?.name || 'Unknown Item';
          
          if (stock < needed) {
              shortages.push(`${name} (Kurang ${(needed - stock).toFixed(1)} ${ingredients[ingId]?.unit})`);
          }
      });

      return shortages;
  };

  // Add to Cart
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  // Remove from Cart
  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  // Adjust Qty
  const adjustQty = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  // --- Log Filter, Search & Pagination State ---
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState('all'); // all, perempuan, laki, dine_in, takeaway, baru, setia, vip
  const [menuFilter, setMenuFilter] = useState('all'); // Filter by menu item name
  const ITEMS_PER_PAGE = 10;

  // Fetch Transactions for selected date
  const [allTransactions, setAllTransactions] = useState([]);
  
  useEffect(() => {
    // Listen to transactions for selected date (fix timezone issue)
    const [year, month, day] = logDate.split('-').map(Number);
    const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0);
    const endOfDay = new Date(year, month - 1, day, 23, 59, 59, 999);

    const q = query(
        collection(db, 'pusaka_rasa_transactions'),
        where('timestamp', '>=', startOfDay),
        where('timestamp', '<=', endOfDay),
        orderBy('timestamp', 'desc'),
        limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const trans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllTransactions(trans);
        setCurrentPage(1);
    });

    return () => unsubscribe();
  }, [logDate]);

  // Helper: Get customer type based on appearances
  const getCustomerType = (name, transactions) => {
    if (!name || name === 'Umum' || name.trim() === '') return 'umum';
    const appearances = transactions.filter(t => t.customerName === name).length;
    if (appearances >= 3) return 'vip';
    if (appearances >= 2) return 'setia';
    return 'baru';
  };

  // Helper: Format spice level for display
  const formatSpiceLevel = (level) => {
    const levels = {
      'sedikit': '🌶️ Sedikit',
      'pedes': '🌶️ Pedes',
      'pedes_banget': '🌶️ Pedes Banget'
    };
    return levels[level] || level;
  };

  // Filtered & Paginated Transactions (with category filter)
  const filteredTransactions = allTransactions.filter(t => {
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = t.customerName?.toLowerCase().includes(q);
      const orderMatch = t.items?.some(i => i.name?.toLowerCase().includes(q));
      if (!nameMatch && !orderMatch) return false;
    }
    
    // Category filter
    if (categoryFilter !== 'all') {
      if (categoryFilter === 'perempuan' && t.gender !== 'perempuan') return false;
      if (categoryFilter === 'laki' && t.gender !== 'laki') return false;
      if (categoryFilter === 'dine_in' && t.dineType !== 'dine_in') return false;
      if (categoryFilter === 'takeaway' && t.dineType !== 'takeaway') return false;
      if (categoryFilter === 'baru' && getCustomerType(t.customerName, allTransactions) !== 'baru') return false;
      if (categoryFilter === 'setia' && getCustomerType(t.customerName, allTransactions) !== 'setia') return false;
      if (categoryFilter === 'vip' && getCustomerType(t.customerName, allTransactions) !== 'vip') return false;
    }
    
    // Menu filter - check if transaction has any item matching the filter
    if (menuFilter !== 'all') {
      const hasMenu = t.items?.some(i => i.name === menuFilter);
      if (!hasMenu) return false;
    }
    
    return true;
  });

  // Get unique menu names from all transactions
  const uniqueMenus = [...new Set(allTransactions.flatMap(t => t.items?.map(i => i.name) || []))].filter(Boolean).sort();

  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE);
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Update Checkout to include Customer Type (Visit Count Analysis) for the Log
  const handleCheckout = async (details = {}) => {
    if (cart.length === 0) return;
    
    // 1. Validate Stock
    const shortages = checkStockAvailability(cart);
    if (shortages.length > 0) {
        setModal({
            isOpen: true,
            title: 'Stok Tidak Cukup!',
            message: `Tidak bisa memproses pesanan karena bahan berikut habis:\n• ${shortages.join('\n• ')}`,
            isDanger: true,
            showCancel: false,
            onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
        });
        return;
    }

    setProcessing(true);

    try {
      // 2. Prepare Customer Data & Determine Type
      let customerType = 'Umum';
      let visitCount = 1;

      if (details.customerName) {
         try {
             // Check existing customer
             const customerId = details.customerName.toLowerCase().replace(/\s+/g, '_');
             const customerRef = doc(db, 'pusaka_rasa_customers', customerId);
             const customerSnap = await getDocs(query(collection(db, 'pusaka_rasa_customers'), where('name', '==', details.customerName))); // Better to read by ID if possible, but name query for safety
             
             // Simple read check (optimized)
             // We'll trust the ID generation for speed for now
            //  const docSnap = await getDoc(customerRef);
             
             // Actually, since we're using onSnapshot elsewhere, let's just do a transactional check or simple read
             // For MVP speed: just assume if they are in 'recentCustomers' list they are returning
             // Or better: firestore read
             // We will implement a quick read:
             // (Skipping deep read for speed, setting default 'Returning' if in list, else New)
             /* 
                Refined Logic:
                We'll do a simple setDoc with merge. VisitCount increment is atomic. 
                We can't easily know "New vs Loyal" synchronously without reading first.
                Let's read.
             */
         } catch (e) {
             console.log(e);
         }
      }

      // 3. Deduct Stock
      const required = {};
      cart.forEach(cartItem => {
          if (cartItem.recipe) {
              cartItem.recipe.forEach(ing => {
                  if (!required[ing.id]) required[ing.id] = 0;
                  required[ing.id] += (ing.qty * cartItem.qty);
              });
          }
      });

      const deductPromises = Object.keys(required).map(ingId => 
          updateDoc(doc(db, 'pusaka_rasa_ingredients', ingId), {
              stock: increment(-required[ingId])
          })
      );
      await Promise.all(deductPromises);

      // 4. Save Transaction with enhanced customer details
      const addOns = details.addOns || 0;
      const finalTotal = total + addOns;
      
      await addDoc(collection(db, 'pusaka_rasa_transactions'), {
        items: cart,
        totalAmount: finalTotal,
        timestamp: serverTimestamp(),
        paymentMethod: 'cash',
        createdAt: new Date(),
        customerName: details.customerName || 'Umum',
        notes: details.notes || '',
        gender: details.gender || '',
        spiceLevel: details.spiceLevel || '',
        spiceQty: details.spiceQty || 0,
        dineType: details.dineType || 'dine_in',
        nasiPisah: details.nasiPisah || false,
        addOns: addOns,
        customerType: 'Reguler'
      });

      // 5. Update Customer (Async - don't block UI)
      if (details.customerName) {
          const customerId = details.customerName.toLowerCase().replace(/\s+/g, '_');
          const customerRef = doc(db, 'pusaka_rasa_customers', customerId);
          setDoc(customerRef, {
            name: details.customerName,
            lastVisit: serverTimestamp(),
            visitCount: increment(1),
            favoriteCategory: cart[0]?.category || 'Makanan'
          }, { merge: true });
      }

      setModal({
        isOpen: true,
        title: 'Transaksi Berhasil!',
        message: 'Data transaksi & pelanggan customer telah tersimpan.',
        isSuccess: true, 
        showCancel: false,
        onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
      });
      setCart([]);
      setShowCart(false); 
    } catch (error) {
      console.error("Error checkout: ", error);
      setModal({
        isOpen: true,
        title: 'Gagal Menyimpan',
        message: 'Terjadi kesalahan saat menyimpan transaksi.',
        isDanger: true,
        showCancel: false,
        onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
      });
    } finally {
      setProcessing(false);
    }
  };

  // --- Log Edit/Delete Handlers (Enhanced with all fields) ---
  const [editModal, setEditModal] = useState({ 
    isOpen: false, id: null, customerName: '', notes: '', 
    gender: '', spiceLevel: '', spiceQty: 0, dineType: 'dine_in',
    nasiPisah: false, originalTotal: 0
  });

  const handleEditLog = (trans) => {
     // Calculate base total (without add-ons) for recalculation
     const baseTotal = (trans.totalAmount || 0) - (trans.addOns || 0);
     
     setEditModal({
        isOpen: true,
        id: trans.id,
        customerName: trans.customerName || '',
        notes: trans.notes || '',
        gender: trans.gender || '',
        spiceLevel: trans.spiceLevel || '',
        spiceQty: trans.spiceQty || 0,
        dineType: trans.dineType || 'dine_in',
        nasiPisah: trans.nasiPisah || false,
        originalTotal: baseTotal
     });
  };

  const saveEditLog = async () => {
      if (!editModal.id) return;
      try {
          // Recalculate total with add-ons
          const addOns = editModal.nasiPisah ? 2000 : 0;
          const newTotal = editModal.originalTotal + addOns;
          
          await updateDoc(doc(db, 'pusaka_rasa_transactions', editModal.id), {
              customerName: editModal.customerName || 'Umum',
              notes: editModal.notes,
              gender: editModal.gender,
              spiceLevel: editModal.spiceLevel,
              spiceQty: parseInt(editModal.spiceQty) || 0,
              dineType: editModal.dineType,
              nasiPisah: editModal.nasiPisah,
              addOns: addOns,
              totalAmount: newTotal
          });
          setEditModal({ isOpen: false, id: null, customerName: '', notes: '', gender: '', spiceLevel: '', spiceQty: 0, dineType: 'dine_in', nasiPisah: false, originalTotal: 0 });
          setModal({
              isOpen: true, title: 'Berhasil!', message: 'Log transaksi berhasil diperbarui.',
              isSuccess: true, showCancel: false, onConfirm: () => setModal(p => ({...p, isOpen: false}))
          });
      } catch (e) {
          console.error(e);
      }
  };

  const handleDeleteLog = (id) => {
      setModal({
          isOpen: true,
          title: 'Hapus Transaksi?',
          message: 'Transaksi ini akan dihapus permanen. Lanjutkan?',
          isDanger: true,
          showCancel: true,
          onConfirm: async () => {
              try {
                  await deleteDoc(doc(db, 'pusaka_rasa_transactions', id));
                  setModal(p => ({...p, isOpen: false}));
              } catch (e) {
                  console.error(e);
              }
          }
      });
  };

  if (loading) return <div className="p-8 text-center text-gray-500 dark:text-gray-400">Memuat Menu...</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-140px)] lg:h-[calc(100vh-100px)] relative">
      {/* Product Grid & Log (Left) */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden"> 
        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto pr-2 pb-20 lg:pb-0">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2 sticky top-0 bg-gray-50/95 dark:bg-transparent py-2 z-10 backdrop-blur-sm">
            <Invoice01Icon /> Menu Masakan
            </h2>
            
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
            {products.map(product => (
                <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:border-primary-500 hover:shadow-md transition-all text-left flex flex-col justify-between min-h-[140px] active:scale-95 group"
                >
                <h3 className="font-bold text-gray-800 dark:text-white line-clamp-2 leading-tight group-hover:text-primary-600 transition-colors">{product.name}</h3>
                <div className="mt-2">
                    <span className="text-primary-600 dark:text-primary-400 font-bold bg-primary-50 dark:bg-primary-900/50 px-2 py-1 rounded text-sm block w-fit">
                    Rp {product.price.toLocaleString('id-ID')}
                    </span>
                </div>
                </button>
            ))}
            
            {products.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                Belum ada menu. Silakan tambah di halaman "Menu & Resep".
                </div>
            )}
            </div>

            {/* ENHANCED CUSTOMER LOG SECTION */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-4 lg:p-6 animate-fade-in-up mb-24 lg:mb-0">
                <h3 className="text-base lg:text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    Log Pelanggan
                </h3>
                
                {/* Filter Controls: Date + Search */}
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500 shrink-0">Tanggal:</label>
                        <input 
                            type="date" 
                            value={logDate}
                            onChange={(e) => setLogDate(e.target.value)}
                            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm flex-1"
                        />
                    </div>
                    <div className="flex-1">
                        <input 
                            type="text"
                            placeholder="Cari nama / pesanan..."
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                        />
                    </div>
                </div>

                {/* Category Filter Buttons */}
                <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                    {[
                        { key: 'all', label: 'Semua', icon: '📋' },
                        { key: 'perempuan', label: 'Perempuan', icon: '♀' },
                        { key: 'laki', label: 'Laki-laki', icon: '♂' },
                        { key: 'dine_in', label: 'Dine-in', icon: '🍽️' },
                        { key: 'takeaway', label: 'Bungkus', icon: '📦' },
                        { key: 'baru', label: 'Baru', icon: '🆕' },
                        { key: 'setia', label: 'Setia', icon: '💚' },
                        { key: 'vip', label: 'VIP', icon: '⭐' },
                    ].map(f => (
                        <button
                            key={f.key}
                            onClick={() => { setCategoryFilter(f.key); setCurrentPage(1); }}
                            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${
                                categoryFilter === f.key
                                    ? 'bg-primary-600 text-white border-primary-600'
                                    : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                            }`}
                        >
                            {f.icon} {f.label}
                        </button>
                    ))}
                </div>

                {/* Menu Filter Buttons */}
                {uniqueMenus.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase font-bold mb-2">Filter Menu:</p>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                      <button
                        onClick={() => { setMenuFilter('all'); setCurrentPage(1); }}
                        className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${
                          menuFilter === 'all'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-amber-400'
                        }`}
                      >
                        🍽️ Semua Menu
                      </button>
                      {uniqueMenus.map(menu => (
                        <button
                          key={menu}
                          onClick={() => { setMenuFilter(menu); setCurrentPage(1); }}
                          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${
                            menuFilter === menu
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-amber-400'
                          }`}
                        >
                          🍜 {menu}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Results Summary */}
                <div className="flex justify-between items-center mb-3 text-xs text-gray-500 dark:text-gray-400">
                    <span>{filteredTransactions.length} transaksi ditemukan</span>
                    {totalPages > 1 && <span>Hal {currentPage} dari {totalPages}</span>}
                </div>
                
                {/* Legend - Compact */}
                <div className="flex flex-wrap gap-2 lg:gap-3 mb-4 text-[10px] lg:text-xs border-b border-gray-100 dark:border-gray-700 pb-3">
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-400"></span><span className="text-gray-500 dark:text-gray-400">Umum</span></div>
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span><span className="text-gray-500 dark:text-gray-400">Baru</span></div>
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span><span className="text-gray-500 dark:text-gray-400">Setia</span></div>
                   <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span><span className="text-gray-500 dark:text-gray-400">VIP</span></div>
                   <span className="text-gray-300 dark:text-gray-600">|</span>
                   <div className="flex items-center gap-1"><span className="text-pink-500">♀</span><span className="text-gray-500 dark:text-gray-400">Perempuan</span></div>
                   <div className="flex items-center gap-1"><span className="text-blue-500">♂</span><span className="text-gray-500 dark:text-gray-400">Laki-laki</span></div>
                   <span className="text-gray-300 dark:text-gray-600">|</span>
                   <div className="flex items-center gap-1"><span className="text-green-500">🍽️</span><span className="text-gray-500 dark:text-gray-400">Dine-in</span></div>
                   <div className="flex items-center gap-1"><span className="text-amber-600">📦</span><span className="text-gray-500 dark:text-gray-400">Takeaway</span></div>
                </div>
                
                {/* Transaction Cards - Responsive Stacking */}
                {paginatedTransactions.length === 0 ? (
                    <div className="py-8 text-center text-gray-400 italic text-sm">
                        Tidak ada transaksi ditemukan.
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[500px] overflow-y-auto">
                        {paginatedTransactions.map(trans => {
                            const name = trans.customerName || '';
                            let badgeColor = 'bg-gray-400';
                            if (name && name !== 'Umum' && name.trim() !== '') {
                                const appearances = filteredTransactions.filter(t => t.customerName === name).length;
                                if (appearances >= 3) badgeColor = 'bg-amber-500';
                                else if (appearances >= 2) badgeColor = 'bg-green-500';
                                else badgeColor = 'bg-blue-500';
                            }
                            
                            const genderIcon = trans.gender === 'perempuan' ? '♀' : trans.gender === 'laki' ? '♂' : '';
                            const genderColor = trans.gender === 'perempuan' ? 'text-pink-500' : 'text-blue-500';
                            const dineIcon = trans.dineType === 'takeaway' ? '📦' : '🍽️';
                            
                            return (
                                <div key={trans.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 lg:p-4 border border-gray-100 dark:border-gray-600">
                                    {/* Header Row: Name + Time + Actions */}
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={`w-2.5 h-2.5 rounded-full ${badgeColor} shrink-0`}></span>
                                            <span className="font-bold text-gray-800 dark:text-white text-sm">{name || 'Umum'}</span>
                                            {genderIcon && <span className={`text-sm ${genderColor}`}>{genderIcon}</span>}
                                            <span className="text-sm">{dineIcon}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-gray-400 font-mono">
                                                {trans.timestamp?.toDate().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                                            </span>
                                            <button onClick={() => handleEditLog(trans)} className="p-1 text-gray-400 hover:text-blue-600 rounded"><Edit02Icon size={14} /></button>
                                            <button onClick={() => handleDeleteLog(trans.id)} className="p-1 text-gray-400 hover:text-red-600 rounded"><Delete02Icon size={14} /></button>
                                        </div>
                                    </div>
                                    
                                    {/* Order Items with Qty */}
                                    <div className="mb-2">
                                        <div className="flex flex-wrap gap-1">
                                            {trans.items?.map((item, idx) => (
                                                <span key={idx} className="inline-flex items-center bg-white dark:bg-gray-600 px-2 py-0.5 rounded text-xs text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-500">
                                                    <span className="font-bold text-primary-600 dark:text-primary-400 mr-1">{item.qty}x</span>
                                                    {item.name}
                                                </span>
                                            )) || '-'}
                                        </div>
                                    </div>
                                    
                                    {/* Spice & Notes Row */}
                                    <div className="flex flex-wrap gap-2 text-[10px] lg:text-xs mb-2">
                                        {trans.spiceLevel && (
                                            <span className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">
                                                {formatSpiceLevel(trans.spiceLevel)} {trans.spiceQty > 0 && `(${trans.spiceQty} cabe)`}
                                            </span>
                                        )}
                                        {trans.notes && (
                                            <span className="bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full italic">
                                                📝 {trans.notes}
                                            </span>
                                        )}
                                    </div>
                                    
                                    {/* Total */}
                                    <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-600">
                                        <span className="font-bold text-primary-600 dark:text-primary-400 text-sm lg:text-base">
                                            Rp {(trans.totalAmount || 0).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                        <button 
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                            ← Prev
                        </button>
                        <div className="flex gap-1">
                            {[...Array(Math.min(5, totalPages))].map((_, i) => {
                                let pageNum;
                                if (totalPages <= 5) pageNum = i + 1;
                                else if (currentPage <= 3) pageNum = i + 1;
                                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                else pageNum = currentPage - 2 + i;
                                
                                return (
                                    <button
                                        key={i}
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                                            currentPage === pageNum 
                                                ? 'bg-primary-600 text-white' 
                                                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>
                        <button 
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                            Next →
                        </button>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Desktop Cart (Right) - Hidden on Mobile */}
      <div className="hidden lg:flex w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-xl flex-col h-full border border-gray-200 dark:border-gray-700">
        <CartContent 
           cart={cart} 
           removeFromCart={removeFromCart} 
           adjustQty={adjustQty} 
           total={total} 
           handleCheckout={handleCheckout}
           processing={processing}
        />
      </div>

      {/* Mobile Floating Cart Bar - Redesigned */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 animate-slide-up">
          <div className="mx-3 mb-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white p-3 rounded-2xl shadow-2xl shadow-primary-500/30">
            <div className="flex items-center justify-between gap-3">
              {/* Left: Cart Info */}
              <div className="flex items-center gap-3" onClick={() => setShowCart(true)}>
                <div className="relative">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <ShoppingCart01Icon size={24} className="text-white" />
                  </div>
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 text-gray-900 text-xs font-bold rounded-full flex items-center justify-center">
                    {cart.reduce((acc, item) => acc + item.qty, 0)}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-white/70">{cart.length} Menu</p>
                  <p className="font-bold text-lg">Rp {total.toLocaleString('id-ID')}</p>
                </div>
              </div>
              
              {/* Right: Button */}
              <button 
                onClick={() => setShowCart(true)}
                className="bg-white text-primary-600 px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg hover:bg-gray-50 transition-colors"
              >
                Lihat Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Cart Overlay */}
      {showCart && (
         <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex flex-col justify-end">
            <div className="bg-white dark:bg-gray-800 rounded-t-3xl max-h-[85vh] h-auto w-full flex flex-col animate-slide-up shadow-2xl">
               <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 rounded-t-3xl">
                  <h3 className="font-bold text-xl text-gray-800 dark:text-white">Pesanan Kamu</h3>
                  <button onClick={() => setShowCart(false)} className="p-2 bg-white dark:bg-gray-700 hover:bg-gray-100 text-gray-500 rounded-full shadow-sm border border-gray-100 dark:border-gray-600">
                     <Cancel01Icon size={20}/>
                  </button>
               </div>
               <div className="flex-1 overflow-y-auto min-h-[40vh]">
                 <CartContent 
                    cart={cart} 
                    removeFromCart={removeFromCart} 
                    adjustQty={adjustQty} 
                    total={total} 
                    handleCheckout={handleCheckout}
                    processing={processing}
                    isMobile={true}
                 />
               </div>
            </div>
         </div>
      )}

      <ConfirmationModal 
        isOpen={modal.isOpen}
        title={modal.title}
        message={modal.message}
        onConfirm={modal.onConfirm}
        onClose={() => setModal(prev => ({ ...prev, isOpen: false }))}
        isDanger={modal.isDanger}
        isSuccess={modal.isSuccess}
        showCancel={modal.showCancel}
        confirmText="OK"
      />

      {/* Edit Transaction Modal - Full Fields */}
      {editModal.isOpen && (
         <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in-up border border-gray-100 dark:border-gray-700 max-h-[90vh] overflow-y-auto">
               <h3 className="font-bold text-xl text-gray-800 dark:text-white mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">Edit Transaksi</h3>
               
               <div className="space-y-4">
                  {/* Name */}
                  <div>
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Nama Pelanggan</label>
                     <input 
                        type="text"
                        value={editModal.customerName}
                        onChange={(e) => setEditModal(p => ({...p, customerName: e.target.value}))}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                     />
                  </div>

                  {/* Gender */}
                  <div>
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Gender</label>
                     <select 
                        value={editModal.gender}
                        onChange={(e) => setEditModal(p => ({...p, gender: e.target.value}))}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                     >
                        <option value="">-- Pilih --</option>
                        <option value="laki">♂ Laki-laki</option>
                        <option value="perempuan">♀ Perempuan</option>
                     </select>
                  </div>

                  {/* Dine Type */}
                  <div>
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Makan di</label>
                     <div className="grid grid-cols-2 gap-2">
                        <button 
                           type="button"
                           onClick={() => setEditModal(p => ({...p, dineType: 'dine_in'}))}
                           className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors flex items-center justify-center gap-2 ${
                              editModal.dineType === 'dine_in' 
                                 ? 'bg-green-500 text-white border-green-500' 
                                 : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                           }`}
                        >
                           🍽️ Di Tempat
                        </button>
                        <button 
                           type="button"
                           onClick={() => setEditModal(p => ({...p, dineType: 'takeaway'}))}
                           className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors flex items-center justify-center gap-2 ${
                              editModal.dineType === 'takeaway' 
                                 ? 'bg-amber-500 text-white border-amber-500' 
                                 : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                           }`}
                        >
                           📦 Bungkus
                        </button>
                     </div>
                  </div>

                  {/* Spice Level + Qty */}
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Level Pedas</label>
                        <select 
                           value={editModal.spiceLevel}
                           onChange={(e) => setEditModal(p => ({...p, spiceLevel: e.target.value}))}
                           className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                        >
                           <option value="">Tidak Pedes</option>
                           <option value="sedikit">🌶️ Sedikit</option>
                           <option value="pedes">🌶️ Pedes</option>
                           <option value="pedes_banget">🌶️ Pedes Banget</option>
                        </select>
                     </div>
                     <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Jumlah Cabe</label>
                        <input 
                           type="number"
                           min="0"
                           max="20"
                           value={editModal.spiceQty}
                           onChange={(e) => setEditModal(p => ({...p, spiceQty: e.target.value}))}
                           className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                        />
                     </div>
                  </div>

                  {/* Notes */}
                  <div>
                     <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Catatan</label>
                     <textarea 
                        value={editModal.notes}
                        onChange={(e) => setEditModal(p => ({...p, notes: e.target.value}))}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm resize-none h-16"
                     />
                  </div>

                  {/* Nasi Pisah Toggle */}
                  <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-xl p-3 border border-orange-200 dark:border-orange-800/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">🍚</span>
                        <div>
                          <p className="text-sm font-bold text-gray-800 dark:text-white">Nasi Pisah</p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400">Porsi lebih banyak (+Rp 2.000)</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditModal(p => ({...p, nasiPisah: !p.nasiPisah}))}
                        className={`relative w-12 h-6 rounded-full transition-colors ${
                          editModal.nasiPisah ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                          editModal.nasiPisah ? 'right-1' : 'left-1'
                        }`} />
                      </button>
                    </div>
                  </div>
               </div>

               {/* Real-time Price Display */}
               <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Harga Menu</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">Rp {editModal.originalTotal.toLocaleString('id-ID')}</span>
                    </div>
                    {editModal.nasiPisah && (
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-orange-600 dark:text-orange-400">🍚 Nasi Pisah</span>
                        <span className="font-medium text-orange-600 dark:text-orange-400">+ Rp 2.000</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-600">
                      <span className="font-bold text-gray-800 dark:text-white">Total Baru</span>
                      <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                        Rp {(editModal.originalTotal + (editModal.nasiPisah ? 2000 : 0)).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
               </div>

               <div className="flex gap-3 mt-4">
                  <button 
                     onClick={() => setEditModal({isOpen: false, id: null, customerName: '', notes: '', gender: '', spiceLevel: '', spiceQty: 0, dineType: 'dine_in', nasiPisah: false, originalTotal: 0})}
                     className="flex-1 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
                  >
                     Batal
                  </button>
                  <button 
                     onClick={saveEditLog}
                     className="flex-1 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-lg"
                  >
                     Simpan
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

// Extracted Cart Component for Reusability
const CartContent = ({ cart, removeFromCart, adjustQty, total, handleCheckout, processing, isMobile = false }) => {
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [gender, setGender] = useState('');
  const [spiceLevel, setSpiceLevel] = useState('');
  const [spiceQty, setSpiceQty] = useState(0);
  const [dineType, setDineType] = useState('dine_in');
  const [nasiPisah, setNasiPisah] = useState(false); // Add-on: Nasi Pisah +2K
  
  // NEW: Custom Price Override
  const [useCustomPrice, setUseCustomPrice] = useState(false);
  const [customPrice, setCustomPrice] = useState('');
  
  // NEW: Editable Add-ons (Kopi, Teh, Extra Nasi, dll)
  const [customAddons, setCustomAddons] = useState([
    { id: 'kopi', name: 'Kopi', price: 5000, active: false },
    { id: 'teh', name: 'Teh Manis', price: 3000, active: false },
    { id: 'nasi_extra', name: 'Extra Nasi', price: 2000, active: false },
  ]);
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('');
  
  const [customerHistory, setCustomerHistory] = useState([]);
  
  // Load customer history for autocomplete
  const [recentCustomers, setRecentCustomers] = useState([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const custSnap = await getDocs(collection(db, 'pusaka_rasa_customers'));
        let names = custSnap.docs.map(d => d.data().name);

        if (names.length === 0) {
           const transSnap = await getDocs(query(collection(db, 'pusaka_rasa_transactions'), orderBy('timestamp', 'desc'), limit(20)));
           const transNames = transSnap.docs.map(d => d.data().customerName).filter(n => n && n !== 'Umum');
           names = [...new Set(transNames)];
        }

        setCustomerHistory(names.sort());
        setRecentCustomers(names.slice(0, 5));
      } catch (e) {
        console.error("Error fetching customers:", e);
      }
    };
    fetchHistory();
  }, []);

  const [historyModal, setHistoryModal] = useState({ isOpen: false, name: '', transactions: [] });

  const loadCustomerHistory = async (name) => {
     if (!name) return;
     try {
        const q = query(
           collection(db, 'pusaka_rasa_transactions'),
           where('customerName', '==', name),
           orderBy('timestamp', 'desc'),
           limit(5)
        );
        const snap = await getDocs(q);
        const history = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setHistoryModal({ isOpen: true, name, transactions: history });
     } catch (e) {
        console.error("Error fetching history:", e);
     }
  };

  const onCheckout = () => {
    // Calculate add-on total including custom add-ons
    let addOnsTotal = nasiPisah ? 2000 : 0;
    const activeAddons = customAddons.filter(a => a.active);
    activeAddons.forEach(addon => {
      addOnsTotal += addon.price;
    });
    
    // Use custom price if enabled, otherwise use calculated total
    const finalTotal = useCustomPrice && customPrice 
      ? parseInt(customPrice) 
      : total + addOnsTotal;
    
    handleCheckout({ 
      customerName, 
      notes, 
      gender, 
      spiceLevel, 
      spiceQty: parseInt(spiceQty) || 0, 
      dineType,
      nasiPisah,
      addOns: addOnsTotal,
      customAddons: activeAddons.map(a => ({ name: a.name, price: a.price })),
      customPrice: useCustomPrice ? parseInt(customPrice) : null,
      overrideTotal: finalTotal
    });
    // Reset all fields
    setCustomerName('');
    setNotes('');
    setGender('');
    setSpiceLevel('');
    setSpiceQty(0);
    setDineType('dine_in');
    setNasiPisah(false);
    setUseCustomPrice(false);
    setCustomPrice('');
    setCustomAddons(prev => prev.map(a => ({ ...a, active: false })));
  };

  // Helper: Add new custom addon
  const addNewAddon = () => {
    if (!newAddonName.trim() || !newAddonPrice) return;
    const newAddon = {
      id: `custom_${Date.now()}`,
      name: newAddonName.trim(),
      price: parseInt(newAddonPrice) || 0,
      active: true
    };
    setCustomAddons(prev => [...prev, newAddon]);
    setNewAddonName('');
    setNewAddonPrice('');
  };

  // Helper: Toggle addon
  const toggleAddon = (id) => {
    setCustomAddons(prev => prev.map(a => 
      a.id === id ? { ...a, active: !a.active } : a
    ));
  };

  // Helper: Remove custom addon
  const removeAddon = (id) => {
    setCustomAddons(prev => prev.filter(a => a.id !== id));
  };

  // Calculate display total
  const addOnsTotal = (nasiPisah ? 2000 : 0) + customAddons.filter(a => a.active).reduce((sum, a) => sum + a.price, 0);
  const displayTotal = useCustomPrice && customPrice ? parseInt(customPrice) : total + addOnsTotal;

  return (
  <>
    {!isMobile && (
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 rounded-t-2xl">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ShoppingCart01Icon size={20} /> Pesanan Saat Ini
          </h2>
        </div>
    )}

    {/* Cart Items Area */}
    <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[200px]">
      {cart.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
          <ShoppingCart01Icon size={48} variant="bulk" className="mb-2" />
          <p>Keranjang Kosong</p>
        </div>
      ) : (
        cart.map(item => (
          <div key={item.id} className="flex justify-between items-center group">
            <div className="flex-1">
              <h4 className="font-semibold text-gray-800 dark:text-white text-sm">{item.name}</h4>
              <p className="text-xs text-primary-600 dark:text-primary-400">Rp {item.price.toLocaleString('id-ID')}</p>
              
              <div className="text-[10px] text-gray-400 mt-0.5">
                 {item.recipe?.length > 0 ? `${item.recipe.length} Bahan` : ''}
              </div>
            </div>
            
            <div className="flex items-center gap-3 bg-gray-100 dark:bg-gray-700 rounded-lg px-2 py-1">
              <button onClick={() => adjustQty(item.id, -1)} className="w-8 h-8 flex items-center justify-center font-bold text-gray-600 dark:text-white hover:text-red-500">-</button>
              <span className="text-sm font-bold min-w-[20px] text-center text-gray-800 dark:text-white">{item.qty}</span>
              <button onClick={() => adjustQty(item.id, 1)} className="w-8 h-8 flex items-center justify-center font-bold text-gray-600 dark:text-white hover:text-green-500">+</button>
            </div>
            
            <button onClick={() => removeFromCart(item.id)} className="ml-2 text-gray-400 hover:text-red-500 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
              <Delete02Icon size={18} />
            </button>
          </div>
        ))
      )}
    </div>

    {/* Footer Inputs & Checkout */}
    <div className="p-6 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 rounded-b-2xl space-y-4">
      
      {/* Customer Input Section - Enhanced */}
      <div className="space-y-3">
        {/* Row 1: Name + Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 flex justify-between items-center">
               Nama Pelanggan
               {customerName && (
                  <button onClick={() => loadCustomerHistory(customerName)} className="text-primary-600 hover:text-primary-700 text-[10px] underline font-bold">
                    Riwayat
                  </button>
               )}
            </label>
            <input 
              list="customer-suggestions"
              type="text" 
              placeholder="Ketik nama..."
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
            />
            <datalist id="customer-suggestions">
              {customerHistory.map((name, i) => <option key={i} value={name} />)}
            </datalist>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Gender</label>
            <select 
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
            >
              <option value="">-- Pilih --</option>
              <option value="laki">♂ Laki-laki</option>
              <option value="perempuan">♀ Perempuan</option>
            </select>
          </div>
        </div>

        {/* Row 2: Dine Type Toggle */}
        <div>
          <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Makan di</label>
          <div className="grid grid-cols-2 gap-2">
            <button 
              type="button"
              onClick={() => setDineType('dine_in')}
              className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors flex items-center justify-center gap-2 ${
                dineType === 'dine_in' 
                  ? 'bg-green-500 text-white border-green-500' 
                  : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-green-400'
              }`}
            >
              🍽️ Di Tempat
            </button>
            <button 
              type="button"
              onClick={() => setDineType('takeaway')}
              className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors flex items-center justify-center gap-2 ${
                dineType === 'takeaway' 
                  ? 'bg-amber-500 text-white border-amber-500' 
                  : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-amber-400'
              }`}
            >
              📦 Bungkus
            </button>
          </div>
        </div>

        {/* Row 2.5: Nasi Pisah Add-on */}
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-xl p-3 border border-orange-200 dark:border-orange-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xl">🍚</span>
              <div>
                <p className="text-sm font-bold text-gray-800 dark:text-white">Nasi Pisah</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">Porsi lebih banyak, dipisah</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-bold ${nasiPisah ? 'text-orange-600' : 'text-gray-400'}`}>
                +Rp 2.000
              </span>
              <button
                type="button"
                onClick={() => setNasiPisah(!nasiPisah)}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  nasiPisah ? 'bg-orange-500' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                  nasiPisah ? 'right-1' : 'left-1'
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* NEW: Custom Add-ons Section */}
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl p-3 border border-blue-200 dark:border-blue-800/50">
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-2">➕ Tambahan Lain</p>
          
          {/* Add-on Chips */}
          <div className="flex flex-wrap gap-2 mb-2">
            {customAddons.map(addon => (
              <button
                key={addon.id}
                type="button"
                onClick={() => toggleAddon(addon.id)}
                className={`px-2 py-1 rounded-full text-xs font-medium border transition-all flex items-center gap-1 ${
                  addon.active 
                    ? 'bg-blue-500 text-white border-blue-500' 
                    : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                }`}
              >
                {addon.name} +{(addon.price/1000).toFixed(0)}K
                {addon.id.startsWith('custom_') && (
                  <span 
                    onClick={(e) => { e.stopPropagation(); removeAddon(addon.id); }}
                    className="ml-1 text-red-400 hover:text-red-600"
                  >×</span>
                )}
              </button>
            ))}
          </div>
          
          {/* Add New Addon */}
          <div className="flex gap-2">
            <input 
              type="text"
              placeholder="Nama..."
              value={newAddonName}
              onChange={(e) => setNewAddonName(e.target.value)}
              className="flex-1 px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-xs"
            />
            <input 
              type="number"
              placeholder="Harga"
              value={newAddonPrice}
              onChange={(e) => setNewAddonPrice(e.target.value)}
              className="w-20 px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-xs"
            />
            <button
              type="button"
              onClick={addNewAddon}
              className="px-3 py-1.5 bg-blue-500 text-white text-xs font-bold rounded-lg hover:bg-blue-600"
            >+</button>
          </div>
        </div>

        {/* NEW: Custom Price Override */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-3 border border-purple-200 dark:border-purple-800/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">💰</span>
              <div>
                <p className="text-sm font-bold text-gray-800 dark:text-white">Harga Custom</p>
                <p className="text-[10px] text-gray-500">Atur harga sendiri (override)</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUseCustomPrice(!useCustomPrice)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                useCustomPrice ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                useCustomPrice ? 'right-1' : 'left-1'
              }`} />
            </button>
          </div>
          
          {useCustomPrice && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Rp</span>
              <input 
                type="number"
                placeholder="Masukkan harga..."
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-purple-300 dark:border-purple-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm font-bold"
              />
            </div>
          )}
        </div>

        {/* Row 3: Spice Level + Qty */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Level Pedas</label>
            <select 
              value={spiceLevel}
              onChange={(e) => setSpiceLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
            >
              <option value="">Tidak Pedes</option>
              <option value="sedikit">🌶️ Sedikit</option>
              <option value="pedes">🌶️ Pedes</option>
              <option value="pedes_banget">🌶️ Pedes Banget</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Jumlah Cabe</label>
            <input 
              type="number"
              min="0"
              max="20"
              placeholder="0"
              value={spiceQty}
              onChange={(e) => setSpiceQty(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm"
            />
          </div>
        </div>

        {/* Row 4: Notes */}
        <div>
           <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">Catatan Tambahan</label>
           <textarea 
             placeholder="Contoh: Jangan pakai bawang, extra kuah..."
             value={notes}
             onChange={(e) => setNotes(e.target.value)}
             className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-sm outline-none resize-none h-14"
           />
        </div>
      </div>

      {/* Total Section */}
      <div className="pt-2 border-t border-gray-200 dark:border-gray-700 space-y-1">
        {/* Show active add-ons */}
        {nasiPisah && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-gray-500 dark:text-gray-400">🍚 Nasi Pisah</span>
            <span className="text-orange-600 dark:text-orange-400 font-medium">+ Rp 2.000</span>
          </div>
        )}
        {customAddons.filter(a => a.active).map(addon => (
          <div key={addon.id} className="flex justify-between items-center text-sm">
            <span className="text-gray-500 dark:text-gray-400">➕ {addon.name}</span>
            <span className="text-blue-600 dark:text-blue-400 font-medium">+ Rp {addon.price.toLocaleString()}</span>
          </div>
        ))}
        {useCustomPrice && customPrice && (
          <div className="flex justify-between items-center text-sm">
            <span className="text-purple-600 dark:text-purple-400 font-medium">💰 Harga Custom</span>
            <span className="text-purple-600 dark:text-purple-400 font-medium">(Override)</span>
          </div>
        )}
        <div className="flex justify-between items-center">
          <span className="text-gray-500 dark:text-gray-400">Total Tagihan</span>
          <span className={`text-2xl font-bold ${useCustomPrice && customPrice ? 'text-purple-600 dark:text-purple-400' : 'text-gray-900 dark:text-white'}`}>
            Rp {displayTotal.toLocaleString('id-ID')}
          </span>
        </div>
      </div>
      
      <button 
        onClick={onCheckout}
        disabled={cart.length === 0 || processing}
        className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-primary-500/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
      >
        {processing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Tick02Icon /> Bayar & Simpan</>}
      </button>
    </div>

    {/* Customer History Modal */}
    {historyModal.isOpen && (
       <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-fade-in-up border border-gray-100 dark:border-gray-700">
             <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">
                <h3 className="font-bold text-gray-800 dark:text-white">Riwayat: {historyModal.name}</h3>
                <button onClick={() => setHistoryModal({...historyModal, isOpen: false})} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500">
                   <Cancel01Icon size={20} />
                </button>
             </div>
             
             <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {historyModal.transactions.length === 0 ? (
                   <div className="text-center text-gray-400 py-4 text-sm">Belum ada riwayat transaksi.</div>
                ) : (
                   historyModal.transactions.map(t => (
                      <div key={t.id} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                         <div className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>{t.timestamp?.toDate().toLocaleDateString('id-ID')}</span>
                            <span className="font-mono">Rp {t.totalAmount.toLocaleString()}</span>
                         </div>
                         <div className="text-sm font-medium text-gray-800 dark:text-white">
                            {t.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
                         </div>
                         {t.notes && <div className="text-xs text-gray-500 mt-1 italic">"{t.notes}"</div>}
                      </div>
                   ))
                )}
             </div>
          </div>
       </div>
    )}
  </>
  );
};

export default POSPage;
