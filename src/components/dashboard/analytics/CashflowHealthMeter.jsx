import { useMemo } from 'react';

/**
 * 🎯 CashflowHealthMeter - v4 Simple & Clean
 * Progress bar style - no pie chart, better mobile display
 */
const CashflowHealthMeter = ({ transactions = [], expenses = [] }) => {
  const healthData = useMemo(() => {
    const totalIncome = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    if (totalIncome === 0 && totalExpense === 0) {
      return { 
        score: 50, 
        status: 'neutral', 
        metrics: { totalIncome: 0, totalExpense: 0, profit: 0 }
      };
    }
    
    const profit = totalIncome - totalExpense;
    
    // Calculate score
    let score = 50;
    if (totalIncome > 0) {
      const profitRatio = profit / totalIncome;
      if (profitRatio >= 0.3) score = 90;
      else if (profitRatio >= 0.2) score = 75;
      else if (profitRatio >= 0.1) score = 60;
      else if (profitRatio >= 0) score = 45;
      else if (profitRatio >= -0.2) score = 30;
      else score = 15;
    } else if (totalExpense > 0) {
      score = 10;
    }
    
    let status, color, bgGradient, emoji;
    if (score >= 60) {
      status = 'healthy';
      color = '#10b981';
      bgGradient = 'from-emerald-500 to-green-600';
      emoji = '💚';
    } else if (score >= 35) {
      status = 'warning';
      color = '#f59e0b';
      bgGradient = 'from-amber-500 to-orange-500';
      emoji = '💛';
    } else {
      status = 'danger';
      color = '#ef4444';
      bgGradient = 'from-red-500 to-rose-600';
      emoji = '❤️‍🔥';
    }
    
    return { 
      score, 
      status, 
      color,
      bgGradient,
      emoji,
      metrics: {
        totalIncome,
        totalExpense,
        profit
      }
    };
  }, [transactions, expenses]);

  // Generate dynamic insight message
  const getInsightMessage = () => {
    const { score, metrics } = healthData;
    const profit = metrics.profit;
    
    if (score >= 60) {
      return `Alhamdulillah, usaha lagi bagus! Untung Rp ${Math.abs(profit).toLocaleString('id-ID')}.`;
    } else if (score >= 35) {
      return `Hati-hati ya, pengeluaran hampir sama dengan pemasukan. Coba kurangi belanja yang nggak perlu.`;
    } else {
      return `Awas! Uang keluar lebih banyak dari uang masuk. Harus segera dihemat.`;
    }
  };

  const formatRupiah = (num) => `Rp ${(num || 0).toLocaleString('id-ID')}`;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
      {/* Header with Score */}
      <div className={`bg-gradient-to-r ${healthData.bgGradient} p-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{healthData.emoji}</span>
            <div>
              <h3 className="text-white font-bold text-sm sm:text-base">Kesehatan Keuangan</h3>
              <p className="text-white/80 text-xs">Periode ini</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-white text-3xl sm:text-4xl font-black">{healthData.score}</span>
            <span className="text-white/70 text-sm">/100</span>
          </div>
        </div>
        
        {/* Progress Bar - Skor Visual */}
        <div className="mt-4">
          <div className="h-3 bg-white/30 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white rounded-full transition-all duration-700 shadow-lg"
              style={{ width: `${healthData.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="p-4 grid grid-cols-3 gap-2 sm:gap-4">
        <div className="text-center p-2 sm:p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
          <p className="text-[10px] sm:text-xs text-green-600 dark:text-green-400 font-medium">💵 Masuk</p>
          <p className="text-xs sm:text-sm font-bold text-green-700 dark:text-green-300 mt-1">
            {formatRupiah(healthData.metrics.totalIncome)}
          </p>
        </div>
        <div className="text-center p-2 sm:p-3 bg-red-50 dark:bg-red-900/20 rounded-xl">
          <p className="text-[10px] sm:text-xs text-red-600 dark:text-red-400 font-medium">💸 Keluar</p>
          <p className="text-xs sm:text-sm font-bold text-red-700 dark:text-red-300 mt-1">
            {formatRupiah(healthData.metrics.totalExpense)}
          </p>
        </div>
        <div className={`text-center p-2 sm:p-3 rounded-xl ${
          healthData.metrics.profit >= 0 
            ? 'bg-emerald-50 dark:bg-emerald-900/20' 
            : 'bg-red-50 dark:bg-red-900/20'
        }`}>
          <p className={`text-[10px] sm:text-xs font-medium ${
            healthData.metrics.profit >= 0 
              ? 'text-emerald-600 dark:text-emerald-400' 
              : 'text-red-600 dark:text-red-400'
          }`}>
            {healthData.metrics.profit >= 0 ? '✅ Untung' : '❌ Rugi'}
          </p>
          <p className={`text-xs sm:text-sm font-bold mt-1 ${
            healthData.metrics.profit >= 0 
              ? 'text-emerald-700 dark:text-emerald-300' 
              : 'text-red-700 dark:text-red-300'
          }`}>
            {formatRupiah(Math.abs(healthData.metrics.profit))}
          </p>
        </div>
      </div>

      {/* Insight Message */}
      <div className={`mx-4 mb-4 p-3 rounded-xl text-xs sm:text-sm ${
        healthData.status === 'healthy' 
          ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800' 
          : healthData.status === 'warning'
          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
          : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
      }`}>
        {getInsightMessage()}
      </div>
    </div>
  );
};

export default CashflowHealthMeter;
