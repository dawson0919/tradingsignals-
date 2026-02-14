import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Play,
  Code2,
  X,
  Check,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import {
  fetchAllStrategies,
  fetchBacktestCounts,
  createStrategy,
  updateStrategy,
  deleteStrategy as deleteStrategyApi,
} from '../../lib/tradingService';
import {
  parsePineScript,
  generateBacktestFromPineScript,
  generateSignalsFromPineScript,
} from '../../lib/pinescriptParser';
import { supabase } from '../../lib/supabase';
import type { Strategy, Tier } from '../../types/trading';

export function AdminStrategies() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [backtestCounts, setBacktestCounts] = useState<Map<string, number>>(new Map());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [backtestRunning, setBacktestRunning] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewCodeId, setViewCodeId] = useState<string | null>(null);
  const [viewCodeContent, setViewCodeContent] = useState('');

  const loadData = async () => {
    try {
      const [strats, counts] = await Promise.all([
        fetchAllStrategies(),
        fetchBacktestCounts(),
      ]);
      setStrategies(strats);
      setBacktestCounts(counts);
    } catch (err) {
      console.error('Error loading strategies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const runBacktest = async (strategyId: string) => {
    setBacktestRunning(strategyId);

    try {
      // Get strategy code from strategy_versions
      const { data: versionData } = await supabase
        .from('strategy_versions')
        .select('code_content')
        .eq('strategy_id', strategyId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const code = versionData?.code_content || '';
      if (!code) {
        alert('此策略尚未上傳 PineScript 程式碼');
        setBacktestRunning(null);
        return;
      }

      // Get active products
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true);

      if (!products || products.length === 0) {
        alert('尚無可用商品');
        setBacktestRunning(null);
        return;
      }

      const basePrices: Record<string, number> = {
        'BTC/USDT': 97500,
        'ETH/USDT': 3650,
      };

      // Generate and save backtest + signals for each product
      for (const product of products) {
        const backtest = generateBacktestFromPineScript(strategyId, product.id, code);
        const basePrice = basePrices[product.symbol] || 50000;
        const signals = generateSignalsFromPineScript(strategyId, product.id, code, basePrice);

        // Save backtest
        await supabase.from('backtest_results').insert({
          strategy_id: strategyId,
          product_id: product.id,
          start_date: backtest.start_date,
          end_date: backtest.end_date,
          total_return: backtest.total_return,
          annual_return: backtest.annual_return,
          sharpe_ratio: backtest.sharpe_ratio,
          max_drawdown: backtest.max_drawdown,
          win_rate: backtest.win_rate,
          profit_factor: backtest.profit_factor,
          total_trades: backtest.total_trades,
          calmar_ratio: backtest.calmar_ratio,
          equity_curve: backtest.equity_curve,
          executed_at: backtest.executed_at,
        });

        // Save signals
        for (const signal of signals) {
          await supabase.from('signals').insert({
            strategy_id: strategyId,
            product_id: product.id,
            signal_type: signal.signal_type,
            price: signal.price,
            confidence: signal.confidence,
            created_at: signal.created_at,
          });
        }
      }

      await loadData();
      alert('回測完成！已產生所有商品的回測結果與交易訊號。');
    } catch (err) {
      console.error('Error running backtest:', err);
      alert('回測執行失敗，請確認資料庫連線');
    } finally {
      setBacktestRunning(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('確定要刪除此策略？')) return;
    try {
      await deleteStrategyApi(id);
      setStrategies(strategies.filter((s) => s.id !== id));
    } catch (err) {
      console.error('Error deleting strategy:', err);
      alert('刪除失敗');
    }
  };

  const handleSave = async (data: { name: string; description: string; tier: Tier; pinescriptCode: string }) => {
    try {
      let strategyId = editingId;

      if (editingId) {
        await updateStrategy(editingId, { name: data.name, description: data.description, tier: data.tier });
      } else {
        const newStrategy = await createStrategy({ name: data.name, description: data.description, tier: data.tier });
        strategyId = newStrategy.id;
      }

      // Save PineScript code
      if (data.pinescriptCode.trim() && strategyId) {
        await supabase.from('strategy_versions').insert({
          strategy_id: strategyId,
          version: 1,
          code_content: data.pinescriptCode,
        });
      }

      setShowAddModal(false);
      setEditingId(null);
      await loadData();
    } catch (err) {
      console.error('Error saving strategy:', err);
      alert('儲存失敗');
    }
  };

  const handleViewCode = async (strategyId: string) => {
    const { data } = await supabase
      .from('strategy_versions')
      .select('code_content')
      .eq('strategy_id', strategyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    setViewCodeContent(data?.code_content || '(尚未上傳程式碼)');
    setViewCodeId(strategyId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">策略管理</h1>
          <p className="text-gray-500 text-sm mt-1">新增策略時貼上 PineScript 程式碼，系統會自動運算並產出交易訊號</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors"
        >
          <Plus className="w-4 h-4" /> 新增策略
        </button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 border-b border-gray-800 bg-gray-900/50">
              <th className="text-left py-4 px-4 font-medium">策略名稱</th>
              <th className="text-left py-4 px-4 font-medium">等級</th>
              <th className="text-left py-4 px-4 font-medium">狀態</th>
              <th className="text-left py-4 px-4 font-medium">已回測商品</th>
              <th className="text-left py-4 px-4 font-medium">建立時間</th>
              <th className="text-right py-4 px-4 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {strategies.map((strategy) => {
              const btCount = backtestCounts.get(strategy.id) || 0;
              const isRunning = backtestRunning === strategy.id;

              return (
                <tr key={strategy.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-gray-200 font-medium">{strategy.name}</p>
                      <p className="text-gray-600 text-xs mt-0.5 line-clamp-1">{strategy.description}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      strategy.tier === 'advanced' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {strategy.tier === 'advanced' ? '進階' : '基礎'}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    {strategy.is_active ? (
                      <span className="flex items-center gap-1 text-emerald-400 text-xs"><Check className="w-3 h-3" /> 啟用中</span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-500 text-xs"><AlertCircle className="w-3 h-3" /> 已停用</span>
                    )}
                  </td>
                  <td className="py-4 px-4"><span className="text-gray-400">{btCount} 組</span></td>
                  <td className="py-4 px-4 text-gray-500">{new Date(strategy.created_at).toLocaleDateString('zh-TW')}</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => runBacktest(strategy.id)} disabled={isRunning}
                        className={`p-2 rounded-lg transition-colors ${isRunning ? 'text-blue-400 bg-blue-600/20 animate-pulse' : 'text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/10'}`}
                        title="執行回測 & 產出訊號">
                        {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleViewCode(strategy.id)} className="p-2 text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors" title="檢視程式碼">
                        <Code2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setEditingId(strategy.id)} className="p-2 text-gray-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors" title="編輯">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(strategy.id)} className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="刪除">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {strategies.length === 0 && (
              <tr><td colSpan={6} className="py-12 text-center text-gray-600">尚無策略資料，點擊「新增策略」開始</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingId) && (
        <StrategyModal
          strategy={editingId ? strategies.find((s) => s.id === editingId) : undefined}
          onClose={() => { setShowAddModal(false); setEditingId(null); }}
          onSave={handleSave}
        />
      )}

      {/* View Code Modal */}
      {viewCodeId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-cyan-400" /> PineScript 程式碼
              </h3>
              <button onClick={() => setViewCodeId(null)} className="p-1 text-gray-500 hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-auto flex-1">
              <pre className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-sm text-gray-300 font-mono whitespace-pre-wrap overflow-x-auto">
                {viewCodeContent}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StrategyModal({
  strategy,
  onClose,
  onSave,
}: {
  strategy?: Strategy;
  onClose: () => void;
  onSave: (data: { name: string; description: string; tier: Tier; pinescriptCode: string }) => void;
}) {
  const [name, setName] = useState(strategy?.name || '');
  const [description, setDescription] = useState(strategy?.description || '');
  const [tier, setTier] = useState<Tier>(strategy?.tier || 'basic');
  const [pinescriptCode, setPinescriptCode] = useState('');
  const [parsed, setParsed] = useState<ReturnType<typeof parsePineScript> | null>(null);
  const [saving, setSaving] = useState(false);

  // Auto-parse PineScript when code changes
  const handleCodeChange = (code: string) => {
    setPinescriptCode(code);
    if (code.trim().length > 20) {
      const result = parsePineScript(code);
      setParsed(result);
      // Auto-fill name and description if empty
      if (!name || name === '自訂策略') {
        setName(result.name);
      }
      if (!description) {
        setDescription(result.description);
      }
    } else {
      setParsed(null);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    await onSave({ name, description, tier, pinescriptCode });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <h3 className="text-lg font-semibold text-white">{strategy ? '編輯策略' : '新增策略'}</h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* PineScript Code Input - Primary */}
          <div>
            <label className="block text-sm text-gray-300 mb-1.5 font-medium flex items-center gap-2">
              <Code2 className="w-4 h-4 text-cyan-400" />
              貼上 PineScript 程式碼
            </label>
            <textarea
              value={pinescriptCode}
              onChange={(e) => handleCodeChange(e.target.value)}
              rows={12}
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-green-400 text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              placeholder={`// 貼上你的 PineScript 程式碼\n//@version=5\nstrategy("My Strategy", overlay=true)\n\n// 系統會自動解析策略名稱、指標、進出場條件\n// 並產生 365 天回測報告與交易訊號`}
            />
          </div>

          {/* Parsed Info */}
          {parsed && (
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" />
                程式碼解析成功
              </div>
              {parsed.indicators.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-xs text-gray-500">偵測到指標：</span>
                  {parsed.indicators.map((ind) => (
                    <span key={ind} className="px-2 py-0.5 bg-blue-500/15 text-blue-400 rounded text-xs">
                      {ind}
                    </span>
                  ))}
                </div>
              )}
              {parsed.entryConditions.length > 0 && (
                <p className="text-xs text-gray-500">
                  <Zap className="w-3 h-3 inline text-emerald-400 mr-1" />
                  偵測到 {parsed.entryConditions.length} 個進場條件、{parsed.exitConditions.length} 個出場條件
                </p>
              )}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略名稱</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="自動從程式碼解析，或手動輸入" />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略描述</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              placeholder="自動從程式碼解析，或手動輸入" />
          </div>

          {/* Tier */}
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略分類</label>
            <div className="flex gap-3">
              <button onClick={() => setTier('basic')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${tier === 'basic' ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                一般會員策略
              </button>
              <button onClick={() => setTier('advanced')} className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${tier === 'advanced' ? 'bg-amber-600/20 border-amber-500 text-amber-400' : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                進階會員策略
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 p-5 border-t border-gray-800">
          <p className="text-xs text-gray-600">儲存後可點擊「執行回測」產出 365 天回測報告</p>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-4 py-2 text-gray-400 text-sm hover:text-gray-200 transition-colors">取消</button>
            <button
              onClick={handleSubmit}
              disabled={!name.trim() || saving}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {strategy ? '儲存變更' : '建立策略'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
