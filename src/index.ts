#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as ynab from "ynab";

const YNAB_API_KEY = process.env.YNAB_API_KEY;

if (!YNAB_API_KEY) {
  console.error("Error: YNAB_API_KEY environment variable is required");
  process.exit(1);
}

const api = new ynab.API(YNAB_API_KEY);

const server = new Server(
  { name: "ynab-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_budgets",
        description: "List all budgets for the authenticated user",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "get_budget",
        description: "Get details for a specific budget including settings",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used' for the most recently used budget",
            },
          },
          required: ["budget_id"],
        },
      },
      {
        name: "list_accounts",
        description: "List all accounts in a budget",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
          },
          required: ["budget_id"],
        },
      },
      {
        name: "list_categories",
        description: "List all category groups and categories in a budget",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
          },
          required: ["budget_id"],
        },
      },
      {
        name: "get_month",
        description: "Get budget details for a specific month including category balances",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            month: {
              type: "string",
              description: "Month in ISO format (YYYY-MM-DD) or 'current' for the current month",
            },
          },
          required: ["budget_id", "month"],
        },
      },
      {
        name: "list_transactions",
        description: "List transactions for a budget, optionally filtered by account, category, or date",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            since_date: {
              type: "string",
              description: "Filter transactions on or after this date (YYYY-MM-DD)",
            },
            account_id: {
              type: "string",
              description: "Filter to a specific account ID",
            },
            category_id: {
              type: "string",
              description: "Filter to a specific category ID",
            },
          },
          required: ["budget_id"],
        },
      },
      {
        name: "create_transaction",
        description: "Create a new transaction in a budget",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            account_id: {
              type: "string",
              description: "The account ID for the transaction",
            },
            date: {
              type: "string",
              description: "Transaction date in ISO format (YYYY-MM-DD)",
            },
            amount: {
              type: "number",
              description: "Transaction amount in dollars (negative for outflow, positive for inflow)",
            },
            payee_name: {
              type: "string",
              description: "Name of the payee",
            },
            category_id: {
              type: "string",
              description: "Category ID for the transaction",
            },
            memo: {
              type: "string",
              description: "Optional memo/note for the transaction",
            },
            cleared: {
              type: "string",
              enum: ["cleared", "uncleared", "reconciled"],
              description: "Cleared status of the transaction",
            },
          },
          required: ["budget_id", "account_id", "date", "amount"],
        },
      },
      {
        name: "get_account",
        description: "Get details for a specific account",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            account_id: {
              type: "string",
              description: "Account ID",
            },
          },
          required: ["budget_id", "account_id"],
        },
      },
      {
        name: "get_category",
        description: "Get details for a specific category including budgeted and activity amounts",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            category_id: {
              type: "string",
              description: "Category ID",
            },
          },
          required: ["budget_id", "category_id"],
        },
      },
      {
        name: "update_category_budget",
        description: "Update the budgeted amount for a category in a specific month",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
            month: {
              type: "string",
              description: "Month in ISO format (YYYY-MM-DD)",
            },
            category_id: {
              type: "string",
              description: "Category ID",
            },
            budgeted: {
              type: "number",
              description: "Amount to budget in dollars",
            },
          },
          required: ["budget_id", "month", "category_id", "budgeted"],
        },
      },
      {
        name: "list_payees",
        description: "List all payees in a budget",
        inputSchema: {
          type: "object",
          properties: {
            budget_id: {
              type: "string",
              description: "Budget ID or 'last-used'",
            },
          },
          required: ["budget_id"],
        },
      },
    ],
  };
});

function dollarsToMilliunits(dollars: number): number {
  return Math.round(dollars * 1000);
}

