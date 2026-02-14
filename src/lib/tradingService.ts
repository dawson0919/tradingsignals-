import { supabase } from './supabase';
import type {
  Product,
  Strategy,
  BacktestResult,
  Signal,
  EquityPoint,
  StrategyWithBacktest,
  Tier,
} from '../types/trading';

// =============================================
// Products
// =============================================
export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at');

  if (error) throw error;
  return (data || []) as Product[];
}

export async function fetchAllProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at');

  if (error) throw error;
  return (data || []) as Product[];
}

export async function createProduct(product: {
  symbol: string;
  name: string;
  product_type: string;
}): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert(product)
    .select()
    .single();

  if (error) throw error;
  return data as Product;
}

export async function updateProduct(
  id: string,
  updates: Partial<{ symbol: string; name: string; product_type: string; is_active: boolean }>,
): Promise<void> {
  const { error } = await supabase.from('products').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

// =============================================
// Strategies
// =============================================
export async function fetchStrategies(): Promise<Strategy[]> {
  const { data, error } = await supabase
    .from('strategies')
    .select('*')
    .eq('is_active', true)
    .order('created_at');

  if (error) throw error;
  return (data || []).map(mapStrategy);
}

export async function fetchAllStrategies(): Promise<Strategy[]> {
  const { data, error } = await supabase
    .from('strategies')
    .select('*')
    .order('created_at');

  if (error) throw error;
  return (data || []).map(mapStrategy);
}

export async function fetchStrategyById(id: string): Promise<Strategy | null> {
  const { data, error } = await supabase
    .from('strategies')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapStrategy(data) : null;
}

export async function createStrategy(strategy: {
  name: string;
  description: string;
  tier: Tier;
}): Promise<Strategy> {
  const { data, error } = await supabase
    .from('strategies')
    .insert(strategy)
    .select()
    .single();

  if (error) throw error;
  return mapStrategy(data);
}

export async function updateStrategy(
  id: string,
  updates: Partial<{ name: string; description: string; tier: string; is_active: boolean }>,
): Promise<void> {
  const { error } = await supabase.from('strategies').update(updates).eq('id', id);
  if (error) throw error;
}

export async function deleteStrategy(id: string): Promise<void> {
  const { error } = await supabase.from('strategies').delete().eq('id', id);
  if (error) throw error;
}

function mapStrategy(row: any): Strategy {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    tier: row.tier as Tier,
    is_active: row.is_active,
    created_at: row.created_at,
  };
}

// =============================================
// Backtest Results
// =============================================
export async function fetchBacktestResults(
  strategyId?: string,
  productId?: string,
): Promise<BacktestResult[]> {
  let query = supabase.from('backtest_results').select('*');

  if (strategyId) query = query.eq('strategy_id', strategyId);
  if (productId) query = query.eq('product_id', productId);

  const { data, error } = await query.order('executed_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapBacktest);
}

export async function fetchBacktestForStrategyProduct(
  strategyId: string,
  productId: string,
): Promise<BacktestResult | null> {
  const { data, error } = await supabase
    .from('backtest_results')
    .select('*')
    .eq('strategy_id', strategyId)
    .eq('product_id', productId)
    .order('executed_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? mapBacktest(data) : null;
}

function mapBacktest(row: any): BacktestResult {
  return {
    id: row.id,
    strategy_id: row.strategy_id,
    product_id: row.product_id,
    start_date: row.start_date,
    end_date: row.end_date,
    total_return: Number(row.total_return),
    annual_return: Number(row.annual_return),
    sharpe_ratio: Number(row.sharpe_ratio),
    max_drawdown: Number(row.max_drawdown),
    win_rate: Number(row.win_rate),
    profit_factor: Number(row.profit_factor),
    total_trades: Number(row.total_trades),
    calmar_ratio: Number(row.calmar_ratio),
    equity_curve: (row.equity_curve as EquityPoint[]) || [],
    executed_at: row.executed_at,
  };
}

// =============================================
// Signals
// =============================================
export async function fetchSignals(
  strategyId: string,
  productId: string,
  limit = 50,
): Promise<Signal[]> {
  const { data, error } = await supabase
    .from('signals')
    .select('*')
    .eq('strategy_id', strategyId)
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapSignal);
}

export async function fetchLatestSignals(productId: string): Promise<Signal[]> {
  const { data, error } = await supabase
    .from('signals')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data || []).map(mapSignal);
}

