/* eslint-disable @typescript-eslint/no-explicit-any */
export type ViewKey = "dashboard"|"sales-orders"|"sales-invoices"|"sales-returns"|"purchase-orders"|"purchase-invoices"|"purchase-returns"|"inventory"|"warehouses"|"movements"|"adjustments"|"products"|"customers"|"suppliers"|"accounting"|"accounts"|"journals"|"payments"|"receipts"|"reports"|"settings";
export type Row = Record<string, any>;
export interface ERPData {
  company: Row;
  dashboard: { totalSales:number; totalPurchases:number; profit:number; lowStock:number; receivables:number; payables:number; cashBalance:number; salesSeries:Row[]; topProducts:Row[] };
  salesOrders: Row[]; purchaseOrders: Row[]; products: Row[]; inventory: Row[]; customers: Row[]; suppliers: Row[];
  invoices: Row[]; warehouses: Row[]; activities: Row[]; notifications: Row[]; accounts: Row[]; users: Row[]; movements: Row[]; payments: Row[]; returns: Row[];
}
export type FormKind = "sales-order"|"purchase-order"|"product"|"customer"|"supplier"|"transfer"|"adjust"|"payment"|null;