function milliunits(value: number): string {
  return `$${(value / 1000).toFixed(2)}`;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "list_budgets": {
        const response = await api.budgets.getBudgets();
        const budgets = response.data.budgets.map((b) => ({
          id: b.id,
          name: b.name,
          last_modified_on: b.last_modified_on,
          currency_format: b.currency_format?.iso_code,
        }));
        return { content: [{ type: "text", text: JSON.stringify(budgets, null, 2) }] };
      }

      case "get_budget": {
        const { budget_id } = args as { budget_id: string };
        const response = await api.budgets.getBudgetById(budget_id);
        const b = response.data.budget;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: b.id,
                  name: b.name,
                  last_modified_on: b.last_modified_on,
                  currency_format: b.currency_format,
                  date_format: b.date_format,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_accounts": {
        const { budget_id } = args as { budget_id: string };
        const response = await api.accounts.getAccounts(budget_id);
        const accounts = response.data.accounts
          .filter((a) => !a.deleted && !a.closed)
          .map((a) => ({
            id: a.id,
            name: a.name,
            type: a.type,
            balance: milliunits(a.balance),
            cleared_balance: milliunits(a.cleared_balance),
            uncleared_balance: milliunits(a.uncleared_balance),
            on_budget: a.on_budget,
          }));
        return { content: [{ type: "text", text: JSON.stringify(accounts, null, 2) }] };
      }

      case "get_account": {
        const { budget_id, account_id } = args as { budget_id: string; account_id: string };
        const response = await api.accounts.getAccountById(budget_id, account_id);
        const a = response.data.account;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: a.id,
                  name: a.name,
                  type: a.type,
                  balance: milliunits(a.balance),
                  cleared_balance: milliunits(a.cleared_balance),
                  uncleared_balance: milliunits(a.uncleared_balance),
                  on_budget: a.on_budget,
                  closed: a.closed,
                  note: a.note,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_categories": {
        const { budget_id } = args as { budget_id: string };
        const response = await api.categories.getCategories(budget_id);
        const groups = response.data.category_groups
          .filter((g) => !g.deleted && !g.hidden)
          .map((g) => ({
            id: g.id,
            name: g.name,
            categories: g.categories
              ?.filter((c) => !c.deleted && !c.hidden)
              .map((c) => ({
                id: c.id,
                name: c.name,
                budgeted: milliunits(c.budgeted),
                activity: milliunits(c.activity),
                balance: milliunits(c.balance),
                goal_type: c.goal_type,
              })),
          }));
        return { content: [{ type: "text", text: JSON.stringify(groups, null, 2) }] };
      }

      case "get_category": {
        const { budget_id, category_id } = args as { budget_id: string; category_id: string };
        const response = await api.categories.getCategoryById(budget_id, category_id);
        const c = response.data.category;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: c.id,
                  name: c.name,
                  budgeted: milliunits(c.budgeted),
                  activity: milliunits(c.activity),
                  balance: milliunits(c.balance),
                  goal_type: c.goal_type,
                  goal_target: c.goal_target != null ? milliunits(c.goal_target) : null,
                  note: c.note,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_month": {
        const { budget_id, month } = args as { budget_id: string; month: string };
        const response = await api.months.getBudgetMonth(budget_id, month);
        const m = response.data.month;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  month: m.month,
                  income: milliunits(m.income),
                  budgeted: milliunits(m.budgeted),
                  activity: milliunits(m.activity),
                  to_be_budgeted: milliunits(m.to_be_budgeted),
                  age_of_money: m.age_of_money,
                  categories: m.categories
                    ?.filter((c) => !c.hidden && !c.deleted)
                    .map((c) => ({
                      id: c.id,
                      name: c.name,
                      budgeted: milliunits(c.budgeted),
                      activity: milliunits(c.activity),
                      balance: milliunits(c.balance),
                    })),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_transactions": {
        const { budget_id, since_date, account_id, category_id } = args as {
          budget_id: string;
          since_date?: string;
          account_id?: string;
          category_id?: string;
        };

        let transactions;
        if (account_id) {
          const response = await api.transactions.getTransactionsByAccount(
            budget_id,
            account_id,
            since_date
          );
          transactions = response.data.transactions;
        } else if (category_id) {
          const response = await api.transactions.getTransactionsByCategory(
            budget_id,
            category_id,
            since_date
          );
          transactions = response.data.transactions;
        } else {
          const response = await api.transactions.getTransactions(budget_id, since_date);
          transactions = response.data.transactions;
        }

        const result = transactions
          .filter((t) => !t.deleted)
          .map((t) => ({
            id: t.id,
            date: t.date,
            amount: milliunits(t.amount),
            memo: t.memo,
            cleared: t.cleared,
            approved: t.approved,
            payee_name: t.payee_name,
            category_name: t.category_name,
            account_name: t.account_name,
          }));
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      }

      case "create_transaction": {
        const { budget_id, account_id, date, amount, payee_name, category_id, memo, cleared } =
          args as {
            budget_id: string;
            account_id: string;
            date: string;
            amount: number;
            payee_name?: string;
            category_id?: string;
            memo?: string;
            cleared?: "cleared" | "uncleared" | "reconciled";
          };

        const response = await api.transactions.createTransaction(budget_id, {
          transaction: {
            account_id,
            date,
            amount: dollarsToMilliunits(amount),
            payee_name,
            category_id,
            memo,
            cleared: cleared ?? "uncleared",
            approved: false,
          },
        });

        const t = response.data.transaction;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: t?.id,
                  date: t?.date,
                  amount: t ? milliunits(t.amount) : null,
                  payee_name: t?.payee_name,
                  category_name: t?.category_name,
                  memo: t?.memo,
                  cleared: t?.cleared,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "update_category_budget": {
        const { budget_id, month, category_id, budgeted } = args as {
          budget_id: string;
          month: string;
          category_id: string;
          budgeted: number;
        };

        const response = await api.categories.updateMonthCategory(budget_id, month, category_id, {
          category: { budgeted: dollarsToMilliunits(budgeted) },
        });

        const c = response.data.category;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  id: c.id,
                  name: c.name,
                  budgeted: milliunits(c.budgeted),
                  activity: milliunits(c.activity),
                  balance: milliunits(c.balance),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "list_payees": {
        const { budget_id } = args as { budget_id: string };
        const response = await api.payees.getPayees(budget_id);
        const payees = response.data.payees
          .filter((p) => !p.deleted)
          .map((p) => ({
            id: p.id,
            name: p.name,
            transfer_account_id: p.transfer_account_id,
          }));
        return { content: [{ type: "text", text: JSON.stringify(payees, null, 2) }] };
      }

      default:
        return {
          content: [{ type: "text", text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [{ type: "text", text: `Error: ${message}` }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("YNAB MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
