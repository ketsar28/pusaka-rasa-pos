import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './components/LoginPage';
import DashboardLayout from './components/dashboard/DashboardLayout';
import POSPage from './components/dashboard/POSPage';
import ProductManager from './components/dashboard/ProductManager';
import ShoppingListPage from './components/dashboard/ShoppingListPage';
import FinancialReport from './components/dashboard/FinancialReport';
import KasbonPage from './components/dashboard/KasbonPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* Protected Dashboard Routes */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<POSPage />} />
          <Route path="produk" element={<ProductManager />} />
          <Route path="belanja" element={<ShoppingListPage />} />
          <Route path="laporan" element={<FinancialReport />} />
          <Route path="kasbon" element={<KasbonPage />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
