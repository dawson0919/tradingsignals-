import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart3,
  Target,
  Activity,
  Percent,
  Hash,
  Clock,
  Layers,
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import {
  fetchStrategyById,
  fetchProducts,
  fetchBacktestForStrategyProduct,
  fetchSignals,
} from '../lib/tradingService';
import { useAuth } from '../contexts/AuthContext';
import { AuthModal } from '../components/AuthModal';
import type { Strategy, Product, BacktestResult, Signal } from '../types/trading';

function KpiCard({
  label,
  value,
  icon: Icon,
  color = 'text-gray-200',
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color?: string;
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <div className="flex items-center gap-2 text-gray-500 mb-2">
        <Icon className="w-4 h-4" />
        <span className="text-xs">{label}</span>
      </div>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

function SignalTypeBadge({ type }: { type: string }) {
  const config: Record<string, { bg: string; text: string }> = {
    BUY: { bg: 'bg-emerald-500/20', text: 'text-emerald-400' },
    SELL: { bg: 'bg-red-500/20', text: 'text-red-400' },
    CLOSE: { bg: 'bg-yellow-500/20', text: 'text-yellow-400' },
  };
  const c = config[type] || config.CLOSE;
  return (
    <span className={`${c.bg} ${c.text} px-2.5 py-1 rounded-md text-xs font-bold`}>{type}</span>
  );
}

export function StrategyDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('product') || '';
  const { user } = useAuth();
  const navigate = useNavigate();

  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [backtest, setBacktest] = useState<BacktestResult | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!id) return;
    setLoading(true);

    Promise.all([
      fetchStrategyById(id),
      fetchProducts(),
      productId ? fetchBacktestForStrategyProduct(id, productId) : Promise.resolve(null),
      productId ? fetchSignals(id, productId) : Promise.resolve([]),
    ])
      .then(([strat, prods, bt, sigs]) => {
        setStrategy(strat);
        setProduct(prods.find((p) => p.id === productId) || prods[0] || null);
        setBacktest(bt);
        setSignals(sigs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, productId, user]);

  if (showAuthModal && !user) {
    return (
      <div className="py-20">
        <AuthModal
          onClose={() => navigate('/signals')}
          onSuccess={() => setShowAuthModal(false)}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!strategy || !product) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">找不到該策略</p>
        <Link to="/signals" className="text-blue-400 hover:text-blue-300 mt-2 inline-block">
          返回首頁
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/signals" className="flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors text-sm">
        <ArrowLeft className="w-4 h-4" /> 返回策略列表
      </Link>

      {/* Strategy Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-white">{strategy.name}</h1>
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                strategy.tier === 'advanced' ? 'bg-amber-500/15 text-amber-400' : 'bg-blue-500/15 text-blue-400'
              }`}>
                {strategy.tier === 'advanced' ? '進階會員' : '一般會員'}
              </span>
              <span className="bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-full text-xs font-semibold">
                FREE
              </span>
            </div>
            <p className="text-gray-400 text-sm">{strategy.description}</p>
          </div>
          <span className="px-4 py-2 bg-gray-800 rounded-lg font-medium text-gray-300 text-sm">
            {product.symbol}
          </span>
        </div>
      </div>

      {/* 365 Day Backtest Title */}
      {backtest && (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
            <Layers className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">365 天長線回測報告</h2>
            <p className="text-xs text-gray-500">回測區間: {backtest.start_date} ~ {backtest.end_date}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      {backtest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard label="總報酬率" value={`${backtest.total_return >= 0 ? '+' : ''}${backtest.total_return}%`} icon={TrendingUp} color={backtest.total_return >= 0 ? 'text-emerald-400' : 'text-red-400'} />
          <KpiCard label="年化報酬率" value={`${backtest.annual_return}%`} icon={Percent} color={backtest.annual_return >= 0 ? 'text-emerald-400' : 'text-red-400'} />
          <KpiCard label="Sharpe Ratio" value={`${backtest.sharpe_ratio}`} icon={BarChart3} />
          <KpiCard label="最大回撤 (MDD)" value={`${backtest.max_drawdown}%`} icon={TrendingDown} color="text-red-400" />
          <KpiCard label="勝率" value={`${backtest.win_rate}%`} icon={Target} />
          <KpiCard label="獲利因子" value={`${backtest.profit_factor}`} icon={Activity} />
          <KpiCard label="總交易次數" value={`${backtest.total_trades}`} icon={Hash} />
          <KpiCard label="Calmar Ratio" value={`${backtest.calmar_ratio}`} icon={BarChart3} />
        </div>
      )}

      {/* Equity Curve */}
      {backtest && backtest.equity_curve.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" /> 權益曲線 (365 天)
          </h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={backtest.equity_curve}>
                <defs>
                  <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px', color: '#f3f4f6' }}
                  formatter={(value: number | undefined) => [`$${(value ?? 0).toLocaleString()}`, '淨值']}
                />
                <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fill="url(#equityGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
            <span>{backtest.start_date}</span>
            <span>{backtest.end_date}</span>
          </div>
        </div>
      )}

      {/* Signals Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400" /> 歷史交易訊號
        </h2>
        {signals.length === 0 ? (
          <p className="text-gray-600 text-center py-8">尚無訊號資料</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 border-b border-gray-800">
                  <th className="text-left py-3 px-3 font-medium">時間</th>
                  <th className="text-left py-3 px-3 font-medium">訊號</th>
                  <th className="text-right py-3 px-3 font-medium">價格</th>
                  <th className="text-right py-3 px-3 font-medium">信心度</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((signal) => (
                  <tr key={signal.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 px-3 text-gray-400">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(signal.created_at).toLocaleString('zh-TW', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="py-3 px-3"><SignalTypeBadge type={signal.signal_type} /></td>
                    <td className="py-3 px-3 text-right text-gray-200 font-mono">${signal.price.toLocaleString()}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${signal.confidence >= 0.8 ? 'bg-emerald-500' : signal.confidence >= 0.6 ? 'bg-blue-500' : 'bg-yellow-500'}`} style={{ width: `${signal.confidence * 100}%` }} />
                        </div>
                        <span className="text-gray-400 text-xs w-8 text-right">{Math.round(signal.confidence * 100)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Backtest Info */}
      {backtest && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-400" /> 回測資訊
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">回測區間</span>
              <p className="text-gray-300 mt-1">{backtest.start_date} ~ {backtest.end_date}</p>
            </div>
            <div>
              <span className="text-gray-500">執行時間</span>
              <p className="text-gray-300 mt-1">{new Date(backtest.executed_at).toLocaleString('zh-TW')}</p>
            </div>
            <div>
              <span className="text-gray-500">商品</span>
              <p className="text-gray-300 mt-1">{product.symbol}</p>
            </div>
            <div>
              <span className="text-gray-500">策略等級</span>
              <p className="text-gray-300 mt-1">{strategy.tier === 'advanced' ? '進階會員' : '一般會員'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