function mapSignal(row: any): Signal {
  return {
    id: row.id,
    strategy_id: row.strategy_id,
    product_id: row.product_id,
    signal_type: row.signal_type,
    price: Number(row.price),
    confidence: Number(row.confidence),
    created_at: row.created_at,
  };
}

// =============================================
// User Tiers
// =============================================
export async function fetchUserTier(userId: string): Promise<Tier> {
  const { data, error } = await supabase
    .from('user_tiers')
    .select('tier, expires_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  if (!data) return 'basic';

  // 若已過期則視為 basic
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return 'basic';
  }

  return data.tier as Tier;
}

export async function updateUserTier(userId: string, tier: Tier): Promise<void> {
  const { data: existing } = await supabase
    .from('user_tiers')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('user_tiers')
      .update({ tier })
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('user_tiers')
      .insert({ user_id: userId, tier });
    if (error) throw error;
  }
}

// =============================================
// Combined: Strategy with Backtest for Dashboard
// =============================================
export async function fetchStrategiesWithBacktest(
  productId: string,
): Promise<StrategyWithBacktest[]> {
  const [strategies, products, backtests, signals] = await Promise.all([
    fetchStrategies(),
    fetchProducts(),
    fetchBacktestResults(undefined, productId),
    fetchLatestSignals(productId),
  ]);

  const product = products.find((p) => p.id === productId);
  if (!product) return [];

  // 每策略取最新回測
  const backtestMap = new Map<string, BacktestResult>();
  for (const bt of backtests) {
    if (!backtestMap.has(bt.strategy_id)) {
      backtestMap.set(bt.strategy_id, bt);
    }
  }

  // 每策略取最新訊號
  const signalMap = new Map<string, Signal>();
  for (const sig of signals) {
    if (!signalMap.has(sig.strategy_id)) {
      signalMap.set(sig.strategy_id, sig);
    }
  }

  return strategies.map((strategy) => ({
    ...strategy,
    backtest: backtestMap.get(strategy.id) || null,
    latest_signal: signalMap.get(strategy.id) || null,
    product,
  }));
}

// =============================================
// Admin: Users with tiers
// =============================================
export interface UserWithTier {
  id: string;
  email: string;
  display_name: string;
  is_admin: boolean;
  tier: Tier;
  created_at: string;
  last_login_date: string | null;
}

export async function fetchUsersWithTiers(): Promise<UserWithTier[]> {
  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (profileError) throw profileError;

  const { data: tiers, error: tierError } = await supabase
    .from('user_tiers')
    .select('user_id, tier, expires_at');

  if (tierError) throw tierError;

  const tierMap = new Map<string, Tier>();
  for (const t of tiers || []) {
    const expired = t.expires_at && new Date(t.expires_at) < new Date();
    tierMap.set(t.user_id, expired ? 'basic' : (t.tier as Tier));
  }

  return (profiles || []).map((p) => ({
    id: p.id,
    email: p.email,
    display_name: p.display_name,
    is_admin: p.is_admin,
    tier: tierMap.get(p.id) || 'basic',
    created_at: p.created_at,
    last_login_date: p.last_login_date,
  }));
}

// =============================================
// Admin: Backtest count per strategy
// =============================================
export async function fetchBacktestCounts(): Promise<Map<string, number>> {
  const { data, error } = await supabase
    .from('backtest_results')
    .select('strategy_id');

  if (error) throw error;

  const counts = new Map<string, number>();
  for (const row of data || []) {
    counts.set(row.strategy_id, (counts.get(row.strategy_id) || 0) + 1);
  }
  return counts;
}
