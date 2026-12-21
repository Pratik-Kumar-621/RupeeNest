import { accountTypeDefs } from "./account.type.js";
import { budgetTypeDefs } from "./budget.type.js";
import { categoryTypeDefs } from "./category.type.js";
import { commonTypeDefs } from "./common.type.js";
import { attachmentTypeDefs } from "./attachment.type.js";
import { recurringTransactionTypeDefs } from "./recurring-transaction.type.js";
import { tagTypeDefs } from "./tag.type.js";
import { transactionTypeDefs } from "./transaction.type.js";
import { userTypeDefs } from "./user.type.js";
import { aiTypeDefs } from "./ai.type.js";

export const typeDefs = [
  commonTypeDefs,
  userTypeDefs,
  accountTypeDefs,
  categoryTypeDefs,
  transactionTypeDefs,
  attachmentTypeDefs,
  budgetTypeDefs,
  recurringTransactionTypeDefs,
  tagTypeDefs,
  aiTypeDefs,
].join("\n");
