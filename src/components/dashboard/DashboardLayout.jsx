import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { 
  Store01Icon, 
  ShoppingBasket01Icon, 
  Invoice01Icon, 
  ChartHistogramIcon, 
  Logout01Icon,
  Menu01Icon,
  Cancel01Icon,
  Sun01Icon,
  Moon02Icon,
  CreditCardValidationIcon
} from 'hugeicons-react';

const DashboardLayout = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const ALLOWED_EMAILS = [
    'irwanaidy02@gmail.com',
    'irwanaidy08@gmail.com',
    'irwanaidy04@gmail.com',
    'muhammadketsar2@gmail.com',
    'jsdevprofes@gmail.com'
  ];

  useEffect(() => {
    // Check Theme
    const isCurrentlyDark = document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    if (isCurrentlyDark) {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }

    // Check Auth
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        if (ALLOWED_EMAILS.includes(currentUser.email)) {
          setUser(currentUser);
        } else {
          alert('Akses Ditolak: Email Anda tidak terdaftar sebagai Admin.');
          signOut(auth);
          navigate('/login');
        }
      } else {
        navigate('/login');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [navigate]);

  // Dynamic Page Title
  useEffect(() => {
    const path = location.pathname;
    let title = 'Pusaka Rasa - Dashboard';
    
    if (path === '/dashboard') title = 'Kasir (POS) - Pusaka Rasa';
    else if (path.includes('/belanja')) title = 'Belanja Market - Pusaka Rasa';
    else if (path.includes('/laporan')) title = 'Laporan Keuangan - Pusaka Rasa';
    else if (path.includes('/kasbon')) title = 'Manajemen Kasbon - Pusaka Rasa';
    else if (path.includes('/produk')) title = 'Menu & Resep - Pusaka Rasa';

    document.title = title;
  }, [location.pathname]);

  const toggleDarkMode = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark); 
    
    if (newIsDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  const menuItems = [
    { path: '/dashboard', label: 'Kasir (POS)', icon: <Store01Icon size={20} /> },
    { path: '/dashboard/belanja', label: 'Belanja', icon: <ShoppingBasket01Icon size={20} /> },
    { path: '/dashboard/laporan', label: 'Laporan', icon: <Invoice01Icon size={20} /> },
    { path: '/dashboard/kasbon', label: 'Kasbon/Utang', icon: <CreditCardValidationIcon size={20} /> },
    { path: '/dashboard/produk', label: 'Menu & Resep', icon: <ChartHistogramIcon size={20} /> },
  ];

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-500 dark:text-gray-400">Loading Dashboard...</div>;
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex font-sans transition-colors duration-300">
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-300 ease-in-out flex flex-col
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">Pusaka Rasa</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Dashboard Admin</p>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-gray-500 dark:text-gray-400">
              <Cancel01Icon />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.path}
              onClick={() => {
                navigate(item.path);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-semibold'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        {/* User & Utils */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-primary-700 dark:text-primary-300 font-bold text-xs border border-primary-200 dark:border-primary-800">
              A
            </div>
            <div className="text-sm truncate max-w-[140px]">
              <p className="font-medium text-gray-700 dark:text-gray-200">Admin</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={toggleDarkMode}
              className="flex items-center justify-center gap-2 p-2 rounded-lg transition-colors text-sm font-medium border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDark ? <Sun01Icon size={18} /> : <Moon02Icon size={18} />}
              {isDark ? "Light" : "Dark"}
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 p-2 text-red-600 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-sm font-medium"
            >
              <Logout01Icon size={18} /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden transition-colors duration-300">
        {/* Mobile Header */}
        <header className="lg:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between shadow-sm sticky top-0 z-30">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white font-bold">P</div>
             <h1 className="text-lg font-bold text-gray-800 dark:text-white">Pusaka Rasa</h1>
          </div>
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-gray-600 dark:text-gray-300 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <Menu01Icon />
          </button>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-smooth">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
