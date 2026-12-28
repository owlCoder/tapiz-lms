# Tapiz LMS Android

The Android apps of Tapiz LMS, kept on their own branch. They are no longer developed on `main`.

| Path | Contents |
| --- | --- |
| `apps/android` | Student app (Kotlin, Compose) |
| `apps/android-admin` | Admin app (Kotlin, Compose) |
| `packages/sdk/android` | Kotlin API client both apps use |

The API client is a frozen copy, generated from the API as it was at commit `18c10ce34` of `main`.
The generator was removed from `main` after that commit; check that commit out to run it again.

Licensed under AGPL-3.0, see `LICENSE`.
