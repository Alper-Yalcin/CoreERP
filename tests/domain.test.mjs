import assert from "node:assert/strict";
import test from "node:test";
import { assertBalanced, assertStock, calculateLine, invoiceStatus, nextSalesStatus, receiveQuantity, returnQuantity, shipQuantity, transferResult } from "../lib/domain.mjs";

test("purchase receipt increases stock",()=>assert.equal(receiveQuantity(12,6),18));
test("sales shipment decreases stock and reservation",()=>assert.deepEqual(shipQuantity(10,4,4),{quantity:6,reserved:0}));
test("cannot ship more than available",()=>assert.throws(()=>assertStock(3,5,"MX Master 3S"),/Available: 3, required: 5/));
test("stock operations reject fractional and invalid quantities",()=>{assert.throws(()=>assertStock(10,1.5),/positive integer/);assert.throws(()=>assertStock(10,Number.NaN),/positive integer/)});
test("order lines reject invalid discounts and tax rates",()=>{assert.throws(()=>calculateLine({quantity:1,unitPriceCents:1000,discountPercent:101}),/Discount/);assert.throws(()=>calculateLine({quantity:1,unitPriceCents:1000,taxRate:-1}),/Tax rate/)});
test("cannot ship an order twice",()=>assert.throws(()=>nextSalesStatus("SHIPPED","ship"),/cannot be shipped/));
test("sales return increases stock",()=>assert.equal(returnQuantity(8,2),10));
test("warehouse transfer preserves global stock",()=>assert.deepEqual(transferResult(20,5,5),{source:15,destination:10,globalBefore:25,globalAfter:25}));
test("partial payment updates invoice status",()=>assert.equal(invoiceStatus(5000000,2000000,"2099-01-01"),"PARTIALLY_PAID"));
test("fully paid invoice becomes paid",()=>assert.equal(invoiceStatus(5000000,5000000,"2099-01-01"),"PAID"));
test("journal entry requires balanced debit and credit",()=>{assert.equal(assertBalanced([{debitCents:5000,creditCents:0},{debitCents:0,creditCents:5000}]),true);assert.throws(()=>assertBalanced([{debitCents:5000,creditCents:0}]),/not balanced/) });
