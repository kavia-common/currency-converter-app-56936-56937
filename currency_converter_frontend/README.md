# Currency Converter Frontend

Modern, minimal React currency converter that fetches live exchange rates and supports:

- Currency selection (From/To)
- Amount input (basic validation)
- Live exchange-rate fetching (with brief caching)
- Conversion display + “1 FROM = X TO”
- Swap currencies
- Last updated time
- Error states (network/API failures)
- Responsive layout (mobile + desktop)

## Getting started

```bash
npm install
npm start
```

## Exchange-rate provider configuration (env)

This app defaults to `exchangerate.host` (no API key required in many environments).

To configure environment variables locally:

1. Copy `.env.example` to `.env`
2. Set variables as needed (do **not** commit secrets)

### Optional env vars

- `REACT_APP_EXCHANGE_PROVIDER`
  - `exchangerate.host` (default)
  - `openexchangerates` (requires key below)
- `REACT_APP_OPENEXCHANGERATES_APP_ID` (only if `REACT_APP_EXCHANGE_PROVIDER=openexchangerates`)
