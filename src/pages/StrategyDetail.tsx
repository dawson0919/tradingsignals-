import { useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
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
  Lock,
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
  mockStrategies,
  mockProducts,
  mockBacktestResults,
  getSignalsForStrategy,
} from '../data/mockData';
import type { Tier } from '../types/trading';

const USER_TIER: Tier = 'basic';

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
  const productId = searchParams.get('product') || 'p1';

  const strategy = mockStrategies.find((s) => s.id === id);
  const product = mockProducts.find((p) => p.id === productId);
  const backtest = mockBacktestResults.find(
    (bt) => bt.strategy_id === id && bt.product_id === productId,
  );
  const signals = useMemo(() => getSignalsForStrategy(id || '', productId), [id, productId]);

  if (!strategy || !product) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">找不到該策略</p>
        <Link to="/signals" className="text-blue-400 hover:text-blue-300 mt-2 inline-block">
          返回儀表板
        </Link>
      </div>
    );
  }

  const locked = strategy.tier === 'advanced' && USER_TIER === 'basic';

  if (locked) {
    return (
      <div className="space-y-6">
        <Link
          to="/signals"
          className="flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          返回儀表板
        </Link>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <Lock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">{strategy.name}</h2>
          <p className="text-gray-500 mb-6">此策略僅限進階會員查看完整報告與訊號</p>
          <button className="px-6 py-3 bg-amber-600 text-white rounded-lg font-medium hover:bg-amber-500 transition-colors">
            升級為進階會員
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        to="/signals"
        className="flex items-center gap-2 text-gray-400 hover:text-gray-200 transition-colors text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        返回儀表板
      </Link>

      {/* Strategy Header */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-white">{strategy.name}</h1>
              <span
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  strategy.tier === 'advanced'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-blue-500/20 text-blue-400'
                }`}
              >
                {strategy.tier === 'advanced' ? '進階' : '基礎'}
              </span>
            </div>
            <p className="text-gray-400 text-sm">{strategy.description}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className="px-3 py-1.5 bg-gray-800 rounded-lg font-medium text-gray-300">
              {product.symbol}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      {backtest && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard
            label="總報酬率"
            value={`${backtest.total_return >= 0 ? '+' : ''}${backtest.total_return}%`}
            icon={TrendingUp}
            color={backtest.total_return >= 0 ? 'text-emerald-400' : 'text-red-400'}
          />
          <KpiCard
            label="年化報酬率"
            value={`${backtest.annual_return}%`}
            icon={Percent}
            color={backtest.annual_return >= 0 ? 'text-emerald-400' : 'text-red-400'}
          />
          <KpiCard label="Sharpe Ratio" value={`${backtest.sharpe_ratio}`} icon={BarChart3} />
          <KpiCard
            label="最大回撤 (MDD)"
            value={`${backtest.max_drawdown}%`}
            icon={TrendingDown}
            color="text-red-400"
          />
          <KpiCard label="勝率" value={`${backtest.win_rate}%`} icon={Target} />
          <KpiCard
            label="獲利因子"
            value={`${backtest.profit_factor}`}
            icon={Activity}
          />
          <KpiCard label="總交易次數" value={`${backtest.total_trades}`} icon={Hash} />
          <KpiCard label="Calmar Ratio" value={`${backtest.calmar_ratio}`} icon={BarChart3} />
        </div>
      )}

      {/* Equity Curve */}
      {backtest && backtest.equity_curve.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            權益曲線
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
                <XAxis
                  dataKey="date"
                  stroke="#6b7280"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis
                  stroke="#6b7280"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#f3f4f6',
                  }}
                  formatter={(value: number | undefined) => [`$${(value ?? 0).toLocaleString()}`, '淨值']}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#equityGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
            <span>{backtest.start_date}</span>
            <span>{backtest.end_date}</span>
          </div>
        </div>
      )}

      {/* Signal History */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400" />
          歷史訊號
        </h2>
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
                <tr
                  key={signal.id}
                  className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                >
                  <td className="py-3 px-3 text-gray-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(signal.created_at).toLocaleString('zh-TW', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <SignalTypeBadge type={signal.signal_type} />
                  </td>
                  <td className="py-3 px-3 text-right text-gray-200 font-mono">
                    ${signal.price.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            signal.confidence >= 0.8
                              ? 'bg-emerald-500'
                              : signal.confidence >= 0.6
                                ? 'bg-blue-500'
                                : 'bg-yellow-500'
                          }`}
                          style={{ width: `${signal.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-gray-400 text-xs w-8 text-right">
                        {Math.round(signal.confidence * 100)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Backtest Info */}
      {backtest && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-3">回測資訊</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">回測區間</span>
              <p className="text-gray-300 mt-1">
                {backtest.start_date} ~ {backtest.end_date}
              </p>
            </div>
            <div>
              <span className="text-gray-500">執行時間</span>
              <p className="text-gray-300 mt-1">
                {new Date(backtest.executed_at).toLocaleString('zh-TW')}
              </p>
            </div>
            <div>
              <span className="text-gray-500">商品</span>
              <p className="text-gray-300 mt-1">{product.symbol}</p>
            </div>
            <div>
              <span className="text-gray-500">策略等級</span>
              <p className="text-gray-300 mt-1">
                {strategy.tier === 'advanced' ? '進階' : '基礎'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
