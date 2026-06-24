# DESLOPPIFY — Cleanup Backlog (tapiz-lms-student-android)

Desloppify scan performed 2026-06-22. Codebase is **well-architected overall**
(clean layering, documented core, tolerant DTOs, single-flight TTL cache, graceful
`Outcome` error mapping). Findings below are the rough edges, not a rewrite mandate.

Scope reviewed: build config, manifest, `core/`, `data/` (remote/local/repository),
a representative slice of `ui/` (ViewModels, screens, theme), tests, docs.

Status legend: `[ ]` open · `[~]` in progress · `[x]` done

> **Cleanup pass completed 2026-06-22.** All actionable items below (C2, M1–M6, P1–P6)
> are **done**, including P3 (at-rest encryption via a Keystore-backed AES/GCM `Crypto`
> helper). C1 remains an accepted risk (private repo). Verified green:
> `:app:compileDebugKotlin` (0 errors) + `:app:testDebugUnitTest` (20 tests, 0 failures).

---

## 1. Critical

### [x] C2 — Build-artifact error logs committed  ✅ DONE
- **Where:** `.kotlin/errors/errors-*.log` (5 files), git-tracked.
- **Why it matters:** Pure noise in the repo; `.kotlin/` is a Kotlin compiler scratch
  dir that should never be versioned. Low risk but pairs with C1 as "secrets/artifacts
  hygiene".
- **Recommendation:** `git rm -r --cached .kotlin/` and add `/.kotlin/` to `.gitignore`.
- **Safe to fix now?** Yes — trivial, no behavior impact.

---

## 2. Medium cleanup

### [x] M1 — Declared deep link does nothing (broken feature)  ✅ DONE (deep link removed; re-add with handler when reset flow lands)
- **Where:** `AndroidManifest.xml:33-38` declares `tapizlms://reset-password` intent
  filter, but `MainActivity` never reads `intent.data` — no code anywhere handles the
  incoming URI (grep for `intent`/`getIntent`/`reset-password` in code = none).
- **Why it matters:** Tapping the password-reset email link opens the app to a blank
  Home/Login instead of the reset screen — a dead UX path the user will hit. Either the
  feature is half-built or the filter is leftover.
- **Recommendation:** Decide intent. Either (a) wire `MainActivity.onNewIntent` +
  `onCreate` to parse the token and route to `ChangePasswordScreen`/reset flow, or
  (b) remove the intent-filter until the flow exists. Don't ship a link that no-ops.
- **Safe to fix now?** Removal is safe immediately. Wiring it up is a small feature, not
  a cleanup — schedule separately.

### [x] M2 — `apiCall { } → Outcome.Success(Unit)` boilerplate duplicated despite `toUnit()` existing  ✅ DONE (added onSuccess + reused toUnit; removed local toUnitOutcome dup)
- **Where:** `RepoExt.toUnit()` already exists, but the verbose
  `when (val r = apiCall {…}) { is Success -> Outcome.Success(Unit); is Failure -> r }`
  is hand-written ~9× across `AuthRepository.kt` (6×), `QuizRepository.kt`,
  `AssistantSubjectDetailViewModel.kt`.
- **Why it matters:** Same shape repeated; the helper that collapses it is unused.
  Future mutations will copy the long form by example.
- **Recommendation:** Replace those blocks with `apiCall { … }.toUnit()` (and any
  cache-invalidation variants with a small `.onSuccess { … }.toUnit()` helper if needed).
  Pure refactor, behavior-preserving.
- **Safe to fix now?** Yes — mechanical, covered by compile + smoke.

### [x] M3 — `SessionManager` is a hand-maintained fan-out registry  ✅ DONE (ClearableCache +  multibinding; CacheModule.kt)
- **Where:** `data/repository/SessionManager.kt` injects **11 repositories** and calls
  `clearCache()` on each by hand. CLAUDE.md even warns "When you add a repo with a cache,
  clear it in `AuthRepository.logout()`" — i.e. a known fragile manual step.
- **Why it matters:** Adding a new cached repo and forgetting to register it here = stale
  data leaking across user sessions on the same device (privacy bug). The compiler won't
  catch the omission.
- **Recommendation:** Introduce a `ClearableCache` interface (`suspend fun clearCache()`),
  have cached repos implement it, and inject `Set<@JvmSuppressWildcards ClearableCache>`
  via Hilt multibinding (`@IntoSet`). `SessionManager.clear()` then iterates the set —
  new repos auto-enroll. Keep `OfflineCache` + `TokenStore` explicit (ordering matters).
- **Safe to fix now?** Yes, but it's a structural change touching every repo's signature —
  do it as one focused task, verify logout clears everything on the emulator.

