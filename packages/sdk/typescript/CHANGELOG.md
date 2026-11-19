# Changelog

All notable changes to `@tapizlabs/sdk` will be documented here.

## Unreleased

- Isolate each generated API client in its own hand-written module, keeping admin, mailbox
  and exam clients out of unrelated lazy routes. Shared HTTP interceptors and public methods are unchanged.

## 0.1.22

- Added `ApiSuccessCode` / `ApiSuccessBody` contracts (paired with rest-api `SuccessCode`), exported from the contracts barrel.
- Bulk subject/attendance service return types now extend `ApiSuccessBody`.
- Added optional `refreshToken` to `LoginResult` for the mobile refresh-token flow (web clients ignore it).

## 0.1.0

- Initial publish-ready SDK package.
- Added framework-agnostic Tapiz API resources.
- Added runtime config, adapters, public entrypoints, contracts and error handling.
