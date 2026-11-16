# Succexxfull

Zero-dependency Node app (Node 20.6+). Real account-name lookup through Paystack's Resolve Account API.

## Run
1. Create a Paystack account and copy your secret key (Settings > API Keys).
2. `cp .env.example .env` and paste the key.
3. `npm start`, then open http://localhost:3000

## How it works
- `GET /api/banks` loads every active Nigerian bank and fintech from Paystack (cached 24h).
- `GET /api/resolve?account_number=...&bank_code=...` returns the real account holder's name.
- The secret key stays on the server. Never put it in `public/index.html`.

## Notes
- Paystack test keys only resolve Paystack's test accounts. Use a live key for real banks.
- Balance, history and transfers are still stored in the browser (demo). Moving real money needs
  Paystack Transfers (or similar) behind this server, plus user accounts, auth and KYC.
- Without the server (e.g. opening index.html directly), the app falls back to the demo name lookup.
