#!/usr/bin/env node
/**
 * 抓取 BTC/ETH 即時市場數據，存入 Supabase 資料庫
 * 使用 CoinGecko 免費公開 API（不需 API Key）
 *
 * 用法：node scripts/fetch-market-data.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// ------------------------------------
// 1. 載入環境變數（從 .env）
// ------------------------------------
function loadEnv() {
  const envPath = resolve(ROOT, '.env');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf-8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

// ------------------------------------
// 2. CoinGecko 免費 API — 取得即時價格
// ------------------------------------
const COINGECKO_API = 'https://api.coingecko.com/api/v3';

const COINS = [
  { id: 'bitcoin', displaySymbol: 'BTC/USDT' },
  { id: 'ethereum', displaySymbol: 'ETH/USDT' },
];

async function fetchCoinGeckoData() {
  const ids = COINS.map((c) => c.id).join(',');

  // 使用 /simple/price 端點取得基本價格資訊
  const priceUrl = `${COINGECKO_API}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true`;
  console.log('  Fetching prices from CoinGecko (free API)...');

  const priceRes = await fetch(priceUrl);
  if (!priceRes.ok) {
    throw new Error(`CoinGecko price API error: ${priceRes.status} ${priceRes.statusText}`);
  }
  const priceData = await priceRes.json();

  // 使用 /coins/markets 端點取得更多詳細資訊（high/low）
  const marketsUrl = `${COINGECKO_API}/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&sparkline=false`;
  console.log('  Fetching market details from CoinGecko...');

  // CoinGecko 免費 API 有速率限制，等待一下
  await sleep(1500);

  const marketsRes = await fetch(marketsUrl);
  if (!marketsRes.ok) {
    throw new Error(`CoinGecko markets API error: ${marketsRes.status} ${marketsRes.statusText}`);
  }
  const marketsData = await marketsRes.json();

  const marketsMap = new Map(marketsData.map((m) => [m.id, m]));
  const results = [];

  for (const { id, displaySymbol } of COINS) {
    const price = priceData[id];
    const market = marketsMap.get(id);

    if (!price) {
      console.log(`  ⚠ CoinGecko 未回傳 ${id} 的價格`);
      continue;
    }

    const ticker = {
      symbol: displaySymbol,
      coin_id: id,
      price: price.usd,
      high_24h: market?.high_24h || null,
      low_24h: market?.low_24h || null,
      volume_24h: price.usd_24h_vol || 0,
      price_change_pct: price.usd_24h_change || 0,
      market_cap: market?.market_cap || null,
      last_updated: price.last_updated_at
        ? new Date(price.last_updated_at * 1000).toISOString()
        : new Date().toISOString(),
      timestamp: new Date().toISOString(),
    };

    results.push(ticker);

    const changeStr =
      ticker.price_change_pct > 0
        ? `+${ticker.price_change_pct.toFixed(2)}%`
        : `${ticker.price_change_pct.toFixed(2)}%`;

    console.log(`  ✓ ${displaySymbol}: $${ticker.price.toLocaleString()} (${changeStr})`);

    if (ticker.high_24h && ticker.low_24h) {
      console.log(
        `    24h High: $${ticker.high_24h.toLocaleString()} | Low: $${ticker.low_24h.toLocaleString()}`,
      );
    }
  }

  return results;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ------------------------------------
// 3. 存入 Supabase（signals 表）
// ------------------------------------
async function storeInSupabase(tickers) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.log('\n  ⚠ Supabase 環境變數未設定，跳過資料庫寫入');
    console.log('    請在 .env 中設定 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY');
    return false;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // 先取得 products 對照 id
  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('id, symbol');

  if (prodErr) {
    console.error('  ✗ 無法讀取 products 表:', prodErr.message);
    return false;
  }

  const productMap = new Map(products.map((p) => [p.symbol, p.id]));

  // 取得所有策略（取第一個用來關聯 signal）
  const { data: strategies, error: stratErr } = await supabase
    .from('strategies')
    .select('id')
    .limit(1);

  if (stratErr || !strategies?.length) {
    console.log('  ⚠ 無策略可關聯，建立 signal 需要至少一個策略');
    console.log('    將只儲存到本地 JSON');
    return false;
  }

  const strategyId = strategies[0].id;
  const signalsToInsert = [];

  for (const ticker of tickers) {
    const productId = productMap.get(ticker.symbol);
    if (!productId) {
      console.log(`  ⚠ 找不到商品 ${ticker.symbol}，跳過`);
      continue;
    }

    // 根據 24h 漲跌幅產生簡單信號
    let signalType = 'CLOSE';
    if (ticker.price_change_pct > 2) signalType = 'BUY';
    else if (ticker.price_change_pct < -2) signalType = 'SELL';

    signalsToInsert.push({
      strategy_id: strategyId,
      product_id: productId,
      signal_type: signalType,
      price: ticker.price,
      confidence: Math.min(Math.abs(ticker.price_change_pct) / 10, 1),
      metadata: {
        high_24h: ticker.high_24h,
        low_24h: ticker.low_24h,
        volume_24h: ticker.volume_24h,
        price_change_pct: ticker.price_change_pct,
        market_cap: ticker.market_cap,
        source: 'coingecko',
        fetched_at: ticker.timestamp,
      },
    });
  }

  if (signalsToInsert.length === 0) return false;

  const { data: inserted, error: insertErr } = await supabase
    .from('signals')
    .insert(signalsToInsert)
    .select();

  if (insertErr) {
    console.error('  ✗ 寫入 signals 失敗:', insertErr.message);
    return false;
  }

  console.log(`\n  ✓ 成功寫入 ${inserted.length} 筆 signal 到 Supabase`);
  return true;
}

// ------------------------------------
// 4. 備份到本地 JSON
// ------------------------------------
function saveToLocalJson(tickers) {
  const outPath = resolve(ROOT, 'data', 'market-data.json');
  const dataDir = resolve(ROOT, 'data');

  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }

  let existing = [];
  if (existsSync(outPath)) {
    try {
      existing = JSON.parse(readFileSync(outPath, 'utf-8'));
    } catch {
      existing = [];
    }
  }

  existing.push({
    fetched_at: new Date().toISOString(),
    tickers,
  });

  writeFileSync(outPath, JSON.stringify(existing, null, 2), 'utf-8');
  console.log(`  ✓ 市場數據已儲存到 ${outPath}`);
}

// ------------------------------------
// 5. 離線 fallback — 當 API 無法連線時使用快取或預設數據
// ------------------------------------
function getOfflineFallback() {
  // 嘗試讀取上次成功的本地快取
  const cachePath = resolve(ROOT, 'data', 'market-data.json');
  if (existsSync(cachePath)) {
    try {
      const cached = JSON.parse(readFileSync(cachePath, 'utf-8'));
      if (cached.length > 0) {
        const latest = cached[cached.length - 1];
        console.log(`  ⚠ 使用本地快取數據 (${latest.fetched_at})`);
        return latest.tickers;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

// ------------------------------------
// Main
// ------------------------------------
async function main() {
  console.log('=== 抓取 BTC/ETH 市場數據 (CoinGecko) ===\n');

  // Step 1: 從 CoinGecko 取得數據
  let tickers;
  try {
    tickers = await fetchCoinGeckoData();
  } catch (err) {
    console.log(`  ✗ CoinGecko API 連線失敗: ${err.message}`);
    console.log('  嘗試使用離線 fallback...\n');
    tickers = getOfflineFallback();
  }

  if (!tickers || tickers.length === 0) {
    console.error('\n✗ 未能取得任何市場數據（API 無法連線且無本地快取）');
    process.exit(1);
  }

  // Step 2: 嘗試存入 Supabase
  console.log('\n--- 存入資料庫 ---');
  const stored = await storeInSupabase(tickers);

  // Step 3: 儲存本地 JSON 備份
  console.log('\n--- 儲存本地備份 ---');
  saveToLocalJson(tickers);

  console.log('\n=== 完成 ===');
  if (!stored) {
    console.log('提示: 設定 .env 中的 Supabase 憑證即可自動寫入資料庫');
  }
}

main().catch((err) => {
  console.error('執行失敗:', err.message);
  process.exit(1);
});
