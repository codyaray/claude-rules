# @codyaray/ui

Shared UI: `Tooltip`, `Kbd`, the keyboard guards (`keyboard`) and `useHasKeyboard`. It ships TypeScript source, so the app compiles it.

## Install
Pin a tag:

```
pnpm add "github:codyaray/dev-kit#ui-v0.1.0&path:/packages/ui"
```

## What the app provides
- **Next.js:** `transpilePackages: ["@codyaray/ui"]`.
- **Tailwind 3:** add `./node_modules/@codyaray/ui/src/**/*.{ts,tsx}` to `content`, define the `overlay-top` z-index (above modals) and a `fine-pointer` variant (`@media (hover: hover) and (pointer: fine)`).
- **Vitest:** `test.server.deps.inline: ["@codyaray/ui"]`.

## Release
Bump `version` in `package.json`, merge, then tag that commit on `main` as `ui-v<version>`. Apps move when they change their tag.

## Develop
```
pnpm install
pnpm typecheck
pnpm test
```
