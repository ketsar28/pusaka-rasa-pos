import { useMemo } from 'react';
import { generateAllInsights } from '../../../lib/recommendationEngine';
import { 
  AlertCircleIcon, 
  CheckmarkCircle02Icon, 
  InformationCircleIcon,
  Coins01Icon,
  ShoppingBasket01Icon,
  CreditCardValidationIcon,
  ChartHistogramIcon,
  SparklesIcon
} from 'hugeicons-react';

/**
 * 🧠 SmartInsightsPanel
 * Panel rekomendasi cerdas berbasis analisis data
 */
const SmartInsightsPanel = ({ transactions = [], expenses = [], kasbon = [] }) => {
  const analysis = useMemo(() => {
    return generateAllInsights({ transactions, expenses, kasbon });
  }, [transactions, expenses, kasbon]);

  const getIcon = (category, type) => {
    const iconProps = { size: 18 };
    
    switch (category) {
      case 'cashflow':
        return <Coins01Icon {...iconProps} />;
      case 'expense':
        return <ShoppingBasket01Icon {...iconProps} />;
      case 'kasbon':
        return <CreditCardValidationIcon {...iconProps} />;
      case 'menu':
        return <ChartHistogramIcon {...iconProps} />;
      default:
        return <SparklesIcon {...iconProps} />;
    }
  };

  const getTypeStyles = (type) => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-red-50 dark:bg-red-900/20',
          border: 'border-red-200 dark:border-red-800',
          icon: 'text-red-600 dark:text-red-400',
          title: 'text-red-800 dark:text-red-300',
          text: 'text-red-700 dark:text-red-400',
          badge: 'bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-300'
        };
      case 'warning':
        return {
          bg: 'bg-orange-50 dark:bg-orange-900/20',
          border: 'border-orange-200 dark:border-orange-800',
          icon: 'text-orange-600 dark:text-orange-400',
          title: 'text-orange-800 dark:text-orange-300',
          text: 'text-orange-700 dark:text-orange-400',
          badge: 'bg-orange-100 dark:bg-orange-800 text-orange-700 dark:text-orange-300'
        };
      case 'success':
        return {
          bg: 'bg-green-50 dark:bg-green-900/20',
          border: 'border-green-200 dark:border-green-800',
          icon: 'text-green-600 dark:text-green-400',
          title: 'text-green-800 dark:text-green-300',
          text: 'text-green-700 dark:text-green-400',
          badge: 'bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-300'
        };
      default: // info
        return {
          bg: 'bg-blue-50 dark:bg-blue-900/20',
          border: 'border-blue-200 dark:border-blue-800',
          icon: 'text-blue-600 dark:text-blue-400',
          title: 'text-blue-800 dark:text-blue-300',
          text: 'text-blue-700 dark:text-blue-400',
          badge: 'bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-300'
        };
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'danger':
        return <AlertCircleIcon size={16} />;
      case 'warning':
        return <AlertCircleIcon size={16} />;
      case 'success':
        return <CheckmarkCircle02Icon size={16} />;
      default:
        return <InformationCircleIcon size={16} />;
    }
  };

  const getCategoryLabel = (category) => {
    switch (category) {
      case 'cashflow': return '💰 Cashflow';
      case 'expense': return '🛒 Pengeluaran';
      case 'kasbon': return '💳 Piutang';
      case 'menu': return '🍜 Menu';
      default: return '📊 Insight';
    }
  };

  if (analysis.insights.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
        <div className="text-center py-8">
          <SparklesIcon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-400 dark:text-gray-500">
            Belum ada insight yang tersedia
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Tambahkan lebih banyak data untuk mendapatkan rekomendasi
          </p>
        </div>
      </div>
    );
  }

  // Separate critical insights from others
  const criticalInsights = analysis.insights.filter(i => i.type === 'danger');
  const otherInsights = analysis.insights.filter(i => i.type !== 'danger');

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
      {/* Header - Mobile responsive */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
              🧠 Rekomendasi Cerdas
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {analysis.insights.length} insight berdasarkan data Anda
            </p>
          </div>
          
          {criticalInsights.length > 0 && (
            <span className="w-fit px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-bold animate-pulse">
              🔴 {criticalInsights.length} Perlu Tindakan!
            </span>
          )}
        </div>
      </div>

      {/* Critical Insights - Prominent Display */}
      {criticalInsights.length > 0 && (
        <div className="mb-6">
          <h4 className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertCircleIcon size={14} /> Perhatian Segera
          </h4>
          <div className="space-y-3">
            {criticalInsights.map((insight, idx) => {
              const styles = getTypeStyles(insight.type);
              
              return (
                <div 
                  key={insight.id || idx}
                  className={`p-4 rounded-xl border-2 ${styles.bg} ${styles.border} animate-fade-in-up`}
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${styles.badge} shrink-0`}>
                      {getIcon(insight.category, insight.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`text-xs font-bold ${styles.badge} px-2 py-0.5 rounded`}>
                          {getCategoryLabel(insight.category)}
                        </span>
                      </div>
                      <h4 className={`font-bold ${styles.title} mb-1`}>
                        {insight.title}
                      </h4>
                      <p className={`text-sm ${styles.text}`}>
                        {insight.message}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Other Insights */}
      {otherInsights.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <SparklesIcon size={14} /> Insight & Tips
          </h4>
          <div className="space-y-2">
            {otherInsights.map((insight, idx) => {
              const styles = getTypeStyles(insight.type);
              
              return (
                <div 
                  key={insight.id || idx}
                  className={`p-3 rounded-xl border ${styles.bg} ${styles.border} transition-all hover:shadow-md`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`${styles.icon} shrink-0 mt-0.5`}>
                      {getTypeIcon(insight.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-bold ${styles.badge} px-1.5 py-0.5 rounded`}>
                          {getCategoryLabel(insight.category)}
                        </span>
                      </div>
                      <h4 className={`font-bold text-sm ${styles.title}`}>
                        {insight.title}
                      </h4>
                      <p className={`text-xs ${styles.text} mt-0.5`}>
                        {insight.message}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">Kesehatan</p>
            <p className={`text-lg font-bold ${
              analysis.healthScore.status === 'healthy' ? 'text-green-600' :
              analysis.healthScore.status === 'warning' ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {analysis.healthScore.score}/100
            </p>
          </div>
          <div className="p-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">Menu Aktif</p>
            <p className="text-lg font-bold text-blue-600">
              {analysis.menuAnalysis.menus.length}
            </p>
          </div>
          <div className="p-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">Piutang</p>
            <p className={`text-lg font-bold ${
              analysis.kasbonAnalysis.totalPiutang > 500000 ? 'text-red-600' : 'text-gray-700 dark:text-gray-300'
            }`}>
              {analysis.kasbonAnalysis.customers.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SmartInsightsPanel;
