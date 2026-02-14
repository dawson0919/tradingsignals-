import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Play,
  Code2,
  Upload,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { mockStrategies, mockBacktestResults } from '../../data/mockData';
import type { Strategy, Tier } from '../../types/trading';

export function AdminStrategies() {
  const [strategies, setStrategies] = useState<Strategy[]>(mockStrategies);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [backtestRunning, setBacktestRunning] = useState<string | null>(null);

  // 模擬執行回測
  const runBacktest = (strategyId: string) => {
    setBacktestRunning(strategyId);
    setTimeout(() => {
      setBacktestRunning(null);
      alert('回測完成！結果已更新。');
    }, 3000);
  };

  const deleteStrategy = (id: string) => {
    if (confirm('確定要刪除此策略？')) {
      setStrategies(strategies.filter((s) => s.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">策略管理</h1>
          <p className="text-gray-500 text-sm mt-1">管理交易策略、上傳程式碼、執行回測</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors"
        >
          <Plus className="w-4 h-4" />
          新增策略
        </button>
      </div>

      {/* Strategy List */}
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
              const backtestCount = mockBacktestResults.filter(
                (bt) => bt.strategy_id === strategy.id,
              ).length;
              const isRunning = backtestRunning === strategy.id;

              return (
                <tr
                  key={strategy.id}
                  className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                >
                  <td className="py-4 px-4">
                    <div>
                      <p className="text-gray-200 font-medium">{strategy.name}</p>
                      <p className="text-gray-600 text-xs mt-0.5 line-clamp-1">
                        {strategy.description}
                      </p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        strategy.tier === 'advanced'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      {strategy.tier === 'advanced' ? '進階' : '基礎'}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    {strategy.is_active ? (
                      <span className="flex items-center gap-1 text-emerald-400 text-xs">
                        <Check className="w-3 h-3" /> 啟用中
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-gray-500 text-xs">
                        <AlertCircle className="w-3 h-3" /> 已停用
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-gray-400">{backtestCount} 組</span>
                  </td>
                  <td className="py-4 px-4 text-gray-500">
                    {new Date(strategy.created_at).toLocaleDateString('zh-TW')}
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => runBacktest(strategy.id)}
                        disabled={isRunning}
                        className={`p-2 rounded-lg transition-colors ${
                          isRunning
                            ? 'text-blue-400 bg-blue-600/20 animate-pulse'
                            : 'text-gray-500 hover:text-emerald-400 hover:bg-emerald-500/10'
                        }`}
                        title="執行回測"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        className="p-2 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                        title="上傳程式碼"
                      >
                        <Upload className="w-4 h-4" />
                      </button>
                      <button
                        className="p-2 text-gray-500 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors"
                        title="檢視程式碼"
                      >
                        <Code2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingId(strategy.id)}
                        className="p-2 text-gray-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors"
                        title="編輯"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteStrategy(strategy.id)}
                        className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                        title="刪除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Strategy Modal */}
      {(showAddModal || editingId) && (
        <StrategyModal
          strategy={editingId ? strategies.find((s) => s.id === editingId) : undefined}
          onClose={() => {
            setShowAddModal(false);
            setEditingId(null);
          }}
          onSave={(data) => {
            if (editingId) {
              setStrategies(
                strategies.map((s) => (s.id === editingId ? { ...s, ...data } : s)),
              );
            } else {
              const newStrategy: Strategy = {
                id: `s${Date.now()}`,
                is_active: true,
                created_at: new Date().toISOString(),
                ...data,
              };
              setStrategies([...strategies, newStrategy]);
            }
            setShowAddModal(false);
            setEditingId(null);
          }}
        />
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
  onSave: (data: { name: string; description: string; tier: Tier }) => void;
}) {
  const [name, setName] = useState(strategy?.name || '');
  const [description, setDescription] = useState(strategy?.description || '');
  const [tier, setTier] = useState<Tier>(strategy?.tier || 'basic');

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <h3 className="text-lg font-semibold text-white">
            {strategy ? '編輯策略' : '新增策略'}
          </h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略名稱</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="例如：MA 雙均線交叉"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              placeholder="描述策略邏輯..."
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">策略等級</label>
            <div className="flex gap-3">
              <button
                onClick={() => setTier('basic')}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  tier === 'basic'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                }`}
              >
                基礎
              </button>
              <button
                onClick={() => setTier('advanced')}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  tier === 'advanced'
                    ? 'bg-amber-600/20 border-amber-500 text-amber-400'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                }`}
              >
                進階
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">上傳策略程式碼 (.py)</label>
            <div className="border-2 border-dashed border-gray-700 rounded-lg p-6 text-center hover:border-gray-600 transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">拖拽 .py 檔案到此處或點擊上傳</p>
              <p className="text-xs text-gray-600 mt-1">支援 Python backtrader 策略檔案</p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-400 text-sm hover:text-gray-200 transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => onSave({ name, description, tier })}
            disabled={!name.trim()}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {strategy ? '儲存變更' : '建立策略'}
          </button>
        </div>
      </div>
    </div>
  );
}
