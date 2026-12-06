import { defineConfig } from 'vitest/config';

// Tests run on the host against the dockerized dev Postgres (published on
// localhost:5432). Without these, env.ts defaults to DB_HOST='postgres'
// (the docker-internal hostname), which does not resolve outside compose.
export default defineConfig({
  test: {
    // The integration suites share ONE real database, and some of them
    // deliberately mutate schema state (e.g. payment-methods.integration.test.ts
    // renames `payment_methods` to simulate a deploy skew). Running files in
    // parallel made payment-method-constraint.integration.test.ts fail
    // intermittently with 400s. Serialise the files.
    fileParallelism: false,
    env: {
      DB_HOST: 'localhost',
      DB_PORT: '5432',
    },
    testTimeout: 15000,
  },
});
