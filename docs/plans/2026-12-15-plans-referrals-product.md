# Plans from settings, yearly renewal, customer referrals, Product page

Decisions (user, 2026-12-15)
- All plan prices come from Admin → Settings. `card_price_inr` = Professional price charged at checkout.
- Professional plan lasts `plan_days` (365). Existing owners of an ACTIVE card get 1 year from the migration date.
- Customers refer others with `/register?ref=<username>`. Referrer earns `referral_reward_inr` only when the referred customer's FIRST order is paid.
- Credit is never applied automatically: at renewal the customer ticks "Use ₹X credit"; usable amount = min(balance, `referral_max_credit_percent` of price).
- Product page `/product` (three.js card model + anime.js reveals) holds Plans; removed from /login.

Security
- Ledger table `referral_ledger`: unique (kind, referred_user_id) for EARN, unique (kind, order_id) for REDEEM → no double earn/redeem (webhook + browser race).
- Amount and credit computed on the server only; client sends just `use_credit: boolean`.
- No self-referral; referrer must be an existing, non-deleted client; ref only set once, at signup.
- Credit reserved (REDEEM row) when the renewal order is created; released if that order is replaced.
- Renewal is UPI (Razorpay, signature-verified) only.

Tasks
1. Settings keys + admin form fields.
2. Migration: profiles.plan_expires_at, profiles.referrer_id, orders.kind, orders.credit_paise, referral_ledger.
3. lib/referrals.ts (balance, usable credit, earn, reserve) + tests.
4. markOrderPaid: extend plan, earn referral; skip claimCard for RENEWAL.
5. access.ts: expired plan (after grace) → `renew` state.
6. Signup accepts `ref`.
7. /api/plan/renew + /dashboard/plan (status, renew, credit, referral link + history).
8. /product page + PlanCards from settings; remove plans from login.
