import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { 
  Coins01Icon, 
  ArrowUpRight01Icon, 
  ArrowDownLeft01Icon, 
  UserMultiple02Icon,
  Calendar01Icon,
  CreditCardValidationIcon,
  ChartHistogramIcon,
  SparklesIcon
} from 'hugeicons-react';

// Analytics Components
import {
  CashflowTrendChart,
  ExpenseBreakdownChart,
  SalesPerformanceChart,
  IngredientCostChart,
  KasbonAnalysisChart,
  CashflowHealthMeter,
  SmartInsightsPanel,
  CustomerLoyaltyChart
} from './analytics';

const FinancialReport = () => {
  // Data States
  const [transactions, setTransactions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [kasbonList, setKasbonList] = useState([]); // NEW: Full kasbon list for analytics
  const [allData, setAllData] = useState({ transactions: [], expenses: [], kasbon: [] });
  const [loading, setLoading] = useState(true);
  const [totalPiutang, setTotalPiutang] = useState(0);

  // Filter States
  const [filterType, setFilterType] = useState('month'); // Default to month for better analytics
  const [customRange, setCustomRange] = useState({
    start: new Date().toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  
  // View Toggle
  const [activeTab, setActiveTab] = useState('analytics'); // analytics, details
  
  // Search States
  const [transactionSearch, setTransactionSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('all');

  // Fetch Initial Data
  useEffect(() => {
    setLoading(true);
    
    // 1. Transactions Listener
    const unsubscribeTrans = onSnapshot(
      query(collection(db, 'pusaka_rasa_transactions'), orderBy('timestamp', 'desc')),
      (snapshot) => {
        const transData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllData(prev => ({ ...prev, transactions: transData }));
      }
    );

    // 2. Expenses Listener
    const unsubscribeExp = onSnapshot(
      query(collection(db, 'pusaka_rasa_expenses'), orderBy('timestamp', 'desc')),
      (snapshot) => {
        const expData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllData(prev => ({ ...prev, expenses: expData }));
      }
    );

    // 3. Kasbon Listener - Get ALL kasbon for analytics (not just unpaid)
    const unsubscribeKasbon = onSnapshot(
      query(collection(db, 'pusaka_rasa_kasbon'), orderBy('timestamp', 'desc')),
      (snapshot) => {
        const kasbonData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAllData(prev => ({ ...prev, kasbon: kasbonData }));
        
        // Calculate unpaid total
        const unpaidTotal = kasbonData
          .filter(k => k.status === 'unpaid')
          .reduce((acc, k) => acc + (k.amount || 0), 0);
        setTotalPiutang(unpaidTotal);
        setKasbonList(kasbonData);
      }
    );

    setLoading(false);

    return () => {
      unsubscribeTrans();
      unsubscribeExp();
      unsubscribeKasbon();
    };
  }, []);

  // Filter Logic Implementation
  useEffect(() => {
    if (!allData.transactions.length && !allData.expenses.length && !loading) {
      setTransactions([]);
      setExpenses([]);
      return;
    }
    if (loading) return;

    const filterData = () => {
      const now = new Date();
      let start = new Date();
      let end = new Date();

      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);

      switch (filterType) {
        case 'today':
          break;
        case 'yesterday':
          start.setDate(now.getDate() - 1);
          end.setDate(now.getDate() - 1);
          break;
        case 'week':
          const day = now.getDay() || 7;
          start.setDate(now.getDate() - (day - 1));
          break;
        case 'month':
          start.setDate(1);
          break;
        case 'year':
          start.setMonth(0, 1);
          break;
        case 'custom':
          start = new Date(customRange.start);
          start.setHours(0, 0, 0, 0);
          end = new Date(customRange.end);
          end.setHours(23, 59, 59, 999);
          break;
        default:
          break;
      }

      const isInRange = (timestamp) => {
        if (!timestamp) return false;
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date >= start && date <= end;
      };

      setTransactions(allData.transactions.filter(t => isInRange(t.timestamp)));
      setExpenses(allData.expenses.filter(e => isInRange(e.timestamp)));
    };

    filterData();
  }, [allData, filterType, customRange, loading]);

  // Calculated values
  const omset = transactions.reduce((acc, t) => acc + (t.totalAmount || 0), 0);
  const totalExpense = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const profit = omset - totalExpense;
  const customerCount = transactions.length;

  // Search Filtered Data
  const searchedTransactions = transactions.filter(t => {
    if (!transactionSearch) return true;
    const searchLower = transactionSearch.toLowerCase();
    const itemNames = t.items?.map(i => i.name?.toLowerCase()).join(' ') || '';
    const customerName = t.customerName?.toLowerCase() || '';
    return itemNames.includes(searchLower) || customerName.includes(searchLower);
  });

  const searchedExpenses = expenses.filter(e => {
    if (expenseCategory !== 'all' && e.category !== expenseCategory) return false;
    if (!expenseSearch) return true;
    return e.name?.toLowerCase().includes(expenseSearch.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header with Filter */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ChartHistogramIcon size={28} /> Laporan & Analisis
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Dashboard Keuangan & Rekomendasi Bisnis</p>
        </div>
        
        {/* Filter Controls */}
        <div className="bg-white dark:bg-gray-800 p-2 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-2 shadow-sm">
           <div className="flex items-center gap-2 px-3 border-r border-gray-200 dark:border-gray-700">
              <Calendar01Icon size={20} className="text-gray-500" />
              <span className="text-sm font-bold text-gray-700 dark:text-gray-200 hidden sm:block">Periode:</span>
           </div>
           
           <select 
             value={filterType}
             onChange={(e) => setFilterType(e.target.value)}
             className="bg-transparent text-sm font-bold text-gray-800 dark:text-white outline-none cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 p-2 rounded-lg transition-colors"
           >
             <option value="today" className="dark:bg-gray-800">📅 Hari Ini</option>
             <option value="yesterday" className="dark:bg-gray-800">⏮️ Kemarin</option>
             <option value="week" className="dark:bg-gray-800">🗓️ Minggu Ini</option>
             <option value="month" className="dark:bg-gray-800">📊 Bulan Ini</option>
             <option value="year" className="dark:bg-gray-800">📈 Tahun Ini</option>
             <option value="custom" className="dark:bg-gray-800">✏️ Custom</option>
           </select>

           {filterType === 'custom' && (
        <div className="flex items-center gap-2 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm animate-fade-in mx-2">
          <input 
            type="date" 
            value={customRange.start} 
            onChange={(e) => setCustomRange(prev => ({ ...prev, start: e.target.value }))}
            className="px-2 py-1 text-xs rounded border-0 bg-transparent text-gray-800 dark:text-white focus:ring-0 cursor-pointer"
          />
          <span className="text-gray-400 text-xs">s/d</span>
          <input 
            type="date" 
            value={customRange.end} 
            onChange={(e) => setCustomRange(prev => ({ ...prev, end: e.target.value }))}
            className="px-2 py-1 text-xs rounded border-0 bg-transparent text-gray-800 dark:text-white focus:ring-0 cursor-pointer"
          />
        </div>
      )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 pb-2">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === 'analytics'
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          <SparklesIcon size={16} /> Analisis & Rekomendasi
        </button>
        <button
          onClick={() => setActiveTab('details')}
          className={`px-4 py-2 rounded-t-lg font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === 'details'
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          }`}
        >
          <Coins01Icon size={16} /> Rincian Transaksi
        </button>
      </div>

      {/* Summary Cards - Always visible */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Omset */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2">
               <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400">
                 <ArrowUpRight01Icon size={18} />
               </div>
               <span className="text-xs font-bold text-gray-400 uppercase">Pemasukan</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Rp {omset.toLocaleString()}</h3>
        </div>

        {/* Expenses */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2">
               <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg text-red-600 dark:text-red-400">
                 <ArrowDownLeft01Icon size={18} />
               </div>
               <span className="text-xs font-bold text-gray-400 uppercase">Pengeluaran</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Rp {totalExpense.toLocaleString()}</h3>
        </div>

        {/* Profit */}
        <div className={`p-4 rounded-2xl shadow-sm border ${
           profit >= 0 
           ? 'bg-green-600 text-white border-green-500' 
           : 'bg-red-600 text-white border-red-500'
        }`}>
            <div className="flex items-center gap-2 mb-2">
               <div className="p-2 bg-white/20 rounded-lg">
                 <Coins01Icon size={18} />
               </div>
               <span className="text-xs font-bold text-white/80 uppercase">Profit</span>
            </div>
            <h3 className="text-xl font-bold">{profit >= 0 ? '+' : ''} Rp {profit.toLocaleString()}</h3>
        </div>

        {/* Customers */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2">
               <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-purple-600 dark:text-purple-400">
                 <UserMultiple02Icon size={18} />
               </div>
               <span className="text-xs font-bold text-gray-400 uppercase">Transaksi</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{customerCount}</h3>
        </div>
        
        {/* Kasbon */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2">
               <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg text-orange-600 dark:text-orange-400">
                 <CreditCardValidationIcon size={18} />
               </div>
               <span className="text-xs font-bold text-gray-400 uppercase">Kasbon</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Rp {totalPiutang.toLocaleString()}</h3>
        </div>
      </div>

      {/* Analytics Tab Content */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 animate-fade-in">
          {/* Row 1: Health Meter + Smart Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <CashflowHealthMeter transactions={transactions} expenses={expenses} />
            </div>
            <div className="lg:col-span-2">
              <SmartInsightsPanel 
                transactions={transactions} 
                expenses={expenses} 
                kasbon={kasbonList.filter(k => k.status === 'unpaid')} 
              />
            </div>
          </div>

          {/* Row 2: Cashflow Trend Chart */}
          <CashflowTrendChart transactions={transactions} expenses={expenses} />

          {/* Row 3: Expense Breakdown + Sales Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ExpenseBreakdownChart expenses={expenses} />
            <SalesPerformanceChart transactions={transactions} />
          </div>

          {/* Row 4: Ingredient Cost + Kasbon Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <IngredientCostChart expenses={expenses} />
            <KasbonAnalysisChart kasbon={kasbonList} />
          </div>

          {/* Row 5: Customer Loyalty */}
          <CustomerLoyaltyChart transactions={transactions} />
        </div>
      )}

      {/* Details Tab Content */}
      {activeTab === 'details' && (
        <div className="space-y-6 animate-fade-in">
          {/* Sales Breakdown Table */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
             <h3 className="font-bold text-gray-800 dark:text-white mb-4">Rincian Penjualan per Menu</h3>
             <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                   <thead className="text-xs text-gray-400 uppercase bg-gray-50 dark:bg-gray-700/50">
                      <tr>
                         <th className="px-4 py-3 rounded-l-lg">Menu</th>
                         <th className="px-4 py-3 text-center">Terjual</th>
                         <th className="px-4 py-3 text-right">Total Omset</th>
                         <th className="px-4 py-3 text-right rounded-r-lg">Kontribusi</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                      {Object.values(transactions.reduce((acc, t) => {
                         t.items?.forEach(item => {
                            if (!acc[item.id]) acc[item.id] = { name: item.name, qty: 0, total: 0 };
                            acc[item.id].qty += item.qty;
                            acc[item.id].total += item.price * item.qty;
                         });
                         return acc;
                      }, {})).sort((a, b) => b.total - a.total).map((item, idx) => (
                         <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{item.name}</td>
                            <td className="px-4 py-3 text-center text-gray-600 dark:text-gray-300">{item.qty} Porsi</td>
                            <td className="px-4 py-3 text-right text-gray-800 dark:text-white font-bold">Rp {item.total.toLocaleString()}</td>
                            <td className="px-4 py-3 text-right text-primary-600 font-bold">
                               {omset > 0 ? ((item.total / omset) * 100).toFixed(1) : 0}%
                            </td>
                         </tr>
                      ))}
                      {transactions.length === 0 && (
                         <tr>
                            <td colSpan="4" className="text-center py-4 text-gray-400">Belum ada data penjualan pada periode ini.</td>
                         </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </div>

          {/* Transaction & Expense History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
             {/* Transactions */}
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                   <div className="flex items-center justify-between gap-3 mb-3">
                     <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                       <ArrowUpRight01Icon size={18} className="text-green-500" /> Riwayat Transaksi
                     </h3>
                     <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded-full font-bold">
                       {searchedTransactions.length} transaksi
                     </span>
                   </div>
                   <input 
                     type="text"
                     placeholder="🔍 Cari menu atau pelanggan..."
                     value={transactionSearch}
                     onChange={(e) => setTransactionSearch(e.target.value)}
                     className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:ring-2 focus:ring-green-500/30 focus:border-green-500"
                   />
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 max-h-[350px]">
                  {searchedTransactions.map(t => (
                    <div key={t.id} className="flex justify-between items-center p-3 hover:bg-green-50 dark:hover:bg-green-900/10 rounded-lg border border-gray-100 dark:border-gray-700">
                       <div className="flex-1 min-w-0">
                         <div className="text-xs text-gray-400">
                           {t.timestamp?.toDate().toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})} • {t.timestamp?.toDate().toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'})}
                           {t.customerName && <span className="ml-2 text-primary-500">• {t.customerName}</span>}
                         </div>
                         <div className="font-medium text-gray-800 dark:text-white text-sm truncate">
                           {t.items?.map(i => `${i.qty}x ${i.name}`).join(', ')}
                         </div>
                       </div>
                       <div className="font-bold text-green-600 whitespace-nowrap ml-2">+ Rp {(t.totalAmount || 0).toLocaleString()}</div>
                    </div>
                  ))}
                  {searchedTransactions.length === 0 && <p className="text-center text-gray-400 text-sm py-8">Tidak ada transaksi ditemukan.</p>}
                </div>
             </div>

             {/* Expenses */}
             <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                   <div className="flex items-center justify-between gap-3 mb-3">
                     <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                       <ArrowDownLeft01Icon size={18} className="text-red-500" /> Riwayat Pengeluaran
                     </h3>
                     <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-1 rounded-full font-bold">
                       {searchedExpenses.length} item
                     </span>
                   </div>
                   <div className="flex flex-col sm:flex-row gap-2">
                     <input 
                       type="text"
                       placeholder="🔍 Cari pengeluaran..."
                       value={expenseSearch}
                       onChange={(e) => setExpenseSearch(e.target.value)}
                       className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                     />
                     <div className="flex gap-1">
                       {[
                         { key: 'all', label: 'Semua' },
                         { key: 'bahan_baku', label: 'Rutin' },
                         { key: 'belanja_dadakan', label: 'Dadakan' },
                       ].map(f => (
                         <button
                           key={f.key}
                           onClick={() => setExpenseCategory(f.key)}
                           className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all whitespace-nowrap ${
                             expenseCategory === f.key
                               ? 'bg-red-500 text-white border-red-500'
                               : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                           }`}
                         >
                           {f.label}
                         </button>
                       ))}
                     </div>
                   </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 max-h-[350px]">
                  {searchedExpenses.map(e => (
                    <div key={e.id} className="flex justify-between items-center p-3 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg border border-gray-100 dark:border-gray-700">
                       <div className="flex-1 min-w-0">
                         <div className="flex items-center gap-2 text-xs text-gray-400">
                           {e.timestamp?.toDate().toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})}
                           <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${e.category === 'bahan_baku' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                             {e.category === 'bahan_baku' ? 'Rutin' : 'Dadakan'}
                           </span>
                         </div>
                         <div className="font-medium text-gray-800 dark:text-white text-sm truncate">{e.name}</div>
                       </div>
                       <div className="font-bold text-red-600 whitespace-nowrap ml-2">- Rp {(e.amount || 0).toLocaleString()}</div>
                    </div>
                  ))}
                   {searchedExpenses.length === 0 && <p className="text-center text-gray-400 text-sm py-8">Tidak ada pengeluaran ditemukan.</p>}
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialReport;
