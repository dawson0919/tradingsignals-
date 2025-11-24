import { useState } from 'react';
import { X, CreditCard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface PurchasePointsModalProps {
  onClose: () => void;
}

const POINT_PACKAGES = [
  { amount: 1000, price: 1000 },
  { amount: 3000, price: 3000 },
  { amount: 5000, price: 5000 },
  { amount: 10000, price: 10000 },
];

export function PurchasePointsModal({ onClose }: PurchasePointsModalProps) {
  const { user, refreshProfile } = useAuth();
  const [selectedPackage, setSelectedPackage] = useState(POINT_PACKAGES[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePurchase = async () => {
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const { data, error: rpcError } = await supabase.rpc('purchase_points', {
        p_user_id: user.id,
        p_amount: selectedPackage.amount,
      });

      if (rpcError) throw rpcError;

      const result = data as { success: boolean; error?: string };

      if (!result.success) {
        throw new Error(result.error || '購買失敗');
      }

      await refreshProfile();
      alert(`成功購買 ${selectedPackage.amount} 點數！`);
      onClose();
    } catch (err: any) {
      console.error('Error purchasing points:', err);
      setError(err.message || '購買失敗，請重試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="border-b border-gray-200 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">購買點數</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-blue-800">
              <CreditCard className="w-4 h-4 inline mr-2" />
              1 點數 = 1 元台幣
            </p>
          </div>

          <div className="space-y-3">
            {POINT_PACKAGES.map((pkg) => (
              <button
                key={pkg.amount}
                onClick={() => setSelectedPackage(pkg)}
                className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                  selectedPackage.amount === pkg.amount
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      {pkg.amount.toLocaleString()} 點數
                    </p>
                    <p className="text-sm text-gray-600">
                      NT$ {pkg.price.toLocaleString()}
                    </p>
                  </div>
                  {selectedPackage.amount === pkg.amount && (
                    <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="border-t border-gray-200 pt-4 mt-6">
            <div className="flex justify-between items-center mb-4">
              <span className="text-gray-600">總金額</span>
              <span className="text-2xl font-bold text-gray-900">
                NT$ {selectedPackage.price.toLocaleString()}
              </span>
            </div>

            <button
              onClick={handlePurchase}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '處理中...' : '確認購買'}
            </button>

            <p className="text-xs text-gray-500 text-center mt-3">
              此為示範功能，實際環境需整合第三方支付
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
