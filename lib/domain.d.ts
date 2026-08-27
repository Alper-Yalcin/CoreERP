export function calculateLine(input: { quantity: number; unitPriceCents: number; discountPercent?: number; taxRate?: number }): { gross: number; discount: number; net: number; tax: number; total: number };
export function assertStock(available: number, requested: number, productName?: string): void;
export function nextSalesStatus(current: string, action: string): string;
export function invoiceStatus(totalCents: number, paidCents: number, dueDate: string, now?: Date): string;
export function assertBalanced(lines: Array<{ debitCents: number; creditCents: number }>): true;
export function transferResult(source: number, destination: number, quantity: number): { source: number; destination: number; globalBefore: number; globalAfter: number };
export function receiveQuantity(stock: number, quantity: number): number;
export function shipQuantity(stock: number, reserved: number, quantity: number): { quantity:number; reserved:number };
export function returnQuantity(stock: number, quantity: number): number;
