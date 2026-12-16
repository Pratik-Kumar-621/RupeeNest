RupeeNest – Database Design Specification

Project: RupeeNest
Database: PostgreSQL
ORM: Prisma
Database Hosting: Neon
Monorepo: Turborepo + pnpm
Authentication: Firebase Authentication

1. Objective

Design and implement a scalable relational database for RupeeNest, a personal finance and expense-tracking application.

The application supports:

* Web application (Next.js)
* Android application (React Native)
* iOS application (React Native)

All applications must use a centralized backend API to access the same PostgreSQL database.

2. Architecture

Firebase Authentication handles user authentication.

PostgreSQL stores user profiles, financial accounts, transactions, budgets and other application data.

Architecture:

Firebase Authentication
|
v
Web / Mobile Applications
|
v
Backend API
|
| Verify Firebase ID Token
| Resolve authenticated user
v
Prisma Database Package
|
v
Neon PostgreSQL

Important:

* Frontend applications must never access PostgreSQL directly.
* Firebase UID must be used to identify authenticated users.
* Backend must independently verify Firebase ID tokens.
* Never trust user IDs supplied by frontend requests.
* All database operations must enforce user ownership.

3. Database Models

3.1 User

Stores application user profiles.

Fields:

* id: UUID, primary key
* firebaseUid: String, unique, required
* email: String, unique, required
* displayName: String, optional
* photoUrl: String, optional
* phoneNumber: String, optional
* isActive: Boolean, default true
* onboardingCompletedAt: DateTime, optional
* createdAt: DateTime
* updatedAt: DateTime

Relationships:

* One User has one UserPreference.
* One User has multiple Accounts.
* One User has multiple Categories.
* One User has multiple Transactions.
* One User has multiple Budgets.
* One User has multiple RecurringTransactions.

3.2 UserPreference

Stores individual application preferences.

Fields:

* id: UUID, primary key
* userId: UUID, unique, foreign key
* baseCurrency: String, default INR
* timezone: String, default Asia/Kolkata
* locale: String, default en-IN
* dateFormat: String
* theme: Enum (LIGHT, DARK, SYSTEM)
* weekStartDay: Integer
* notificationsEnabled: Boolean
* biometricEnabled: Boolean
* createdAt: DateTime
* updatedAt: DateTime

Relationship:

* One-to-one with User.

3.3 Account

Represents financial accounts belonging to users.

Supported account types:

* CASH
* BANK
* UPI
* CREDIT_CARD
* WALLET
* OTHER

Fields:

* id: UUID, primary key
* userId: UUID, foreign key
* name: String
* type: AccountType
* institutionName: String, optional
* accountNumberLast4: String, optional
* currency: String, default INR
* openingBalance: Decimal(19,4)
* creditLimit: Decimal(19,4), optional
* color: String, optional
* icon: String, optional
* isDefault: Boolean
* isArchived: Boolean
* includeInNetWorth: Boolean
* createdAt: DateTime
* updatedAt: DateTime

Business rules:

* Users can create multiple accounts.
* Every account belongs to exactly one user.
* Account balances must be derived from the opening balance and financial transactions.
* Credit card accounts must be treated as liabilities.
* Archived accounts retain their transaction history.

3.4 Category

Stores income and expense categories.

Fields:

* id: UUID, primary key
* userId: UUID, nullable for system categories
* name: String
* type: CategoryType (INCOME, EXPENSE)
* description: String, optional
* icon: String, optional
* color: String, optional
* parentId: UUID, optional
* isSystem: Boolean
* isActive: Boolean
* createdAt: DateTime
* updatedAt: DateTime

Business rules:

* Support system-defined categories.
* Support user-created categories.
* Support parent-child category relationships.
* System categories have userId = null.
* User categories must belong to an authenticated user.
* Existing transactions must remain intact if a category is archived.

3.5 Transaction

Stores all financial activities.

Supported transaction types:

* INCOME
* EXPENSE
* TRANSFER

Fields:

* id: UUID, primary key
* userId: UUID, foreign key
* accountId: UUID, source account
* destinationAccountId: UUID, optional
* categoryId: UUID, optional
* type: TransactionType
* amount: Decimal(19,4)
* currency: String
* description: String, optional
* notes: String, optional
* merchant: String, optional
* transactionDate: DateTime
* exchangeRate: Decimal(19,8), optional
* convertedAmount: Decimal(19,4), optional
* convertedCurrency: String, optional
* transferGroupId: UUID, optional
* recurringRuleId: UUID, optional
* createdAt: DateTime
* updatedAt: DateTime

