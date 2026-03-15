# YNAB MCP Server

A Model Context Protocol (MCP) server for [YNAB (You Need A Budget)](https://www.youneedabudget.com/), enabling AI assistants to interact with your budget data.

## Features

- List and explore budgets
- View accounts and balances
- Browse categories and category groups
- Get monthly budget summaries
- List and create transactions
- Update category budget amounts
- Browse payees

## Setup

### Prerequisites

- Node.js 18+
- A [YNAB Personal Access Token](https://app.ynab.com/settings/developer)

### Installation

```bash
npm install
npm run build
```

### Configuration

Set your YNAB API key as an environment variable:

```bash
export YNAB_API_KEY=your_personal_access_token
```

### Running

```bash
npm start
```

Or in development mode:

```bash
npm run dev
```

## Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ynab": {
      "command": "node",
      "args": ["/path/to/ynab-mcp/dist/index.js"],
      "env": {
        "YNAB_API_KEY": "your_personal_access_token"
      }
    }
  }
}
```

## Available Tools

| Tool | Description |
|------|-------------|
| `list_budgets` | List all budgets |
| `get_budget` | Get budget details |
| `list_accounts` | List accounts with balances |
| `get_account` | Get specific account details |
| `list_categories` | List category groups and categories |
| `get_category` | Get specific category details |
| `get_month` | Get monthly budget summary |
| `list_transactions` | List transactions (filterable) |
| `create_transaction` | Create a new transaction |
| `update_category_budget` | Update a category's budget amount |
| `list_payees` | List all payees |

## Notes

- Transaction amounts use dollars (negative = outflow, positive = inflow)
- Use `last-used` as `budget_id` to reference your most recently used budget
- Month format: `YYYY-MM-DD` (e.g., `2024-01-01`) or `current`
