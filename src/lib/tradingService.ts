import { supabase } from './supabase';
import {
  mockProducts,
  mockStrategies,
  mockBacktestResults,
  mockSignals,
  getStrategiesWithBacktest,
  getSignalsForStrategy,
} from '../data/mockData';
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
// Helper: check if Supabase is properly configured
// =============================================
function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return !!(url && key && key.startsWith('eyJ'));
}

// =============================================
// Products
// =============================================
export async function fetchProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return mockProducts;
  }
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at');

    if (error) throw error;
    if (!data || data.length === 0) return mockProducts;
    return data as Product[];
  } catch {
    return mockProducts;
  }
}

export async function fetchAllProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return mockProducts;
  }
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at');

    if (error) throw error;
    if (!data || data.length === 0) return mockProducts;
    return data as Product[];
  } catch {
    return mockProducts;
  }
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
  if (!isSupabaseConfigured()) {
    return mockStrategies.filter((s) => s.is_active);
  }
  try {
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('is_active', true)
      .order('created_at');

    if (error) throw error;
    if (!data || data.length === 0) return mockStrategies.filter((s) => s.is_active);
    return data.map(mapStrategy);
  } catch {
    return mockStrategies.filter((s) => s.is_active);
  }
}

export async function fetchAllStrategies(): Promise<Strategy[]> {
  if (!isSupabaseConfigured()) {
    return mockStrategies;
  }
  try {
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .order('created_at');

    if (error) throw error;
    if (!data || data.length === 0) return mockStrategies;
    return data.map(mapStrategy);
  } catch {
    return mockStrategies;
  }
}

export async function fetchStrategyById(id: string): Promise<Strategy | null> {
  if (!isSupabaseConfigured()) {
    return mockStrategies.find((s) => s.id === id) || null;
  }
  try {
    const { data, error } = await supabase
      .from('strategies')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return mockStrategies.find((s) => s.id === id) || null;
    return mapStrategy(data);
  } catch {
    return mockStrategies.find((s) => s.id === id) || null;
  }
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
  if (!isSupabaseConfigured()) {
    let results = [...mockBacktestResults];
    if (strategyId) results = results.filter((bt) => bt.strategy_id === strategyId);
    if (productId) results = results.filter((bt) => bt.product_id === productId);
    return results;
  }
  try {
    let query = supabase.from('backtest_results').select('*');

    if (strategyId) query = query.eq('strategy_id', strategyId);
    if (productId) query = query.eq('product_id', productId);

    const { data, error } = await query.order('executed_at', { ascending: false });

    if (error) throw error;
    if (!data || data.length === 0) {
      let results = [...mockBacktestResults];
      if (strategyId) results = results.filter((bt) => bt.strategy_id === strategyId);
      if (productId) results = results.filter((bt) => bt.product_id === productId);
      return results;
    }
    return data.map(mapBacktest);
  } catch {
    let results = [...mockBacktestResults];
    if (strategyId) results = results.filter((bt) => bt.strategy_id === strategyId);
    if (productId) results = results.filter((bt) => bt.product_id === productId);
    return results;
  }
}

export async function fetchBacktestForStrategyProduct(
  strategyId: string,
  productId: string,
): Promise<BacktestResult | null> {
  if (!isSupabaseConfigured()) {
    return mockBacktestResults.find(
      (bt) => bt.strategy_id === strategyId && bt.product_id === productId,
    ) || null;
  }
  try {
    const { data, error } = await supabase
      .from('backtest_results')
      .select('*')
      .eq('strategy_id', strategyId)
      .eq('product_id', productId)
      .order('executed_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return mockBacktestResults.find(
        (bt) => bt.strategy_id === strategyId && bt.product_id === productId,
      ) || null;
    }
    return mapBacktest(data);
  } catch {
    return mockBacktestResults.find(
      (bt) => bt.strategy_id === strategyId && bt.product_id === productId,
    ) || null;
  }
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
  if (!isSupabaseConfigured()) {
    return getSignalsForStrategy(strategyId, productId).slice(0, limit);
  }
  try {
    const { data, error } = await supabase
      .from('signals')
      .select('*')
      .eq('strategy_id', strategyId)
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    if (!data || data.length === 0) {
      return getSignalsForStrategy(strategyId, productId).slice(0, limit);
    }
    return data.map(mapSignal);
  } catch {
    return getSignalsForStrategy(strategyId, productId).slice(0, limit);
  }
}

export async function fetchLatestSignals(productId: string): Promise<Signal[]> {
  if (!isSupabaseConfigured()) {
    return mockSignals
      .filter((s) => s.product_id === productId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 100);
  }
  try {
    const { data, error } = await supabase
      .from('signals')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;
    if (!data || data.length === 0) {
      return mockSignals
        .filter((s) => s.product_id === productId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 100);
    }
    return data.map(mapSignal);
  } catch {
    return mockSignals
      .filter((s) => s.product_id === productId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 100);
  }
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
  if (!isSupabaseConfigured()) return 'basic';
  try {
    const { data, error } = await supabase
      .from('user_tiers')
      .select('tier, expires_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return 'basic';
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return 'basic';
    }
    return data.tier as Tier;
  } catch {
    return 'basic';
  }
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
  if (!isSupabaseConfigured()) {
    return getStrategiesWithBacktest(productId);
  }

  try {
    const [strategies, products, backtests, signals] = await Promise.all([
      fetchStrategies(),
      fetchProducts(),
      fetchBacktestResults(undefined, productId),
      fetchLatestSignals(productId),
    ]);

    const product = products.find((p) => p.id === productId);
    if (!product) return getStrategiesWithBacktest(productId);

    const backtestMap = new Map<string, BacktestResult>();
    for (const bt of backtests) {
      if (!backtestMap.has(bt.strategy_id)) {
        backtestMap.set(bt.strategy_id, bt);
      }
    }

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
  } catch {
    return getStrategiesWithBacktest(productId);
  }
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
  if (!isSupabaseConfigured()) {
    const counts = new Map<string, number>();
    for (const bt of mockBacktestResults) {
      counts.set(bt.strategy_id, (counts.get(bt.strategy_id) || 0) + 1);
    }
    return counts;
  }
  try {
    const { data, error } = await supabase
      .from('backtest_results')
      .select('strategy_id');

    if (error) throw error;

    const counts = new Map<string, number>();
    for (const row of data || []) {
      counts.set(row.strategy_id, (counts.get(row.strategy_id) || 0) + 1);
    }
    if (counts.size === 0) {
      for (const bt of mockBacktestResults) {
        counts.set(bt.strategy_id, (counts.get(bt.strategy_id) || 0) + 1);
      }
    }
    return counts;
  } catch {
    const counts = new Map<string, number>();
    for (const bt of mockBacktestResults) {
      counts.set(bt.strategy_id, (counts.get(bt.strategy_id) || 0) + 1);
    }
    return counts;
  }
}
