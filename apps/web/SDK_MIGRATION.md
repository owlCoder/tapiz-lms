# SDK migration

This repository no longer owns the concrete API service implementations.

The following files now re-export from `@tapizlabs/sdk`:

- `src/services/*.ts`
- `src/features/*/services/*.ts`

This keeps existing UI imports stable while moving network/API code to the separate `tapiz-sdk` repository.

Recommended next step after this migration:

1. Replace internal imports gradually, e.g.
   `src/features/subjects/services/subjectService` -> `@tapizlabs/sdk/features/subjects/services/subjectService`.
2. Once all imports are direct, delete the local re-export service files.
3. Publish `@tapizlabs/sdk` to GitHub Packages or npm and replace `file:../tapiz-sdk` with a semver version.
