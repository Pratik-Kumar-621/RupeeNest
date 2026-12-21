"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { runGraphQLQuery } from "@/store/queries/graphql-client";
import { Icon } from "../../components/app-icon";
import { useFinance, type TransactionInput } from "../../components/finance-context";
import { dateAtTimeZoneNoon, formatDate, formatMoney } from "../../components/finance-utils";

type AIAction =
  | {
      type: "CREATE_TRANSACTION";
      payload: {
        title: string;
        amount: number;
        transactionType: "INCOME" | "EXPENSE";
        categoryId: string | null;
        transactionDate: string;
      };
    }
  | {
      type: "UPDATE_TRANSACTION";
      payload: {
        transactionId: string;
        title?: string;
        amount?: number;
        categoryId?: string | null;
        transactionDate?: string;
      };
    }
  | {
      type: "DELETE_TRANSACTION";
      payload: { transactionId: string };
    };

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  action?: AIAction;
  actionStatus?: "pending" | "applying" | "applied" | "dismissed";
  actionError?: string;
};

type AskAIResult = {
  askAI: {
    message: string;
    action: unknown;
  };
};

const askAIMutation = `
  mutation AskAI($prompt: String!) {
    askAI(prompt: $prompt) {
      message
      action {
        type
        payload {
          title
          amount
          transactionType
          categoryId
          transactionDate
          transactionId
        }
      }
    }
  }
`;

const suggestions = [
  {
    title: "Review spending",
    prompt: "Analyze my spending habits and highlight anything worth reviewing.",
  },
  {
    title: "Build savings",
    prompt: "How can I save more money based on a practical monthly budget?",
  },
  {
    title: "Plan a budget",
    prompt: "Give me a simple budgeting plan for monthly income and expenses.",
  },
  {
    title: "Improve finances",
    prompt: "What are three practical ways I can improve my personal finances?",
  },
];

