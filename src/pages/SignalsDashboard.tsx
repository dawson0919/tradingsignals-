import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  ArrowRightCircle,
  Lock,
  Activity,
  BarChart3,
  Target,
  Zap,
} from 'lucide-react';
import { fetchProducts, fetchStrategiesWithBacktest } from '../lib/tradingService';
import { useAuth } from '../contexts/AuthContext';
import type { Tier, Product, StrategyWithBacktest } from '../types/trading';

function SignalBadge({ type }: { type: string }) {
  const config: Record<string, { bg: string; text: string; label: string }> = {
    BUY: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'BUY' },
    SELL: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'SELL' },
    CLOSE: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'CLOSE' },
  };
  const c = config[type] || config.CLOSE;
  return (
    <span className={`${c.bg} ${c.text} px-2.5 py-1 rounded-md text-xs font-bold tracking-wide`}>
      {c.label}
    </span>
  );
}

function TierBadge({ tier }: { tier: Tier }) {
  if (tier === 'advanced') {
    return (
      <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-xs font-medium">
        進階
      </span>
    );
  }
  return (
    <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-xs font-medium">
      基礎
    </span>
  );
}

function StrategyCard({
  strategy,
  locked,
}: {
  strategy: StrategyWithBacktest;
  locked: boolean;
}) {
  const { backtest, latest_signal } = strategy;

  return (
    <div
      className={`bg-gray-900 border rounded-xl p-5 transition-all hover:border-gray-600 ${
        locked ? 'border-gray-800 opacity-75' : 'border-gray-800'
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-gray-100">{strategy.name}</h3>
            <TierBadge tier={strategy.tier} />
          </div>
          <p className="text-sm text-gray-500 line-clamp-1">{strategy.description}</p>
        </div>
        {latest_signal && !locked && <SignalBadge type={latest_signal.signal_type} />}
        {locked && (
          <div className="flex items-center gap-1 text-gray-500">
            <Lock className="w-4 h-4" />
            <span className="text-xs">升級解鎖</span>
          </div>
        )}
      </div>

      {locked ? (
        <div className="bg-gray-800/50 rounded-lg p-6 text-center">
          <Lock className="w-8 h-8 text-gray-600 mx-auto mb-2" />
          <p className="text-sm text-gray-500 mb-3">此策略僅限進階會員查看</p>
          <button className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-500 transition-colors">
            升級為進階會員
          </button>
        </div>
      ) : (
        <>
          {backtest && (
            <div className="grid grid-cols-4 gap-3 mb-4">
              <div className="bg-gray-800/50 rounded-lg p-2.5 text-center">
                <p className="text-xs text-gray-500 mb-0.5">總報酬</p>
                <p className={`text-sm font-bold ${backtest.total_return >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {backtest.total_return >= 0 ? '+' : ''}{backtest.total_return}%
                </p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2.5 text-center">
                <p className="text-xs text-gray-500 mb-0.5">Sharpe</p>
                <p className="text-sm font-bold text-gray-200">{backtest.sharpe_ratio}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2.5 text-center">
                <p className="text-xs text-gray-500 mb-0.5">MDD</p>
                <p className="text-sm font-bold text-red-400">{backtest.max_drawdown}%</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-2.5 text-center">
                <p className="text-xs text-gray-500 mb-0.5">勝率</p>
                <p className="text-sm font-bold text-gray-200">{backtest.win_rate}%</p>
              </div>
            </div>
          )}

          {latest_signal && (
            <div className="flex items-center justify-between text-sm mb-4">
              <div className="flex items-center gap-2 text-gray-400">
                <Activity className="w-4 h-4" />
                <span>
                  最新訊號: ${latest_signal.price.toLocaleString()} / 信心度{' '}
                  {Math.round(latest_signal.confidence * 100)}%
                </span>
              </div>
              <span className="text-xs text-gray-600">
                {new Date(latest_signal.created_at).toLocaleDateString('zh-TW')}
              </span>
            </div>
          )}

          <Link
            to={`/strategy/${strategy.id}?product=${strategy.product.id}`}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600/20 text-blue-400 rounded-lg text-sm font-medium hover:bg-blue-600/30 transition-colors"
          >
            查看詳情
            <ArrowRightCircle className="w-4 h-4" />
          </Link>
        </>
      )}
    </div>
  );
}

