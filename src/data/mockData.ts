import type {
  Product,
  Strategy,
  BacktestResult,
  Signal,
  EquityPoint,
  StrategyWithBacktest,
} from '../types/trading';

// =============================================
// 商品
// =============================================
export const mockProducts: Product[] = [
  { id: 'p1', symbol: 'BTC/USDT', name: 'Bitcoin', product_type: 'crypto', is_active: true },
  { id: 'p2', symbol: 'ETH/USDT', name: 'Ethereum', product_type: 'crypto', is_active: true },
];

// =============================================
// 策略
// =============================================
export const mockStrategies: Strategy[] = [
  {
    id: 's1',
    name: 'MA 雙均線交叉',
    description: '使用 20/60 日移動平均線交叉作為買賣訊號，適合趨勢市場。當短期均線向上穿越長期均線時買入，反之賣出。',
    tier: 'basic',
    is_active: true,
    created_at: '2025-10-01T00:00:00Z',
  },
  {
    id: 's2',
    name: 'RSI 超買超賣',
    description: '利用 RSI 指標的超買（>70）與超賣（<30）區域進行反轉交易。結合成交量確認訊號有效性。',
    tier: 'basic',
    is_active: true,
    created_at: '2025-10-05T00:00:00Z',
  },
  {
    id: 's3',
    name: 'Bollinger Band 突破',
    description: '當價格突破布林通道上軌或下軌時觸發交易訊號，配合 ATR 動態止損。適合波動性較大的市場。',
    tier: 'basic',
    is_active: true,
    created_at: '2025-10-10T00:00:00Z',
  },
  {
    id: 's4',
    name: 'MACD + Volume 複合策略',
    description: '結合 MACD 柱狀圖方向變化與成交量異常放大作為進場條件，多重過濾減少假訊號。',
    tier: 'advanced',
    is_active: true,
    created_at: '2025-10-15T00:00:00Z',
  },
  {
    id: 's5',
    name: '機器學習趨勢預測',
    description: '使用 LSTM 神經網路對多維度特徵（價格、成交量、波動率、鏈上數據）進行趨勢預測，每 4 小時更新模型。',
    tier: 'advanced',
    is_active: true,
    created_at: '2025-10-20T00:00:00Z',
  },
  {
    id: 's6',
    name: '網格交易自適應',
    description: '根據近期波動率動態調整網格間距，結合趨勢過濾器避免單邊行情中的過度虧損。',
    tier: 'advanced',
    is_active: true,
    created_at: '2025-11-01T00:00:00Z',
  },
];

// =============================================
// 產生權益曲線 mock 資料
// =============================================
function generateEquityCurve(
  startDate: string,
  endDate: string,
  totalReturn: number,
  volatility: number,
): EquityPoint[] {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const dailyReturn = Math.pow(1 + totalReturn / 100, 1 / days) - 1;
  const points: EquityPoint[] = [];
  let value = 10000;

  for (let i = 0; i <= days; i += 7) {
    const date = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const noise = (Math.random() - 0.5) * volatility * value;
    value = value * (1 + dailyReturn * 7) + noise;
    points.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(value * 100) / 100,
    });
  }
  return points;
}

