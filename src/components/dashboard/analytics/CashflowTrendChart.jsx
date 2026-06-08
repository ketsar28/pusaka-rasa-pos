import { useState, useEffect, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend 
} from 'recharts';
import { ArrowUpRight01Icon, ArrowDownLeft01Icon } from 'hugeicons-react';

/**
 * 📈 CashflowTrendChart
 * Area chart menampilkan trend Pemasukan vs Pengeluaran
 */
const CashflowTrendChart = ({ transactions = [], expenses = [], period = 'week' }) => {
  // Proses data berdasarkan periode
  const chartData = useMemo(() => {
    const dataMap = {};
    
    // Group transactions by date
    transactions.forEach(t => {
      if (!t.timestamp) return;
      const date = t.timestamp.toDate ? t.timestamp.toDate() : new Date(t.timestamp);
      const key = date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      
      if (!dataMap[key]) {
        dataMap[key] = { date: key, pemasukan: 0, pengeluaran: 0, sortKey: date.getTime() };
      }
      dataMap[key].pemasukan += t.totalAmount || 0;
    });
    
    // Group expenses by date
    expenses.forEach(e => {
      if (!e.timestamp) return;
      const date = e.timestamp.toDate ? e.timestamp.toDate() : new Date(e.timestamp);
      const key = date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      
      if (!dataMap[key]) {
        dataMap[key] = { date: key, pemasukan: 0, pengeluaran: 0, sortKey: date.getTime() };
      }
      dataMap[key].pengeluaran += e.amount || 0;
    });
    
    // Sort by date and return array
    return Object.values(dataMap)
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(d => ({
        date: d.date,
        pemasukan: d.pemasukan,
        pengeluaran: d.pengeluaran,
        profit: d.pemasukan - d.pengeluaran
      }));
  }, [transactions, expenses]);

  // Calculate totals
  const totals = useMemo(() => {
    const totalIn = chartData.reduce((s, d) => s + d.pemasukan, 0);
    const totalOut = chartData.reduce((s, d) => s + d.pengeluaran, 0);
    return { 
      pemasukan: totalIn, 
      pengeluaran: totalOut, 
      profit: totalIn - totalOut,
      isProfit: totalIn >= totalOut
    };
  }, [chartData]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const pemasukan = payload.find(p => p.dataKey === 'pemasukan')?.value || 0;
      const pengeluaran = payload.find(p => p.dataKey === 'pengeluaran')?.value || 0;
      const profit = pemasukan - pengeluaran;
      
      return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700">
          <p className="font-bold text-gray-800 dark:text-white mb-2">{label}</p>
          <div className="space-y-1 text-sm">
            <p className="text-green-600 flex items-center gap-1">
              <ArrowUpRight01Icon size={14} /> Pemasukan: Rp {pemasukan.toLocaleString()}
            </p>
            <p className="text-red-500 flex items-center gap-1">
              <ArrowDownLeft01Icon size={14} /> Pengeluaran: Rp {pengeluaran.toLocaleString()}
            </p>
            <p className={`font-bold pt-1 border-t ${profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {profit >= 0 ? '✅ Profit' : '⚠️ Defisit'}: Rp {Math.abs(profit).toLocaleString()}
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
          📊 Belum ada data transaksi untuk ditampilkan<br/>
          <span className="text-xs">Mulai catat transaksi untuk melihat trend</span>
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            📈 Trend Cashflow
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Pemasukan vs Pengeluaran</p>
        </div>
        
        {/* Summary badges */}
        <div className="flex gap-2 flex-wrap">
          <span className="px-3 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs font-bold">
            ↑ Rp {totals.pemasukan.toLocaleString()}
          </span>
          <span className="px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-bold">
            ↓ Rp {totals.pengeluaran.toLocaleString()}
          </span>
          <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
            totals.isProfit 
              ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' 
              : 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300'
          }`}>
            {totals.isProfit ? '✅' : '⚠️'} Rp {Math.abs(totals.profit).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPemasukan" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorPengeluaran" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:opacity-20" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 11, fill: '#9ca3af' }} 
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fontSize: 11, fill: '#9ca3af' }} 
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              wrapperStyle={{ paddingTop: '10px' }}
              formatter={(value) => <span className="text-sm text-gray-600 dark:text-gray-300">{value}</span>}
            />
            <Area 
              type="monotone" 
              dataKey="pemasukan" 
              name="Pemasukan" 
              stroke="#10b981" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorPemasukan)" 
            />
            <Area 
              type="monotone" 
              dataKey="pengeluaran" 
              name="Pengeluaran" 
              stroke="#ef4444" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorPengeluaran)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CashflowTrendChart;
