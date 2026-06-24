# Changelog

All notable changes to `@tapizlabs/sdk` will be documented here.

## 0.1.22

- Added `ApiSuccessCode` / `ApiSuccessBody` contracts (paired with rest-api `SuccessCode`), exported from the contracts barrel.
- Bulk subject/attendance service return types now extend `ApiSuccessBody`.
- Added optional `refreshToken` to `LoginResult` for the mobile refresh-token flow (web clients ignore it).

## 0.1.0

- Initial publish-ready SDK package.
- Added framework-agnostic Tapiz API resources.
- Added runtime config, adapters, public entrypoints, contracts and error handling.
