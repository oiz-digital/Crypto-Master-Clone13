---
name: Rate Limiter IPv6 Fix
description: How to configure express-rate-limit keyGenerators to avoid ERR_ERL_KEY_GEN_IPV6 validation errors
---

Always use `ipKeyGenerator(req)` from `express-rate-limit` instead of `req.ip` directly in custom keyGenerator functions.

```ts
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const myLimiter = rateLimit({
  keyGenerator: (req) => ipKeyGenerator(req),  // CORRECT
  // keyGenerator: (req) => req.ip ?? "unknown",  // WRONG - causes ERR_ERL_KEY_GEN_IPV6
});
```

For user-keyed limiters (e.g. trade limiter), use:
```ts
keyGenerator: (req) => (req as any).userId ?? ipKeyGenerator(req),
```

**Why:** express-rate-limit v8+ validates keyGenerators and throws if they access IPv6 IPs without normalization via `ipKeyGenerator`.

**How to apply:** Any time a rate limiter is added or modified in `artifacts/api-server/src/middlewares/rate-limit.middleware.ts`.
