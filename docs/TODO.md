# TODO

- No coverage gate here: the coverage kit expects pnpm and `src/`. Needs a variant that runs `node --test` with coverage.
- The sync never deletes: a file removed or renamed here stays in each project until removed by hand. Needs a record of what was synced.
- A new rule or kit reaches a project only once its manifest lists it.
