import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { 
  Add01Icon, 
  Delete02Icon, 
  Edit02Icon, 
  RiceBowl01Icon, 
  OrganicFoodIcon,
} from 'hugeicons-react';
import NumberInput from './NumberInput';
import ConfirmationModal from './ConfirmationModal';

const ProductManager = () => {
  const [activeTab, setActiveTab] = useState('menu'); // 'menu' or 'ingredients'
  const [products, setProducts] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  
  // Search & Filter States
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategory, setMenuCategory] = useState('all'); // all, makanan, minuman
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all, low, safe
  
  // Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  const [newItem, setNewItem] = useState({ name: '', price: 0, category: 'makanan' }); // For Menu
  const [newIngredient, setNewIngredient] = useState({ name: '', unit: '', estimatedPrice: 0, stock: 0, minStock: 0 }); // For Ingredients
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = useState(false);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    isDanger: false,
    isSuccess: false
  });

  // Recipe Modal State
  const [recipeState, setRecipeState] = useState({
    isOpen: false,
    product: null,
    items: [] // Array of { id, name, costPerUnit, qty, unit }
  });

  const PRODUCTS_COLLECTION = 'pusaka_rasa_products';
  const INGREDIENTS_COLLECTION = 'pusaka_rasa_ingredients';

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    // Always fetch ingredients for the recipe selector
    const loadIngredients = async () => {
       const querySnapshot = await getDocs(collection(db, INGREDIENTS_COLLECTION));
       setIngredients(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    loadIngredients();
  }, []);

  const fetchData = async () => {
    if (activeTab === 'menu') {
      const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
      setProducts(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } else {
      const querySnapshot = await getDocs(collection(db, INGREDIENTS_COLLECTION));
      setIngredients(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }
  };

  const openAddModal = () => {
    setIsEditMode(false);
    setEditId(null);
    setNewItem({ name: '', price: 0, category: 'makanan' });
    setNewIngredient({ name: '', unit: '', estimatedPrice: 0, stock: 0, minStock: 0 });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setIsEditMode(true);
    setEditId(item.id);
    if (activeTab === 'menu') {
      setNewItem({ 
        name: item.name, 
        price: item.price, 
        category: item.category || 'makanan' 
      });
    } else {
      setNewIngredient({ 
        name: item.name, 
        unit: item.unit || '', 
        estimatedPrice: item.estimatedPrice || 0,
        stock: item.stock ?? 0,
        minStock: item.minStock ?? 0  // Use ?? to preserve 0
      });
    }
    setIsModalOpen(true);
  };

  const openRecipeModal = (product) => {
    setRecipeState({
      isOpen: true,
      product: product,
      items: product.recipe || [] 
    });
  };

  const handleAddIngredientToRecipe = (ingredient) => {
    // Check if exists
    if (recipeState.items.find(i => i.id === ingredient.id)) {
        alert('Bahan sudah ada di resep!');
        return;
    }
    setRecipeState(prev => ({
        ...prev,
        items: [...prev.items, {
            id: ingredient.id,
            name: ingredient.name,
            unit: ingredient.unit,
            pricePerUnit: ingredient.estimatedPrice, // Store current price snapshot
            qty: 1
        }]
    }));
  };

  const updateRecipeItemQty = (id, newQty) => {
     setRecipeState(prev => ({
         ...prev,
         items: prev.items.map(item => item.id === id ? { ...item, qty: parseFloat(newQty) || 0 } : item)
     }));
  };

  const removeRecipeItem = (id) => {
     setRecipeState(prev => ({
         ...prev,
         items: prev.items.filter(item => item.id !== id)
     }));
  };

  const handleSaveRecipe = async () => {
     try {
         const hpp = recipeState.items.reduce((total, item) => total + (item.pricePerUnit * item.qty), 0);
         const updatedProduct = {
             ...recipeState.product,
             recipe: recipeState.items,
             hpp: hpp
         };

         await updateDoc(doc(db, PRODUCTS_COLLECTION, recipeState.product.id), {
             recipe: recipeState.items,
             hpp: hpp
         });
         
         setRecipeState({ isOpen: false, product: null, items: [] });
         fetchData();
         
         // Success Feedback
         setConfirmModal({
            isOpen: true,
            title: 'Berhasil',
            message: 'Resep & HPP berhasil disimpan! 🍽️',
            isSuccess: true,
            onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false })),
            confirmText: 'Oke, Siip!'
         });

     } catch (error) {
         console.error("Error saving recipe:", error);
     }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    try {
      if (activeTab === 'menu') {
        const itemData = {
          name: newItem.name,
          price: parseInt(newItem.price),
          category: newItem.category,
          recipe: [] 
        };

        if (isEditMode) {
          await updateDoc(doc(db, PRODUCTS_COLLECTION, editId), itemData);
        } else {
          await addDoc(collection(db, PRODUCTS_COLLECTION), itemData);
        }

      } else {
        const ingData = {
          name: newIngredient.name,
          unit: newIngredient.unit,
          estimatedPrice: parseInt(newIngredient.estimatedPrice) || 0,
          stock: parseFloat(newIngredient.stock) || 0,
          minStock: newIngredient.minStock === '' || newIngredient.minStock === undefined ? 0 : Math.max(0, parseFloat(newIngredient.minStock))
        };

        if (isEditMode) {
           await updateDoc(doc(db, INGREDIENTS_COLLECTION, editId), ingData);
        } else {
           await addDoc(collection(db, INGREDIENTS_COLLECTION), ingData);
        }
      }
      setIsModalOpen(false);
      fetchData(); 
    } catch (error) {
      console.error("Error saving document: ", error);
    }
  };

  const confirmDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: activeTab === 'menu' ? 'Hapus Menu' : 'Hapus Bahan',
      message: `Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.`,
      isDanger: true,
      onConfirm: () => handleDelete(id)
    });
  };

  const handleDelete = async (id) => {
    try {
      const collectionName = activeTab === 'menu' ? PRODUCTS_COLLECTION : INGREDIENTS_COLLECTION;
      await deleteDoc(doc(db, collectionName, id));
      fetchData();
      setConfirmModal({ ...confirmModal, isOpen: false });
    } catch (error) {
      console.error("Error deleting document: ", error);
    }
  };

  // --- Filtered Data Computation ---
  const filteredProducts = products.filter(p => {
    if (menuSearch && !p.name?.toLowerCase().includes(menuSearch.toLowerCase())) return false;
    if (menuCategory !== 'all' && p.category !== menuCategory) return false;
    return true;
  });

  const filteredIngredients = ingredients.filter(ing => {
    if (ingredientSearch && !ing.name?.toLowerCase().includes(ingredientSearch.toLowerCase())) return false;
    const isLowStock = (ing.stock || 0) <= (ing.minStock || 5);
    if (stockFilter === 'low' && !isLowStock) return false;
    if (stockFilter === 'safe' && isLowStock) return false;
    return true;
  });

  // Stats
  const menuMakanan = products.filter(p => p.category === 'makanan').length;
  const menuMinuman = products.filter(p => p.category === 'minuman').length;
  const lowStockCount = ingredients.filter(i => (i.stock || 0) <= (i.minStock || 5)).length;
  const safeStockCount = ingredients.length - lowStockCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 lg:p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Manajemen Database</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Atur Menu Jualan & Bahan Baku Belanja</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {/* Stats Card */}
            <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-900/50 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700">
              {activeTab === 'menu' ? (
                <>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{menuMakanan}</span>
                    <span className="text-xs text-gray-500">Makanan</span>
                  </div>
                  <div className="w-px h-6 bg-gray-300 dark:bg-gray-600"></div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{menuMinuman}</span>
                    <span className="text-xs text-gray-500">Minuman</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                    <span className="text-sm font-bold text-red-600 dark:text-red-400">{lowStockCount}</span>
                    <span className="text-xs text-gray-500">Menipis</span>
                  </div>
                  <div className="w-px h-6 bg-gray-300 dark:bg-gray-600"></div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-sm font-bold text-green-600 dark:text-green-400">{safeStockCount}</span>
                    <span className="text-xs text-gray-500">Aman</span>
                  </div>
                </>
              )}
            </div>
            
            {/* Add Button */}
            <button 
              onClick={openAddModal}
              className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 font-medium shadow-lg shadow-primary-500/20 hover:shadow-primary-500/30 transition-all whitespace-nowrap"
            >
              <Add01Icon size={20} /> Tambah {activeTab === 'menu' ? 'Menu' : 'Bahan'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('menu')}
          className={`px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'menu' 
              ? 'border-primary-500 text-primary-600 dark:text-primary-400' 
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <RiceBowl01Icon size={16} className="sm:w-[18px] sm:h-[18px]" /> Menu Masakan ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('ingredients')}
          className={`px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'ingredients' 
              ? 'border-primary-500 text-primary-600 dark:text-primary-400' 
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          <OrganicFoodIcon size={16} className="sm:w-[18px] sm:h-[18px]" /> Bahan Baku ({ingredients.length})
        </button>
      </div>

      {/* Search & Filter Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm">
        {activeTab === 'menu' ? (
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="flex-1">
              <input 
                type="text"
                placeholder="🔍 Cari menu..."
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
              />
            </div>
            {/* Category Filter */}
            <div className="flex gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
              {[
                { key: 'all', label: 'Semua', icon: '📋' },
                { key: 'makanan', label: 'Makanan', icon: '🍛' },
                { key: 'minuman', label: 'Minuman', icon: '🥤' },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setMenuCategory(f.key)}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    menuCategory === f.key
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                  }`}
                >
                  {f.icon} {f.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="flex-1">
              <input 
                type="text"
                placeholder="🔍 Cari bahan..."
                value={ingredientSearch}
                onChange={(e) => setIngredientSearch(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
              />
            </div>
            {/* Stock Filter */}
            <div className="flex gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
              {[
                { key: 'all', label: 'Semua', icon: '📋' },
                { key: 'low', label: 'Stok Menipis', icon: '⚠️' },
                { key: 'safe', label: 'Stok Aman', icon: '✅' },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setStockFilter(f.key)}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    stockFilter === f.key
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                  }`}
                >
                  {f.icon} {f.label}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Results Count */}
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500">
          Menampilkan {activeTab === 'menu' ? filteredProducts.length : filteredIngredients.length} dari {activeTab === 'menu' ? products.length : ingredients.length} item
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {activeTab === 'menu' ? (
          filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              <RiceBowl01Icon size={48} className="mx-auto mb-3 opacity-50" />
              <p>Tidak ada menu ditemukan.</p>
              <p className="text-xs">Coba ubah filter atau kata kunci.</p>
            </div>
          ) : (
          filteredProducts.map(product => (
            <div key={product.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col justify-between group hover:shadow-md transition-all">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center text-primary-600 dark:text-primary-400">
                    <RiceBowl01Icon size={24} variant="bulk" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEditModal(product)} className="text-gray-400 hover:text-primary-600 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <Edit02Icon size={18} />
                    </button>
                    <button onClick={() => confirmDelete(product.id)} className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <Delete02Icon size={18} />
                    </button>
                  </div>
                </div>
                <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-1">{product.name}</h3>
                <p className="text-primary-600 dark:text-primary-400 font-bold">
                  Rp {product.price.toLocaleString('id-ID')}
                </p>
                <div className="mt-4 border-t border-gray-100 dark:border-gray-700 pt-3">
                  <div className="flex justify-between items-end mb-3">
                     <div>
                        <p className="text-xs text-gray-400">Modal (HPP)</p>
                        <p className="font-bold text-gray-600 dark:text-gray-300">Rp {(product.hpp || 0).toLocaleString()}</p>
                     </div>
                     <div className="text-right">
                        <p className="text-xs text-gray-400">Profit/Porsi</p>
                        <p className={`font-bold ${product.price - (product.hpp || 0) > 0 ? 'text-green-600' : 'text-red-500'}`}>
                           Rp {(product.price - (product.hpp || 0)).toLocaleString()}
                        </p>
                     </div>
                  </div>
                  <button 
                    onClick={() => openRecipeModal(product)}
                    className="text-xs font-bold text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-900/20 rounded-lg px-3 py-2 w-full hover:bg-primary-100 dark:hover:bg-primary-900/40 transition-colors flex justify-center items-center gap-2"
                  >
                    <OrganicFoodIcon size={14} /> Atur Resep & Bahan
                  </button>
                </div>
              </div>
            </div>
          ))
        )) : (
          filteredIngredients.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              <OrganicFoodIcon size={48} className="mx-auto mb-3 opacity-50" />
              <p>Tidak ada bahan ditemukan.</p>
              <p className="text-xs">Coba ubah filter atau kata kunci.</p>
            </div>
          ) : (
          filteredIngredients.map(ing => {
            const isLowStock = (ing.stock || 0) <= (ing.minStock ?? 5);
            return (
            <div key={ing.id} className={`bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border flex flex-col sm:flex-row sm:items-center justify-between group hover:shadow-md transition-all gap-3 ${isLowStock ? 'border-red-300 dark:border-red-800/50 ring-1 ring-red-100 dark:ring-red-900/20' : 'border-gray-100 dark:border-gray-700'}`}>
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isLowStock ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'}`}>
                  <OrganicFoodIcon size={20} variant="bulk" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 flex-wrap">
                     {ing.name}
                     {isLowStock && <span className="text-[10px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200 uppercase tracking-wide">Stok Tipis!</span>}
                  </h3>
                  <p className="text-xs text-gray-500">Est. Rp {(ing.estimatedPrice || 0).toLocaleString('id-ID')} / {ing.unit}</p>
                  
                  {/* Stock Level Display */}
                  <div className="flex items-center gap-3 mt-1 text-xs">
                     <span className={`font-mono font-bold ${isLowStock ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        Stok: {ing.stock || 0}
                     </span>
                     <span className="text-gray-400">|</span>
                     <span className="text-gray-400">
                        Min: {ing.minStock ?? 5}
                     </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                 <button onClick={() => openEditModal(ing)} className="text-gray-400 hover:text-primary-600 p-2 rounded-lg transition-colors">
                    <Edit02Icon size={18} />
                 </button>
                 <button onClick={() => confirmDelete(ing.id)} className="text-gray-400 hover:text-red-500 p-2 rounded-lg transition-colors">
                    <Delete02Icon size={18} />
                 </button>
              </div>
            </div>
          )})
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[50] flex items-center justify-center p-4">
           <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in-up border border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">
                {isEditMode ? 'Edit' : 'Tambah'} {activeTab === 'menu' ? 'Menu' : 'Bahan Baku'}
              </h3>
              
              <form onSubmit={handleSaveItem} className="space-y-4">
                {activeTab === 'menu' ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Menu</label>
                      <input 
                        type="text" 
                        required
                        className="w-full px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                        placeholder="Contoh: Ketoprak Telur"
                        value={newItem.name}
                        onChange={e => setNewItem({...newItem, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Harga Jual (Rp)</label>
                      <NumberInput 
                        value={newItem.price} 
                        onChange={(val) => setNewItem({...newItem, price: val})}
                        required
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Bahan</label>
                      <input 
                        type="text" 
                        required
                        className="w-full px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                        placeholder="Contoh: Tahu Putih"
                        value={newIngredient.name}
                        onChange={e => setNewIngredient({...newIngredient, name: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Satuan</label>
                        {/* Check if current value is custom (not in predefined list) */}
                        {/* Check if current value is custom (not in predefined list) */}
                        {['Kg', 'Gram', 'Liter', 'Ml', 'Pcs', 'Bks', 'Pack', 'Bungkus', 'Butir', 'Ikat', 'Sachet', 'Botol', 'Kaleng', 'Dus', 'Ons', 'Lembar', 'Potong', 'Porsi'].includes(newIngredient.unit) || !newIngredient.unit ? (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setIsUnitDropdownOpen(!isUnitDropdownOpen)}
                              className="w-full px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white text-left flex justify-between items-center focus:ring-primary-500 bg-white"
                            >
                              <span className={newIngredient.unit ? '' : 'text-gray-400'}>
                                {newIngredient.unit ? (
                                  // Find label if possible, else show unit
                                  newIngredient.unit
                                ) : (
                                  '-- Pilih Satuan --'
                                )}
                              </span>
                              <svg className={`w-4 h-4 fill-current transition-transform ${isUnitDropdownOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" fillRule="evenodd"></path></svg>
                            </button>
                            
                            {isUnitDropdownOpen && (
                              <>
                                <div className="fixed inset-0 z-10" onClick={() => setIsUnitDropdownOpen(false)}></div>
                                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-20 max-h-60 overflow-y-auto">
                                  {[
                                    { label: 'Berat', options: [{v:'Kg', l:'Kg (Kilogram)'}, {v:'Gram', l:'Gram'}, {v:'Ons', l:'Ons'}] },
                                    { label: 'Volume', options: [{v:'Liter', l:'Liter'}, {v:'Ml', l:'Ml (Mililiter)'}] },
                                    { label: 'Jumlah', options: [{v:'Pcs', l:'Pcs (Pieces)'}, {v:'Butir', l:'Butir'}, {v:'Lembar', l:'Lembar'}, {v:'Potong', l:'Potong'}, {v:'Porsi', l:'Porsi'}, {v:'Ikat', l:'Ikat'}] },
                                    { label: 'Kemasan', options: [{v:'Bks', l:'Bks (Bungkus Kecil)'}, {v:'Bungkus', l:'Bungkus'}, {v:'Pack', l:'Pack'}, {v:'Sachet', l:'Sachet'}, {v:'Botol', l:'Botol'}, {v:'Kaleng', l:'Kaleng'}, {v:'Dus', l:'Dus'}] }
                                  ].map((group, idx) => (
                                    <div key={idx} className="border-b border-gray-100 dark:border-gray-700 last:border-0">
                                      <div className="px-3 py-1.5 text-xs font-bold text-gray-400 uppercase bg-gray-50 dark:bg-gray-700/50 sticky top-0">
                                        {group.label}
                                      </div>
                                      {group.options.map(opt => (
                                        <button
                                          key={opt.v}
                                          type="button"
                                          onClick={() => {
                                            setNewIngredient({...newIngredient, unit: opt.v});
                                            setIsUnitDropdownOpen(false);
                                          }}
                                          className={`w-full text-left px-3 py-2 text-sm hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-600 dark:hover:text-primary-400 transition-colors ${newIngredient.unit === opt.v ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 font-medium' : 'text-gray-700 dark:text-gray-300'}`}
                                        >
                                          {opt.l}
                                        </button>
                                      ))}
                                    </div>
                                  ))}
                                  <div className="p-2 sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setNewIngredient({...newIngredient, unit: ''}); // Empty unit triggers custom input mode
                                        setIsUnitDropdownOpen(false);
                                      }}
                                      className="w-full text-left px-3 py-2 text-sm text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-md transition-colors flex items-center gap-2"
                                    >
                                      <span>✏️</span> Ketik Sendiri...
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              required
                              className="flex-1 px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                              placeholder="Ketik satuan..."
                              value={newIngredient.unit}
                              onChange={e => setNewIngredient({...newIngredient, unit: e.target.value})}
                            />
                            <button
                              type="button"
                              onClick={() => setNewIngredient({...newIngredient, unit: ''})}
                              className="px-3 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg text-sm hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                              title="Kembali ke pilihan"
                            >
                              ↩️
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Est. Harga</label>
                         <NumberInput 
                            value={newIngredient.estimatedPrice} 
                            onChange={(val) => setNewIngredient({...newIngredient, estimatedPrice: val})}
                            required
                        />
                      </div>
                    </div>
                    
                    {/* Stock Management Inputs */}
                    <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-200 dark:border-gray-600">
                       <p className="text-xs font-bold text-gray-500 uppercase mb-2">Manajemen Stok</p>
                       <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stok Saat Ini</label>
                             <input 
                                type="number" 
                                className="w-full px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                                placeholder="0"
                                value={newIngredient.stock}
                                onChange={e => setNewIngredient({...newIngredient, stock: e.target.value})}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Min. Stok (Alert)</label>
                             <input 
                                type="number" 
                                className="w-full px-4 py-2 rounded-lg border dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-primary-500"
                                placeholder="5"
                                value={newIngredient.minStock}
                                onChange={e => setNewIngredient({...newIngredient, minStock: e.target.value})}
                            />
                          </div>
                       </div>
                    </div>
                  </>
                )}

                <div className="flex gap-3 mt-6">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-lg shadow-primary-500/10"
                  >
                    Simpan
                  </button>
                </div>
              </form>
           </div>
        </div>
      )}

      {/* Recipe (HPP) Modal */}
      {recipeState.isOpen && (
         <div className="fixed inset-0 bg-black/60 z-[60] flex items-end sm:items-center justify-center sm:p-4">
            <div className="bg-white dark:bg-gray-800 w-full max-w-2xl h-[90vh] sm:h-auto sm:max-h-[85vh] rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col border border-gray-100 dark:border-gray-700 animate-slide-up sm:animate-scaleUp">
               
               {/* Modal Header */}
               <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center shrink-0">
                  <div>
                     <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Racikan Resep</p>
                     <h3 className="text-2xl font-bold text-gray-800 dark:text-white">{recipeState.product?.name}</h3>
                  </div>
                  <button onClick={() => setRecipeState({...recipeState, isOpen: false})} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-500">
                     <Add01Icon className="rotate-45" size={24} />
                  </button>
               </div>

               {/* Modal Body */}
               <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Left: Ingredient Selector */}
                  <div>
                     <h4 className="font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                        <Add01Icon size={18} className="text-primary-600"/> Tambah Bahan
                     </h4>
                     <div className="bg-gray-50 dark:bg-gray-900 rounded-xl max-h-[300px] overflow-y-auto border border-gray-200 dark:border-gray-700">
                        {ingredients.map(ing => (
                           <button 
                              key={ing.id}
                              onClick={() => handleAddIngredientToRecipe(ing)}
                              className="w-full text-left p-3 border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-white dark:hover:bg-gray-800 flex justify-between items-center transition-colors group"
                            >
                              <span className="font-medium text-gray-700 dark:text-gray-200 group-hover:text-primary-600">{ing.name}</span>
                              <span className="text-xs text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
                                 {ing.estimatedPrice.toLocaleString()}/{ing.unit}
                              </span>
                           </button>
                        ))}
                     </div>
                  </div>

                  {/* Right: Current Recipe List */}
                  <div>
                     <h4 className="font-bold text-gray-700 dark:text-gray-300 mb-3">Komposisi Saat Ini</h4>
                     {recipeState.items.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                           <p className="text-gray-400 text-sm">Belum ada bahan.</p>
                        </div>
                     ) : (
                        <div className="space-y-3">
                           {recipeState.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-white dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-600">
                                 <div className="flex-1">
                                    <p className="font-bold text-sm text-gray-800 dark:text-white">{item.name}</p>
                                    <p className="text-xs text-gray-400">
                                       Rp {(item.pricePerUnit * item.qty).toLocaleString()}
                                    </p>
                                 </div>
                                 <div className="flex items-center gap-2">
                                    <input 
                                       type="number"
                                       className="w-16 px-2 py-1 text-sm border rounded hover:border-primary-500 focus:ring-primary-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                       value={item.qty}
                                       min="0.1"
                                       step="0.1"
                                       onChange={(e) => updateRecipeItemQty(item.id, e.target.value)}
                                    />
                                    <span className="text-xs text-gray-500">{item.unit}</span>
                                    <button onClick={() => removeRecipeItem(item.id)} className="text-red-400 hover:text-red-500">
                                       <Delete02Icon size={18} />
                                    </button>
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                     
                     {/* Calculation Summary */}
                     <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                        {/* Real-time Formula Breakdown */}
                        <div className="mb-4 bg-orange-50 dark:bg-orange-900/20 p-3 rounded-xl text-xs text-gray-600 dark:text-gray-300 font-mono">
                           <p className="font-bold text-orange-600 dark:text-orange-400 mb-1">Detail Rumus HPP Real-time:</p>
                           {recipeState.items.length > 0 ? (
                              <div className="space-y-1">
                                 {recipeState.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between border-b border-orange-100 dark:border-orange-800/30 pb-1 last:border-0 last:pb-0">
                                       <span>({item.pricePerUnit.toLocaleString()} × {item.qty})</span>
                                       <span>= { (item.pricePerUnit * item.qty).toLocaleString() }</span>
                                    </div>
                                 ))}
                                 <div className="flex justify-between pt-1 font-bold border-t border-orange-200 dark:border-orange-700">
                                    <span>TOTAL HPP</span>
                                    <span>= Rp {recipeState.items.reduce((total, item) => total + (item.pricePerUnit * item.qty), 0).toLocaleString()}</span>
                                 </div>
                              </div>
                           ) : (
                              <p className="italic text-gray-400">Belum ada bahan untuk dihitung.</p>
                           )}
                        </div>

                        <div className="flex justify-between items-center mb-2">
                           <span className="text-gray-500 dark:text-gray-400 text-sm">Total Modal (HPP)</span>
                           <span className="font-bold text-lg text-gray-800 dark:text-white">
                              Rp {recipeState.items.reduce((total, item) => total + (item.pricePerUnit * item.qty), 0).toLocaleString()}
                           </span>
                        </div>
                        <div className="flex justify-between items-center mb-4">
                           <span className="text-gray-500 dark:text-gray-400 text-sm">Estimasi Profit</span>
                           <span className={`font-bold text-lg ${(recipeState.product?.price - recipeState.items.reduce((total, item) => total + (item.pricePerUnit * item.qty), 0)) > 0 ? 'text-green-600' : 'text-red-500'}`}>
                              Rp {(recipeState.product?.price - recipeState.items.reduce((total, item) => total + (item.pricePerUnit * item.qty), 0)).toLocaleString()}
                           </span>
                        </div>
                        <button 
                           onClick={handleSaveRecipe}
                           className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-primary-500/10 transition-all active:scale-95"
                        >
                           Simpan Resep & Update HPP
                        </button>
                     </div>
                  </div>

               </div>
            </div>
         </div>
      )}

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

export default ProductManager;
