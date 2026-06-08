import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

/**
 * 🍩 ExpenseBreakdownChart
 * Donut chart untuk breakdown kategori pengeluaran
 */
const COLORS = {
  bahan_baku: '#3b82f6',      // Blue - Rutin
  belanja_dadakan: '#f97316', // Orange - Dadakan
  lainnya: '#8b5cf6'          // Purple - Others
};

const LABELS = {
  bahan_baku: '🛒 Bahan Baku (Rutin)',
  belanja_dadakan: '⚡ Belanja Dadakan',
  lainnya: '📦 Lainnya'
};

const ExpenseBreakdownChart = ({ expenses = [] }) => {
  const chartData = useMemo(() => {
    const byCategory = {};
    
    expenses.forEach(e => {
      const cat = e.category || 'lainnya';
      if (!byCategory[cat]) {
        byCategory[cat] = { name: cat, value: 0, count: 0 };
      }
      byCategory[cat].value += e.amount || 0;
      byCategory[cat].count += 1;
    });
    
    return Object.values(byCategory)
      .map(c => ({
        ...c,
        label: LABELS[c.name] || c.name,
        color: COLORS[c.name] || '#6b7280'
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const total = chartData.reduce((s, d) => s + d.value, 0);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = total > 0 ? ((data.value / total) * 100).toFixed(1) : 0;
      
      return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700">
          <p className="font-bold text-gray-800 dark:text-white mb-1">{data.label}</p>
          <p className="text-gray-600 dark:text-gray-300 text-sm">
            Rp {data.value.toLocaleString()}
          </p>
          <p className="text-gray-500 dark:text-gray-400 text-xs">
            {percentage}% • {data.count}x transaksi
          </p>
        </div>
      );
    }
    return null;
  };

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    if (percent < 0.05) return null; // Don't show label for < 5%
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor="middle" 
        dominantBaseline="central"
        className="text-xs font-bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  if (chartData.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 flex items-center justify-center h-[300px]">
        <p className="text-gray-400 dark:text-gray-500 text-center">
          🍩 Belum ada data pengeluaran
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm h-full">
      {/* Header */}
      <div className="mb-3">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
          🍩 Kategori Pengeluaran
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Total: Rp {total.toLocaleString()}
        </p>
      </div>
      
      {/* Chart Explanation - Elderly Friendly */}
      <div className="mb-3 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-100 dark:border-gray-600">
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          {chartData.length > 0 ? (
            <>
              <strong className="text-gray-900 dark:text-white">📊 Penjelasan:</strong>{' '}
              Uang paling banyak habis untuk{' '}
              {chartData[0] && (
                <span className="font-semibold" style={{ color: chartData[0].color }}>{chartData[0].label}</span>
              )}
              {chartData[0] && ` (${((chartData[0].value / total) * 100).toFixed(0)}%).`}
              {chartData.find(c => c.name === 'belanja_dadakan') && ((chartData.find(c => c.name === 'belanja_dadakan').value / total) * 100) > 30 && (
                <span className="text-orange-600"> Belanja dadakan lumayan banyak - coba catat dulu sebelum ke pasar.</span>
              )}
            </>
          ) : 'Belum ada data pengeluaran.'}
        </p>
      </div>

      {/* Chart */}
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              labelLine={false}
              label={renderCustomLabel}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 space-y-2">
        {chartData.map((item, idx) => {
          const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
          return (
            <div 
              key={idx} 
              className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">{item.label}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold text-gray-800 dark:text-white">
                  Rp {item.value.toLocaleString()}
                </span>
                <span className="text-xs text-gray-500 ml-2">({percentage}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ExpenseBreakdownChart;
