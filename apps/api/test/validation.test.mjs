import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApolloServer } from '@apollo/server';
import { resolvers, typeDefs } from '../dist/graphql/schema.js';
import { accountInput, parseInput, preferenceUpdate, recurringInput, transactionInput } from '../dist/utils/validation.js';

process.env.DATABASE_URL ??= 'postgresql://test:test@127.0.0.1:5432/test';
process.env.FIREBASE_PROJECT_ID ??= 'rupeenest-unit-test';
const { authenticate } = await import('../dist/middleware/auth.middleware.js');

describe('API input validation', () => {
  it('accepts exact account balances and rejects malformed currencies and credit limits', () => {
    const valid = { name: 'Main', type: 'BANK', currency: 'INR', openingBalance: '100.0001' };
    assert.equal(parseInput(accountInput, valid).openingBalance, '100.0001');
    assert.throws(() => parseInput(accountInput, { ...valid, currency: 'inr' }));
    assert.throws(() => parseInput(accountInput, { ...valid, creditLimit: '-1' }));
  });

  it('requires positive transaction amounts and valid conversion fields', () => {
    const valid = {
      accountId: 'd9428888-122b-4f1c-a6ca-4a3f4f43c052', type: 'EXPENSE', amount: '4.0001', currency: 'INR',
      transactionDate: '2026-12-18T12:00:00.000Z',
    };
    assert.equal(parseInput(transactionInput, valid).amount, '4.0001');
    assert.throws(() => parseInput(transactionInput, { ...valid, amount: '0' }));
    assert.throws(() => parseInput(transactionInput, { ...valid, convertedAmount: '2.00' }));
  });

  it('validates recurrence intervals, dates, and preference values', () => {
    const recurring = {
      accountId: 'd9428888-122b-4f1c-a6ca-4a3f4f43c052', type: 'EXPENSE', amount: '1', currency: 'INR',
      description: 'Rent', frequency: 'MONTHLY', interval: 1, startDate: '2026-12-01T00:00:00.000Z', nextDueAt: '2027-01-01T00:00:00.000Z',
    };
    assert.equal(parseInput(recurringInput, recurring).interval, 1);
    assert.throws(() => parseInput(recurringInput, { ...recurring, interval: 0 }));
    assert.throws(() => parseInput(preferenceUpdate, { weekStartDay: 7 }));
    assert.throws(() => parseInput(preferenceUpdate, { theme: 'BLUE' }));
  });
});

describe('GraphQL schema', () => {
  it('constructs and serves the registered API schema', async () => {
    const server = new ApolloServer({ typeDefs, resolvers });
    await server.start();
    try {
      const result = await server.executeOperation({ query: '{ __schema { queryType { name } } }' });
      assert.equal(result.body.kind, 'single');
      if (result.body.kind === 'single') assert.equal(result.body.singleResult.data?.__schema?.queryType?.name, 'Query');
    } finally {
      await server.stop();
    }
  });
});

describe('Firebase authentication middleware', () => {
  it('rejects missing and non-Bearer authorization headers', async () => {
    await assert.rejects(authenticate(undefined), (error) => error.extensions.code === 'UNAUTHENTICATED');
    await assert.rejects(authenticate('Basic abc'), (error) => error.extensions.code === 'UNAUTHENTICATED');
  });
});
