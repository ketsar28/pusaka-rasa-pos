import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { UserMultiple02Icon } from 'hugeicons-react';

/**
 * 👥 CustomerLoyaltyChart v2
 * Better tooltip, truncated names, mobile responsive
 */

const capitalizeWords = (str) => {
  if (!str || typeof str !== 'string') return 'Pelanggan';
  return str.trim()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

// Truncate long names for chart display
const truncateName = (name, maxLength = 12) => {
  if (!name) return 'Pelanggan';
  if (name.length <= maxLength) return name;
  return name.slice(0, maxLength) + '...';
};

const CustomerLoyaltyChart = ({ transactions = [], limit = 8 }) => {
  const chartData = useMemo(() => {
    if (!transactions || !Array.isArray(transactions)) return [];
    
    const byCustomer = {};
    
    transactions.forEach(trans => {
      const rawName = trans.customerName || trans.name || '';
      const nameKey = (rawName || '').toLowerCase().trim();
      
      if (!nameKey || nameKey === '' || nameKey === 'tidak diketahui' || nameKey === 'guest') {
        return;
      }
      
      const displayName = capitalizeWords(rawName);
      
      if (!byCustomer[nameKey]) {
        byCustomer[nameKey] = {
          name: displayName,
          shortName: truncateName(displayName),
          visitCount: 0,
          totalSpent: 0,
          favoriteMenu: {},
          lastVisit: null,
          gender: trans.gender || null
        };
      }
      
      byCustomer[nameKey].visitCount += 1;
      byCustomer[nameKey].totalSpent += trans.totalAmount || 0;
      
      if (trans.items && Array.isArray(trans.items)) {
        trans.items.forEach(item => {
          const menuName = item.name || 'Unknown';
          if (!byCustomer[nameKey].favoriteMenu[menuName]) {
            byCustomer[nameKey].favoriteMenu[menuName] = 0;
          }
          byCustomer[nameKey].favoriteMenu[menuName] += item.qty || 1;
        });
      }
      
      if (trans.timestamp) {
        try {
          const date = trans.timestamp.toDate ? trans.timestamp.toDate() : new Date(trans.timestamp);
          if (!byCustomer[nameKey].lastVisit || date > byCustomer[nameKey].lastVisit) {
            byCustomer[nameKey].lastVisit = date;
          }
        } catch (e) {
          // Skip invalid timestamp
        }
      }
    });
    
    return Object.values(byCustomer)
      .map(customer => {
        let favoriteMenuName = '-';
        let favoriteMenuCount = 0;
        Object.entries(customer.favoriteMenu).forEach(([menu, count]) => {
          if (count > favoriteMenuCount) {
            favoriteMenuName = menu;
            favoriteMenuCount = count;
          }
        });
        
        let daysSinceVisit = null;
        if (customer.lastVisit) {
          daysSinceVisit = Math.floor((new Date() - customer.lastVisit) / (1000 * 60 * 60 * 24));
        }
        
        return {
          ...customer,
          favoriteMenuName,
          favoriteMenuCount,
          daysSinceVisit,
          avgSpent: customer.visitCount > 0 ? Math.round(customer.totalSpent / customer.visitCount) : 0,
          loyaltyLevel: customer.visitCount >= 10 ? 'vip' : 
                       customer.visitCount >= 5 ? 'loyal' : 
                       customer.visitCount >= 2 ? 'regular' : 'new'
        };
      })
      .filter(c => c.visitCount >= 2)
      .sort((a, b) => b.visitCount - a.visitCount)
      .slice(0, limit);
  }, [transactions, limit]);

  const getLoyaltyColor = (level) => {
    switch (level) {
      case 'vip': return '#f59e0b';
      case 'loyal': return '#10b981';
      case 'regular': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const getLoyaltyLabel = (level) => {
    switch (level) {
      case 'vip': return '👑 VIP';
      case 'loyal': return '⭐ Setia';
      case 'regular': return '😊 Reguler';
      default: return '🆕 Baru';
    }
  };

  // Improved Tooltip - badge below name, cleaner layout
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 min-w-[200px] max-w-[260px]">
          {/* Name + Badge (stacked, not side by side) */}
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{data.gender === 'female' ? '👩' : '👨'}</span>
              <p className="font-bold text-gray-800 dark:text-white text-sm">{data.name}</p>
            </div>
            <span 
              className="inline-block text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ 
                backgroundColor: `${getLoyaltyColor(data.loyaltyLevel)}20`,
                color: getLoyaltyColor(data.loyaltyLevel)
              }}
            >
              {getLoyaltyLabel(data.loyaltyLevel)}
            </span>
          </div>
          
          {/* Stats - compact grid */}
          <div className="grid grid-cols-2 gap-2 text-xs mb-2">
            <div>
              <p className="text-gray-400">Kunjungan</p>
              <p className="font-bold text-gray-800 dark:text-white">{data.visitCount}x</p>
            </div>
            <div>
              <p className="text-gray-400">Total Belanja</p>
              <p className="font-bold text-green-600">Rp {(data.totalSpent / 1000).toFixed(0)}K</p>
            </div>
          </div>
          
          {/* Favorite Menu */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-gray-400">Menu Favorit:</p>
            <p className="font-bold text-blue-600 dark:text-blue-400 text-sm">
              🍜 {data.favoriteMenuName} ({data.favoriteMenuCount}x)
            </p>
          </div>
          
          {data.daysSinceVisit !== null && (
            <p className="text-[10px] text-gray-400 mt-2">
              Terakhir: {data.daysSinceVisit === 0 ? 'Hari ini' : `${data.daysSinceVisit} hari lalu`}
            </p>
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
          <UserMultiple02Icon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">
            Belum Ada Pelanggan Setia
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Pelanggan yang beli minimal 2x akan muncul
          </p>
        </div>
      </div>
    );
  }

  const totalVisits = chartData.reduce((sum, c) => sum + c.visitCount, 0);
  const totalRevenue = chartData.reduce((sum, c) => sum + c.totalSpent, 0);
  const vipCount = chartData.filter(c => c.loyaltyLevel === 'vip').length;
  const loyalCount = chartData.filter(c => c.loyaltyLevel === 'loyal').length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
      {/* Header - Mobile responsive */}
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl sm:text-3xl">👥</span>
            <div>
              <h3 className="text-white font-bold text-sm sm:text-base">Pelanggan Setia</h3>
              <p className="text-white/80 text-xs">Yang sering beli</p>
            </div>
          </div>
          <div className="flex gap-2">
            {vipCount > 0 && (
              <span className="bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full text-xs font-bold">
                👑 {vipCount} VIP
              </span>
            )}
            <span className="bg-white/20 text-white px-2 py-1 rounded-full text-xs font-bold">
              {chartData.length} Orang
            </span>
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-2 text-center">
            <p className="text-[10px] text-blue-600 dark:text-blue-400">Total Kunjungan</p>
            <p className="text-sm sm:text-lg font-bold text-blue-700 dark:text-blue-300">{totalVisits}x</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-2 text-center">
            <p className="text-[10px] text-green-600 dark:text-green-400">Pendapatan</p>
            <p className="text-xs sm:text-sm font-bold text-green-700 dark:text-green-300">
              Rp {(totalRevenue / 1000).toFixed(0)}K
            </p>
          </div>
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-2 text-center">
            <p className="text-[10px] text-amber-600 dark:text-amber-400">Setia + VIP</p>
            <p className="text-sm sm:text-lg font-bold text-amber-700 dark:text-amber-300">
              {vipCount + loyalCount}
            </p>
          </div>
        </div>

        {/* Chart - use shortName for Y-axis */}
        <div className="h-[180px] sm:h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={chartData} 
              layout="vertical"
              margin={{ top: 5, right: 25, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" className="dark:opacity-20" />
              <XAxis 
                type="number" 
                tick={{ fontSize: 9, fill: '#9ca3af' }}
                axisLine={false}
              />
              <YAxis 
                type="category" 
                dataKey="shortName"
                width={70}
                tick={{ fontSize: 9, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
              <Bar 
                dataKey="visitCount" 
                radius={[0, 6, 6, 0]}
                maxBarSize={18}
              >
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={getLoyaltyColor(entry.loyaltyLevel)} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="mt-2 flex gap-2 sm:gap-3 justify-center text-[9px] sm:text-xs flex-wrap">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
            <span className="text-gray-500">VIP (≥10x)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            <span className="text-gray-500">Setia (5-9x)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="text-gray-500">Reguler (2-4x)</span>
          </div>
        </div>

        {/* Top 3 Customers - Simplified for mobile */}
        <div className="mt-4 space-y-2">
          <h4 className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Top 3 Pelanggan</h4>
          {chartData.slice(0, 3).map((customer, idx) => (
            <div 
              key={idx}
              className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
            >
              <span className="text-lg shrink-0">
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-800 dark:text-white text-xs sm:text-sm truncate">{customer.name}</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                  🍜 {customer.favoriteMenuName}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[10px] sm:text-xs font-bold text-green-600">
                  Rp {(customer.totalSpent / 1000).toFixed(0)}K
                </p>
                <p className="text-[9px] text-gray-400">{customer.visitCount}x</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CustomerLoyaltyChart;
