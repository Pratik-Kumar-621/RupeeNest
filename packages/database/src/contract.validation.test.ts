import assert from "node:assert/strict";
import { describe, it } from "node:test";
import contract from "./prisma/contract.json" with { type: "json" };

type ContractTable = {
  columns: Record<string, {
    dataType: string;
    typeParams?: { precision: number; scale: number };
  }>;
  primaryKey: { columns: string[] };
  uniques: Array<{ columns: string[] }>;
  foreignKeys: Array<{
    source: { columns: string[] };
    target: { tableName: string; columns: string[] };
  }>;
  checks?: Array<{ expression: string }>;
};

const tableRecords = contract.storage.namespaces.public.entries.table as unknown as Record<string, ContractTable>;

function hasForeignKey(
  sourceTable: string,
  sourceColumns: string[],
  targetTable: string,
  targetColumns: string[],
): boolean {
  return tableRecords[sourceTable].foreignKeys.some((foreignKey) =>
    foreignKey.source.columns.join(",") === sourceColumns.join(",")
      && foreignKey.target.tableName === targetTable
      && foreignKey.target.columns.join(",") === targetColumns.join(","),
  );
}

describe("emitted Prisma contract", () => {
  it("contains the requested models and UUID primary keys", () => {
    const models = [
      "User",
      "UserPreference",
      "Account",
      "Category",
      "Transaction",
      "Budget",
      "RecurringTransaction",
      "TransactionAttachment",
      "Tag",
      "TransactionTag",
    ];
    for (const model of models) {
      assert.ok(tableRecords[model], `missing ${model} table`);
      const idColumn = (tableRecords[model].columns as Record<string, { dataType: string }>).id;
      assert.equal(idColumn.dataType, "pg/uuid", `${model}.id must be UUID`);
    }
    assert.deepEqual(tableRecords.TransactionTag.primaryKey.columns, ["id"]);
    assert.ok(tableRecords.TransactionTag.uniques.some((unique) => unique.columns.join(",") === "transactionId,tagId"));
  });

  it("uses exact numeric columns for every monetary field", () => {
    const monetaryFields: Array<[string, string, number, number]> = [
      ["Account", "openingBalance", 19, 4],
      ["Account", "creditLimit", 19, 4],
      ["Transaction", "amount", 19, 4],
      ["Transaction", "convertedAmount", 19, 4],
      ["Transaction", "exchangeRate", 19, 8],
      ["Budget", "amount", 19, 4],
      ["RecurringTransaction", "amount", 19, 4],
    ];
    for (const [model, field, precision, scale] of monetaryFields) {
      const column = tableRecords[model].columns[field];
      assert.equal(column.dataType, "pg/numeric", `${model}.${field} must be numeric`);
      assert.deepEqual(column.typeParams, { precision, scale });
    }
  });

  it("enforces same-user accounts and tag ownership through composite foreign keys", () => {
    assert.equal(hasForeignKey("Transaction", ["accountId", "userId"], "Account", ["id", "userId"]), true);
    assert.equal(hasForeignKey("Transaction", ["destinationAccountId", "userId"], "Account", ["id", "userId"]), true);
    assert.equal(hasForeignKey("RecurringTransaction", ["accountId", "userId"], "Account", ["id", "userId"]), true);
    assert.equal(hasForeignKey("TransactionTag", ["transactionId", "userId"], "Transaction", ["id", "userId"]), true);
    assert.equal(hasForeignKey("TransactionTag", ["tagId", "userId"], "Tag", ["id", "userId"]), true);
  });

  it("includes amount, transfer-shape, and recurring-occurrence constraints", () => {
    const transactionChecks = (tableRecords.Transaction.checks ?? [])
      .map((check) => check.expression)
      .join("\n");
    assert.match(transactionChecks, /amount > 0/);
    assert.match(transactionChecks, /destinationAccountId.*accountId/);
    assert.match(transactionChecks, /recurringRuleId.*scheduledOccurrenceAt/);
    assert.ok(
      tableRecords.Transaction.uniques.some((unique) =>
        unique.columns.join(",") === "recurringRuleId,scheduledOccurrenceAt",
      ),
      "scheduled recurring occurrences must be unique",
    );
  });
});
