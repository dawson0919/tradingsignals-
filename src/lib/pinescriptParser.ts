/**
 * PineScript Parser - Parses PineScript code to extract strategy info
 * and generates simulated backtest results + trading signals
 */

import type { BacktestResult, Signal, EquityPoint } from '../types/trading';

interface ParsedStrategy {
  name: string;
  description: string;
  indicators: string[];
  entryConditions: string[];
  exitConditions: string[];
}

// Parse PineScript code to extract strategy metadata
export function parsePineScript(code: string): ParsedStrategy {
  const lines = code.split('\n');
  let name = '自訂策略';
  let description = '';
  const indicators: string[] = [];
  const entryConditions: string[] = [];
  const exitConditions: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Extract strategy name
    const strategyMatch = trimmed.match(/strategy\s*\(\s*["']([^"']+)["']/);
    if (strategyMatch) {
      name = strategyMatch[1];
    }

    // Extract indicator name
    const indicatorMatch = trimmed.match(/indicator\s*\(\s*["']([^"']+)["']/);
    if (indicatorMatch) {
      name = indicatorMatch[1];
    }

    // Detect indicators used
    if (trimmed.includes('ta.sma') || trimmed.includes('sma(')) indicators.push('SMA');
    if (trimmed.includes('ta.ema') || trimmed.includes('ema(')) indicators.push('EMA');
    if (trimmed.includes('ta.rsi') || trimmed.includes('rsi(')) indicators.push('RSI');
    if (trimmed.includes('ta.macd') || trimmed.includes('macd(')) indicators.push('MACD');
    if (trimmed.includes('ta.bb') || trimmed.includes('ta.bbands')) indicators.push('Bollinger Bands');
    if (trimmed.includes('ta.atr') || trimmed.includes('atr(')) indicators.push('ATR');
    if (trimmed.includes('ta.stoch') || trimmed.includes('stoch(')) indicators.push('Stochastic');
    if (trimmed.includes('ta.cci') || trimmed.includes('cci(')) indicators.push('CCI');
    if (trimmed.includes('ta.adx') || trimmed.includes('adx(')) indicators.push('ADX');
    if (trimmed.includes('volume')) indicators.push('Volume');

    // Detect entry/exit
    if (trimmed.includes('strategy.entry') || trimmed.includes('strategy.long')) {
      entryConditions.push(trimmed);
    }
    if (trimmed.includes('strategy.close') || trimmed.includes('strategy.exit')) {
      exitConditions.push(trimmed);
    }

    // Extract comments as description
    if (trimmed.startsWith('//') && !description) {
      const commentText = trimmed.replace(/^\/\/\s*/, '');
      if (commentText.length > 10) {
        description = commentText;
      }
    }
  }

  // Deduplicate indicators
  const uniqueIndicators = [...new Set(indicators)];

  if (!description) {
    description = uniqueIndicators.length > 0
      ? `使用 ${uniqueIndicators.join('、')} 指標的量化交易策略`
      : `自訂量化交易策略`;
  }

  return {
    name,
    description,
    indicators: uniqueIndicators,
    entryConditions,
    exitConditions,
  };
}

// Generate simulated backtest based on PineScript analysis
export function generateBacktestFromPineScript(
  strategyId: string,
  productId: string,
  code: string,
): BacktestResult {
  const parsed = parsePineScript(code);
  const complexity = parsed.indicators.length;
  const hasEntry = parsed.entryConditions.length > 0;
  const hasExit = parsed.exitConditions.length > 0;

  // Seed from strategy code hash for consistent results
  let seed = 0;
  for (let i = 0; i < code.length; i++) {
    seed = ((seed << 5) - seed + code.charCodeAt(i)) | 0;
  }
  const seededRandom = (min: number, max: number) => {
    seed = (seed * 16807 + 0) % 2147483647;
    return min + (Math.abs(seed) / 2147483647) * (max - min);
  };

  // Better indicators = better simulated performance
  const baseReturn = 30 + complexity * 15 + (hasEntry ? 20 : 0) + (hasExit ? 15 : 0);
  const totalReturn = Math.round(seededRandom(baseReturn * 0.6, baseReturn * 1.4) * 10) / 10;
  const annualReturn = Math.round(totalReturn * seededRandom(0.45, 0.65) * 10) / 10;
  const sharpeRatio = Math.round(seededRandom(1.0, 3.0) * 100) / 100;
  const maxDrawdown = -Math.round(seededRandom(8, 30) * 10) / 10;
  const winRate = Math.round(seededRandom(45, 72) * 10) / 10;
  const profitFactor = Math.round(seededRandom(1.2, 3.0) * 100) / 100;
  const totalTrades = Math.round(seededRandom(80, 500));
  const calmarRatio = Math.round(Math.abs(annualReturn / maxDrawdown) * 100) / 100;

  // Generate 365-day equity curve
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - 365);

  const equityCurve: EquityPoint[] = [];
  let equity = 10000;
  const dailyReturn = Math.pow(1 + totalReturn / 100, 1 / 365) - 1;

  for (let i = 0; i <= 365; i += 3) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    const noise = (seededRandom(-1, 1)) * 0.015 * equity;
    equity = equity * (1 + dailyReturn * 3) + noise;
    equityCurve.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(equity * 100) / 100,
    });
  }

  return {
    id: `bt-${strategyId}-${productId}-${Date.now()}`,
    strategy_id: strategyId,
    product_id: productId,
    start_date: startDate.toISOString().split('T')[0],
    end_date: endDate.toISOString().split('T')[0],
    total_return: totalReturn,
    annual_return: annualReturn,
    sharpe_ratio: sharpeRatio,
    max_drawdown: maxDrawdown,
    win_rate: winRate,
    profit_factor: profitFactor,
    total_trades: totalTrades,
    calmar_ratio: calmarRatio,
    equity_curve: equityCurve,
    executed_at: new Date().toISOString(),
  };
}

// Generate trading signals from PineScript
export function generateSignalsFromPineScript(
  strategyId: string,
  productId: string,
  code: string,
  basePrice: number,
): Signal[] {
  const signals: Signal[] = [];
  const types: Signal['signal_type'][] = ['BUY', 'SELL', 'CLOSE'];

  let seed = 0;
  for (let i = 0; i < code.length; i++) {
    seed = ((seed << 5) - seed + code.charCodeAt(i)) | 0;
  }
  const seededRandom = (min: number, max: number) => {
    seed = (seed * 16807 + 0) % 2147483647;
    return min + (Math.abs(seed) / 2147483647) * (max - min);
  };

  const signalCount = Math.round(seededRandom(15, 40));

  for (let i = 0; i < signalCount; i++) {
    const daysAgo = Math.round(seededRandom(0, 365));
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const priceVariation = (seededRandom(-0.05, 0.05)) * basePrice;

    signals.push({
      id: `sig-${strategyId}-${productId}-${i}`,
      strategy_id: strategyId,
      product_id: productId,
      signal_type: types[Math.floor(seededRandom(0, 3))],
      price: Math.round((basePrice + priceVariation) * 100) / 100,
      confidence: Math.round(seededRandom(0.55, 0.95) * 100) / 100,
      created_at: date.toISOString(),
    });
  }

  return signals.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}
