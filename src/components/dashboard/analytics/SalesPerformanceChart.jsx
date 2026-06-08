import { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Cell, LabelList 
} from 'recharts';

/**
 * 📊 SalesPerformanceChart
 * Horizontal bar chart untuk ranking menu terlaris
 */
const SalesPerformanceChart = ({ transactions = [], limit = 8 }) => {
  const chartData = useMemo(() => {
    const menuStats = {};
    
    transactions.forEach(trans => {
      if (trans.items && Array.isArray(trans.items)) {
        trans.items.forEach(item => {
          const name = item.name || 'Unknown';
          if (!menuStats[name]) {
            menuStats[name] = { name, qty: 0, revenue: 0 };
          }
          menuStats[name].qty += item.qty || 1;
          menuStats[name].revenue += (item.price || 0) * (item.qty || 1);
        });
      }
    });
    
    return Object.values(menuStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit)
      .map((m, idx) => ({
        ...m,
        rank: idx + 1,
        fill: idx === 0 ? '#10b981' : idx === 1 ? '#3b82f6' : idx === 2 ? '#8b5cf6' : '#6b7280'
      }));
  }, [transactions, limit]);

  const totalRevenue = chartData.reduce((s, d) => s + d.revenue, 0);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = totalRevenue > 0 ? ((data.revenue / totalRevenue) * 100).toFixed(1) : 0;
      
      return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700">
          <p className="font-bold text-gray-800 dark:text-white mb-1">
            #{data.rank} {data.name}
          </p>
          <div className="space-y-1 text-sm">
            <p className="text-gray-600 dark:text-gray-300">
              🍽️ Terjual: <span className="font-bold">{data.qty} porsi</span>
            </p>
            <p className="text-green-600 font-bold">
              💰 Rp {data.revenue.toLocaleString()}
            </p>
            <p className="text-gray-500 text-xs">
              Kontribusi: {percentage}% dari total
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  if (chartData.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 flex items-center justify-center h-[300px]">
        <p className="text-gray-400 dark:text-gray-500 text-center">
          📊 Belum ada data penjualan menu
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm h-full">
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            🏆 Ranking Menu
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Top {chartData.length} menu terlaris
          </p>
        </div>
        <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-1 rounded-full font-bold">
          Total: Rp {totalRevenue.toLocaleString()}
        </span>
      </div>
      
      {/* Chart Explanation - Elderly Friendly */}
      <div className="mb-3 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-100 dark:border-gray-600">
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          <strong className="text-gray-900 dark:text-white">📊 Penjelasan:</strong>{' '}
          {chartData.length > 0 && chartData[0] ? (
            <>
              <span className="font-semibold text-green-600">{chartData[0].name}</span> paling laku ({chartData[0].qty} porsi terjual).
              {chartData.length > 1 && (
                <> Di posisi kedua ada <span className="font-semibold text-blue-600">{chartData[1].name}</span>.</>)}
              {' '}Pastikan stok bahan untuk menu ini selalu siap!
            </>
          ) : 'Belum ada data penjualan menu.'}
        </p>
      </div>

      {/* Chart */}
      <div className="h-[260px]">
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
            <Bar 
              dataKey="revenue" 
              radius={[0, 6, 6, 0]}
              maxBarSize={30}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
              <LabelList 
                dataKey="qty" 
                position="right" 
                formatter={(val) => `${val}x`}
                style={{ fontSize: 10, fill: '#9ca3af' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Performer Badge */}
      {chartData.length > 0 && (
        <div className="mt-4 p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl border border-green-100 dark:border-green-800">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🥇</span>
            <div>
              <p className="text-sm font-bold text-green-800 dark:text-green-300">
                {chartData[0].name}
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">
                {chartData[0].qty} porsi • Rp {chartData[0].revenue.toLocaleString()}
                {totalRevenue > 0 && ` (${((chartData[0].revenue / totalRevenue) * 100).toFixed(0)}%)`}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesPerformanceChart;
