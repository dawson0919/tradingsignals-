import { useState } from 'react';
import { X, Gift, Coins, Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface DailyRewardModalProps {
  onClose: () => void;
}

export function DailyRewardModal({ onClose }: DailyRewardModalProps) {
  const { profile, canClaimDailyReward, claimDailyReward } = useAuth();
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleClaim = async () => {
    setClaiming(true);
    setMessage('');

    try {
      const result = await claimDailyReward();
      setMessage(result.message);
      setShowSuccess(result.success);

      if (result.success) {
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } catch (error) {
      setMessage('領取失敗，請重試');
    } finally {
      setClaiming(false);
    }
  };

  const getNextClaimTime = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.toLocaleDateString('zh-TW', {
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="border-b border-gray-200 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">每日獎勵</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {canClaimDailyReward ? (
            <div className="text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                <Gift className="w-12 h-12 text-white" />
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                每日登入獎勵
              </h3>
              <p className="text-gray-600 mb-6">
                每日登入即可獲得 50 點數
              </p>

              <div className="bg-gradient-to-r from-orange-50 to-yellow-50 border-2 border-orange-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center space-x-2">
                  <Coins className="w-6 h-6 text-orange-600" />
                  <span className="text-3xl font-bold text-orange-600">+50</span>
                  <span className="text-gray-600">點數</span>
                </div>
              </div>

              {profile && (
                <div className="flex items-center justify-center space-x-4 text-sm text-gray-600 mb-6">
                  <div className="flex items-center space-x-1">
                    <Coins className="w-4 h-4" />
                    <span>目前點數：{profile.points}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>連續登入：{profile.login_streak} 天</span>
                  </div>
                </div>
              )}

              {message && (
                <div className={`mb-4 px-4 py-3 rounded-lg text-sm ${
                  showSuccess
                    ? 'bg-green-50 border border-green-200 text-green-700'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}>
                  {message}
                </div>
              )}

              <button
                onClick={handleClaim}
                disabled={claiming}
                className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3 rounded-lg font-semibold hover:from-orange-700 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
              >
                {claiming ? '領取中...' : '立即領取'}
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Gift className="w-12 h-12 text-gray-400" />
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                今日已領取
              </h3>
              <p className="text-gray-600 mb-6">
                您今天已經領取過每日獎勵了
              </p>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  下次領取時間：{getNextClaimTime()}
                </p>
              </div>

              {profile && (
                <div className="text-sm text-gray-600 mb-6">
                  <div className="flex items-center justify-center space-x-1 mb-2">
                    <Coins className="w-4 h-4" />
                    <span>目前點數：{profile.points}</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>連續登入：{profile.login_streak} 天</span>
                  </div>
                </div>
              )}

              <button
                onClick={onClose}
                className="w-full bg-gray-600 text-white py-3 rounded-lg font-semibold hover:bg-gray-700 transition-colors"
              >
                關閉
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
