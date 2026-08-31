export function calculateLine({ quantity, unitPriceCents, discountPercent = 0, taxRate = 0 }) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("Quantity must be a positive integer.");
  if (!Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) throw new Error("Unit price is invalid.");
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) throw new Error("Discount must be between 0 and 100.");
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) throw new Error("Tax rate must be between 0 and 100.");
  const gross = quantity * unitPriceCents;
  if (!Number.isSafeInteger(gross)) throw new Error("Line total is too large.");
  const discount = Math.round(gross * discountPercent / 100);
  const net = gross - discount;
  const tax = Math.round(net * taxRate / 100);
  return { gross, discount, net, tax, total: net + tax };
}
export function assertStock(available, requested, productName = "Product") {
  if (!Number.isInteger(requested) || requested <= 0) throw new Error("Quantity must be a positive integer.");
  if (available < requested) throw new Error(`${productName} has insufficient stock. Available: ${available}, required: ${requested}.`);
}
export function nextSalesStatus(current, action) {
  const transitions = { confirm: { DRAFT: "CONFIRMED" }, ship: { CONFIRMED: "SHIPPED" }, deliver: { SHIPPED: "DELIVERED" }, cancel: { DRAFT: "CANCELLED", CONFIRMED: "CANCELLED" } };
  const next = transitions[action]?.[current];
  const pastTense = { confirm: "confirmed", ship: "shipped", deliver: "delivered", cancel: "cancelled" }[action] ?? action;
  if (!next) throw new Error(`A ${current.toLowerCase()} order cannot be ${pastTense}.`);
  return next;
}
export function invoiceStatus(totalCents, paidCents, dueDate, now = new Date()) {
  if (paidCents >= totalCents) return "PAID";
  if (paidCents > 0) return "PARTIALLY_PAID";
  if (new Date(`${dueDate}T23:59:59`) < now) return "OVERDUE";
  return "ISSUED";
}
export function assertBalanced(lines) {
  const debit = lines.reduce((sum, line) => sum + line.debitCents, 0);
  const credit = lines.reduce((sum, line) => sum + line.creditCents, 0);
  if (debit !== credit) throw new Error(`Journal entry is not balanced. Debit: ${debit}; credit: ${credit}.`);
  return true;
}
export function transferResult(source, destination, quantity) {
  assertStock(source, quantity, "Source warehouse");
  return { source: source - quantity, destination: destination + quantity, globalBefore: source + destination, globalAfter: source + destination };
}
export function receiveQuantity(stock, quantity) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("Receipt quantity must be positive.");
  return stock + quantity;
}
export function shipQuantity(stock, reserved, quantity) {
  assertStock(stock, quantity);
  return { quantity: stock - quantity, reserved: Math.max(0, reserved - quantity) };
}
export function returnQuantity(stock, quantity) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("Return quantity must be positive.");
  return stock + quantity;
}
