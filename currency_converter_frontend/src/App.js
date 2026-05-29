import React, { useEffect, useMemo, useRef, useState } from "react";
import CurrencySelect from "./components/CurrencySelect";
import { convertAmount, getRates } from "./services/exchangeRates";

const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "CNY",
  "HKD",
  "INR",
  "KRW",
  "MXN",
  "NOK",
  "NZD",
  "SEK",
  "SGD",
  "ZAR"
];

function formatNumber(n) {
  if (!Number.isFinite(n)) return "—";
  // Keep readable formatting without being overly aggressive with decimals.
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 6
  }).format(n);
}

function formatMoney(n, currency) {
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(n);
}

function isPositiveNumberString(s) {
  if (s === "") return false;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0;
}

/**
 * PUBLIC_INTERFACE
 */
export default function App() {
  /** Main application component. */
  const [amount, setAmount] = useState("100");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");

  const [isLoading, setIsLoading] = useState(false);
  const [ratesResponse, setRatesResponse] = useState(null);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  const abortRef = useRef(null);

  const validationError = useMemo(() => {
    if (!isPositiveNumberString(amount)) return "Enter a valid amount (0 or greater).";
    if (fromCurrency === toCurrency) return "Choose two different currencies.";
    return "";
  }, [amount, fromCurrency, toCurrency]);

  const parsedAmount = useMemo(() => {
    const n = Number(amount);
    return Number.isFinite(n) ? n : NaN;
  }, [amount]);

  const converted = useMemo(() => {
    if (!ratesResponse) return NaN;
    if (validationError) return NaN;
    try {
      return convertAmount(parsedAmount, fromCurrency, toCurrency, ratesResponse);
    } catch (e) {
      return NaN;
    }
  }, [ratesResponse, parsedAmount, fromCurrency, toCurrency, validationError]);

  // Fetch rates when fromCurrency changes or when user requests refresh (via swap/inputs).
  useEffect(() => {
    let mounted = true;

    async function run() {
      setError("");
      setIsLoading(true);

      // Abort any in-flight request.
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const data = await getRates(fromCurrency, { signal: controller.signal, maxAgeMs: 15_000 });
        if (!mounted) return;
        setRatesResponse(data);
        setLastUpdated(data.fetchedAt);
      } catch (e) {
        if (!mounted) return;
        // Ignore abort errors
        if (e && typeof e === "object" && e.name === "AbortError") return;
        setRatesResponse(null);
        setLastUpdated(null);
        setError(e?.message || "Failed to fetch exchange rates.");
      } finally {
        if (!mounted) return;
        setIsLoading(false);
      }
    }

    run();

    return () => {
      mounted = false;
    };
  }, [fromCurrency]);

  function onSwap() {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  const rateValue = useMemo(() => {
    if (!ratesResponse || !ratesResponse.rates) return NaN;
    const r = ratesResponse.rates[toCurrency];
    return Number.isFinite(Number(r)) ? Number(r) : NaN;
  }, [ratesResponse, toCurrency]);

  return (
    <div className="appShell">
      <header className="header">
        <div className="headerInner">
          <div className="brand">
            <div className="brandMark" aria-hidden="true" />
            <div>
              <h1 className="title">Currency Converter</h1>
              <p className="subtitle">Live exchange rates • Minimal, responsive UI</p>
            </div>
          </div>
          <div className="headerMeta">
            <span className="pill">
              {isLoading ? "Updating…" : lastUpdated ? "Live" : "Offline"}
            </span>
          </div>
        </div>
      </header>

      <main className="main">
        <section className="card">
          <div className="cardHeader">
            <h2 className="cardTitle">Convert</h2>
            <p className="cardHint">Enter an amount, pick currencies, and see the conversion instantly.</p>
          </div>

          <div className="formGrid">
            <div className="field fieldSpan2">
              <label className="label" htmlFor="amount">
                Amount
              </label>
              <input
                id="amount"
                className="input"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(validationError)}
              />
              <div className="help">
                {validationError ? (
                  <span className="helpError">{validationError}</span>
                ) : (
                  <span>Tip: you can type decimals (e.g. 12.50)</span>
                )}
              </div>
            </div>

            <CurrencySelect
              id="fromCurrency"
              label="From"
              value={fromCurrency}
              onChange={setFromCurrency}
              options={CURRENCIES}
              disabled={isLoading}
            />

            <div className="swapWrap">
              <button
                type="button"
                className="swapBtn"
                onClick={onSwap}
                disabled={isLoading}
                aria-label="Swap currencies"
                title="Swap currencies"
              >
                ⇄
              </button>
            </div>

            <CurrencySelect
              id="toCurrency"
              label="To"
              value={toCurrency}
              onChange={setToCurrency}
              options={CURRENCIES}
              disabled={isLoading}
            />
          </div>

          <div className="divider" />

          <div className="resultsGrid" aria-live="polite">
            <div className="resultBox">
              <div className="resultLabel">Converted amount</div>
              <div className="resultValue">
                {validationError || error ? "—" : formatMoney(converted, toCurrency)}
              </div>
              <div className="resultSub">
                {validationError || error || !Number.isFinite(rateValue)
                  ? "—"
                  : `1 ${fromCurrency} = ${formatNumber(rateValue)} ${toCurrency}`}
              </div>
            </div>

            <div className="statusBox">
              <div className="statusRow">
                <span className="statusKey">Status</span>
                <span className="statusVal">{isLoading ? "Fetching latest rates…" : "Ready"}</span>
              </div>
              <div className="statusRow">
                <span className="statusKey">Last updated</span>
                <span className="statusVal">
                  {lastUpdated ? lastUpdated.toLocaleString() : "—"}
                </span>
              </div>

              {error ? (
                <div className="alert" role="alert">
                  <div className="alertTitle">Couldn’t load exchange rates</div>
                  <div className="alertBody">{error}</div>
                  <div className="alertHint">
                    Check your connection, or configure an API provider via environment variables.
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="card cardSecondary">
          <h2 className="cardTitle">About</h2>
          <p className="cardHint">
            This app fetches live exchange rates on currency changes, caches briefly, and shows
            last-updated time. It includes basic validation and handles API errors gracefully.
          </p>
        </section>
      </main>

      <footer className="footer">
        <span>
          Data source configurable via env. Default provider: exchangerate.host.
        </span>
      </footer>
    </div>
  );
}
