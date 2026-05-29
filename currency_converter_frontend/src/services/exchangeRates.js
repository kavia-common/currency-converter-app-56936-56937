import { getExchangeProvider, getOpenExchangeRatesAppId } from "../config/env";

/**
 * In-memory cache for rates by base currency.
 * We also store fetchedAt to display "Last updated".
 */
const rateCache = new Map();

/**
 * @typedef {Object} RatesResponse
 * @property {string} base
 * @property {Record<string, number>} rates
 * @property {Date} fetchedAt
 */

/**
 * Normalize/validate a currency code (basic sanity check).
 */
function normalizeCurrency(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

function assertCurrency(code) {
  const c = normalizeCurrency(code);
  if (!/^[A-Z]{3}$/.test(c)) {
    throw new Error("Invalid currency code.");
  }
  return c;
}

function safeNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

async function fetchJson(url, { signal }) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Rate request failed (${res.status}). ${text}`.trim());
  }
  return res.json();
}

/**
 * Provider: exchangerate.host
 * Docs: https://exchangerate.host/
 */
async function getRatesExchangerateHost(base, { signal }) {
  // Use latest endpoint and request only what's needed (base only; all rates returned).
  const url = `https://api.exchangerate.host/latest?base=${encodeURIComponent(base)}`;
  const json = await fetchJson(url, { signal });

  if (!json || typeof json !== "object" || !json.rates) {
    throw new Error("Unexpected response from exchangerate.host.");
  }

  return {
    base,
    rates: json.rates,
    fetchedAt: new Date()
  };
}

/**
 * Provider: Open Exchange Rates (requires app_id)
 * Docs: https://openexchangerates.org/
 */
async function getRatesOpenExchangeRates(base, { signal }) {
  const appId = getOpenExchangeRatesAppId();
  if (!appId) {
    throw new Error("Open Exchange Rates app id is not configured.");
  }

  // OXR free tier often only supports USD base; we still allow base selection, but if base != USD
  // we can compute cross rates via USD as an intermediary.
  const url = `https://openexchangerates.org/api/latest.json?app_id=${encodeURIComponent(appId)}`;
  const json = await fetchJson(url, { signal });

  if (!json || typeof json !== "object" || !json.rates || !json.rates.USD) {
    throw new Error("Unexpected response from Open Exchange Rates.");
  }

  const ratesUSD = json.rates;
  const requestedBase = base;

  if (requestedBase === "USD") {
    return { base: "USD", rates: ratesUSD, fetchedAt: new Date() };
  }

  const baseToUSD = safeNumber(ratesUSD[requestedBase]);
  if (!baseToUSD) {
    throw new Error(`Open Exchange Rates does not provide rate for base ${requestedBase}.`);
  }

  // If ratesUSD[X] means USD -> X.
  // To get base -> X: (USD->X) / (USD->base)
  const crossRates = {};
  for (const [ccy, usdToCcy] of Object.entries(ratesUSD)) {
    const n = safeNumber(usdToCcy);
    if (!n) continue;
    crossRates[ccy] = n / baseToUSD;
  }

  return { base: requestedBase, rates: crossRates, fetchedAt: new Date() };
}

/**
 * PUBLIC_INTERFACE
 * Fetch exchange rates for a given base currency (with caching).
 * @param {string} baseCurrency
 * @param {{ signal?: AbortSignal, maxAgeMs?: number }} options
 * @returns {Promise<RatesResponse>}
 */
export async function getRates(baseCurrency, options = {}) {
  /** Fetches rates for the given base currency with a small in-memory cache. */
  const base = assertCurrency(baseCurrency);
  const maxAgeMs = Number.isFinite(options.maxAgeMs) ? options.maxAgeMs : 60_000;

  const cached = rateCache.get(base);
  if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt.getTime() <= maxAgeMs) {
    return cached;
  }

  const provider = getExchangeProvider();

  let data;
  if (provider === "openexchangerates") {
    data = await getRatesOpenExchangeRates(base, { signal: options.signal });
  } else {
    data = await getRatesExchangerateHost(base, { signal: options.signal });
  }

  rateCache.set(base, data);
  return data;
}

/**
 * PUBLIC_INTERFACE
 * Convert an amount from one currency to another using a rates table for a base.
 * @param {number} amount
 * @param {string} fromCurrency
 * @param {string} toCurrency
 * @param {RatesResponse} ratesResponse
 * @returns {number}
 */
export function convertAmount(amount, fromCurrency, toCurrency, ratesResponse) {
  /** Converts amount using the provided ratesResponse (base + rates). */
  const from = assertCurrency(fromCurrency);
  const to = assertCurrency(toCurrency);

  const amt = Number(amount);
  if (!Number.isFinite(amt)) {
    throw new Error("Amount must be a number.");
  }

  const { base, rates } = ratesResponse;
  if (base !== from) {
    throw new Error("Rates response base does not match from currency.");
  }

  const rate = safeNumber(rates[to]);
  if (!rate) {
    throw new Error(`No rate available for ${to}.`);
  }
  return amt * rate;
}
