# Authentication vertical slice

UserManager implements EF-01 through its existing UserServices port. No component,
connector instance, or architectural attachment was added. Browser requests use
RESTConnector, the auth facade uses UserCall, and UserManager uses RepoUser and
Storage's DatabaseConnector. Protected server rendering enters the same facade
through `requireIdentity`; it does not call business or database implementations.

## Implementation and contracts

- `src/components/user-manager/user-manager.ts`: registration, authentication,
  fresh session lookup, logout/revocation, and safe search support.
- `src/components/user-manager/schemas.ts`: strict domain validation. Emails and
  usernames are normalized to lowercase; usernames are 3–40 ASCII characters,
  display names 1–80, emails at most 254, and passwords 12–128 characters.
- `src/infrastructure/security/user-security.ts`: Argon2id (19,456 KiB, two
  iterations, parallelism one), 32 random bytes encoded as an opaque token,
  SHA-256 token hashing, clock, and seven-day lifetime. These are injected
  technical dependencies, not extra C&C component ports.
- `src/components/application-api/authentication-api.ts`: narrow
  AuthenticationRequests facade and explicit public DTO mapping.
- `src/components/application-api/auth-http.ts`: HTTP, cookie, JSON, origin, and
  sanitized error handling. `app/api/auth/*/route.ts` only supplies operation and
  composition. Request schemas reject extra caller IDs rather than ignoring them.
- `src/infrastructure/composition/auth-runtime.ts`: real Storage/UserManager
  assembly, extended through `composePosts` to include real FriendManager,
  PostManager and PostRequests. `composeAuthentication` remains available for
  the auth-only factory subset. No fake social services are needed. Runtime services are
  module scoped; only the development database client/pool can survive HMR.
- `app/{register,login,account}/page.tsx` and `src/ui/components/`: accessible
  forms, a server-protected identity page, and logout. Login now lands on the
  protected `/feed`; navigation retains `/account` and `/friends`.

Public credential request types live in `contracts/auth-input.ts`; client modules
may use these through safe DTO type exports. Internal account/session records,
UserSecurity, and SessionGrant remain server contracts. The adapter sets the
grant's raw token in a cookie and returns only the public user whitelist.

## HTTP and session behavior

POST `/api/auth/register` returns 201 with a safe user; registration does not log
the user in. POST `/api/auth/login` returns 200 and issues a cookie. GET
`/api/auth/session` returns the current safe user or 401. POST `/api/auth/logout`
revokes the stored session and clears the cookie, returning 204.

All POSTs require an exact configured `APP_ORIGIN`, reject cross-site Fetch
Metadata, accept only the `application/json` media type (parameters allowed), and
bound streamed JSON to 16 KiB. All endpoints reject query parameters. Error
responses omit stack traces, database details, and credentials; unknown account
and wrong password have the same public failure. Dummy Argon2 verification is
performed for unknown accounts. Unique database constraints handle racing signup.

Only the token's SHA-256 hash is stored. Every protected request resolves the
session against Storage and the injected clock; expiry is not delegated to browser
cookie expiry or a cleanup job. Logout persists revocation, so replay fails.
Responses are `no-store`; session responses vary by Cookie. The protected page is
dynamic and redirects guests before rendering identity. Login/logout use full
navigation so browser route state is invalidated.

The cookie is HTTP-only, SameSite=Lax, path `/`, and has finite Max-Age/Expires.
`Secure` is enabled whenever NODE_ENV is production. Development uses ordinary
HTTP localhost. Production tests retain Secure on HTTP loopback and verify actual
Chromium cookie acceptance; no production-cookie downgrade is built into tests.
Deployments outside a trustworthy local origin require HTTPS. APP_ORIGIN must
match the actual origin, including a different port in another worktree.

## Verification

`pnpm test` covers fake-port domain rules, facade/HTTP delegation, strict input,
cookie flags, expiry/revocation, sanitized errors, and the import policy.
`tests/integration/auth.test.ts` verifies real Argon2id hashes, normalized uniqueness,
hashed session persistence, fresh-client validation, expiry, and revocation in an
isolated PostgreSQL database.

After `pnpm exec playwright install chromium`, run `pnpm test:auth` or its
equivalent `pnpm test:e2e`. The runner owns a unique disposable Compose database,
applies migrations, seeds twice, runs database tests, builds the production app,
checks HTTP security and an actual app-process restart with the same cookie, then
runs `tests/e2e/auth.spec.ts`. That journey registers, logs in, reloads the protected
page, checks real Secure/HTTP-only cookies and mobile overflow, and logs out.
Separate browser regressions verify no-JS POST/readiness and maximum-length
unbroken identity rendering without mobile overflow.
Database restart/persistence and verified isolated cleanup follow. Developer data
is never reset. Build/typegen and this pipeline must run sequentially because they
share `.next`. Screenshots are ignored artifacts, not architectural evidence alone.

Stages 6-9 implement Docker startup, friendship, posts/feed and private messaging;
profile editing remains unimplemented. This small course prototype has no distributed login rate
limiter or account recovery workflow; neither is claimed by EF-01.
