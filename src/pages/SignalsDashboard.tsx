import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  Target,
  Zap,
  Crown,
  Shield,
  Eye,
  ArrowUpRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchProducts, fetchStrategiesWithBacktest } from '../lib/tradingService';
import { useAuth } from '../contexts/AuthContext';
import { AuthModal } from '../components/AuthModal';
import type { Tier, Product, StrategyWithBacktest } from '../types/trading';

function TierBadge({ tier }: { tier: Tier }) {
  if (tier === 'advanced') {
    return (
      <span className="flex items-center gap-1 bg-amber-500/15 text-amber-400 px-2.5 py-1 rounded-full text-xs font-semibold">
        <Crown className="w-3 h-3" />
        進階會員
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 bg-blue-500/15 text-blue-400 px-2.5 py-1 rounded-full text-xs font-semibold">
      <Shield className="w-3 h-3" />
      一般會員
    </span>
  );
}

function MiniChart({ data, color }: { data: { date: string; value: number }[]; color: string }) {
  if (!data || data.length < 2) return null;
  const sampled = data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 20)) === 0);
  return (
    <div className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={sampled}>
          <defs>
            <linearGradient id={`mini-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#mini-${color})`}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function SignalBadge({ type }: { type: string }) {
  const config: Record<string, { bg: string; text: string; label: string }> = {
    BUY: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'BUY' },
    SELL: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'SELL' },
    CLOSE: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'CLOSE' },
  };
  const c = config[type] || config.CLOSE;
  return (
    <span className={`${c.bg} ${c.text} px-2 py-0.5 rounded text-xs font-bold tracking-wide`}>
      {c.label}
    </span>
  );
}

function StrategyCard({
  strategy,
  onClickStrategy,
}: {
  strategy: StrategyWithBacktest;
  onClickStrategy: (s: StrategyWithBacktest) => void;
}) {
  const { backtest, latest_signal } = strategy;
  const isPositive = (backtest?.total_return || 0) >= 0;
  const chartColor = isPositive ? '#34d399' : '#f87171';

  return (
    <div
      onClick={() => onClickStrategy(strategy)}
      className="bg-gray-900 border border-gray-800 rounded-2xl p-5 cursor-pointer transition-all hover:border-gray-600 hover:shadow-lg hover:shadow-blue-500/5 group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <h3 className="text-base font-bold text-white truncate">{strategy.name}</h3>
            {latest_signal && <SignalBadge type={latest_signal.signal_type} />}
          </div>
          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">{strategy.description}</p>
        </div>
        <div className="ml-3 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4 text-blue-400" />
          </div>
        </div>
      </div>

      {/* Mini Chart */}
      {backtest && backtest.equity_curve.length > 0 && (
        <div className="mb-3">
          <MiniChart data={backtest.equity_curve} color={chartColor} />
        </div>
      )}

      {/* Performance Metrics */}
      {backtest && (
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="text-center">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">報酬率</p>
            <p className={`text-sm font-bold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
              {isPositive ? '+' : ''}{backtest.total_return}%
            </p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Sharpe</p>
            <p className="text-sm font-bold text-gray-200">{backtest.sharpe_ratio}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">MDD</p>
            <p className="text-sm font-bold text-red-400">{backtest.max_drawdown}%</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">勝率</p>
            <p className="text-sm font-bold text-gray-200">{backtest.win_rate}%</p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-800">
        <span className="text-xs text-gray-600">{strategy.product.symbol}</span>
        <div className="flex items-center gap-1.5 text-blue-400 text-xs font-medium">
          <Eye className="w-3.5 h-3.5" />
          查看完整報告
        </div>
      </div>
    </div>
  );
}

export function SignalsDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [strategies, setStrategies] = useState<StrategyWithBacktest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingStrategyId, setPendingStrategyId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts().then((data) => {
      setProducts(data);
      if (data.length > 0) {
        setSelectedProductId(data[0].id);
      }
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedProductId) return;
    setLoading(true);
    fetchStrategiesWithBacktest(selectedProductId)
      .then(setStrategies)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedProductId]);

  const basicStrategies = strategies.filter((s) => s.tier === 'basic');
  const advancedStrategies = strategies.filter((s) => s.tier === 'advanced');

  const handleClickStrategy = (strategy: StrategyWithBacktest) => {
    if (!user) {
      setPendingStrategyId(strategy.id);
      setShowAuthModal(true);
      return;
    }
    navigate(`/strategy/${strategy.id}?product=${strategy.product.id}`);
  };

  const handleAuthSuccess = () => {
    if (pendingStrategyId) {
      const strategy = strategies.find((s) => s.id === pendingStrategyId);
      if (strategy) {
        navigate(`/strategy/${strategy.id}?product=${strategy.product.id}`);
      }
      setPendingStrategyId(null);
    }
  };

  // Stats
  const allWithBacktest = strategies.filter((s) => s.backtest);
  const bestReturn = allWithBacktest.length > 0
    ? Math.max(...allWithBacktest.map((s) => s.backtest!.total_return))
    : 0;
  const bestWinRate = allWithBacktest.length > 0
    ? Math.max(...allWithBacktest.map((s) => s.backtest!.win_rate))
    : 0;
  const totalSignalsToday = strategies.reduce((acc, s) => {
    if (s.latest_signal) {
      const today = new Date().toDateString();
      if (new Date(s.latest_signal.created_at).toDateString() === today) acc++;
    }
    return acc;
  }, 0);

  if (loading && products.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-900 to-blue-900/30 border border-gray-800 p-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="relative">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            量化交易策略平台
          </h1>
          <p className="text-gray-400 text-base max-w-xl">
            所有策略完全免費，即時查看 BTC / ETH 交易訊號與 365 天回測績效報告
          </p>
        </div>
      </div>

      {/* Product Tabs & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex bg-gray-900 border border-gray-800 rounded-xl p-1">
          {products.map((product) => (
            <button
              key={product.id}
              onClick={() => setSelectedProductId(product.id)}
              className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                product.id === selectedProductId
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {product.symbol}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-gray-400">策略</span>
            <span className="text-sm font-bold text-white">{strategies.length}</span>
          </div>
          <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span className="text-sm text-gray-400">最佳</span>
            <span className="text-sm font-bold text-emerald-400">+{bestReturn}%</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2">
            <Target className="w-4 h-4 text-cyan-400" />
            <span className="text-sm text-gray-400">勝率</span>
            <span className="text-sm font-bold text-cyan-400">{bestWinRate}%</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Basic Strategies */}
          {basicStrategies.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">一般會員策略</h2>
                  <p className="text-xs text-gray-500">基礎技術分析策略，免費使用</p>
                </div>
                <span className="ml-auto bg-emerald-500/15 text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold">
                  FREE
                </span>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {basicStrategies.map((s) => (
                  <StrategyCard
                    key={s.id}
                    strategy={s}
                    onClickStrategy={handleClickStrategy}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Advanced Strategies */}
          {advancedStrategies.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
                  <Crown className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">進階會員策略</h2>
                  <p className="text-xs text-gray-500">AI 與複合策略，免費使用</p>
                </div>
                <span className="ml-auto bg-emerald-500/15 text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold">
                  FREE
                </span>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {advancedStrategies.map((s) => (
                  <StrategyCard
                    key={s.id}
                    strategy={s}
                    onClickStrategy={handleClickStrategy}
                  />
                ))}
              </div>
            </div>
          )}

          {strategies.length === 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-16 text-center">
              <BarChart3 className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">尚無策略資料</p>
            </div>
          )}
        </>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          onClose={() => {
            setShowAuthModal(false);
            setPendingStrategyId(null);
          }}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}