// =============================================
// 回測結果
// =============================================
export const mockBacktestResults: BacktestResult[] = [
  // BTC 策略回測
  {
    id: 'bt1', strategy_id: 's1', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 87.3, annual_return: 45.2, sharpe_ratio: 1.82,
    max_drawdown: -18.5, win_rate: 58.3, profit_factor: 1.95,
    total_trades: 127, calmar_ratio: 2.44,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 87.3, 0.02),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt2', strategy_id: 's2', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 62.1, annual_return: 33.8, sharpe_ratio: 1.45,
    max_drawdown: -22.1, win_rate: 52.7, profit_factor: 1.68,
    total_trades: 203, calmar_ratio: 1.53,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 62.1, 0.025),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt3', strategy_id: 's3', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 55.8, annual_return: 30.5, sharpe_ratio: 1.35,
    max_drawdown: -25.3, win_rate: 49.1, profit_factor: 1.52,
    total_trades: 89, calmar_ratio: 1.21,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 55.8, 0.03),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt4', strategy_id: 's4', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 125.6, annual_return: 62.3, sharpe_ratio: 2.31,
    max_drawdown: -15.2, win_rate: 63.8, profit_factor: 2.45,
    total_trades: 156, calmar_ratio: 4.10,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 125.6, 0.015),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt5', strategy_id: 's5', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 198.4, annual_return: 92.1, sharpe_ratio: 2.85,
    max_drawdown: -12.7, win_rate: 67.2, profit_factor: 3.12,
    total_trades: 341, calmar_ratio: 7.25,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 198.4, 0.012),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt6', strategy_id: 's6', product_id: 'p1',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 78.9, annual_return: 41.3, sharpe_ratio: 1.92,
    max_drawdown: -10.5, win_rate: 71.4, profit_factor: 2.08,
    total_trades: 512, calmar_ratio: 3.93,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 78.9, 0.01),
    executed_at: '2025-11-20T10:00:00Z',
  },
  // ETH 策略回測
  {
    id: 'bt7', strategy_id: 's1', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 72.5, annual_return: 38.1, sharpe_ratio: 1.65,
    max_drawdown: -21.3, win_rate: 55.8, profit_factor: 1.78,
    total_trades: 134, calmar_ratio: 1.79,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 72.5, 0.025),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt8', strategy_id: 's2', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 48.9, annual_return: 26.8, sharpe_ratio: 1.22,
    max_drawdown: -28.6, win_rate: 50.2, profit_factor: 1.45,
    total_trades: 218, calmar_ratio: 0.94,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 48.9, 0.03),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt9', strategy_id: 's3', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 41.2, annual_return: 22.7, sharpe_ratio: 1.08,
    max_drawdown: -30.1, win_rate: 47.5, profit_factor: 1.35,
    total_trades: 95, calmar_ratio: 0.75,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 41.2, 0.035),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt10', strategy_id: 's4', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 105.3, annual_return: 53.6, sharpe_ratio: 2.05,
    max_drawdown: -17.8, win_rate: 61.2, profit_factor: 2.21,
    total_trades: 168, calmar_ratio: 3.01,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 105.3, 0.018),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt11', strategy_id: 's5', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 168.7, annual_return: 79.5, sharpe_ratio: 2.58,
    max_drawdown: -14.2, win_rate: 65.1, profit_factor: 2.87,
    total_trades: 356, calmar_ratio: 5.60,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 168.7, 0.014),
    executed_at: '2025-11-20T10:00:00Z',
  },
  {
    id: 'bt12', strategy_id: 's6', product_id: 'p2',
    start_date: '2024-01-01', end_date: '2025-11-01',
    total_return: 65.2, annual_return: 34.8, sharpe_ratio: 1.72,
    max_drawdown: -12.8, win_rate: 69.3, profit_factor: 1.91,
    total_trades: 487, calmar_ratio: 2.72,
    equity_curve: generateEquityCurve('2024-01-01', '2025-11-01', 65.2, 0.012),
    executed_at: '2025-11-20T10:00:00Z',
  },
];

// =============================================
// 交易訊號
// =============================================
function generateSignals(strategyId: string, productId: string, count: number): Signal[] {
  const signals: Signal[] = [];
  const types: Signal['signal_type'][] = ['BUY', 'SELL', 'CLOSE'];
  const basePrices: Record<string, number> = { p1: 97500, p2: 3650 };
  const base = basePrices[productId] || 50000;

  for (let i = 0; i < count; i++) {
    const daysAgo = i * 2 + Math.floor(Math.random() * 2);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const priceVariation = (Math.random() - 0.5) * base * 0.1;

    signals.push({
      id: `sig-${strategyId}-${productId}-${i}`,
      strategy_id: strategyId,
      product_id: productId,
      signal_type: types[i % 3],
      price: Math.round((base + priceVariation) * 100) / 100,
      confidence: Math.round((0.6 + Math.random() * 0.35) * 100) / 100,
      created_at: date.toISOString(),
    });
  }
  return signals;
}

export const mockSignals: Signal[] = [
  ...generateSignals('s1', 'p1', 8),
  ...generateSignals('s2', 'p1', 8),
  ...generateSignals('s3', 'p1', 6),
  ...generateSignals('s4', 'p1', 10),
  ...generateSignals('s5', 'p1', 12),
  ...generateSignals('s6', 'p1', 10),
  ...generateSignals('s1', 'p2', 8),
  ...generateSignals('s2', 'p2', 8),
  ...generateSignals('s3', 'p2', 6),
  ...generateSignals('s4', 'p2', 10),
  ...generateSignals('s5', 'p2', 12),
  ...generateSignals('s6', 'p2', 10),
];

// =============================================
// 組合資料的 helper
// =============================================
export function getStrategiesWithBacktest(productId: string): StrategyWithBacktest[] {
  const product = mockProducts.find((p) => p.id === productId);
  if (!product) return [];

  return mockStrategies.map((strategy) => {
    const backtest = mockBacktestResults.find(
      (bt) => bt.strategy_id === strategy.id && bt.product_id === productId,
    ) || null;

    const productSignals = mockSignals
      .filter((s) => s.strategy_id === strategy.id && s.product_id === productId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return {
      ...strategy,
      backtest,
      latest_signal: productSignals[0] || null,
      product,
    };
  });
}

export function getSignalsForStrategy(strategyId: string, productId: string): Signal[] {
  return mockSignals
    .filter((s) => s.strategy_id === strategyId && s.product_id === productId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}
