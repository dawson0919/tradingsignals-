export type Tier = 'basic' | 'advanced';
export type SignalType = 'BUY' | 'SELL' | 'CLOSE';

export interface Product {
  id: string;
  symbol: string;
  name: string;
  product_type: string;
  is_active: boolean;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  tier: Tier;
  is_active: boolean;
  created_at: string;
}

export interface BacktestResult {
  id: string;
  strategy_id: string;
  product_id: string;
  start_date: string;
  end_date: string;
  total_return: number;
  annual_return: number;
  sharpe_ratio: number;
  max_drawdown: number;
  win_rate: number;
  profit_factor: number;
  total_trades: number;
  calmar_ratio: number;
  equity_curve: EquityPoint[];
  executed_at: string;
}

export interface EquityPoint {
  date: string;
  value: number;
}

export interface Signal {
  id: string;
  strategy_id: string;
  product_id: string;
  signal_type: SignalType;
  price: number;
  confidence: number;
  created_at: string;
}

export interface UserTier {
  user_id: string;
  tier: Tier;
  expires_at: string | null;
}

export interface StrategyWithBacktest extends Strategy {
  backtest: BacktestResult | null;
  latest_signal: Signal | null;
  product: Product;
}
