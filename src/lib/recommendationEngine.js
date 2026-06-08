/**
 * 🧠 Recommendation Engine - Smart Insights Generator
 * Bahasa ramah untuk orang tua - mudah dipahami, tidak pakai istilah teknis
 */

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

const capitalizeWords = (str) => {
  if (!str || typeof str !== 'string') return 'Item';
  return str.trim()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

const formatRupiah = (amount) => {
  return `Rp ${(amount || 0).toLocaleString('id-ID')}`;
};

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Generate insight untuk bahan baku yang sering dibeli
 * Tambah saran tentang takaran per porsi
 */
const generateIngredientInsight = (item) => {
  const templates = [
    `"${item.name}" sudah dibeli ${item.count} kali dengan total ${formatRupiah(item.total)}. Coba cek lagi, mungkin takarannya per porsi bisa dikurangi sedikit supaya lebih irit.`,
    `Bahan "${item.name}" sering banget dibeli (${item.count}x). Kalau memang sering habis, coba beli sekalian banyak biar dapat harga lebih murah. Atau kurangi takarannya dikit per porsi.`,
    `"${item.name}" sudah menghabiskan ${formatRupiah(item.total)} dari ${item.count}x beli. Kalau rasanya masih enak dengan takaran lebih sedikit, coba kurangi supaya lebih hemat.`,
    `Ternyata "${item.name}" paling boros nih (${formatRupiah(item.total)}). Tips: timbang ulang takaran per porsi, kadang kita kasih terlalu banyak tanpa sadar.`,
    `"${item.name}" masuk ${item.count} kali ke daftar belanja. Mungkin supplier bisa kasih harga grosir? Atau cek lagi takarannya, siapa tau bisa dihemat.`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk belanja dadakan tinggi
 */
const generateDadakanInsight = (percentage, total) => {
  const templates = [
    `Belanja dadakan sudah ${percentage}% dari total (${formatRupiah(total)}). Coba bikin catatan dulu sebelum ke pasar, biar nggak beli yang nggak perlu.`,
    `Ada ${percentage}% pengeluaran yang nggak direncanakan (${formatRupiah(total)}). Biasanya barang dadakan lebih mahal. Yuk mulai catat kebutuhan dari malam sebelumnya!`,
    `Belanja mendadak itu biasanya lebih mahal lho. Sekarang sudah ${percentage}% dari total belanja. Tips: bikin daftar belanja mingguan.`,
    `${percentage}% uang keluar untuk belanja yang tiba-tiba (${formatRupiah(total)}). Coba biasakan stok bahan pokok seminggu sekali biar nggak bolak-balik.`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk menu andalan
 */
const generateTopMenuInsight = (menu) => {
  const templates = [
    `"${menu.name}" paling laku! Sudah ${menu.qty} porsi terjual (${formatRupiah(menu.revenue)}). Pastikan stok bahannya selalu siap ya.`,
    `Menu "${menu.name}" jadi favorit pelanggan dengan ${menu.qty} porsi. Pertahankan kualitasnya biar pelanggan balik lagi!`,
    `Mantap! "${menu.name}" andalan banget (${menu.qty} porsi). Bisa coba bikin paket hemat dengan menu ini.`,
    `"${menu.name}" penyumbang pendapatan terbesar (${formatRupiah(menu.revenue)}). Resep ini harus dijaga baik-baik!`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk menu kurang laku
 */
const generateLowMenuInsight = (menuNames, count) => {
  const templates = [
    `Ada ${count} menu yang jarang dipesan: ${menuNames}. Tanya ke pelanggan kenapa ya? Mungkin harganya atau rasanya perlu disesuaikan.`,
    `Menu ${menuNames} kayaknya kurang diminati. Boleh coba dipromo dulu, atau kalau tetap sepi mending dihapus dari daftar.`,
    `Beberapa menu seperti ${menuNames} sepi peminat. Kalau bahannya khusus dan jarang kepakai, mending fokus ke yang laku aja.`,
    `${menuNames} kurang laku nih. Coba tawarin ke pelanggan setia, siapa tau mereka mau coba. Kalau tetap sepi, pertimbangkan untuk dihapus.`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk kasbon terbesar - BAHASA RAMAH
 */
const generateTopKasbonInsight = (customer) => {
  const templates = [
    `${customer.name} punya hutang paling banyak: ${formatRupiah(customer.unpaid)} dari ${customer.count} kali ngutang. Coba diingatkan baik-baik ya.`,
    `Ada ${formatRupiah(customer.unpaid)} kasbon dari ${customer.name}. Untuk pesanan berikutnya, minta bayar dulu sebagian.`,
    `${customer.name} sudah kasbon ${customer.count} kali (total ${formatRupiah(customer.unpaid)}). Tetapkan batas maksimal kasbon per orang.`,
    `Hutang ${customer.name} sudah ${formatRupiah(customer.unpaid)}. Jangan sungkan untuk mengingatkan - ini hak kita sebagai penjual.`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk pelanggan sering kasbon - NO JARGON
 */
const generateFrequentKasbonInsight = (names, count) => {
  const templates = [
    `Ada ${count} pelanggan yang sering hutang: ${names}. Buat catatan yang rapi dan ingatkan mereka sebelum tanggal jatuh tempo.`,
    `${names} termasuk yang sering ngutang. Aturan baru: harus lunas dulu sebelum boleh kasbon lagi.`,
    `${count} orang ini langganan kasbon: ${names}. Komunikasi yang baik dan reminder rutin bisa membantu.`,
    `${names} perlu diperhatikan karena sering kasbon. Tips: hubungi lewat WA untuk mengingatkan pembayaran.`
  ];
  return pickRandom(templates);
};

/**
 * Generate insight untuk total piutang tinggi - SIMPLE LANGUAGE
 */
const generateHighPiutangInsight = (total, count) => {
  const templates = [
    `Total hutang pelanggan sudah ${formatRupiah(total)} dari ${count} orang. Ini lumayan banyak - prioritaskan tagih yang paling besar dulu.`,
    `Ada ${formatRupiah(total)} uang kita yang masih "nangkring" di ${count} pelanggan. Ingat, hutang bukan keuntungan sampai benar-benar dibayar.`,
    `Piutang ${formatRupiah(total)} dari ${count} orang perlu diperhatikan. Coba hubungi satu per satu dan tawarkan cicilan.`,
    `${formatRupiah(total)} masih tertahan sebagai hutang pelanggan. Yuk agendakan penagihan minggu ini!`
  ];
  return pickRandom(templates);
};

// =============================================================================
// CASHFLOW HEALTH ANALYSIS
// =============================================================================

export const analyzeCashflowHealth = (transactions, expenses) => {
  const totalIncome = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
  const totalExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  
  if (totalIncome === 0 && totalExpense === 0) {
    return { score: 50, status: 'neutral', message: 'Belum ada data untuk dianalisis' };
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
  
  let status, message;
  if (score >= 60) {
    status = 'healthy';
    message = 'Keuangan sehat! Uang masuk lebih banyak dari uang keluar.';
  } else if (score >= 35) {
    status = 'warning';
    message = 'Perlu diperhatikan. Pengeluaran hampir sama dengan pemasukan.';
  } else {
    status = 'danger';
    message = 'PERHATIAN! Pengeluaran lebih besar dari pemasukan. Harus segera dikurangi.';
  }
  
  return { 
    score, 
    status, 
    message,
    metrics: {
      totalIncome,
      totalExpense,
      profit
    }
  };
};

// =============================================================================
// EXPENSE PATTERN DETECTION
// =============================================================================

export const detectExpensePatterns = (expenses) => {
  if (!expenses || expenses.length === 0) return { patterns: [], alerts: [], topItems: [], categoryBreakdown: [], totalExpense: 0 };
  
  const byCategory = {};
  const byItem = {};
  
  expenses.forEach(exp => {
    const cat = exp.category || 'lainnya';
    if (!byCategory[cat]) byCategory[cat] = { total: 0, count: 0, items: [] };
    byCategory[cat].total += exp.amount || 0;
    byCategory[cat].count += 1;
    byCategory[cat].items.push(exp.name);
    
    const itemKey = (exp.name || '').toLowerCase().trim() || 'unknown';
    const displayName = capitalizeWords(exp.name);
    if (!byItem[itemKey]) byItem[itemKey] = { 
      name: displayName, 
      total: 0, 
      count: 0, 
      category: cat 
    };
    byItem[itemKey].total += exp.amount || 0;
    byItem[itemKey].count += 1;
  });
  
  const totalExpense = Object.values(byCategory).reduce((sum, c) => sum + c.total, 0);
  
  const topItems = Object.entries(byItem)
    .map(([key, data]) => ({
      key,
      name: data.name,
      total: data.total,
      count: data.count,
      category: data.category,
      percentage: totalExpense > 0 ? (data.total / totalExpense) * 100 : 0
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);
  
  const categoryBreakdown = Object.entries(byCategory)
    .map(([name, data]) => ({
      name,
      ...data,
      percentage: totalExpense > 0 ? (data.total / totalExpense) * 100 : 0
    }))
    .sort((a, b) => b.total - a.total);
  
  const alerts = [];
  
  // Alert: Belanja dadakan > 30%
  const dadakan = byCategory['belanja_dadakan'];
  if (dadakan && totalExpense > 0 && (dadakan.total / totalExpense) > 0.3) {
    const percentage = ((dadakan.total / totalExpense) * 100).toFixed(0);
    alerts.push({
      type: 'warning',
      title: 'Belanja Dadakan Cukup Banyak',
      message: generateDadakanInsight(percentage, dadakan.total)
    });
  }
  
  // Alert: Item sering dibeli - TAMBAH INSIGHT TAKARAN
  topItems.forEach(item => {
    if (item.count >= 3 && item.percentage > 10) {
      alerts.push({
        type: 'info',
        title: `"${item.name}" Sering Dibeli`,
        message: generateIngredientInsight(item)
      });
    }
  });
  
  return {
    topItems,
    categoryBreakdown,
    alerts,
    totalExpense
  };
};

// =============================================================================
// MENU SALES ANALYSIS
// =============================================================================

export const analyzeMenuPerformance = (transactions) => {
  const menuStats = {};
  
  if (!transactions || !Array.isArray(transactions)) {
    return { menus: [], totalRevenue: 0, totalQty: 0, insights: [] };
  }
  
  transactions.forEach(trans => {
    if (trans.items && Array.isArray(trans.items)) {
      trans.items.forEach(item => {
        const id = item.id || item.name || 'unknown';
        const name = capitalizeWords(item.name);
        if (!menuStats[id]) {
          menuStats[id] = { 
            id, 
            name, 
            qty: 0, 
            revenue: 0, 
            price: item.price || 0 
          };
        }
        menuStats[id].qty += item.qty || 1;
        menuStats[id].revenue += (item.price || 0) * (item.qty || 1);
      });
    }
  });
  
  const menuList = Object.values(menuStats);
  const totalRevenue = menuList.reduce((sum, m) => sum + m.revenue, 0);
  const totalQty = menuList.reduce((sum, m) => sum + m.qty, 0);
  
  const rankedMenus = menuList
    .map(m => ({
      ...m,
      revenuePercentage: totalRevenue > 0 ? (m.revenue / totalRevenue) * 100 : 0,
      qtyPercentage: totalQty > 0 ? (m.qty / totalQty) * 100 : 0
    }))
    .sort((a, b) => b.revenue - a.revenue);
  
  const insights = [];
  
  if (rankedMenus.length > 0) {
    const top = rankedMenus[0];
    insights.push({
      type: 'success',
      title: `"${top.name}" Jadi Andalan!`,
      message: generateTopMenuInsight(top)
    });
    
    // Low performers
    const lowPerformers = rankedMenus.filter(m => m.revenuePercentage < 5 && m.qty < 3);
    if (lowPerformers.length > 0) {
      const menuNames = lowPerformers.map(m => m.name).join(', ');
      insights.push({
        type: 'warning',
        title: `${lowPerformers.length} Menu Kurang Laku`,
        message: generateLowMenuInsight(menuNames, lowPerformers.length)
      });
    }
  }
  
  return {
    menus: rankedMenus,
    totalRevenue,
    totalQty,
    insights
  };
};

// =============================================================================
// KASBON/PIUTANG ANALYSIS
// =============================================================================

export const analyzeKasbon = (kasbonList) => {
  if (!kasbonList || !Array.isArray(kasbonList) || kasbonList.length === 0) {
    return { customers: [], totalPiutang: 0, insights: [], frequentUsers: [], uniqueCustomerCount: 0 };
  }
  
  const byCustomer = {};
  
  kasbonList.forEach(k => {
    const rawName = k.customerName || k.name || '';
    const nameKey = (rawName || '').toLowerCase().trim();
    
    if (!nameKey || nameKey === '' || nameKey === 'tidak diketahui') {
      return;
    }
    
    const displayName = capitalizeWords(rawName);
    
    if (!byCustomer[nameKey]) {
      byCustomer[nameKey] = { 
        name: displayName,
        totalAmount: 0, 
        count: 0, 
        unpaid: 0,
        notes: [],
        lastKasbon: null
      };
    }
    
    byCustomer[nameKey].count += 1;
    byCustomer[nameKey].totalAmount += k.amount || 0;
    
    if (k.status === 'unpaid') {
      byCustomer[nameKey].unpaid += k.amount || 0;
    }
    
    if (k.orderDetails) {
      byCustomer[nameKey].notes.push(k.orderDetails);
    }
    
    if (k.timestamp) {
      try {
        const date = k.timestamp.toDate ? k.timestamp.toDate() : new Date(k.timestamp);
        if (!byCustomer[nameKey].lastKasbon || date > byCustomer[nameKey].lastKasbon) {
          byCustomer[nameKey].lastKasbon = date;
        }
      } catch (e) {
        // Skip invalid timestamp
      }
    }
  });
  
  const customers = Object.values(byCustomer)
    .filter(c => c.unpaid > 0)
    .sort((a, b) => b.unpaid - a.unpaid);
  
  const totalPiutang = customers.reduce((sum, c) => sum + c.unpaid, 0);
  const uniqueCustomerCount = customers.length;
  
  const insights = [];
  
  // Top debtor
  if (customers.length > 0) {
    const top = customers[0];
    insights.push({
      type: 'warning',
      title: `${top.name} - Hutang Terbanyak`,
      message: generateTopKasbonInsight(top)
    });
  }
  
  // Frequent users
  const frequentUsers = customers.filter(c => c.count >= 3);
  if (frequentUsers.length > 0) {
    const names = frequentUsers.map(c => c.name).join(', ');
    insights.push({
      type: 'info',
      title: `${frequentUsers.length} Pelanggan Sering Kasbon`,
      message: generateFrequentKasbonInsight(names, frequentUsers.length)
    });
  }
  
  // High total warning
  if (totalPiutang > 500000) {
    insights.push({
      type: 'danger',
      title: 'Total Hutang Perlu Ditagih!',
      message: generateHighPiutangInsight(totalPiutang, uniqueCustomerCount)
    });
  }
  
  return {
    customers,
    totalPiutang,
    insights,
    frequentUsers,
    uniqueCustomerCount
  };
};

// =============================================================================
// TREND CALCULATION
// =============================================================================

export const calculateTrend = (dataPoints) => {
  if (!dataPoints || !Array.isArray(dataPoints) || dataPoints.length < 2) return 'stable';
  
  const firstHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2));
  const secondHalf = dataPoints.slice(Math.floor(dataPoints.length / 2));
  
  const avgFirst = firstHalf.reduce((s, d) => s + d, 0) / firstHalf.length;
  const avgSecond = secondHalf.reduce((s, d) => s + d, 0) / secondHalf.length;
  
  const diff = ((avgSecond - avgFirst) / (avgFirst || 1)) * 100;
  
  if (diff > 10) return 'increasing';
  if (diff < -10) return 'decreasing';
  return 'stable';
};

// =============================================================================
// GENERATE ALL INSIGHTS
// =============================================================================

export const generateAllInsights = (data) => {
  const { transactions = [], expenses = [], kasbon = [] } = data || {};
  
  const cashflowHealth = analyzeCashflowHealth(transactions, expenses);
  const expensePatterns = detectExpensePatterns(expenses);
  const menuPerformance = analyzeMenuPerformance(transactions);
  const kasbonAnalysis = analyzeKasbon(kasbon);
  
  const allInsights = [];
  
  // Cashflow health insight
  allInsights.push({
    id: 'health-score',
    type: cashflowHealth.status === 'healthy' ? 'success' : 
          cashflowHealth.status === 'warning' ? 'warning' : 'danger',
    priority: cashflowHealth.status === 'danger' ? 1 : 
              cashflowHealth.status === 'warning' ? 2 : 3,
    category: 'cashflow',
    title: `Skor Kesehatan Keuangan: ${cashflowHealth.score}/100`,
    message: cashflowHealth.message,
    metrics: cashflowHealth.metrics
  });
  
  // Expense alerts
  if (expensePatterns.alerts && Array.isArray(expensePatterns.alerts)) {
    expensePatterns.alerts.forEach((alert, idx) => {
      allInsights.push({
        id: `expense-${idx}`,
        type: alert.type,
        priority: alert.type === 'warning' ? 2 : 3,
        category: 'expense',
        title: alert.title,
        message: alert.message
      });
    });
  }
  
  // Menu insights
  if (menuPerformance.insights && Array.isArray(menuPerformance.insights)) {
    menuPerformance.insights.forEach((insight, idx) => {
      allInsights.push({
        id: `menu-${idx}`,
        type: insight.type,
        priority: 3,
        category: 'menu',
        title: insight.title,
        message: insight.message
      });
    });
  }
  
  // Kasbon insights
  if (kasbonAnalysis.insights && Array.isArray(kasbonAnalysis.insights)) {
    kasbonAnalysis.insights.forEach((insight, idx) => {
      allInsights.push({
        id: `kasbon-${idx}`,
        type: insight.type,
        priority: insight.type === 'danger' ? 1 : 2,
        category: 'kasbon',
        title: insight.title,
        message: insight.message
      });
    });
  }
  
  // Sort by priority
  allInsights.sort((a, b) => a.priority - b.priority);
  
  return {
    healthScore: cashflowHealth,
    expenseAnalysis: expensePatterns,
    menuAnalysis: menuPerformance,
    kasbonAnalysis,
    insights: allInsights
  };
};

export default generateAllInsights;
