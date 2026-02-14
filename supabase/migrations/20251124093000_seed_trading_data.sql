-- Seed data for trading signals platform
-- Products (BTC and ETH already created in schema migration, add more)
INSERT INTO products (symbol, name, product_type, is_active) VALUES
  ('SOL/USDT', 'Solana', 'crypto', true),
  ('BNB/USDT', 'BNB', 'crypto', true)
ON CONFLICT DO NOTHING;

-- Strategies
INSERT INTO strategies (id, name, description, tier, is_active) VALUES
  ('11111111-1111-1111-1111-111111111101', 'MA 雙均線交叉', '使用 20 日與 60 日移動平均線交叉作為買賣訊號，適合趨勢行情。', 'basic', true),
  ('11111111-1111-1111-1111-111111111102', 'RSI 超買超賣', '利用 RSI 指標偵測超買超賣區間，在極端值時反向操作。', 'basic', true),
  ('11111111-1111-1111-1111-111111111103', 'Bollinger Band 突破', '價格突破布林通道上下軌時進場，配合成交量確認。', 'advanced', true),
  ('11111111-1111-1111-1111-111111111104', 'MACD 動能策略', '結合 MACD 柱狀圖與信號線交叉，捕捉動能轉換。', 'advanced', true),
  ('11111111-1111-1111-1111-111111111105', 'Ichimoku 雲帶策略', '使用一目均衡表的雲帶、轉換線、基準線組合判斷趨勢方向與支撐壓力。', 'advanced', true)
ON CONFLICT DO NOTHING;

-- Backtest results for BTC/USDT
-- First get the BTC product id
DO $$
DECLARE
  btc_id uuid;
  eth_id uuid;
