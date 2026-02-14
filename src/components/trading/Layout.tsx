import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  Settings,
  Users,
  Package,
  Code2,
  Menu,
  X,
  LogOut,
  LogIn,
  Crown,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AuthModal } from '../AuthModal';

export function TradingLayout() {
  const { user, profile, signOut, userTier } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const isAdmin = profile?.is_admin ?? false;

  const navItems = [
    { path: '/signals', label: '策略總覽', icon: BarChart3 },
  ];

  const adminItems = [
    { path: '/admin/strategies', label: '策略管理', icon: Code2 },
    { path: '/admin/products', label: '商品管理', icon: Package },
    { path: '/admin/users', label: '使用者管理', icon: Users },
  ];

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/signals" className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                TradingSignals
              </span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? 'bg-blue-600/20 text-blue-400'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <>
                <div className="w-px h-6 bg-gray-700 mx-2" />
                {adminItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive(item.path)
                        ? 'bg-orange-600/20 text-orange-400'
                        : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                ))}
              </>
            )}
          </nav>

          {/* User Area */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2">
                  {userTier === 'advanced' ? (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-medium">
                      <Crown className="w-3 h-3" /> 進階會員
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-gray-700 text-gray-300 rounded-full text-xs font-medium">
                      <Shield className="w-3 h-3" /> 一般會員
                    </span>
                  )}
                  <span className="text-sm text-gray-400">{profile?.display_name}</span>
                  {isAdmin && (
                    <Link
                      to="/admin/strategies"
                      className="p-1.5 text-gray-500 hover:text-orange-400 transition-colors"
                      title="後台管理"
                    >
                      <Settings className="w-4 h-4" />
                    </Link>
                  )}
                </div>
                <button
                  onClick={() => signOut()}
                  className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
                  title="登出"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                登入 / 註冊
              </button>
            )}
            <button
              className="md:hidden p-2 text-gray-400"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-800 bg-gray-900 px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                  isActive(item.path) ? 'bg-blue-600/20 text-blue-400' : 'text-gray-400'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
            {isAdmin &&
              adminItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                    isActive(item.path) ? 'bg-orange-600/20 text-orange-400' : 'text-gray-400'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              ))}
          </div>
        )}
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </div>
  );
}