### [x] M4 — `Color.kt` is dead code (~17 unused symbols / whole legacy palette)  ✅ DONE (file deleted)
- **Where:** `ui/theme/Color.kt` (legacy "glass" palette). Cross-ref shows **zero** real
  references outside the file — the one `Primary` grep hit is a comment word in
  `GlassControls.kt`, not the symbol. The active palette lives in `TapizColors.kt`
  (`AppColors`). File even self-labels "Back-compat aliases (older screens referenced
  these)" — nothing references them now.
- **Why it matters:** Two color sources confuse "where do I add a token?" (CLAUDE.md says
  `TapizColors`), and dead hex literals invite accidental reuse that bypasses the
  theme-aware accessor.
- **Recommendation:** Delete `Color.kt` entirely. Confirm a clean
  `:app:compileDebugKotlin` after (grep already shows no external refs).
- **Safe to fix now?** Yes — verified unreferenced; compile is the safety net.

### [x] M5 — Stale planning doc in repo root  ✅ DONE (moved to docs/archive/, marked historical)
- **Where:** `04-tapiz-lms-android-merged.md` (185 lines) — the original "spojena
  student+asistent" implementation plan, now fully realized in code.
- **Why it matters:** Reads as current spec but is a historical artifact; future readers
  may treat finished TODOs as open work. PROJECT_MEMORY/ROADMAP already cover live state.
- **Recommendation:** Move to `docs/archive/` (or delete) and, if any decisions in it are
  still load-bearing, fold them into `docs/PROJECT_MEMORY.md`.
- **Safe to fix now?** Yes — docs only.

### [x] M6 — No OkHttp timeouts configured  ✅ DONE (connect/read/write timeouts; no callTimeout to protect  downloads)
- **Where:** `core/di/NetworkModule.kt:48-53` — `OkHttpClient.Builder()` sets no
  `connectTimeout`/`readTimeout`/`callTimeout` (defaults: 10s connect/read/write, **no**
  overall call timeout).
- **Why it matters:** On a flaky mobile network a stalled response can hang a request far
  longer than a student will wait, with no upper bound; attachment downloads
  (`AttachmentDownloader`) can stall indefinitely.
- **Recommendation:** Add explicit `connectTimeout(15s)`, `readTimeout(30s)`,
  `callTimeout(45s)` (tune to taste). One-line-each builder change.
- **Safe to fix now?** Yes — low risk, improves resilience.

---

## 3. Nice-to-have polish

### [x] P1 — Inconsistent formal/informal address (T/V) in user-facing copy  ✅ DONE (defaultHttpMessage + auth screens normalized to informal ti)
- **Where:** `core/Outcome.kt` mixes informal `friendlyForCode` ("Nemaš pristup ovom
  resursu." L92) with formal `defaultHttpMessage` ("Nemate pristup ovom resursu." L98,
  "Pokušajte ponovo" L100). The app voice elsewhere (CLAUDE.md, login copy) is **informal
  ti** ("Prijavi se ponovo", "Proveri internet").
- **Why it matters:** Tone whiplash within the same error surface; small but noticeable.
- **Recommendation:** Normalize `defaultHttpMessage` to the informal *ti* form to match
  the rest of the app.
- **Safe to fix now?** Yes — copy only.

### [x] P2 — QR login-token parser doesn't validate host  ✅ DONE (host must be tapiz.site or *.tapiz.site)
- **Where:** `ui/attendance/ScanViewModel.kt:94-101` `parseLoginToken` accepts **any**
  string containing `qr-confirm` + `token=` — e.g. `https://evil.com/qr-confirm?token=…`.
- **Why it matters:** A crafted QR could drive the approve-login sheet for a non-Tapiz
  URL. Impact is limited (still requires the user to confirm, and the backend must accept
  the token), but it's a needless trust gap.
- **Recommendation:** Require the host to be a known Tapiz origin (`tapiz.site` /
  configured base) before treating it as a login QR.
- **Safe to fix now?** Yes — tighten the guard; verify a real desktop-login QR still works
  on the emulator.

### [x] P3 — Offline cache stores student PII unencrypted on disk  ✅ DONE (Keystore AES/GCM Crypto; encrypts tokens + cache PII; decrypt-fail = clean re-login)
- **Where:** `data/local/OfflineCache.kt` persists serialized models (profile, grades,
  attendance) in a plain Preferences DataStore; `TokenStore` likewise stores JWT +
  refresh token in plaintext. (Backups already exclude both — see `backup_rules.xml` /
  `data_extraction_rules.xml`, good.)
- **Why it matters:** On a rooted/compromised device, tokens and PII are readable. For an
  LMS this is moderate, not high — but worth a deliberate decision.
