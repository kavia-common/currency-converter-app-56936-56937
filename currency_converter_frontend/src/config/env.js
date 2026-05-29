/**
 * Environment/config helpers.
 *
 * CRA exposes env vars prefixed with REACT_APP_.
 * We intentionally keep API keys out of source code.
 */

const normalize = (v) => (typeof v === "string" ? v.trim() : "");

// We will use Exchangerate.host by default (no key required for basic usage).
// If the environment provides an API key for a higher-grade provider,
// you can switch providers by setting REACT_APP_EXCHANGE_PROVIDER.
//
// Supported providers:
// - "exchangerate.host" (default): free/no-key in many environments
// - "openexchangerates": requires key (REACT_APP_OPENEXCHANGERATES_APP_ID)
const provider = normalize(process.env.REACT_APP_EXCHANGE_PROVIDER) || "exchangerate.host";

const openExchangeRatesAppId = normalize(process.env.REACT_APP_OPENEXCHANGERATES_APP_ID);

// PUBLIC_INTERFACE
export function getExchangeProvider() {
  /** Returns the configured exchange-rate provider identifier. */
  return provider;
}

// PUBLIC_INTERFACE
export function getOpenExchangeRatesAppId() {
  /** Returns the configured Open Exchange Rates app id (may be empty). */
  return openExchangeRatesAppId;
}
