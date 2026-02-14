-- =============================================
-- 量化交易訊號平台 - 資料庫 Schema
-- =============================================

-- 1. 交易商品表
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol text NOT NULL UNIQUE,
  name text NOT NULL,
  product_type text NOT NULL DEFAULT 'crypto',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 預設商品
INSERT INTO products (symbol, name, product_type) VALUES
  ('BTC/USDT', 'Bitcoin', 'crypto'),
  ('ETH/USDT', 'Ethereum', 'crypto');

-- 2. 交易策略表
CREATE TABLE IF NOT EXISTS strategies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  code_path text,
  tier text NOT NULL DEFAULT 'basic' CHECK (tier IN ('basic', 'advanced')),
  author_id uuid REFERENCES profiles(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. 回測結果表
CREATE TABLE IF NOT EXISTS backtest_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  total_return numeric NOT NULL DEFAULT 0,
  annual_return numeric NOT NULL DEFAULT 0,
  sharpe_ratio numeric NOT NULL DEFAULT 0,
  max_drawdown numeric NOT NULL DEFAULT 0,
  win_rate numeric NOT NULL DEFAULT 0,
  profit_factor numeric NOT NULL DEFAULT 0,
  total_trades integer NOT NULL DEFAULT 0,
  calmar_ratio numeric NOT NULL DEFAULT 0,
  equity_curve jsonb,
  result_json jsonb,
  executed_at timestamptz NOT NULL DEFAULT now()
);

-- 4. 交易訊號表
CREATE TABLE IF NOT EXISTS signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  signal_type text NOT NULL CHECK (signal_type IN ('BUY', 'SELL', 'CLOSE')),
  price numeric NOT NULL,
  confidence numeric DEFAULT 0,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. 使用者等級表
CREATE TABLE IF NOT EXISTS user_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tier text NOT NULL DEFAULT 'basic' CHECK (tier IN ('basic', 'advanced')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- 6. 策略版本表 (供後續 Python 回測引擎使用)
CREATE TABLE IF NOT EXISTS strategy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  code_content text,
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(strategy_id, version)
);

-- =============================================
-- 啟用 RLS
-- =============================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE backtest_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategy_versions ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS 政策
-- =============================================

-- Products: 所有已認證使用者可讀
CREATE POLICY "products_select" ON products FOR SELECT TO authenticated USING (true);
CREATE POLICY "products_admin_all" ON products FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- Strategies: 所有已認證使用者可讀活躍策略
CREATE POLICY "strategies_select" ON strategies FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "strategies_admin_all" ON strategies FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- Backtest results: 所有已認證使用者可讀
CREATE POLICY "backtest_results_select" ON backtest_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "backtest_results_admin_all" ON backtest_results FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- Signals: 所有已認證使用者可讀
CREATE POLICY "signals_select" ON signals FOR SELECT TO authenticated USING (true);
CREATE POLICY "signals_admin_all" ON signals FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- User tiers: 使用者可讀自己的等級，管理員可管理全部
CREATE POLICY "user_tiers_select_own" ON user_tiers FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid())
);
CREATE POLICY "user_tiers_admin_all" ON user_tiers FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- Strategy versions: 管理員可管理
CREATE POLICY "strategy_versions_admin_all" ON strategy_versions FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND is_admin = true)
);

-- =============================================
-- 索引
-- =============================================
CREATE INDEX idx_strategies_tier ON strategies(tier);
CREATE INDEX idx_strategies_is_active ON strategies(is_active);
CREATE INDEX idx_backtest_results_strategy ON backtest_results(strategy_id);
CREATE INDEX idx_backtest_results_product ON backtest_results(product_id);
CREATE INDEX idx_signals_strategy ON signals(strategy_id);
CREATE INDEX idx_signals_product ON signals(product_id);
CREATE INDEX idx_signals_created_at ON signals(created_at DESC);
CREATE INDEX idx_signals_type ON signals(signal_type);
CREATE INDEX idx_user_tiers_user ON user_tiers(user_id);
