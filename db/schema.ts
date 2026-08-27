import { integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamps = { createdAt: text("created_at").notNull(), updatedAt: text("updated_at") };

export const companies = sqliteTable("companies", {
  id: text("id").primaryKey(), name: text("name").notNull(), currency: text("currency").notNull().default("TRY"),
  timezone: text("timezone").notNull().default("Europe/Istanbul"), allowNegativeStock: integer("allow_negative_stock", { mode: "boolean" }).notNull().default(false), ...timestamps,
});
export const users = sqliteTable("users", {
  id: text("id").primaryKey(), externalId: text("external_id"), name: text("name").notNull(), email: text("email").notNull(),
  status: text("status").notNull().default("ACTIVE"), lastActive: text("last_active"), ...timestamps,
}, (t) => [uniqueIndex("idx_users_external_id").on(t.externalId)]);
export const companyMembers = sqliteTable("company_members", {
  companyId: text("company_id").notNull().references(() => companies.id), userId: text("user_id").notNull().references(() => users.id), role: text("role").notNull(),
}, (t) => [primaryKey({ columns: [t.companyId, t.userId] })]);
export const warehouses = sqliteTable("warehouses", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), name: text("name").notNull(), code: text("code").notNull(), address: text("address"), manager: text("manager"), active: integer("active", { mode: "boolean" }).notNull().default(true), ...timestamps,
});
export const products = sqliteTable("products", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), sku: text("sku").notNull(), name: text("name").notNull(), category: text("category").notNull(), brand: text("brand"), unit: text("unit").notNull(), description: text("description"), barcode: text("barcode"), costCents: integer("cost_cents").notNull(), saleCents: integer("sale_cents").notNull(), taxRate: integer("tax_rate").notNull().default(20), reorderLevel: integer("reorder_level").notNull().default(0), trackInventory: integer("track_inventory", { mode: "boolean" }).notNull().default(true), active: integer("active", { mode: "boolean" }).notNull().default(true), ...timestamps,
}, (t) => [uniqueIndex("idx_products_company_sku").on(t.companyId, t.sku)]);
export const inventoryStocks = sqliteTable("inventory_stocks", {
  productId: text("product_id").notNull(), warehouseId: text("warehouse_id").notNull(), quantity: integer("quantity").notNull().default(0), reservedQuantity: integer("reserved_quantity").notNull().default(0), updatedAt: text("updated_at").notNull(),
}, (t) => [primaryKey({ columns: [t.productId, t.warehouseId] })]);
export const parties = sqliteTable("parties", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), kind: text("kind").notNull(), code: text("code").notNull(), name: text("name").notNull(), contact: text("contact"), taxNumber: text("tax_number"), email: text("email"), phone: text("phone"), city: text("city"), paymentTerms: text("payment_terms"), creditLimitCents: integer("credit_limit_cents").notNull().default(0), balanceCents: integer("balance_cents").notNull().default(0), status: text("status").notNull().default("ACTIVE"), ...timestamps,
}, (t) => [uniqueIndex("idx_parties_company_code").on(t.companyId, t.code)]);
export const salesOrders = sqliteTable("sales_orders", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), number: text("number").notNull(), customerId: text("customer_id").notNull(), warehouseId: text("warehouse_id").notNull(), orderDate: text("order_date").notNull(), expectedDate: text("expected_date"), salesperson: text("salesperson"), paymentTerms: text("payment_terms"), notes: text("notes"), subtotalCents: integer("subtotal_cents").notNull(), taxCents: integer("tax_cents").notNull(), discountCents: integer("discount_cents").notNull().default(0), totalCents: integer("total_cents").notNull(), status: text("status").notNull().default("DRAFT"), ...timestamps,
}, (t) => [uniqueIndex("idx_sales_orders_company_number").on(t.companyId, t.number)]);
export const salesOrderItems = sqliteTable("sales_order_items", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull(), productId: text("product_id").notNull(), quantity: integer("quantity").notNull(), unitPriceCents: integer("unit_price_cents").notNull(), discountPercent: integer("discount_percent").notNull().default(0), taxRate: integer("tax_rate").notNull(), lineTotalCents: integer("line_total_cents").notNull(),
});
export const purchaseOrders = sqliteTable("purchase_orders", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), number: text("number").notNull(), supplierId: text("supplier_id").notNull(), warehouseId: text("warehouse_id").notNull(), orderDate: text("order_date").notNull(), expectedDate: text("expected_date"), subtotalCents: integer("subtotal_cents").notNull(), taxCents: integer("tax_cents").notNull(), additionalCostCents: integer("additional_cost_cents").notNull().default(0), totalCents: integer("total_cents").notNull(), status: text("status").notNull().default("DRAFT"), ...timestamps,
}, (t) => [uniqueIndex("idx_purchase_orders_company_number").on(t.companyId, t.number)]);
export const purchaseOrderItems = sqliteTable("purchase_order_items", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull(), productId: text("product_id").notNull(), quantity: integer("quantity").notNull(), receivedQuantity: integer("received_quantity").notNull().default(0), unitCostCents: integer("unit_cost_cents").notNull(), taxRate: integer("tax_rate").notNull(), lineTotalCents: integer("line_total_cents").notNull(),
});
export const stockMovements = sqliteTable("stock_movements", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), productId: text("product_id").notNull(), warehouseId: text("warehouse_id").notNull(), type: text("type").notNull(), reference: text("reference").notNull(), quantity: integer("quantity").notNull(), userName: text("user_name").notNull(), ...timestamps,
});
export const invoices = sqliteTable("invoices", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), kind: text("kind").notNull(), number: text("number").notNull(), partyId: text("party_id").notNull(), orderId: text("order_id"), invoiceDate: text("invoice_date").notNull(), dueDate: text("due_date").notNull(), totalCents: integer("total_cents").notNull(), paidCents: integer("paid_cents").notNull().default(0), status: text("status").notNull().default("ISSUED"), ...timestamps,
});
export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), invoiceId: text("invoice_id").notNull(), partyId: text("party_id").notNull(), kind: text("kind").notNull(), amountCents: integer("amount_cents").notNull(), method: text("method").notNull(), reference: text("reference"), paymentDate: text("payment_date").notNull(), ...timestamps,
});
export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), code: text("code").notNull(), name: text("name").notNull(), type: text("type").notNull(), balanceCents: integer("balance_cents").notNull().default(0),
});
export const journalEntries = sqliteTable("journal_entries", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), entryDate: text("entry_date").notNull(), reference: text("reference").notNull(), description: text("description").notNull(), ...timestamps,
});
export const journalEntryLines = sqliteTable("journal_entry_lines", {
  id: text("id").primaryKey(), entryId: text("entry_id").notNull(), accountId: text("account_id").notNull(), debitCents: integer("debit_cents").notNull().default(0), creditCents: integer("credit_cents").notNull().default(0),
});
export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), type: text("type").notNull(), entity: text("entity").notNull(), entityId: text("entity_id").notNull(), description: text("description").notNull(), userName: text("user_name").notNull(), createdAt: text("created_at").notNull(),
});
export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(), companyId: text("company_id").notNull(), title: text("title").notNull(), message: text("message").notNull(), kind: text("kind").notNull(), read: integer("read", { mode: "boolean" }).notNull().default(false), createdAt: text("created_at").notNull(),
});
export const sequences = sqliteTable("sequences", {
  companyId: text("company_id").notNull(), kind: text("kind").notNull(), value: integer("value").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.companyId, t.kind] })]);
export const operationKeys = sqliteTable("operation_keys", {
  key: text("key").primaryKey(), companyId: text("company_id").notNull(), operation: text("operation").notNull(), createdAt: text("created_at").notNull(),
});
export const salesReturns = sqliteTable("sales_returns", {
  id:text("id").primaryKey(), companyId:text("company_id").notNull(), number:text("number").notNull(), salesOrderId:text("sales_order_id").notNull(), productId:text("product_id").notNull(), warehouseId:text("warehouse_id").notNull(), quantity:integer("quantity").notNull(), reason:text("reason").notNull(), action:text("action").notNull(), returnDate:text("return_date").notNull(), createdAt:text("created_at").notNull(),
});
