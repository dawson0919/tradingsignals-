import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SignalsDashboard } from './pages/SignalsDashboard';
import { StrategyDetail } from './pages/StrategyDetail';
import { AdminStrategies } from './pages/admin/AdminStrategies';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminUsers } from './pages/admin/AdminUsers';
import { TradingLayout } from './components/trading/Layout';

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<TradingLayout />}>
        <Route path="/" element={<SignalsDashboard />} />
        <Route path="/signals" element={<SignalsDashboard />} />
        <Route path="/strategy/:id" element={<StrategyDetail />} />
        <Route path="/admin/strategies" element={<AdminStrategies />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/users" element={<AdminUsers />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