export function SignalsDashboard() {
  const { userTier } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [strategies, setStrategies] = useState<StrategyWithBacktest[]>([]);
  const [loading, setLoading] = useState(true);

  // 載入商品列表
  useEffect(() => {
    fetchProducts().then((data) => {
      setProducts(data);
      if (data.length > 0) {
        setSelectedProductId(data[0].id);
      }
    }).catch(console.error);
  }, []);

  // 載入策略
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

  const ranked = [...strategies]
    .filter((s) => s.backtest && (s.tier === 'basic' || userTier === 'advanced'))
    .sort((a, b) => (b.backtest?.total_return || 0) - (a.backtest?.total_return || 0));

  const selectedProduct = products.find((p) => p.id === selectedProductId);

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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">訊號儀表板</h1>
          <p className="text-gray-500 text-sm mt-1">即時查看各策略的交易訊號與績效表現</p>
        </div>
        <div className="flex bg-gray-900 border border-gray-800 rounded-lg p-1">
          {products.map((product) => (
            <button
              key={product.id}
              onClick={() => setSelectedProductId(product.id)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                product.id === selectedProductId
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {product.symbol}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <BarChart3 className="w-4 h-4" /><span className="text-xs">活躍策略</span>
          </div>
          <p className="text-2xl font-bold text-white">{strategies.length}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Zap className="w-4 h-4" /><span className="text-xs">今日訊號</span>
          </div>
          <p className="text-2xl font-bold text-white">{totalSignalsToday}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <TrendingUp className="w-4 h-4" /><span className="text-xs">最佳策略報酬</span>
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            +{ranked[0]?.backtest?.total_return || 0}%
          </p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Target className="w-4 h-4" /><span className="text-xs">最高勝率</span>
          </div>
          <p className="text-2xl font-bold text-blue-400">
            {strategies.length > 0 ? Math.max(...strategies.map((s) => s.backtest?.win_rate || 0)) : 0}%
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Ranking */}
          {ranked.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                {selectedProduct?.symbol} 策略績效排行
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-800">
                      <th className="text-left py-3 px-2 font-medium">#</th>
                      <th className="text-left py-3 px-2 font-medium">策略名稱</th>
                      <th className="text-left py-3 px-2 font-medium">等級</th>
                      <th className="text-right py-3 px-2 font-medium">總報酬</th>
                      <th className="text-right py-3 px-2 font-medium">年化報酬</th>
                      <th className="text-right py-3 px-2 font-medium">Sharpe</th>
                      <th className="text-right py-3 px-2 font-medium">MDD</th>
                      <th className="text-right py-3 px-2 font-medium">勝率</th>
                      <th className="text-right py-3 px-2 font-medium">交易次數</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((s, i) => (
                      <tr key={s.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                        <td className="py-3 px-2">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            i === 0 ? 'bg-amber-500/20 text-amber-400' : i === 1 ? 'bg-gray-400/20 text-gray-300' : i === 2 ? 'bg-orange-500/20 text-orange-400' : 'bg-gray-800 text-gray-500'
                          }`}>{i + 1}</span>
                        </td>
                        <td className="py-3 px-2">
                          <Link to={`/strategy/${s.id}?product=${selectedProductId}`} className="text-blue-400 hover:text-blue-300 font-medium">{s.name}</Link>
                        </td>
                        <td className="py-3 px-2"><TierBadge tier={s.tier} /></td>
                        <td className="py-3 px-2 text-right">
                          <span className={`font-medium ${(s.backtest?.total_return || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {(s.backtest?.total_return || 0) >= 0 ? '+' : ''}{s.backtest?.total_return}%
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right text-gray-300">{s.backtest?.annual_return}%</td>
                        <td className="py-3 px-2 text-right text-gray-300">{s.backtest?.sharpe_ratio}</td>
                        <td className="py-3 px-2 text-right text-red-400">{s.backtest?.max_drawdown}%</td>
                        <td className="py-3 px-2 text-right text-gray-300">{s.backtest?.win_rate}%</td>
                        <td className="py-3 px-2 text-right text-gray-300">{s.backtest?.total_trades}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Basic */}
          {basicStrategies.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-400" /> 基礎策略
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {basicStrategies.map((s) => (
                  <StrategyCard key={s.id} strategy={s} locked={false} />
                ))}
              </div>
            </div>
          )}

          {/* Advanced */}
          {advancedStrategies.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-amber-400" /> 進階策略
                {userTier === 'basic' && <span className="text-xs text-gray-500 font-normal">(需升級解鎖)</span>}
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {advancedStrategies.map((s) => (
                  <StrategyCard key={s.id} strategy={s} locked={userTier === 'basic'} />
                ))}
              </div>
            </div>
          )}

          {strategies.length === 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
              <BarChart3 className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">尚無策略資料</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