Business rules:

EXPENSE:

* Must have a source account.
* Must have a positive amount.
* Can optionally have a category.
* Must not have a destination account.

INCOME:

* Must have a source account.
* Must have a positive amount.
* Can optionally have a category.
* Must not have a destination account.

TRANSFER:

* Must have a source account.
* Must have a destination account.
* Source and destination accounts must be different.
* Must have a positive amount.
* Must not be counted as income or expense.
* Must update both account balances consistently.

Transfers between accounts with different currencies must preserve the source amount, destination amount and exchange rate.

3.6 Budget

Stores user-defined budgets.

Fields:

* id: UUID, primary key
* userId: UUID, foreign key
* categoryId: UUID, optional
* name: String
* amount: Decimal(19,4)
* currency: String
* period: BudgetPeriod
* startDate: DateTime
* endDate: DateTime, optional
* rolloverEnabled: Boolean
* isActive: Boolean
* createdAt: DateTime
* updatedAt: DateTime

Supported periods:

* WEEKLY
* MONTHLY
* YEARLY
* CUSTOM

Business rules:

* A NULL categoryId represents an overall budget.
* A categoryId represents a category-specific budget.
* Budget spending should be calculated from expense transactions.
* Transfers must not affect budget calculations.
* Spent amounts should not be stored as the primary source of truth.

3.7 RecurringTransaction

Stores recurring income and expenses.

Fields:

* id: UUID, primary key
* userId: UUID, foreign key
* accountId: UUID, foreign key
* categoryId: UUID, optional
* type: TransactionType
* amount: Decimal(19,4)
* currency: String
* description: String
* frequency: RecurringFrequency
* interval: Integer
* startDate: DateTime
* endDate: DateTime, optional
* nextDueAt: DateTime
* lastGeneratedAt: DateTime, optional
* autoCreate: Boolean
* isActive: Boolean
* createdAt: DateTime
* updatedAt: DateTime

Supported frequencies:

* DAILY
* WEEKLY
* MONTHLY
* YEARLY

Business rules:

* Recurring rules generate regular transaction records.
* Generated transactions must reference their recurring rule.
* Duplicate transaction generation must be prevented.
* Recurring transfers are not supported in the initial version.

3.8 TransactionAttachment

Stores references to uploaded transaction documents.

Fields:

* id: UUID, primary key
* transactionId: UUID, foreign key
* fileName: String
* fileUrl: String
* fileType: String
* fileSize: BigInt
* createdAt: DateTime

Actual files must be stored in Firebase Storage.

3.9 Tag

Stores custom user-defined tags.

Fields:

* id: UUID, primary key
* userId: UUID, foreign key
* name: String
* color: String, optional
* createdAt: DateTime

3.10 TransactionTag

Junction table connecting transactions and tags.

Fields:

* transactionId: UUID, foreign key
* tagId: UUID, foreign key
* createdAt: DateTime

Composite primary key:
(transactionId, tagId)

4. Future Models

The following models are not required for the initial database implementation:

* ChatSession
* ChatMessage
* ExportJob

These will be implemented when AI-powered expense tracking and data export features are introduced.

5. Database Standards

* Use UUID primary keys.
* Use Decimal for all monetary values.
* Never use Float or Double for financial calculations.
* Store timestamps in UTC.
* Use ISO 4217 currency codes.
* Add indexes for frequently queried columns.
* Use foreign keys for relational integrity.
* Use database transactions for multi-record financial operations.
* Avoid cascading deletion of financial history.
* Enforce user ownership in backend queries.

6. Initial Implementation Scope

Implement the following models first:

1. User
2. UserPreference
3. Account
4. Category
5. Transaction
6. Budget
7. RecurringTransaction

Implement attachments and tags in a subsequent phase.

7. Expected Deliverables

* Updated Prisma contract.
* Generated contract artifacts.
* Database migration files.
* Updated Prisma database client integration.
* Idempotent category seed script.
* Database indexes and constraints.
* Type-safe database exports.
* Database validation tests.
* Documentation of implemented relationships and business rules.

8. Definition of Done

The database implementation is complete when:

* All required tables exist in PostgreSQL.
* All relationships are correctly configured.
* Migrations can be applied successfully.
* Seed scripts can run repeatedly without duplicate data.
* Transaction and transfer constraints are enforced.
* User ownership is consistently enforced by the backend.
* Database package builds successfully within the Turborepo.
* Existing Prisma monorepo configuration remains functional.