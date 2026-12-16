import { db } from "./prisma/db.js";

export type AccountBalance = {
  accountId: string;
  currency: string;
  accountType: "CASH" | "BANK" | "UPI" | "CREDIT_CARD" | "WALLET" | "OTHER";
  /** Exact decimal text. Credit card balances are positive amounts owed. */
  balance: string;
  isLiability: boolean;
};

/**
 * Calculate a ledger balance from the opening balance and transactions.
 * `authenticatedUserId` must be the internal User.id resolved after Firebase
 * token verification; it is used to scope the account lookup.
 */
export async function getAccountBalance(
  authenticatedUserId: string,
  accountId: string,
): Promise<AccountBalance | null> {
  const query = db.raw.sql`
    SELECT
      a."id" AS "accountId",
      a."currency" AS "currency",
      a."type" AS "accountType",
      (
        a."openingBalance" + COALESCE(SUM(
          CASE
            WHEN a."type" = 'CREDIT_CARD' THEN CASE
              WHEN t."accountId" = a."id" AND t."type" = 'EXPENSE'
                THEN COALESCE(t."convertedAmount", t."amount")
              WHEN t."accountId" = a."id" AND t."type" = 'INCOME'
                THEN -COALESCE(t."convertedAmount", t."amount")
              WHEN t."accountId" = a."id" AND t."type" = 'TRANSFER' THEN t."amount"
              WHEN t."destinationAccountId" = a."id" AND t."type" = 'TRANSFER'
                THEN -COALESCE(t."convertedAmount", t."amount")
              ELSE 0::numeric
            END
            ELSE CASE
              WHEN t."accountId" = a."id" AND t."type" = 'INCOME'
                THEN COALESCE(t."convertedAmount", t."amount")
              WHEN t."accountId" = a."id" AND t."type" = 'EXPENSE'
                THEN -COALESCE(t."convertedAmount", t."amount")
              WHEN t."accountId" = a."id" AND t."type" = 'TRANSFER' THEN -t."amount"
              WHEN t."destinationAccountId" = a."id" AND t."type" = 'TRANSFER'
                THEN COALESCE(t."convertedAmount", t."amount")
              ELSE 0::numeric
            END
          END
        ), 0::numeric)
      )::text AS "balance",
      (a."type" = 'CREDIT_CARD') AS "isLiability"
    FROM "public"."Account" AS a
    LEFT JOIN "public"."Transaction" AS t
      ON t."accountId" = a."id" OR t."destinationAccountId" = a."id"
    WHERE a."userId" = ${authenticatedUserId}::uuid
      AND a."id" = ${accountId}::uuid
    GROUP BY a."id", a."currency", a."type", a."openingBalance"
  `.returnsRow({
    accountId: "pg/uuid@1",
    currency: "sql/varchar@1",
    accountType: "pg/text@1",
    balance: "pg/text@1",
    isLiability: "pg/bool@1",
  });

  for await (const row of db.runtime().query(query.build())) {
    return row as AccountBalance;
  }
  return null;
}
