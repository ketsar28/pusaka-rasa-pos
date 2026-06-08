import { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Cell, ReferenceLine 
} from 'recharts';
import { ShoppingBasket01Icon, AlertCircleIcon } from 'hugeicons-react';

/**
 * 🛒 IngredientCostChart
 * Bar chart untuk analisis bahan baku paling mahal
 * FIXED: Proper capitalization for ingredient names
 */

// Helper: Capitalize nama bahan baku
const capitalizeWords = (str) => {
  if (!str || typeof str !== 'string') return 'Bahan';
  return str.trim()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

const IngredientCostChart = ({ expenses = [], limit = 10 }) => {
  const chartData = useMemo(() => {
    // Filter only bahan_baku category
    const ingredientExpenses = expenses.filter(e => e.category === 'bahan_baku');
    
    const byItem = {};
    
    ingredientExpenses.forEach(e => {
      // Normalize ke lowercase untuk grouping
      const nameKey = e.name?.toLowerCase().trim() || 'unknown';
      // Capitalize untuk display
      const displayName = capitalizeWords(e.name);
      
      if (!byItem[nameKey]) {
        byItem[nameKey] = { 
          name: displayName, 
          total: 0, 
          count: 0,
          avgPrice: 0
        };
      }
      byItem[nameKey].total += e.amount || 0;
      byItem[nameKey].count += 1;
    });
    
    // Calculate average per purchase
    Object.values(byItem).forEach(item => {
      item.avgPrice = item.count > 0 ? Math.round(item.total / item.count) : 0;
    });
    
    const totalExpense = Object.values(byItem).reduce((s, i) => s + i.total, 0);
    
    return Object.values(byItem)
      .map(item => ({
        ...item,
        percentage: totalExpense > 0 ? ((item.total / totalExpense) * 100) : 0,
        isHigh: item.count >= 3 && ((item.total / totalExpense) * 100) > 15
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  }, [expenses, limit]);

  const totalBahanBaku = chartData.reduce((s, d) => s + d.total, 0);
  const avgPerItem = chartData.length > 0 ? totalBahanBaku / chartData.length : 0;

  // Find items that are frequently bought (potential savings)
  const frequentItems = chartData.filter(item => item.count >= 3);
  const highCostItems = chartData.filter(item => item.isHigh);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 max-w-[280px]">
          <p className="font-bold text-gray-800 dark:text-white mb-2">{data.name}</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Belanja:</span>
              <span className="font-bold text-red-600">Rp {data.total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Frekuensi:</span>
              <span className="font-bold text-gray-800 dark:text-white">{data.count}x beli</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Rata-rata/beli:</span>
              <span className="font-medium text-gray-700 dark:text-gray-300">Rp {data.avgPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
              <span className="text-gray-500">Kontribusi:</span>
              <span className="font-bold text-blue-600">{data.percentage.toFixed(1)}%</span>
            </div>
          </div>
          
          {data.isHigh && (
            <div className="mt-3 p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
              <p className="text-xs text-orange-700 dark:text-orange-300">
                ⚠️ Bahan ini sering dibeli dan mahal. Pertimbangkan beli grosir atau kurangi takaran.
              </p>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 flex items-center justify-center h-[350px]">
        <div className="text-center">
          <ShoppingBasket01Icon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-400 dark:text-gray-500">
            Belum ada data belanja bahan baku
          </p>
          <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
            Catat pengeluaran bahan baku di halaman Belanja
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            🛒 Analisis Bahan Baku
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total: Rp {totalBahanBaku.toLocaleString()} dari {chartData.length} item
          </p>
        </div>
        
        {highCostItems.length > 0 && (
          <span className="px-3 py-1.5 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-xs font-bold animate-pulse">
            ⚠️ {highCostItems.length} item perlu review
          </span>
        )}
      </div>
      
      {/* Chart Explanation - Dynamic, Elderly Friendly */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600">
        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          {chartData.length > 0 ? (
            <>
              <strong className="text-gray-900 dark:text-white">📊 Penjelasan:</strong>{' '}
              Ini daftar bahan baku yang paling banyak menghabiskan uang.
              {chartData[0] && (
                <> <span className="font-semibold text-blue-600 dark:text-blue-400">"{chartData[0].name}"</span> paling boros ({chartData[0].percentage.toFixed(0)}% dari total belanja bahan).</>
              )}
              {highCostItems.length > 0 && (
                <> Yang <span className="text-orange-500 font-semibold">warna orange</span> perlu dicek lagi - mungkin takarannya per porsi terlalu banyak.</>
              )}
            </>
          ) : (
            <>Belum ada data belanja bahan baku.</>
          )}
        </p>
      </div>

      {/* Chart */}
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={chartData} 
            layout="vertical"
            margin={{ top: 5, right: 30, left: 5, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" className="dark:opacity-20" />
            <XAxis 
              type="number" 
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
              axisLine={false}
            />
            <YAxis 
              type="category" 
              dataKey="name" 
              width={100}
              tick={{ fontSize: 11, fill: '#6b7280' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <ReferenceLine 
              x={avgPerItem} 
              stroke="#9ca3af" 
              strokeDasharray="5 5" 
              label={{ value: 'Rata-rata', position: 'top', fill: '#9ca3af', fontSize: 10 }}
            />
            <Bar 
              dataKey="total" 
              radius={[0, 6, 6, 0]}
              maxBarSize={25}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.isHigh ? '#f97316' : '#3b82f6'} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Insights Section - More Detailed */}
      <div className="mt-6 space-y-3">
        {/* High cost items warning */}
        {highCostItems.length > 0 && (
          <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-xl border border-orange-100 dark:border-orange-800">
            <h4 className="font-bold text-orange-800 dark:text-orange-300 mb-3 flex items-center gap-2">
              <AlertCircleIcon size={16} /> Bahan Baku yang Perlu Dioptimasi
            </h4>
            <ul className="space-y-3">
              {highCostItems.slice(0, 3).map((item, idx) => (
                <li key={idx} className="text-sm text-orange-700 dark:text-orange-400">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-orange-800 dark:text-orange-300">{item.name}</span>
                    <span className="text-xs bg-orange-200 dark:bg-orange-800 px-2 py-0.5 rounded">
                      {item.count}x beli • {item.percentage.toFixed(0)}% total
                    </span>
                  </div>
                  <p className="text-xs text-orange-600 dark:text-orange-500 mt-1">
                    Total: Rp {item.total.toLocaleString()} (rata-rata Rp {item.avgPrice.toLocaleString()}/beli)
                  </p>
                  <p className="text-xs text-orange-700 dark:text-orange-400 mt-1 bg-orange-100 dark:bg-orange-900/40 p-2 rounded">
                    💡 <strong>Saran:</strong> {item.count >= 5 
                      ? `Beli dalam jumlah besar sekaligus (grosir/kiloan) untuk dapat harga lebih murah. Dengan ${item.count}x pembelian, Anda bisa hemat ongkos dan waktu.`
                      : `Evaluasi takaran penggunaan "${item.name}" per porsi. Mungkin bisa dikurangi sedikit tanpa mengurangi kualitas rasa.`
                    }
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Frequent items tip */}
        {frequentItems.length > 0 && highCostItems.length === 0 && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              💡 <span className="font-bold">{frequentItems.length} bahan</span> sering dibeli (≥3x). 
              Pertimbangkan stok lebih besar untuk mengurangi frekuensi belanja dan ongkos transportasi.
            </p>
          </div>
        )}

        {/* Summary tip if no warnings */}
        {highCostItems.length === 0 && frequentItems.length === 0 && chartData.length > 0 && (
          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-800">
            <p className="text-sm text-green-700 dark:text-green-300">
              ✅ Distribusi belanja bahan baku terlihat seimbang. Tidak ada item yang terlalu dominan.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default IngredientCostChart;