BEGIN
  SELECT id INTO btc_id FROM products WHERE symbol = 'BTC/USDT' LIMIT 1;
  SELECT id INTO eth_id FROM products WHERE symbol = 'ETH/USDT' LIMIT 1;

  IF btc_id IS NULL OR eth_id IS NULL THEN
    RAISE NOTICE 'Products not found, skipping backtest seed data';
    RETURN;
  END IF;

  -- MA 雙均線交叉 - BTC
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111101', btc_id, '2024-01-01', '2024-11-20', 32.5, 41.2, 1.85, -12.3, 58.2, 1.72, 47, 3.35,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10450},{"date":"2024-03","value":11200},{"date":"2024-04","value":10800},{"date":"2024-05","value":11500},{"date":"2024-06","value":11900},{"date":"2024-07","value":11200},{"date":"2024-08","value":12100},{"date":"2024-09","value":12600},{"date":"2024-10","value":13000},{"date":"2024-11","value":13250}]'::jsonb,
   NOW());

  -- MA 雙均線交叉 - ETH
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111101', eth_id, '2024-01-01', '2024-11-20', 28.1, 35.8, 1.62, -15.1, 55.0, 1.58, 52, 2.37,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10200},{"date":"2024-03","value":10900},{"date":"2024-04","value":10400},{"date":"2024-05","value":11100},{"date":"2024-06","value":11400},{"date":"2024-07","value":10600},{"date":"2024-08","value":11300},{"date":"2024-09","value":11800},{"date":"2024-10","value":12400},{"date":"2024-11","value":12810}]'::jsonb,
   NOW());

  -- RSI 超買超賣 - BTC
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111102', btc_id, '2024-01-01', '2024-11-20', 18.7, 23.8, 1.32, -9.8, 52.1, 1.41, 73, 2.43,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10150},{"date":"2024-03","value":10500},{"date":"2024-04","value":10350},{"date":"2024-05","value":10700},{"date":"2024-06","value":10900},{"date":"2024-07","value":10600},{"date":"2024-08","value":11000},{"date":"2024-09","value":11200},{"date":"2024-10","value":11500},{"date":"2024-11","value":11870}]'::jsonb,
   NOW());

  -- RSI 超買超賣 - ETH
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111102', eth_id, '2024-01-01', '2024-11-20', 15.3, 19.5, 1.18, -11.2, 50.8, 1.35, 68, 1.74,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10100},{"date":"2024-03","value":10400},{"date":"2024-04","value":10200},{"date":"2024-05","value":10550},{"date":"2024-06","value":10700},{"date":"2024-07","value":10450},{"date":"2024-08","value":10800},{"date":"2024-09","value":11000},{"date":"2024-10","value":11250},{"date":"2024-11","value":11530}]'::jsonb,
   NOW());

  -- Bollinger Band 突破 - BTC (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111103', btc_id, '2024-01-01', '2024-11-20', 45.2, 57.6, 2.15, -14.5, 62.3, 2.08, 38, 3.97,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10600},{"date":"2024-03","value":11400},{"date":"2024-04","value":11000},{"date":"2024-05","value":12000},{"date":"2024-06","value":12700},{"date":"2024-07","value":11800},{"date":"2024-08","value":12900},{"date":"2024-09","value":13500},{"date":"2024-10","value":14100},{"date":"2024-11","value":14520}]'::jsonb,
   NOW());

  -- Bollinger Band 突破 - ETH (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111103', eth_id, '2024-01-01', '2024-11-20', 38.9, 49.5, 1.95, -16.8, 59.1, 1.92, 42, 2.95,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10500},{"date":"2024-03","value":11100},{"date":"2024-04","value":10700},{"date":"2024-05","value":11600},{"date":"2024-06","value":12100},{"date":"2024-07","value":11300},{"date":"2024-08","value":12300},{"date":"2024-09","value":12900},{"date":"2024-10","value":13500},{"date":"2024-11","value":13890}]'::jsonb,
   NOW());

  -- MACD 動能策略 - BTC (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111104', btc_id, '2024-01-01', '2024-11-20', 38.1, 48.5, 1.98, -11.7, 60.5, 1.95, 43, 4.15,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10500},{"date":"2024-03","value":11300},{"date":"2024-04","value":10900},{"date":"2024-05","value":11700},{"date":"2024-06","value":12200},{"date":"2024-07","value":11600},{"date":"2024-08","value":12500},{"date":"2024-09","value":13000},{"date":"2024-10","value":13500},{"date":"2024-11","value":13810}]'::jsonb,
   NOW());

  -- MACD 動能策略 - ETH (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111104', eth_id, '2024-01-01', '2024-11-20', 33.4, 42.5, 1.78, -13.9, 57.8, 1.82, 48, 3.06,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10400},{"date":"2024-03","value":11000},{"date":"2024-04","value":10600},{"date":"2024-05","value":11400},{"date":"2024-06","value":11800},{"date":"2024-07","value":11200},{"date":"2024-08","value":12100},{"date":"2024-09","value":12600},{"date":"2024-10","value":13000},{"date":"2024-11","value":13340}]'::jsonb,
   NOW());

  -- Ichimoku 雲帶策略 - BTC (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111105', btc_id, '2024-01-01', '2024-11-20', 52.8, 67.2, 2.35, -13.2, 64.7, 2.28, 34, 5.09,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10800},{"date":"2024-03","value":11700},{"date":"2024-04","value":11200},{"date":"2024-05","value":12400},{"date":"2024-06","value":13100},{"date":"2024-07","value":12300},{"date":"2024-08","value":13500},{"date":"2024-09","value":14200},{"date":"2024-10","value":14900},{"date":"2024-11","value":15280}]'::jsonb,
   NOW());

  -- Ichimoku 雲帶策略 - ETH (advanced)
  INSERT INTO backtest_results (strategy_id, product_id, start_date, end_date, total_return, annual_return, sharpe_ratio, max_drawdown, win_rate, profit_factor, total_trades, calmar_ratio, equity_curve, executed_at) VALUES
  ('11111111-1111-1111-1111-111111111105', eth_id, '2024-01-01', '2024-11-20', 44.1, 56.2, 2.08, -15.6, 61.5, 2.12, 39, 3.60,
   '[{"date":"2024-01","value":10000},{"date":"2024-02","value":10700},{"date":"2024-03","value":11500},{"date":"2024-04","value":11000},{"date":"2024-05","value":12100},{"date":"2024-06","value":12700},{"date":"2024-07","value":11900},{"date":"2024-08","value":13000},{"date":"2024-09","value":13600},{"date":"2024-10","value":14200},{"date":"2024-11","value":14410}]'::jsonb,
   NOW());

  -- Signals for BTC strategies (recent)
  INSERT INTO signals (strategy_id, product_id, signal_type, price, confidence, created_at) VALUES
  ('11111111-1111-1111-1111-111111111101', btc_id, 'BUY', 96500, 0.82, NOW() - INTERVAL '2 hours'),
  ('11111111-1111-1111-1111-111111111101', btc_id, 'SELL', 97200, 0.75, NOW() - INTERVAL '18 hours'),
  ('11111111-1111-1111-1111-111111111101', btc_id, 'BUY', 95800, 0.88, NOW() - INTERVAL '2 days'),
  ('11111111-1111-1111-1111-111111111102', btc_id, 'SELL', 97100, 0.71, NOW() - INTERVAL '4 hours'),
  ('11111111-1111-1111-1111-111111111102', btc_id, 'BUY', 94500, 0.79, NOW() - INTERVAL '1 day'),
  ('11111111-1111-1111-1111-111111111103', btc_id, 'BUY', 96800, 0.91, NOW() - INTERVAL '1 hour'),
  ('11111111-1111-1111-1111-111111111103', btc_id, 'CLOSE', 97500, 0.68, NOW() - INTERVAL '12 hours'),
  ('11111111-1111-1111-1111-111111111104', btc_id, 'SELL', 97300, 0.85, NOW() - INTERVAL '3 hours'),
  ('11111111-1111-1111-1111-111111111104', btc_id, 'BUY', 95200, 0.92, NOW() - INTERVAL '1 day'),
  ('11111111-1111-1111-1111-111111111105', btc_id, 'BUY', 96100, 0.94, NOW() - INTERVAL '30 minutes'),
  ('11111111-1111-1111-1111-111111111105', btc_id, 'SELL', 97800, 0.87, NOW() - INTERVAL '16 hours');

  -- Signals for ETH strategies (recent)
  INSERT INTO signals (strategy_id, product_id, signal_type, price, confidence, created_at) VALUES
  ('11111111-1111-1111-1111-111111111101', eth_id, 'BUY', 3450, 0.78, NOW() - INTERVAL '3 hours'),
  ('11111111-1111-1111-1111-111111111101', eth_id, 'SELL', 3520, 0.72, NOW() - INTERVAL '20 hours'),
  ('11111111-1111-1111-1111-111111111102', eth_id, 'BUY', 3380, 0.81, NOW() - INTERVAL '5 hours'),
  ('11111111-1111-1111-1111-111111111102', eth_id, 'CLOSE', 3490, 0.65, NOW() - INTERVAL '1 day'),
  ('11111111-1111-1111-1111-111111111103', eth_id, 'BUY', 3460, 0.89, NOW() - INTERVAL '2 hours'),
  ('11111111-1111-1111-1111-111111111104', eth_id, 'SELL', 3510, 0.83, NOW() - INTERVAL '6 hours'),
  ('11111111-1111-1111-1111-111111111105', eth_id, 'BUY', 3420, 0.91, NOW() - INTERVAL '1 hour'),
  ('11111111-1111-1111-1111-111111111105', eth_id, 'SELL', 3550, 0.86, NOW() - INTERVAL '14 hours');

END $$;