function createMessage(
  role: Message["role"],
  content: string,
  action?: AIAction,
  actionError?: string,
): Message {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    timestamp: new Date(),
    action,
    actionStatus: action ? "pending" : undefined,
    actionError,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isActionDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseAIAction(value: unknown): AIAction | null {
  if (!isRecord(value) || !isRecord(value.payload)) return null;
  const payload = value.payload;

  if (value.type === "CREATE_TRANSACTION") {
    if (
      typeof payload.title === "string" &&
      typeof payload.amount === "number" &&
      (payload.transactionType === "INCOME" || payload.transactionType === "EXPENSE") &&
      (typeof payload.categoryId === "string" || payload.categoryId == null) &&
      isActionDate(payload.transactionDate)
    ) {
      return {
        type: value.type,
        payload: {
          title: payload.title,
          amount: payload.amount,
          transactionType: payload.transactionType,
          categoryId: typeof payload.categoryId === "string" ? payload.categoryId : null,
          transactionDate: payload.transactionDate,
        },
      };
    }
    return null;
  }

  if (value.type === "UPDATE_TRANSACTION") {
    const valid =
      typeof payload.transactionId === "string" &&
      (payload.title === undefined || typeof payload.title === "string") &&
      (payload.amount === undefined || typeof payload.amount === "number") &&
      (payload.categoryId === undefined || typeof payload.categoryId === "string" || payload.categoryId === null) &&
      (payload.transactionDate === undefined || isActionDate(payload.transactionDate));
    if (valid && typeof payload.transactionId === "string") {
      return {
        type: value.type,
        payload: {
          transactionId: payload.transactionId,
          ...(typeof payload.title === "string" ? { title: payload.title } : {}),
          ...(typeof payload.amount === "number" ? { amount: payload.amount } : {}),
          ...(typeof payload.categoryId === "string" || payload.categoryId === null
            ? { categoryId: payload.categoryId }
            : {}),
          ...(typeof payload.transactionDate === "string"
            ? { transactionDate: payload.transactionDate }
            : {}),
        },
      };
    }
    return null;
  }

  if (value.type === "DELETE_TRANSACTION" && typeof payload.transactionId === "string") {
    return { type: value.type, payload: { transactionId: payload.transactionId } };
  }
  return null;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function AIAssistant() {
  const {
    accounts,
    categories,
    transactions,
    preferences,
    saving,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAccounts, setSelectedAccounts] = useState<Record<string, string>>({});

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (text: string) => {
      const prompt = text.trim();

      if (!prompt || loading) return;

      if (prompt.length > 2000) {
        setError("Message cannot exceed 2000 characters.");
        return;
      }

      setError(null);
      setInput("");

      const userMessage = createMessage("user", prompt);

      setMessages((current) => [...current, userMessage]);
      setLoading(true);

      try {
        const data = await runGraphQLQuery<AskAIResult>(askAIMutation, {
          prompt,
        });

        const action = data.askAI.action == null ? null : parseAIAction(data.askAI.action);
        const assistantMessage = createMessage(
          "assistant",
          data.askAI.message,
          action ?? undefined,
          data.askAI.action != null && !action
            ? "The suggested action could not be safely understood, so it was not applied."
            : undefined,
        );

        setMessages((current) => [...current, assistantMessage]);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        textareaRef.current?.focus();
      }
    },
    [loading],
  );

  const applyAction = async (message: Message) => {
    if (!message.action || message.actionStatus !== "pending") return;
    setMessages((current) =>
      current.map((item) =>
        item.id === message.id ? { ...item, actionStatus: "applying", actionError: undefined } : item,
      ),
    );

    try {
      const { action } = message;
      if (action.type === "CREATE_TRANSACTION") {
        const accountId =
          selectedAccounts[message.id] ??
          accounts.find((account) => account.isDefault)?.id ??
          accounts[0]?.id;
        if (!accountId) throw new Error("Add an account before creating a transaction.");
        if (!action.payload.title.trim() || !Number.isFinite(action.payload.amount) || action.payload.amount <= 0) {
          throw new Error("The suggested transaction details are invalid.");
        }
        const category = action.payload.categoryId
          ? categories.find((item) => item.id === action.payload.categoryId)
          : null;
        if (action.payload.categoryId && (!category || category.type !== action.payload.transactionType)) {
          throw new Error("The suggested category is unavailable. Ask RupeeNest AI to choose another category.");
        }
        const account = accounts.find((item) => item.id === accountId);
        if (!account) throw new Error("Choose an available account.");

        await createTransaction({
          accountId,
          destinationAccountId: null,
          categoryId: category?.id ?? null,
          type: action.payload.transactionType,
          amount: String(action.payload.amount),
          currency: account.currency,
          description: action.payload.title.trim(),
          notes: null,
          merchant: null,
          transactionDate: dateAtTimeZoneNoon(action.payload.transactionDate, preferences.timezone),
        });
      } else if (action.type === "UPDATE_TRANSACTION") {
        const transaction = transactions.find((item) => item.id === action.payload.transactionId);
        const patch: Partial<TransactionInput> = {};
        if (action.payload.title !== undefined) patch.description = action.payload.title;
        if (action.payload.amount !== undefined) {
          if (!Number.isFinite(action.payload.amount) || action.payload.amount <= 0) {
            throw new Error("The suggested amount is invalid.");
          }
          patch.amount = String(action.payload.amount);
        }
        if (action.payload.categoryId !== undefined) {
          const category = action.payload.categoryId
            ? categories.find((item) => item.id === action.payload.categoryId)
            : null;
          if (action.payload.categoryId && (
            !category || (transaction && category.type !== transaction.type)
          )) {
            throw new Error("The suggested category is unavailable. Ask RupeeNest AI to choose another category.");
          }
          patch.categoryId = category?.id ?? null;
        }
        if (action.payload.transactionDate !== undefined) {
          patch.transactionDate = dateAtTimeZoneNoon(action.payload.transactionDate, preferences.timezone);
        }
        if (Object.keys(patch).length === 0) throw new Error("The suggested update contains no changes.");
        await updateTransaction(action.payload.transactionId, patch);
      } else {
        await deleteTransaction(action.payload.transactionId);
      }

      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, actionStatus: "applied", actionError: undefined } : item,
        ),
      );
    } catch (actionError) {
      setMessages((current) =>
        current.map((item) =>
          item.id === message.id
            ? { ...item, actionStatus: "pending", actionError: getErrorMessage(actionError) }
            : item,
        ),
      );
    }
  };

  const dismissAction = (messageId: string) => {
    setMessages((current) =>
      current.map((item) =>
        item.id === messageId
          ? { ...item, actionStatus: "dismissed", actionError: undefined }
          : item,
      ),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const handleSuggestion = (suggestion: string) => {
    void sendMessage(suggestion);
  };

  const clearChat = () => {
    if (loading || saving) return;

    setMessages([]);
    setError(null);
    setInput("");
    setSelectedAccounts({});
  };

  const renderActionCard = (message: Message) => {
    const action = message.action;
    if (!action) return null;
    const transaction =
      action.type === "CREATE_TRANSACTION"
        ? null
        : transactions.find((item) => item.id === action.payload.transactionId);
    const defaultAccount = accounts.find((account) => account.isDefault) ?? accounts[0];
    const selectedAccountId = selectedAccounts[message.id] ?? defaultAccount?.id ?? "";
    const selectedAccount = accounts.find((account) => account.id === selectedAccountId);
    const actionType = action.type === "CREATE_TRANSACTION"
      ? "Create transaction"
      : action.type === "UPDATE_TRANSACTION"
        ? "Update transaction"
        : "Delete transaction";
    const targetNotLoaded = action.type !== "CREATE_TRANSACTION" && transaction === undefined;
    const canCreate = action.type !== "CREATE_TRANSACTION" || accounts.length > 0;
    const isPending = message.actionStatus === "pending";

    return (
      <section className="aiActionCard" aria-label={`${actionType} preview`}>
        <div className="aiActionHeader">
          <span className="aiActionIcon"><Icon name="transactions" size={15} /></span>
          <div>
            <strong>{actionType}</strong>
            <span>{message.actionStatus === "applied" ? "Completed" : message.actionStatus === "dismissed" ? "Dismissed" : "Review before applying"}</span>
          </div>
        </div>

        {action.type === "CREATE_TRANSACTION" && (
          <div className="aiActionDetails">
            <div><span>Description</span><strong>{action.payload.title}</strong></div>
            <div><span>Amount</span><strong>{formatMoney(action.payload.amount, selectedAccount?.currency ?? preferences.baseCurrency, preferences.locale)}</strong></div>
            <div>
              <span>Category</span>
              <strong>{action.payload.categoryId ? categories.find((item) => item.id === action.payload.categoryId)?.name ?? "Unavailable category" : "Uncategorised"}</strong>
            </div>
            <div><span>Date</span><strong>{formatDate(dateAtTimeZoneNoon(action.payload.transactionDate, preferences.timezone), preferences)}</strong></div>
            <label className="aiActionAccount">
              <span>Account</span>
              <select
                value={selectedAccountId}
                onChange={(event) => setSelectedAccounts((current) => ({ ...current, [message.id]: event.target.value }))}
                disabled={!isPending || saving || accounts.length === 0}
                aria-label="Account for suggested transaction"
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {action.type === "UPDATE_TRANSACTION" && (
          <div className="aiActionDetails">
            <div><span>Transaction</span><strong>{transaction?.description || transaction?.merchant || "Unavailable transaction"}</strong></div>
            {action.payload.title !== undefined && <div><span>New description</span><strong>{action.payload.title}</strong></div>}
            {action.payload.amount !== undefined && <div><span>New amount</span><strong>{formatMoney(action.payload.amount, transaction?.currency ?? preferences.baseCurrency, preferences.locale)}</strong></div>}
            {action.payload.categoryId !== undefined && <div><span>New category</span><strong>{categories.find((item) => item.id === action.payload.categoryId)?.name ?? "Uncategorised"}</strong></div>}
            {action.payload.transactionDate !== undefined && <div><span>New date</span><strong>{formatDate(dateAtTimeZoneNoon(action.payload.transactionDate, preferences.timezone), preferences)}</strong></div>}
          </div>
        )}

        {action.type === "DELETE_TRANSACTION" && (
          <div className="aiActionDetails">
            <div><span>Transaction</span><strong>{transaction?.description || transaction?.merchant || (message.actionStatus === "applied" ? "Transaction deleted" : "Selected by RupeeNest AI")}</strong></div>
            {transaction && <div><span>Amount</span><strong>{formatMoney(transaction.amount, transaction.currency, preferences.locale)}</strong></div>}
          </div>
        )}

        {targetNotLoaded && message.actionStatus !== "applied" && message.actionStatus !== "dismissed" && (
          <p className="aiActionNotice">This transaction is outside the loaded list. Review the assistant&apos;s identification above before confirming.</p>
        )}
        {!canCreate && (
          <p className="aiActionNotice">Add an account before creating a transaction. <Link href="/transactions">Go to transactions <Icon name="arrow-up-right" size={12} /></Link></p>
        )}
        {message.actionError && <p className="aiActionError" role="alert">{message.actionError}</p>}
        {(isPending || message.actionStatus === "applying") && (
          <div className="aiActionButtons">
            <button
              type="button"
              className={action.type === "DELETE_TRANSACTION" ? "aiActionConfirm aiActionDestructive" : "aiActionConfirm"}
              onClick={() => void applyAction(message)}
              disabled={saving || message.actionStatus === "applying" || !canCreate}
            >
              {message.actionStatus === "applying"
                ? "Applying…"
                : action.type === "CREATE_TRANSACTION"
                  ? "Create transaction"
                  : action.type === "UPDATE_TRANSACTION"
                    ? "Apply update"
                    : "Delete transaction"}
            </button>
            <button
              type="button"
              className="aiActionDismiss"
              onClick={() => dismissAction(message.id)}
              disabled={saving || message.actionStatus === "applying"}
            >
              Dismiss
            </button>
          </div>
        )}
      </section>
    );
  };

  return (
    <motion.div
      className="aiPage"
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      <section className="aiShell" aria-label="RupeeNest AI chat">
        <div className="aiConversation">
          <header className="aiChatHeader">
            <div className="aiChatIdentity">
              <span className="aiChatAvatar"><Icon name="sparkle" size={16} /></span>
              <div>
                <strong>RupeeNest AI</strong>
                <span><i /> Ready to help</span>
              </div>
            </div>
            <button
              type="button"
              onClick={clearChat}
              disabled={loading || saving || messages.length === 0}
              className="aiNewChat"
            >
              <Icon name="plus" size={14} />
              New chat
            </button>
          </header>

          <div className="aiMessages">
            {messages.length === 0 ? (
              <div className="aiEmpty">
                <motion.div
                  className="aiEmptyMark"
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.08 }}
                >
                  <Icon name="sparkle" size={28} />
                </motion.div>
                <p className="pageEyebrow">YOUR MONEY COPILOT</p>
                <h2>What would you like to improve?</h2>
                <p className="aiEmptyCopy">
                  Ask about spending, budgeting, savings, or building a healthier money routine.
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.article
                    key={message.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`aiMessage aiMessage${message.role === "user" ? "User" : "Assistant"}`}
                  >
                    {message.role === "assistant" && (
                      <span className="aiMessageAvatar"><Icon name="sparkle" size={14} /></span>
                    )}
                    <div className="aiMessageBody">
                      {message.role === "assistant" && <strong>RupeeNest AI</strong>}
                      <div className="aiBubble">
                        <p>{message.content}</p>
                      </div>
                      <time>
                        {message.timestamp.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </time>
                      {message.action ? renderActionCard(message) : message.actionError && (
                        <p className="aiActionError" role="alert">{message.actionError}</p>
                      )}
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            )}

            {loading && (
              <div className="aiMessage aiMessageAssistant aiThinking">
                <span className="aiMessageAvatar"><Icon name="sparkle" size={14} /></span>
                <div className="aiMessageBody">
                  <strong>RupeeNest AI</strong>
                  <div className="aiBubble aiTyping" aria-label="RupeeNest AI is thinking">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="aiComposerArea">
            {messages.length === 0 && (
              <div className="aiPromptRow" aria-label="Suggested prompts">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion.title}
                    type="button"
                    onClick={() => handleSuggestion(suggestion.prompt)}
                    disabled={loading}
                  >
                    <span>{suggestion.title}</span>
                    <Icon name="arrow-up-right" size={13} />
                  </button>
                ))}
              </div>
            )}
            {error && (
              <div className="aiError" role="alert">
                <span>!</span>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="aiComposer">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your money..."
                rows={1}
                maxLength={2000}
                disabled={loading}
                aria-label="Message RupeeNest AI"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
              >
                <Icon name="arrow-up-right" size={18} />
              </button>
            </form>
            <div className="aiComposerMeta">
              <span>AI can make mistakes. Check important financial decisions.</span>
              <span>{input.length}/2000</span>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}

export default AIAssistant;
