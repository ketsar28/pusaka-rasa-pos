import { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Cell 
} from 'recharts';
import { CreditCardValidationIcon, AlertCircleIcon, UserMultiple02Icon, Calendar01Icon } from 'hugeicons-react';

/**
 * 💳 KasbonAnalysisChart
 * Bar chart untuk analisis pelanggan yang sering kasbon
 * FIXED: Aggregasi per pelanggan unik, bukan per entry kasbon
 */

// Helper: Capitalize nama
const capitalizeWords = (str) => {
  if (!str || typeof str !== 'string') return 'Pelanggan';
  return str.trim()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

const KasbonAnalysisChart = ({ kasbon = [], limit = 8 }) => {
  const chartData = useMemo(() => {
    const byCustomer = {};
    
    kasbon.forEach(k => {
      // Normalize nama
      const rawName = k.customerName || k.name || '';
      const nameKey = rawName.toLowerCase().trim();
      
      // Skip jika nama kosong atau "tidak diketahui"
      if (!nameKey || nameKey === '' || nameKey === 'tidak diketahui') {
        return;
      }
      
      const displayName = capitalizeWords(rawName);
      
      if (!byCustomer[nameKey]) {
        byCustomer[nameKey] = { 
          name: displayName, 
          unpaid: 0, 
          paid: 0,
          count: 0,
          lastKasbon: null,
          orderDetails: []
        };
      }
      
      if (k.status === 'unpaid') {
        byCustomer[nameKey].unpaid += k.amount || 0;
      } else {
        byCustomer[nameKey].paid += k.amount || 0;
      }
      byCustomer[nameKey].count += 1;
      
      // Collect order details
      if (k.orderDetails) {
        byCustomer[nameKey].orderDetails.push(k.orderDetails);
      }
      
      // Track last kasbon
      if (k.timestamp) {
        const date = k.timestamp.toDate ? k.timestamp.toDate() : new Date(k.timestamp);
        if (!byCustomer[nameKey].lastKasbon || date > byCustomer[nameKey].lastKasbon) {
          byCustomer[nameKey].lastKasbon = date;
        }
      }
    });
    
    return Object.values(byCustomer)
      .filter(c => c.unpaid > 0) // Only show those with unpaid kasbon
      .map(c => ({
        ...c,
        total: c.unpaid + c.paid,
        riskLevel: c.count >= 5 ? 'high' : c.count >= 3 ? 'medium' : 'low',
        daysSinceLastKasbon: c.lastKasbon 
          ? Math.floor((new Date() - c.lastKasbon) / (1000 * 60 * 60 * 24))
          : null
      }))
      .sort((a, b) => b.unpaid - a.unpaid)
      .slice(0, limit);
  }, [kasbon, limit]);

  const totalUnpaid = chartData.reduce((s, d) => s + d.unpaid, 0);
  const highRiskCustomers = chartData.filter(c => c.riskLevel === 'high');
  const frequentKasboners = chartData.filter(c => c.count >= 3);
  const uniqueCustomers = chartData.length;

  const getRiskColor = (level) => {
    switch (level) {
      case 'high': return '#ef4444';
      case 'medium': return '#f97316';
      default: return '#3b82f6';
    }
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const riskLabel = data.riskLevel === 'high' ? '🔴 Risiko Tinggi' : 
                        data.riskLevel === 'medium' ? '🟠 Perlu Perhatian' : '🟢 Normal';
      
      return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 max-w-[280px]">
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2 h-2 rounded-full`} style={{ backgroundColor: getRiskColor(data.riskLevel) }} />
            <p className="font-bold text-gray-800 dark:text-white">{data.name}</p>
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Hutang Aktif:</span>
              <span className="font-bold text-red-600">Rp {data.unpaid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Sudah Dibayar:</span>
              <span className="font-medium text-green-600">Rp {data.paid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total Kasbon:</span>
              <span className="font-bold text-gray-800 dark:text-white">{data.count}x</span>
            </div>
            {data.daysSinceLastKasbon !== null && (
              <div className="flex justify-between">
                <span className="text-gray-500">Kasbon Terakhir:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {data.daysSinceLastKasbon === 0 ? 'Hari ini' : `${data.daysSinceLastKasbon} hari lalu`}
                </span>
              </div>
            )}
            {data.orderDetails.length > 0 && (
              <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                <span className="text-gray-500 text-xs">Pesanan:</span>
                <p className="text-gray-700 dark:text-gray-300 text-xs">
                  {data.orderDetails.slice(0, 3).join(', ')}
                  {data.orderDetails.length > 3 && ` +${data.orderDetails.length - 3} lainnya`}
                </p>
              </div>
            )}
          </div>
          
          <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            <span className="text-xs font-medium">{riskLabel}</span>
          </div>
          
          {data.riskLevel === 'high' && (
            <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-xs text-red-700 dark:text-red-300">
                ⚠️ Pertimbangkan limit kasbon atau minta DP untuk pelanggan ini.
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
          <CreditCardValidationIcon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-green-600 font-bold mb-1">
            🎉 Tidak Ada Kasbon Aktif!
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            Semua pelanggan sudah melunasi hutangnya.<br/>
            Cashflow Anda lebih sehat tanpa piutang.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            💳 Analisis Pelanggan Kasbon
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Piutang: <span className="font-bold text-red-600">Rp {totalUnpaid.toLocaleString()}</span>
            <span className="text-gray-400 ml-2">dari {uniqueCustomers} pelanggan</span>
          </p>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          {highRiskCustomers.length > 0 && (
            <span className="px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-bold">
              🔴 {highRiskCustomers.length} risiko tinggi
            </span>
          )}
          <span className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full text-xs font-bold">
            <UserMultiple02Icon size={12} className="inline mr-1" />
            {uniqueCustomers} orang
          </span>
        </div>
      </div>
      
      {/* Chart Explanation - Elderly Friendly */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600">
        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          <strong className="text-gray-900 dark:text-white">📊 Penjelasan:</strong>{' '}
          Ini daftar <strong>{uniqueCustomers} pelanggan</strong> yang masih punya hutang, diurutkan dari yang paling besar.
          {chartData[0] && (
            <> <span className="font-semibold text-red-600 dark:text-red-400">{chartData[0].name}</span> hutangnya paling banyak (Rp {chartData[0].unpaid.toLocaleString('id-ID')}).</>
          )}
          {' '}Warna <span className="text-red-500 font-semibold">merah</span> = sering ngutang (hati-hati), 
          <span className="text-orange-500 font-semibold"> orange</span> = perlu diingatkan, 
          <span className="text-blue-500 font-semibold"> biru</span> = normal.
        </p>
      </div>

      {/* Chart */}
      <div className="h-[240px]">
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
              width={90}
              tick={{ fontSize: 11, fill: '#6b7280' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Bar 
              dataKey="unpaid" 
              radius={[0, 6, 6, 0]}
              maxBarSize={22}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={getRiskColor(entry.riskLevel)} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 flex gap-4 justify-center text-xs flex-wrap">
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-red-500"></span>
          <span className="text-gray-500 dark:text-gray-400">Risiko Tinggi (≥5 nota)</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-orange-500"></span>
          <span className="text-gray-500 dark:text-gray-400">Perlu Perhatian (3-4 nota)</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded-full bg-blue-500"></span>
          <span className="text-gray-500 dark:text-gray-400">Normal (&lt;3 nota)</span>
        </div>
      </div>

      {/* Action Recommendations - More Detailed */}
      {(highRiskCustomers.length > 0 || frequentKasboners.length >= 2 || totalUnpaid > 300000) && (
        <div className="mt-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 rounded-xl border border-red-100 dark:border-red-800">
          <h4 className="font-bold text-red-800 dark:text-red-300 mb-3 flex items-center gap-2">
            <AlertCircleIcon size={16} /> Saran Pengelolaan Kasbon
          </h4>
          <ul className="space-y-3 text-sm text-red-700 dark:text-red-400">
            {highRiskCustomers.length > 0 && (
              <li className="flex gap-2">
                <span className="shrink-0">🔴</span>
                <div>
                  <span className="font-bold">{highRiskCustomers.map(c => c.name).join(', ')}</span> sudah kasbon lebih dari 5x.
                  <p className="text-xs mt-1 text-red-600 dark:text-red-500">
                    → <strong>Tindakan:</strong> Untuk transaksi berikutnya, minta uang muka (DP) minimal 50% sebelum diproses. 
                    Atau tetapkan limit kasbon maksimal per pelanggan.
                  </p>
                </div>
              </li>
            )}
            {totalUnpaid > 500000 && (
              <li className="flex gap-2">
                <span className="shrink-0">💰</span>
                <div>
                  Total piutang sudah Rp {totalUnpaid.toLocaleString()}.
                  <p className="text-xs mt-1 text-red-600 dark:text-red-500">
                    → <strong>Tindakan:</strong> Prioritaskan penagihan mulai dari pelanggan dengan hutang terbesar. 
                    Hubungi pelanggan untuk mengingatkan pembayaran atau tawarkan pembayaran cicilan.
                  </p>
                </div>
              </li>
            )}
            {frequentKasboners.length >= 2 && (
              <li className="flex gap-2">
                <span className="shrink-0">📋</span>
                <div>
                  {frequentKasboners.length} pelanggan sudah kasbon 3 kali atau lebih.
                  <p className="text-xs mt-1 text-red-600 dark:text-red-500">
                    → <strong>Tindakan:</strong> Buat sistem reminder pembayaran (WhatsApp/SMS) atau pasang papan pengingat "Utang = Wajib Bayar". 
                    Jika ada yang janji bayar tapi belum bayar, followup secara berkala.
                  </p>
                </div>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default KasbonAnalysisChart;
