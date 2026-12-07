## project-checks

- `node --test tests/*.test.mjs` passes.
- dev-kit uses its own setup. After changing anything under `base/` or `rules/`, run `node scripts/sync.mjs .` and commit the copies; CI fails if they differ. Edit the source, never the copy.
- `main` is protected: ship through a PR. It merges by itself once `Test` passes (`config/github.json`).
