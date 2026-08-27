# CoreERP

CoreERP is a connected mini ERP for small and mid-sized businesses. It combines sales, purchasing, warehouse inventory, customer and supplier records, invoicing, payments, operational accounting, reporting, notifications, and role-aware actions in a single workspace.

## Product capabilities

- Sales orders move through draft, confirmed, shipped, delivered, invoiced, and returned states.
- Purchase orders receive goods into a warehouse and can post a supplier invoice.
- Stock is tracked by product and warehouse with separate physical and reserved quantities.
- Shipments, receipts, transfers, adjustments, and returns create immutable stock movements.
- Customer and supplier payments update balances, invoice status, and double-entry journals atomically.
- Every query and write is scoped to a company; write permissions are enforced on the server.
- Dashboard and reports are calculated from persisted operational records.

## Architecture

- Vinext / React / TypeScript for the application shell and server route handlers
- Cloudflare D1 for durable relational data
- Drizzle schema and generated SQL migrations
- Recharts for operational charts
- Lucide for accessible interface icons
- Domain utilities for money-safe integer calculations, workflow guards, stock validation, and journal balancing

The API performs connected writes with D1 batches. Status guards and idempotency keys protect consequential operations from duplicate execution. Monetary values are stored as integer kuruş values and formatted independently for display.

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm test
npm run lint
npm run build
npm run db:generate
```

The domain test suite covers purchase receipts, sales shipments, insufficient inventory, duplicate shipment prevention, returns, warehouse transfer invariants, partial and full payments, and balanced journals.
