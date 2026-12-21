export type AIActionType =
  "CREATE_TRANSACTION" | "UPDATE_TRANSACTION" | "DELETE_TRANSACTION";

export interface CreateTransactionAction {
  type: "CREATE_TRANSACTION";
  payload: {
    title: string;
    amount: number;
    transactionType: "INCOME" | "EXPENSE";
    categoryId: string | null;
    transactionDate: string;
  };
}

export interface UpdateTransactionAction {
  type: "UPDATE_TRANSACTION";
  payload: {
    transactionId: string;
    title?: string;
    amount?: number;
    categoryId?: string | null;
    transactionDate?: string;
  };
}

export interface DeleteTransactionAction {
  type: "DELETE_TRANSACTION";
  payload: {
    transactionId: string;
  };
}

export type AIAction =
  CreateTransactionAction | UpdateTransactionAction | DeleteTransactionAction;

export interface AIResponseData {
  message: string;
  action: AIAction | null;
}