- **Recommendation:** Consider `EncryptedSharedPreferences`/`androidx.security.crypto`
  (or DataStore-over-Tink) for at least `TokenStore`. Document the choice either way.
- **Safe to fix now?** Yes but non-trivial (key migration); schedule deliberately, not a
  quick fix.

### [x] P4 — Partial-data error banner shows alongside content  ✅ DONE (split notice vs error; new soft NoticeBanner)
- **Where:** `ui/home/HomeViewModel.kt:158` sets `error =` "Neki podaci…" when some
  per-subject attendance calls fail, **while still rendering** the subjects/agenda it did
  get. Depending on `HomeScreen`, this can show an error banner over a populated dashboard.
- **Why it matters:** Mild UX confusion ("is it broken or not?").
- **Recommendation:** Demote partial failures to a softer inline notice (or a one-shot
  toast) distinct from the full-failure `ErrorBanner`. Confirm `HomeScreen` renders it as
  non-blocking.
- **Safe to fix now?** Yes — small, but verify on device.

### [x] P5 — Test coverage limited to `TtlCache`  ✅ DONE (ApiCallTest 8 + EmailGeneratorTest 7)
- **Where:** `app/src/test/` has only `TtlCacheTest.kt`. Untested: `Outcome`/`apiCall`
  error mapping (incl. the 401-prose-suppression logic), `JwtClaims.decode`,
  `SessionAuthenticator` refresh/clear branches, `ScanViewModel` QR parsing,
  `EmailGenerator` transliteration.
- **Why it matters:** These are pure, security-relevant, easy-to-unit-test functions;
  regressions here are silent. Highest value: `apiCall` mapping + QR parsing + JWT decode.
- **Recommendation:** Add focused JVM unit tests for the pure mappers/parsers (no Android
  deps except `JwtClaims` which uses `android.util.Base64` → either Robolectric or extract
  the decode to a pure function).
- **Safe to fix now?** Yes — additive, no production change.

### [x] P6 — `apiCall` swallows all unknown exceptions into a generic message  ✅ DONE (debug-only guarded Log.w in apiCall)
- **Where:** `core/Outcome.kt:45-47` — `catch (e: Exception)` → "neočekivana greška" with
  no logging/telemetry.
- **Why it matters:** Serialization mismatches and other bugs are invisible in the field;
  hard to diagnose without a crash or a log.
- **Recommendation:** Route unexpected exceptions to the existing telemetry
  (`tapiz-sentinel`/`@tapizlabs/telemetry`) if wired for this app, or at minimum a
  `Log.w` in debug, before returning the friendly message.
- **Safe to fix now?** Yes — additive.

---

## Accepted risk (decided, not actioned)

### C1 — Release keystore + signing passwords committed to git *(accepted)*
- **Where:** `keystore.properties` (plaintext passwords) + `app/tapiz-student-release.jks`,
  both git-tracked and in history on `origin`.
- **Decision (2026-06-22):** Accepted — repo stays **permanently private**, single owner.
  Risk of exposure judged acceptable under that constraint.
- **Residual risk to keep in mind:** the key + passwords live in history forever, so this
  re-opens if the repo is ever made public, forked, shared, wired into CI, or the GitHub
  account is compromised. If any of those happen → rotate the signing key and purge history.
- **Minimal hygiene (still worth doing, cheap):** add `*.jks` and `keystore.properties`
  to `.gitignore` so a *new* secret isn't committed by accident. Doesn't touch what's
  already in history.

---

## Out of scope / explicitly fine (don't "fix")
- `Glass*` component naming is intentionally legacy (CLAUDE.md): solid Soft/iOS surfaces,
  name kept for history. Not a rename task.
- All UI strings hardcoded Serbian (no `strings.xml`) is a **deliberate** single-locale
  decision (CLAUDE.md). Don't migrate to resources unless localization scope changes.
- `runBlocking` in `AuthInterceptor`/`SessionAuthenticator` runs on OkHttp dispatcher
  threads (not main) — acceptable.
- DTO tolerance (`ignoreUnknownKeys`, defaults) is by design.

---

## Suggested order
1. **C2** (.kotlin logs — trivial hygiene)
2. **M4** (delete dead `Color.kt` — trivial, verified)
3. **M2** (`toUnit()` dedup — mechanical)
4. **M1** (decide deep-link: wire or remove)
5. **M6** (OkHttp timeouts)
6. **M3** (SessionManager multibinding — structural)
7. **M5** (archive stale doc)
8. **P1–P6** as capacity allows (P5 tests + P2 QR host check are highest value)

*(C1 accepted — private repo; see "Accepted risk" above.)*
