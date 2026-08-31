/* eslint-disable @typescript-eslint/no-explicit-any */
import { env } from "cloudflare:workers";
import { calculateLine, assertBalanced, assertStock, invoiceStatus, nextSalesStatus } from "../../../lib/domain.mjs";

export const dynamic = "force-dynamic";
const COMPANY_ID = "company_demo";

const schema = [
  `CREATE TABLE IF NOT EXISTS companies (id TEXT PRIMARY KEY, name TEXT NOT NULL, currency TEXT NOT NULL, timezone TEXT NOT NULL, allow_negative_stock INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, external_id TEXT UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL, status TEXT NOT NULL, last_active TEXT, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS company_members (company_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT NOT NULL, PRIMARY KEY(company_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS warehouses (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL, address TEXT, manager TEXT, active INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, sku TEXT NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL, brand TEXT, unit TEXT NOT NULL, description TEXT, barcode TEXT, cost_cents INTEGER NOT NULL, sale_cents INTEGER NOT NULL, tax_rate INTEGER NOT NULL, reorder_level INTEGER NOT NULL, track_inventory INTEGER NOT NULL, active INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, UNIQUE(company_id,sku))`,
  `CREATE TABLE IF NOT EXISTS inventory_stocks (product_id TEXT NOT NULL, warehouse_id TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 0, reserved_quantity INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY(product_id,warehouse_id))`,
  `CREATE TABLE IF NOT EXISTS parties (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, kind TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, contact TEXT, tax_number TEXT, email TEXT, phone TEXT, city TEXT, payment_terms TEXT, credit_limit_cents INTEGER NOT NULL DEFAULT 0, balance_cents INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, UNIQUE(company_id,code))`,
  `CREATE TABLE IF NOT EXISTS sales_orders (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, number TEXT NOT NULL, customer_id TEXT NOT NULL, warehouse_id TEXT NOT NULL, order_date TEXT NOT NULL, expected_date TEXT, salesperson TEXT, payment_terms TEXT, notes TEXT, subtotal_cents INTEGER NOT NULL, tax_cents INTEGER NOT NULL, discount_cents INTEGER NOT NULL DEFAULT 0, total_cents INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, UNIQUE(company_id,number))`,
  `CREATE TABLE IF NOT EXISTS sales_order_items (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, product_id TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price_cents INTEGER NOT NULL, discount_percent INTEGER NOT NULL DEFAULT 0, tax_rate INTEGER NOT NULL, line_total_cents INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS purchase_orders (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, number TEXT NOT NULL, supplier_id TEXT NOT NULL, warehouse_id TEXT NOT NULL, order_date TEXT NOT NULL, expected_date TEXT, subtotal_cents INTEGER NOT NULL, tax_cents INTEGER NOT NULL, additional_cost_cents INTEGER NOT NULL DEFAULT 0, total_cents INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, UNIQUE(company_id,number))`,
  `CREATE TABLE IF NOT EXISTS purchase_order_items (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, product_id TEXT NOT NULL, quantity INTEGER NOT NULL, received_quantity INTEGER NOT NULL DEFAULT 0, unit_cost_cents INTEGER NOT NULL, tax_rate INTEGER NOT NULL, line_total_cents INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS stock_movements (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, product_id TEXT NOT NULL, warehouse_id TEXT NOT NULL, type TEXT NOT NULL, reference TEXT NOT NULL, quantity INTEGER NOT NULL, user_name TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS invoices (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, kind TEXT NOT NULL, number TEXT NOT NULL, party_id TEXT NOT NULL, order_id TEXT, invoice_date TEXT NOT NULL, due_date TEXT NOT NULL, total_cents INTEGER NOT NULL, paid_cents INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, UNIQUE(company_id,number))`,
  `CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, invoice_id TEXT NOT NULL, party_id TEXT NOT NULL, kind TEXT NOT NULL, amount_cents INTEGER NOT NULL, method TEXT NOT NULL, reference TEXT, payment_date TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, balance_cents INTEGER NOT NULL DEFAULT 0, UNIQUE(company_id,code))`,
  `CREATE TABLE IF NOT EXISTS journal_entries (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, entry_date TEXT NOT NULL, reference TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS journal_entry_lines (id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, account_id TEXT NOT NULL, debit_cents INTEGER NOT NULL DEFAULT 0, credit_cents INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS activities (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, type TEXT NOT NULL, entity TEXT NOT NULL, entity_id TEXT NOT NULL, description TEXT NOT NULL, user_name TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, kind TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sequences (company_id TEXT NOT NULL, kind TEXT NOT NULL, value INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(company_id,kind))`,
  `CREATE TABLE IF NOT EXISTS operation_keys (key TEXT PRIMARY KEY, company_id TEXT NOT NULL, operation TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sales_returns (id TEXT PRIMARY KEY, company_id TEXT NOT NULL, number TEXT NOT NULL, sales_order_id TEXT NOT NULL, product_id TEXT NOT NULL, warehouse_id TEXT NOT NULL, quantity INTEGER NOT NULL, reason TEXT NOT NULL, action TEXT NOT NULL, return_date TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_products_company ON products(company_id)`,
  `CREATE INDEX IF NOT EXISTS idx_parties_company_kind ON parties(company_id,kind)`,
  `CREATE INDEX IF NOT EXISTS idx_sales_orders_company_status ON sales_orders(company_id,status)`,
  `CREATE INDEX IF NOT EXISTS idx_purchase_orders_company_status ON purchase_orders(company_id,status)`,
  `CREATE INDEX IF NOT EXISTS idx_invoices_company_kind_status ON invoices(company_id,kind,status)`,
  `CREATE INDEX IF NOT EXISTS idx_stock_movements_company_date ON stock_movements(company_id,created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_activities_company_date ON activities(company_id,created_at)`,
];

type D1 = typeof env.DB;
type Actor = { id: string; name: string; role: string };

const isoNow = () => new Date().toISOString();
const dateOnly = (offset = 0) => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date());
  const value = (type:string) => Number(parts.find((part) => part.type === type)?.value);
  const date = new Date(Date.UTC(value("year"), value("month") - 1, value("day") + offset, 12));
  return date.toISOString().slice(0, 10);
};
const id = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

async function initialize(db: D1) {
  await db.batch(schema.map((sql) => db.prepare(sql)));
  const row = await db.prepare("SELECT COUNT(*) AS count FROM companies").first<{ count: number }>();
  if (!row?.count) await seed(db);
  await db.prepare("INSERT OR IGNORE INTO sequences(company_id,kind,value) VALUES (?,?,?)").bind(COMPANY_ID,"RET",0).run();
  await db.prepare("INSERT OR IGNORE INTO sequences(company_id,kind,value) VALUES (?,?,?)").bind(COMPANY_ID,"PINV",204).run();
  await db.prepare("UPDATE invoices SET status='OVERDUE',updated_at=? WHERE company_id=? AND paid_cents=0 AND due_date<? AND status IN ('ISSUED','OPEN')").bind(isoNow(),COMPANY_ID,dateOnly()).run();
}

async function seed(db: D1) {
  const now = isoNow();
  const statements = [
    db.prepare("INSERT INTO companies VALUES (?,?,?,?,?,?,?)").bind(COMPANY_ID,"CoreERP Demo Company","TRY","Europe/Istanbul",0,now,now),
  ];
  const demoUsers = [
    ["u1","Alper Yalçın","alper@coreerp.demo","OWNER"], ["u2","Daniel Morgan","daniel@coreerp.demo","SALES"],
    ["u3","Sophie Bennett","sophie@coreerp.demo","ACCOUNTING"], ["u4","James Lee","james@coreerp.demo","WAREHOUSE"],
  ];
  for (const [userId,name,email,role] of demoUsers) {
    statements.push(db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?,?,?)").bind(userId,null,name,email,"ACTIVE",now,now,now));
    statements.push(db.prepare("INSERT INTO company_members VALUES (?,?,?)").bind(COMPANY_ID,userId,role));
  }
  const warehouses = [
    ["w1","Main Warehouse","MAIN","Maslak, İstanbul","James Lee"], ["w2","Ankara Warehouse","ANK","Çankaya, Ankara","Ece Arslan"], ["w3","Izmir Warehouse","IZM","Konak, İzmir","Mert Kaya"],
  ];
  for (const w of warehouses) statements.push(db.prepare("INSERT INTO warehouses VALUES (?,?,?,?,?,?,?,?,?)").bind(w[0],COMPANY_ID,w[1],w[2],w[3],w[4],1,now,now));
  const productRows: Array<[string,string,string,string,string,string,string,number,number,number,number]> = [
    ["p1","LOG-MX3S-001","Logitech MX Master 3S","Mouse","Logitech","pcs","Advanced wireless mouse with ultra-fast scrolling, ergonomic design and customizable buttons.",120000,175000,20,10],
    ["p2","DELL-XPS15","Dell XPS 15","Laptop","Dell","pcs","15-inch professional laptop for demanding teams.",6850000,8400000,20,8],
    ["p3","SAM-27-M8","Samsung 27\" Monitor","Monitor","Samsung","pcs","4K business monitor with USB-C connectivity.",690000,900000,20,6],
    ["p4","KEY-K2-001","Keychron K2","Keyboard","Keychron","pcs","Compact wireless mechanical keyboard.",210000,295000,20,5],
    ["p5","APL-IP15","iPhone 15","Phone","Apple","pcs","128 GB smartphone in midnight finish.",1125000,1349000,20,5],
    ["p6","APL-MBP14","MacBook Pro 14","Laptop","Apple","pcs","M3 Pro workstation for creative teams.",9200000,11250000,20,4],
    ["p7","LOG-C920","Logitech C920 HD Pro","Camera","Logitech","pcs","Full HD webcam for meetings.",245000,335000,20,7],
    ["p8","SON-WH1000","Sony WH-1000XM5","Headphone","Sony","pcs","Noise-cancelling wireless headphones.",880000,1095000,20,6],
    ["p9","ANK-A7","Anker PowerConf A7","Audio","Anker","pcs","Conference speakerphone.",390000,520000,20,5],
    ["p10","DEL-D6000","Dell Universal Dock D6000","Accessory","Dell","pcs","Universal USB-C docking station.",460000,625000,20,6],
    ["p11","LOG-BRIO","Logitech Brio 4K","Camera","Logitech","pcs","Premium 4K webcam.",520000,710000,20,5],
    ["p12","SAM-T7","Samsung T7 SSD 1TB","Storage","Samsung","pcs","Portable encrypted solid-state drive.",310000,425000,20,8],
  ];
  for (const p of productRows) {
    statements.push(db.prepare("INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(p[0],COMPANY_ID,p[1],p[2],p[3],p[4],p[5],p[6],null,p[7],p[8],p[9],p[10],1,1,now,now));
  }
  const stockMap = [[35,5,5],[8,4,2],[12,4,3],[0,3,1],[15,5,2],[7,3,1],[22,6,3],[9,4,2],[11,2,2],[6,3,2],[5,2,1],[17,5,4]];
  productRows.forEach((p,index) => warehouses.forEach((w,wi) => statements.push(db.prepare("INSERT INTO inventory_stocks VALUES (?,?,?,?,?)").bind(p[0],w[0],stockMap[index][wi],0,now))));
  const partyRows = [
    ["c1","CUSTOMER","CUST-000001","ABC Teknoloji A.Ş.","Ayşe Demir","1234567890","info@abcteknoloji.com","+90 212 555 55 55","İstanbul","30 days",10000000,1250000],
    ["c2","CUSTOMER","CUST-000002","XYZ Bilgisayar","Mehmet Can",null,"sales@xyz.com","+90 312 444 21 11","Ankara","15 days",7500000,820000],
    ["c3","CUSTOMER","CUST-000003","Tekno Market","Burcu Kaya",null,"finance@teknomarket.com","+90 232 333 10 10","İzmir","30 days",15000000,0],
    ["c4","CUSTOMER","CUST-000004","Ofis Sistemleri","Cem Akın",null,"hello@ofissistemleri.com","+90 216 444 90 90","İstanbul","45 days",8000000,2140000],
    ["c5","CUSTOMER","CUST-000005","Bilgi Teknoloji","Selin Koç",null,"orders@bilgiteknoloji.com","+90 224 555 77 77","Bursa","30 days",9000000,650000],
    ["s1","SUPPLIER","SUP-000001","ABC Tedarik Ltd.","Ahmet Kaya","9876543210","info@abctedarik.com","+90 212 777 20 20","İstanbul","30 days",0,4600000],
    ["s2","SUPPLIER","SUP-000002","Global Elektronik A.Ş.","Mina Aksoy",null,"sales@global.com","+90 312 222 30 30","Ankara","45 days",0,2840000],
    ["s3","SUPPLIER","SUP-000003","Tekno Dağıtım","Kerem Uysal",null,"order@teknodagitim.com","+90 232 888 11 11","İzmir","30 days",0,1950000],
  ];
  for (const p of partyRows) statements.push(db.prepare("INSERT INTO parties VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(p[0],COMPANY_ID,p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],p[9],p[10],p[11],"ACTIVE",now,now));
  const salesStatuses = ["DELIVERED","SHIPPED","CONFIRMED","DRAFT","CANCELLED","DELIVERED","SHIPPED","DELIVERED","CONFIRMED","DELIVERED"];
  const salesCustomers = ["c1","c2","c3","c4","c5","c1","c3","c2","c5","c4"];
  for (let i=0;i<10;i++) {
    const product = productRows[i % productRows.length]; const qty = i % 3 + 1; const totals = calculateLine({ quantity: qty, unitPriceCents: product[8], taxRate: product[9] });
    const orderId = `so${i+1}`; const orderDate = `2026-05-${String(29-i*2).padStart(2,"0")}`;
    statements.push(db.prepare("INSERT INTO sales_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(orderId,COMPANY_ID,`SO-${String(1048-i).padStart(4,"0")}`,salesCustomers[i],"w1",orderDate,`2026-06-${String(3+i).padStart(2,"0")}`,i%2?"Daniel Morgan":"Alper Yalçın","30 days","Demo sales order",totals.net,totals.tax,totals.discount,totals.total,salesStatuses[i],now,now));
    statements.push(db.prepare("INSERT INTO sales_order_items VALUES (?,?,?,?,?,?,?,?)").bind(`soi${i+1}`,orderId,product[0],qty,product[8],0,product[9],totals.total));
  }
  const purchaseStatuses = ["RECEIVED","PARTIALLY_RECEIVED","SENT","DRAFT","RECEIVED","SENT","DRAFT","RECEIVED"];
  for (let i=0;i<8;i++) {
    const product = productRows[i % productRows.length]; const qty = 5 + i; const totals = calculateLine({ quantity: qty, unitPriceCents: product[7], taxRate: product[9] }); const poId=`po${i+1}`;
    statements.push(db.prepare("INSERT INTO purchase_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(poId,COMPANY_ID,`PO-${String(1042-i).padStart(4,"0")}`,`s${i%3+1}`,"w1",`2026-05-${String(28-i*2).padStart(2,"0")}`,`2026-06-${String(2+i).padStart(2,"0")}`,totals.net,totals.tax,0,totals.total,purchaseStatuses[i],now,now));
    statements.push(db.prepare("INSERT INTO purchase_order_items VALUES (?,?,?,?,?,?,?,?)").bind(`poi${i+1}`,poId,product[0],qty,purchaseStatuses[i]==="RECEIVED"?qty:purchaseStatuses[i]==="PARTIALLY_RECEIVED"?Math.floor(qty/2):0,product[7],product[9],totals.total));
  }
  const accountRows = [["a1000","1000","Assets","ASSET",0],["a1100","1100","Cash & Bank","ASSET",25000000],["a1200","1200","Accounts Receivable","ASSET",4850000],["a1300","1300","Inventory","ASSET",285000000],["a2000","2000","Liabilities","LIABILITY",0],["a2100","2100","Accounts Payable","LIABILITY",9290000],["a3000","3000","Equity","EQUITY",0],["a4000","4000","Sales Revenue","REVENUE",124000000],["a5000","5000","Cost of Goods Sold","EXPENSE",82000000],["a6000","6000","Operating Expenses","EXPENSE",13500000]];
  for (const a of accountRows) statements.push(db.prepare("INSERT INTO accounts VALUES (?,?,?,?,?,?)").bind(a[0],COMPANY_ID,a[1],a[2],a[3],a[4]));
  const invoiceRows = [
    ["inv1","SALES","INV-001028","c1","so1","2026-05-29","2026-06-28",5400000,5400000,"PAID"],
    ["inv2","SALES","INV-001027","c2","so6","2026-05-25","2026-06-24",12600000,4000000,"PARTIALLY_PAID"],
    ["inv3","SALES","INV-001026","c4","so8","2026-05-21","2026-06-20",9500000,0,"ISSUED"],
    ["inv4","PURCHASE","PINV-000204","s1","po1","2026-05-28","2026-06-27",6800000,0,"OPEN"],
    ["inv5","PURCHASE","PINV-000203","s2","po5","2026-05-20","2026-06-19",4900000,2000000,"PARTIALLY_PAID"],
  ];
  for (const inv of invoiceRows) statements.push(db.prepare("INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(inv[0],COMPANY_ID,inv[1],inv[2],inv[3],inv[4],inv[5],inv[6],inv[7],inv[8],inv[9],now,now));
  statements.push(db.prepare("INSERT INTO payments VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind("pay1",COMPANY_ID,"inv1","c1","CUSTOMER",5400000,"BANK_TRANSFER","TRX-1028","2026-05-29",now,now));
  statements.push(db.prepare("INSERT INTO payments VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind("pay2",COMPANY_ID,"inv2","c2","CUSTOMER",4000000,"CREDIT_CARD","POS-8891","2026-05-27",now,now));
  const activityRows = [["act1","SALES_ORDER_CREATED","SalesOrder","so1","New Sales Order #SO-1048 created","Alper Yalçın"],["act2","GOODS_RECEIVED","PurchaseOrder","po1","Purchase Order #PO-1042 received","James Lee"],["act3","PAYMENT_RECEIVED","Invoice","inv1","Invoice #INV-001028 paid","Sophie Bennett"],["act4","STOCK_ADJUSTED","Product","p1","Logitech MX Master 3S stock adjusted","James Lee"],["act5","CUSTOMER_CREATED","Customer","c5","Bilgi Teknoloji customer created","Daniel Morgan"]];
  for (const [aid,type,entity,entityId,desc,user] of activityRows) statements.push(db.prepare("INSERT INTO activities VALUES (?,?,?,?,?,?,?,?)").bind(aid,COMPANY_ID,type,entity,entityId,desc,user,now));
  statements.push(db.prepare("INSERT INTO notifications VALUES (?,?,?,?,?,?,?)").bind("n1",COMPANY_ID,"Low Stock Alert","Keychron K2 is out of stock in Main Warehouse.","LOW_STOCK",0,now));
  statements.push(db.prepare("INSERT INTO notifications VALUES (?,?,?,?,?,?,?)").bind("n2",COMPANY_ID,"Invoice Due Soon","Invoice INV-001027 has an outstanding balance.","INVOICE",0,now));
  for (const [kind,value] of [["SO",1048],["PO",1042],["INV",1028],["CUST",5],["SUP",3]]) statements.push(db.prepare("INSERT INTO sequences VALUES (?,?,?)").bind(COMPANY_ID,kind,value));
  await db.batch(statements);
  await db.prepare("PRAGMA optimize").run();
}

async function actorFor(request: Request, db: D1): Promise<Actor> {
  const externalId = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email");
  const encoded = request.headers.get("oai-authenticated-user-full-name");
  const encoding = request.headers.get("oai-authenticated-user-full-name-encoding");
  let name: string | null = null;
  if (encoded && encoding === "percent-encoded-utf-8") {
    try { name = decodeURIComponent(encoded); } catch { name = null; }
  }
  if (!externalId) return { id: "u1", name: "Alper Yalçın", role: "OWNER" };
  let actor = await db.prepare("SELECT u.id,u.name,m.role FROM users u JOIN company_members m ON m.user_id=u.id WHERE u.external_id=? AND m.company_id=? AND u.status='ACTIVE'").bind(externalId,COMPANY_ID).first<Actor>();
  if (!actor) {
    const claimed = await db.prepare("SELECT COUNT(*) AS count FROM users WHERE external_id IS NOT NULL").first<{count:number}>();
    if (!claimed?.count) {
      await db.prepare("UPDATE users SET external_id=?,email=?,name=?,last_active=? WHERE id='u1'").bind(externalId,email ?? "owner@coreerp.app",name ?? "Workspace Owner",isoNow()).run();
      actor = { id:"u1", name:name ?? "Workspace Owner", role:"OWNER" };
    }
  }
  if (!actor) throw new Error("You are not a member of this CoreERP workspace.");
  return actor;
}

const permissions: Record<string,string[]> = {
  create_sales_order:["OWNER","ADMIN","SALES"], advance_sales_order:["OWNER","ADMIN","SALES","WAREHOUSE"],
  create_purchase_order:["OWNER","ADMIN","PURCHASING"], receive_purchase_order:["OWNER","ADMIN","PURCHASING","WAREHOUSE"], invoice_purchase_order:["OWNER","ADMIN","PURCHASING","ACCOUNTING"],
  transfer_stock:["OWNER","ADMIN","WAREHOUSE"], adjust_stock:["OWNER","ADMIN","WAREHOUSE"], record_payment:["OWNER","ADMIN","ACCOUNTING"],
  create_product:["OWNER","ADMIN","WAREHOUSE"], create_party:["OWNER","ADMIN","SALES","PURCHASING"], mark_notifications_read:["OWNER","ADMIN","SALES","PURCHASING","WAREHOUSE","ACCOUNTING","VIEWER"],
};
function authorize(actor: Actor, action: string) { if (!(permissions[action] ?? ["OWNER","ADMIN"]).includes(actor.role)) throw new Error(`Your ${actor.role.toLowerCase()} role cannot perform this action.`); }

async function warehouseFor(db:D1, warehouseId:unknown) {
  const warehouse = await db.prepare("SELECT id,name FROM warehouses WHERE id=? AND company_id=? AND active=1").bind(String(warehouseId??""),COMPANY_ID).first<{id:string;name:string}>();
  if (!warehouse) throw new Error("Select a valid warehouse.");
  return warehouse;
}

async function nextNumber(db: D1, kind: string) {
  const row = await db.prepare("UPDATE sequences SET value=value+1 WHERE company_id=? AND kind=? RETURNING value").bind(COMPANY_ID,kind).first<{value:number}>();
  if (!row) throw new Error("Document sequence is unavailable.");
  return `${kind}-${String(row.value).padStart(6,"0")}`;
}

async function snapshot(db: D1) {
  const [company,salesOrders,purchaseOrders,products,inventory,customers,suppliers,invoices,warehouses,activities,notifications,accounts,users,movements,payments,returns] = await Promise.all([
    db.prepare("SELECT id,name,currency,timezone,allow_negative_stock AS allowNegativeStock FROM companies WHERE id=?").bind(COMPANY_ID).first(),
    db.prepare("SELECT o.*,p.name AS customerName,w.name AS warehouseName,(SELECT id FROM invoices i WHERE i.order_id=o.id AND i.kind='SALES' LIMIT 1) AS invoiceId,(SELECT id FROM sales_returns r WHERE r.sales_order_id=o.id LIMIT 1) AS returnId FROM sales_orders o JOIN parties p ON p.id=o.customer_id JOIN warehouses w ON w.id=o.warehouse_id WHERE o.company_id=? ORDER BY o.order_date DESC,o.number DESC").bind(COMPANY_ID).all(),
    db.prepare("SELECT o.*,p.name AS supplierName,w.name AS warehouseName,(SELECT id FROM invoices i WHERE i.order_id=o.id AND i.kind='PURCHASE' LIMIT 1) AS invoiceId FROM purchase_orders o JOIN parties p ON p.id=o.supplier_id JOIN warehouses w ON w.id=o.warehouse_id WHERE o.company_id=? ORDER BY o.order_date DESC,o.number DESC").bind(COMPANY_ID).all(),
    db.prepare("SELECT p.*,COALESCE(SUM(s.quantity),0) AS totalStock,COALESCE(SUM(s.reserved_quantity),0) AS reservedStock FROM products p LEFT JOIN inventory_stocks s ON s.product_id=p.id WHERE p.company_id=? GROUP BY p.id ORDER BY p.name").bind(COMPANY_ID).all(),
    db.prepare("SELECT s.product_id AS productId,s.warehouse_id AS warehouseId,p.name AS productName,p.sku,p.category,p.cost_cents AS costCents,p.reorder_level AS reorderLevel,w.name AS warehouseName,s.quantity,s.reserved_quantity AS reservedQuantity FROM inventory_stocks s JOIN products p ON p.id=s.product_id JOIN warehouses w ON w.id=s.warehouse_id WHERE p.company_id=? ORDER BY p.name,w.name").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM parties WHERE company_id=? AND kind='CUSTOMER' ORDER BY name").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM parties WHERE company_id=? AND kind='SUPPLIER' ORDER BY name").bind(COMPANY_ID).all(),
    db.prepare("SELECT i.*,p.name AS partyName FROM invoices i JOIN parties p ON p.id=i.party_id WHERE i.company_id=? ORDER BY i.invoice_date DESC").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM warehouses WHERE company_id=? ORDER BY name").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM activities WHERE company_id=? ORDER BY created_at DESC LIMIT 12").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM notifications WHERE company_id=? ORDER BY created_at DESC").bind(COMPANY_ID).all(),
    db.prepare("SELECT * FROM accounts WHERE company_id=? ORDER BY code").bind(COMPANY_ID).all(),
    db.prepare("SELECT u.id,u.name,u.email,u.status,u.last_active AS lastActive,m.role FROM users u JOIN company_members m ON m.user_id=u.id WHERE m.company_id=? ORDER BY u.name").bind(COMPANY_ID).all(),
    db.prepare("SELECT m.*,p.name AS productName,w.name AS warehouseName FROM stock_movements m JOIN products p ON p.id=m.product_id JOIN warehouses w ON w.id=m.warehouse_id WHERE m.company_id=? ORDER BY m.created_at DESC LIMIT 50").bind(COMPANY_ID).all(),
    db.prepare("SELECT x.*,p.name AS partyName,i.number AS invoiceNumber FROM payments x JOIN parties p ON p.id=x.party_id JOIN invoices i ON i.id=x.invoice_id WHERE x.company_id=? ORDER BY x.payment_date DESC").bind(COMPANY_ID).all(),
    db.prepare("SELECT r.*,o.number AS orderNumber,p.name AS productName,w.name AS warehouseName FROM sales_returns r JOIN sales_orders o ON o.id=r.sales_order_id JOIN products p ON p.id=r.product_id JOIN warehouses w ON w.id=r.warehouse_id WHERE r.company_id=? ORDER BY r.created_at DESC").bind(COMPANY_ID).all(),
  ]);
  const so = salesOrders.results as Record<string,any>[]; const po = purchaseOrders.results as Record<string,any>[]; const prods = products.results as Record<string,any>[]; const invs = invoices.results as Record<string,any>[];
  const totalSales = invs.filter(i=>i.kind==="SALES"&&i.status!=="CANCELLED").reduce((s,i)=>s+i.total_cents,0);
  const totalPurchases = invs.filter(i=>i.kind==="PURCHASE"&&i.status!=="CANCELLED").reduce((s,i)=>s+i.total_cents,0);
  const profit = so.filter(o=>["SHIPPED","DELIVERED"].includes(o.status)).reduce((s,o)=>s+Math.round(o.total_cents*.31),0);
  const lowStock = prods.filter(p=>p.totalStock<=p.reorder_level).length;
  const receivables = invs.filter(i=>i.kind==="SALES").reduce((s,i)=>s+(i.total_cents-i.paid_cents),0);
  const payables = invs.filter(i=>i.kind==="PURCHASE").reduce((s,i)=>s+(i.total_cents-i.paid_cents),0);
  const salesSeries = so.filter(o=>o.status!=="CANCELLED").slice().reverse().map(o=>({ day:o.order_date.slice(5), value:o.total_cents }));
  const topProducts = await db.prepare("SELECT p.name,SUM(i.quantity) AS quantity,SUM(i.line_total_cents) AS revenue FROM sales_order_items i JOIN sales_orders o ON o.id=i.order_id JOIN products p ON p.id=i.product_id WHERE o.company_id=? AND o.status!='CANCELLED' GROUP BY p.id,p.name ORDER BY revenue DESC LIMIT 5").bind(COMPANY_ID).all();
  const accountRows = accounts.results as Record<string,any>[];
  const cashBalance = Number(accountRows.find((account)=>account.id==="a1100")?.balance_cents??0);
  return {
    company, dashboard:{ totalSales,totalPurchases,profit,lowStock,receivables,payables,cashBalance,salesSeries,topProducts:topProducts.results },
    salesOrders:so,purchaseOrders:po,products:prods,inventory:inventory.results,customers:customers.results,suppliers:suppliers.results,
    invoices:invs,warehouses:warehouses.results,activities:activities.results,notifications:notifications.results,accounts:accountRows,users:users.results,movements:movements.results,payments:payments.results,returns:returns.results,
  };
}

export async function GET(request: Request) {
  try {
    const db=env.DB; await initialize(db); await actorFor(request,db); return Response.json(await snapshot(db));
  } catch (error) { return Response.json({ error:error instanceof Error?error.message:"Unable to load CoreERP." },{status:500}); }
}

export async function POST(request: Request) {
  const db=env.DB;
  try {
    await initialize(db); const actor=await actorFor(request,db); const body=await request.json() as Record<string,any>; const action=String(body.action??""); authorize(actor,action);
    const now=isoNow(); const today=dateOnly();
    if (action==="create_product") {
      const productId=id("prd"); const sku=String(body.sku??"").trim().toUpperCase(); const name=String(body.name??"").trim();
      if (!name||!sku) throw new Error("Product name and SKU are required.");
      const costValue=Number(body.cost),saleValue=Number(body.sale),taxRate=Number(body.taxRate??20),reorderLevel=Number(body.reorderLevel??5);
      if (!Number.isFinite(costValue)||costValue<0||!Number.isFinite(saleValue)||saleValue<0) throw new Error("Enter valid non-negative cost and sale prices.");
      if (!Number.isInteger(taxRate)||taxRate<0||taxRate>100) throw new Error("Tax rate must be a whole number between 0 and 100.");
      if (!Number.isInteger(reorderLevel)||reorderLevel<0) throw new Error("Reorder level must be a non-negative whole number.");
      const cost=Math.round(costValue*100),sale=Math.round(saleValue*100);
      const statements=[db.prepare("INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(productId,COMPANY_ID,sku,name,body.category||"General",body.brand||null,body.unit||"pcs",body.description||null,body.barcode||null,cost,sale,taxRate,reorderLevel,1,1,now,now)];
      const wh=await db.prepare("SELECT id FROM warehouses WHERE company_id=?").bind(COMPANY_ID).all<{id:string}>();
      wh.results.forEach(w=>statements.push(db.prepare("INSERT INTO inventory_stocks VALUES (?,?,?,?,?)").bind(productId,w.id,0,0,now)));
      statements.push(activity(db,"PRODUCT_CREATED","Product",productId,`${name} created`,actor,now)); await db.batch(statements);
    } else if (action==="create_party") {
      const kind=body.kind==="SUPPLIER"?"SUPPLIER":"CUSTOMER"; const prefix=kind==="CUSTOMER"?"CUST":"SUP"; const partyId=id(kind.toLowerCase()); const number=await nextNumber(db,prefix); const name=String(body.name??"").trim(); if(!name)throw new Error(`${kind==="CUSTOMER"?"Customer":"Supplier"} name is required.`);
      const creditLimit=Number(body.creditLimit??0); if(!Number.isFinite(creditLimit)||creditLimit<0)throw new Error("Credit limit must be a non-negative amount.");
      await db.batch([db.prepare("INSERT INTO parties VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(partyId,COMPANY_ID,kind,number,name,body.contact||null,body.taxNumber||null,body.email||null,body.phone||null,body.city||null,body.paymentTerms||"30 days",Math.round(creditLimit*100),0,"ACTIVE",now,now),activity(db,kind==="CUSTOMER"?"CUSTOMER_CREATED":"SUPPLIER_CREATED",kind,partyId,`${name} created`,actor,now)]);
    } else if (action==="create_sales_order") {
      const product=await db.prepare("SELECT * FROM products WHERE id=? AND company_id=? AND active=1").bind(body.productId,COMPANY_ID).first<Record<string,any>>(); if(!product)throw new Error("Select a valid product.");
      const customer=await db.prepare("SELECT * FROM parties WHERE id=? AND company_id=? AND kind='CUSTOMER' AND status='ACTIVE'").bind(body.customerId,COMPANY_ID).first<Record<string,any>>(); if(!customer)throw new Error("Select a valid customer.");
      const warehouse=await warehouseFor(db,body.warehouseId||"w1");
      const quantity=Number(body.quantity); const line=calculateLine({quantity,unitPriceCents:product.sale_cents,discountPercent:Number(body.discount??0),taxRate:product.tax_rate});
      const canOverrideCredit=Boolean(body.creditOverride)&&["OWNER","ADMIN"].includes(actor.role);
      if(customer.balance_cents+line.total>customer.credit_limit_cents&&customer.credit_limit_cents>0&&!canOverrideCredit) throw new Error(`${customer.name} exceeds its credit limit. Current exposure: ${money(customer.balance_cents)}, new order: ${money(line.total)}.`);
      const orderId=id("so"); const number=await nextNumber(db,"SO");
      await db.batch([db.prepare("INSERT INTO sales_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(orderId,COMPANY_ID,number,customer.id,warehouse.id,body.orderDate||today,body.expectedDate||dateOnly(7),actor.name,body.paymentTerms||customer.payment_terms,body.notes||null,line.net,line.tax,line.discount,line.total,"DRAFT",now,now),db.prepare("INSERT INTO sales_order_items VALUES (?,?,?,?,?,?,?,?)").bind(id("soi"),orderId,product.id,quantity,product.sale_cents,Number(body.discount??0),product.tax_rate,line.total),activity(db,"SALES_ORDER_CREATED","SalesOrder",orderId,`New Sales Order #${number} created`,actor,now)]);
    } else if (action==="advance_sales_order") {
      await advanceSalesOrder(db,body,actor,now);
    } else if (action==="create_purchase_order") {
      const product=await db.prepare("SELECT * FROM products WHERE id=? AND company_id=? AND active=1").bind(body.productId,COMPANY_ID).first<Record<string,any>>(); const supplier=await db.prepare("SELECT * FROM parties WHERE id=? AND company_id=? AND kind='SUPPLIER' AND status='ACTIVE'").bind(body.supplierId,COMPANY_ID).first<Record<string,any>>(); if(!product||!supplier)throw new Error("Select a valid supplier and product.");
      const warehouse=await warehouseFor(db,body.warehouseId||"w1");
      const line=calculateLine({quantity:Number(body.quantity),unitPriceCents:product.cost_cents,taxRate:product.tax_rate}); const orderId=id("po"); const number=await nextNumber(db,"PO");
      await db.batch([db.prepare("INSERT INTO purchase_orders VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(orderId,COMPANY_ID,number,supplier.id,warehouse.id,body.orderDate||today,body.expectedDate||dateOnly(7),line.net,line.tax,0,line.total,"SENT",now,now),db.prepare("INSERT INTO purchase_order_items VALUES (?,?,?,?,?,?,?,?)").bind(id("poi"),orderId,product.id,Number(body.quantity),0,product.cost_cents,product.tax_rate,line.total),activity(db,"PURCHASE_ORDER_CREATED","PurchaseOrder",orderId,`Purchase Order #${number} created`,actor,now)]);
    } else if (action==="receive_purchase_order") {
      await receivePurchaseOrder(db,String(body.orderId),actor,now);
    } else if (action==="invoice_purchase_order") {
      await invoicePurchaseOrder(db,String(body.orderId),actor,now);
    } else if (action==="transfer_stock") {
      await transferStock(db,body,actor,now);
    } else if (action==="adjust_stock") {
      const qty=Number(body.quantity); if(!Number.isInteger(qty)||qty===0)throw new Error("Adjustment quantity must be a non-zero whole number."); if(!String(body.reason??"").trim())throw new Error("An adjustment reason is required.");
      const stock=await db.prepare("SELECT s.quantity,p.name FROM inventory_stocks s JOIN products p ON p.id=s.product_id WHERE s.product_id=? AND s.warehouse_id=? AND p.company_id=?").bind(body.productId,body.warehouseId,COMPANY_ID).first<Record<string,any>>(); if(!stock)throw new Error("Stock record not found."); if(stock.quantity+qty<0)throw new Error(`${stock.name} cannot be adjusted below zero. Current: ${stock.quantity}.`);
      const ref=`ADJ-${Date.now()}`; await db.batch([db.prepare("UPDATE inventory_stocks SET quantity=quantity+?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(qty,now,body.productId,body.warehouseId),movement(db,body.productId,body.warehouseId,qty,qty>0?"ADJUSTMENT_IN":"ADJUSTMENT_OUT",ref,actor,now),activity(db,"STOCK_ADJUSTED","Product",body.productId,`${stock.name} adjusted by ${qty}: ${body.reason}`,actor,now)]);
    } else if (action==="record_payment") {
      await recordPayment(db,body,actor,now);
    } else if (action==="mark_notifications_read") {
      await db.prepare("UPDATE notifications SET read=1 WHERE company_id=?").bind(COMPANY_ID).run();
    } else throw new Error("Unknown operation.");
    return Response.json({ok:true,data:await snapshot(db)});
  } catch(error) { const message=error instanceof Error?error.message:"Operation failed."; return Response.json({error:message.includes("operation_keys.key")?"This operation has already been completed. Refresh the record to see its current status.":message},{status:400}); }
}

function activity(db:D1,type:string,entity:string,entityId:string,description:string,actor:Actor,now:string){return db.prepare("INSERT INTO activities VALUES (?,?,?,?,?,?,?,?)").bind(id("act"),COMPANY_ID,type,entity,entityId,description,actor.name,now);}
function movement(db:D1,productId:string,warehouseId:string,quantity:number,type:string,reference:string,actor:Actor,now:string){return db.prepare("INSERT INTO stock_movements VALUES (?,?,?,?,?,?,?,?,?,?)").bind(id("mov"),COMPANY_ID,productId,warehouseId,type,reference,quantity,actor.name,now,now);}
const money=(cents:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(cents/100);

async function advanceSalesOrder(db:D1,body:Record<string,any>,actor:Actor,now:string){
  const order=await db.prepare("SELECT * FROM sales_orders WHERE id=? AND company_id=?").bind(body.orderId,COMPANY_ID).first<Record<string,any>>(); if(!order)throw new Error("Sales order not found.");
  if(body.transition==="return") { if(order.status!=="DELIVERED")throw new Error("Only a delivered order can be returned."); const items=await db.prepare("SELECT i.*,p.name FROM sales_order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?").bind(order.id).all<Record<string,any>>(); const quantity=Number(body.quantity??1); if(!Number.isInteger(quantity)||quantity<=0)throw new Error("Return quantity must be a positive integer."); for(const item of items.results)assertStock(item.quantity,quantity,item.name); const number=await nextNumber(db,"RET"); const statements=[db.prepare("INSERT INTO operation_keys VALUES (?,?,?,?)").bind(`${order.id}:return`,COMPANY_ID,"SALE_RETURN",now)]; for(const item of items.results){statements.push(db.prepare("UPDATE inventory_stocks SET quantity=quantity+?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(quantity,now,item.product_id,order.warehouse_id),movement(db,item.product_id,order.warehouse_id,quantity,"SALE_RETURN",number,actor,now),db.prepare("INSERT INTO sales_returns VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id("ret"),COMPANY_ID,number,order.id,item.product_id,order.warehouse_id,quantity,body.reason||"Customer return","RETURN_TO_STOCK",dateOnly(),now));} statements.push(activity(db,"SALES_RETURN_CREATED","SalesReturn",order.id,`${number} returned to stock from ${order.number}`,actor,now)); await db.batch(statements); return; }
  if(body.transition==="invoice") { if(order.status!=="DELIVERED")throw new Error("Only a delivered order can be invoiced."); const exists=await db.prepare("SELECT id FROM invoices WHERE order_id=? AND kind='SALES'").bind(order.id).first(); if(exists)throw new Error("This sales order already has an invoice."); const number=await nextNumber(db,"INV"); const invoiceId=id("inv"); const entryId=id("je"); const lines=[{debitCents:order.total_cents,creditCents:0},{debitCents:0,creditCents:order.total_cents}]; assertBalanced(lines); await db.batch([db.prepare("INSERT INTO operation_keys VALUES (?,?,?,?)").bind(`${order.id}:invoice`,COMPANY_ID,"CREATE_INVOICE",now),db.prepare("INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(invoiceId,COMPANY_ID,"SALES",number,order.customer_id,order.id,dateOnly(),dateOnly(30),order.total_cents,0,"ISSUED",now,now),db.prepare("UPDATE parties SET balance_cents=balance_cents+?,updated_at=? WHERE id=? AND company_id=?").bind(order.total_cents,now,order.customer_id,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=balance_cents+? WHERE id='a1200' AND company_id=?").bind(order.total_cents,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=balance_cents+? WHERE id='a4000' AND company_id=?").bind(order.total_cents,COMPANY_ID),db.prepare("INSERT INTO journal_entries VALUES (?,?,?,?,?,?,?)").bind(entryId,COMPANY_ID,dateOnly(),number,`Sales invoice ${number}`,now,now),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,"a1200",order.total_cents,0),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,"a4000",0,order.total_cents),activity(db,"INVOICE_CREATED","Invoice",invoiceId,`Invoice #${number} created from ${order.number}`,actor,now)]); return; }
  const next=nextSalesStatus(order.status,String(body.transition)); const items=await db.prepare("SELECT i.*,p.name FROM sales_order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?").bind(order.id).all<Record<string,any>>(); const statements=[db.prepare("INSERT INTO operation_keys VALUES (?,?,?,?)").bind(`${order.id}:${body.transition}`,COMPANY_ID,`SALES_ORDER_${String(body.transition).toUpperCase()}`,now)];
  if(body.transition==="confirm") for(const item of items.results){const stock=await db.prepare("SELECT quantity,reserved_quantity FROM inventory_stocks WHERE product_id=? AND warehouse_id=?").bind(item.product_id,order.warehouse_id).first<Record<string,number>>(); const available=(stock?.quantity??0)-(stock?.reserved_quantity??0); assertStock(available,item.quantity,item.name); statements.push(db.prepare("UPDATE inventory_stocks SET reserved_quantity=reserved_quantity+?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(item.quantity,now,item.product_id,order.warehouse_id));}
  if(body.transition==="ship") for(const item of items.results){const stock=await db.prepare("SELECT quantity,reserved_quantity FROM inventory_stocks WHERE product_id=? AND warehouse_id=?").bind(item.product_id,order.warehouse_id).first<Record<string,number>>(); assertStock(stock?.quantity??0,item.quantity,item.name); statements.push(db.prepare("UPDATE inventory_stocks SET quantity=quantity-?,reserved_quantity=MAX(0,reserved_quantity-?),updated_at=? WHERE product_id=? AND warehouse_id=?").bind(item.quantity,item.quantity,now,item.product_id,order.warehouse_id),movement(db,item.product_id,order.warehouse_id,-item.quantity,"SALE_SHIPMENT",order.number,actor,now));}
  if(body.transition==="cancel"&&order.status==="CONFIRMED") for(const item of items.results) statements.push(db.prepare("UPDATE inventory_stocks SET reserved_quantity=MAX(0,reserved_quantity-?),updated_at=? WHERE product_id=? AND warehouse_id=?").bind(item.quantity,now,item.product_id,order.warehouse_id));
  statements.push(db.prepare("UPDATE sales_orders SET status=?,updated_at=? WHERE id=? AND company_id=? AND status=?").bind(next,now,order.id,COMPANY_ID,order.status),activity(db,`SALES_ORDER_${next}`,"SalesOrder",order.id,`${order.number} marked ${next.toLowerCase().replaceAll("_"," ")}`,actor,now)); await db.batch(statements);
}

async function receivePurchaseOrder(db:D1,orderId:string,actor:Actor,now:string){
  const order=await db.prepare("SELECT * FROM purchase_orders WHERE id=? AND company_id=?").bind(orderId,COMPANY_ID).first<Record<string,any>>(); if(!order)throw new Error("Purchase order not found."); if(["RECEIVED","CANCELLED"].includes(order.status))throw new Error(`A ${order.status.toLowerCase()} purchase order cannot be received again.`);
  const items=await db.prepare("SELECT i.*,p.name FROM purchase_order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?").bind(order.id).all<Record<string,any>>(); const statements=[db.prepare("INSERT INTO operation_keys VALUES (?,?,?,?)").bind(`${order.id}:receive`,COMPANY_ID,"RECEIVE_PURCHASE_ORDER",now)]; let received=0;
  for(const item of items.results){const qty=item.quantity-item.received_quantity;if(qty<=0)continue;received+=qty;statements.push(db.prepare("UPDATE inventory_stocks SET quantity=quantity+?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(qty,now,item.product_id,order.warehouse_id),db.prepare("UPDATE purchase_order_items SET received_quantity=quantity WHERE id=?").bind(item.id),movement(db,item.product_id,order.warehouse_id,qty,"PURCHASE_RECEIPT",order.number,actor,now));}
  if(!received)throw new Error("There are no remaining goods to receive."); statements.push(db.prepare("UPDATE purchase_orders SET status='RECEIVED',updated_at=? WHERE id=? AND company_id=? AND status NOT IN ('RECEIVED','CANCELLED')").bind(now,order.id,COMPANY_ID),activity(db,"GOODS_RECEIVED","PurchaseOrder",order.id,`${order.number} received into inventory`,actor,now)); await db.batch(statements);
}

async function invoicePurchaseOrder(db:D1,orderId:string,actor:Actor,now:string){
  const order=await db.prepare("SELECT * FROM purchase_orders WHERE id=? AND company_id=?").bind(orderId,COMPANY_ID).first<Record<string,any>>(); if(!order)throw new Error("Purchase order not found."); if(order.status!=="RECEIVED")throw new Error("Goods must be fully received before the supplier invoice is posted."); const exists=await db.prepare("SELECT id FROM invoices WHERE order_id=? AND kind='PURCHASE'").bind(order.id).first(); if(exists)throw new Error("This purchase order already has a supplier invoice."); const number=await nextNumber(db,"PINV"); const invoiceId=id("pinv"); const entryId=id("je"); const lines=[{debitCents:order.total_cents,creditCents:0},{debitCents:0,creditCents:order.total_cents}]; assertBalanced(lines);
  await db.batch([db.prepare("INSERT INTO operation_keys VALUES (?,?,?,?)").bind(`${order.id}:invoice`,COMPANY_ID,"CREATE_PURCHASE_INVOICE",now),db.prepare("INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(invoiceId,COMPANY_ID,"PURCHASE",number,order.supplier_id,order.id,dateOnly(),dateOnly(30),order.total_cents,0,"OPEN",now,now),db.prepare("UPDATE parties SET balance_cents=balance_cents+?,updated_at=? WHERE id=? AND company_id=?").bind(order.total_cents,now,order.supplier_id,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=balance_cents+? WHERE id='a1300' AND company_id=?").bind(order.total_cents,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=balance_cents+? WHERE id='a2100' AND company_id=?").bind(order.total_cents,COMPANY_ID),db.prepare("INSERT INTO journal_entries VALUES (?,?,?,?,?,?,?)").bind(entryId,COMPANY_ID,dateOnly(),number,`Purchase invoice ${number}`,now,now),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,"a1300",order.total_cents,0),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,"a2100",0,order.total_cents),activity(db,"INVOICE_CREATED","PurchaseInvoice",invoiceId,`Supplier invoice ${number} created from ${order.number}`,actor,now)]);
}

async function transferStock(db:D1,body:Record<string,any>,actor:Actor,now:string){
  const qty=Number(body.quantity); if(!Number.isInteger(qty)||qty<=0)throw new Error("Quantity must be a positive integer."); if(body.fromWarehouseId===body.toWarehouseId)throw new Error("Source and destination warehouses must be different."); const product=await db.prepare("SELECT name FROM products WHERE id=? AND company_id=? AND active=1").bind(body.productId,COMPANY_ID).first<{name:string}>(); if(!product)throw new Error("Product not found.");
  const [fromWarehouse,toWarehouse]=await Promise.all([warehouseFor(db,body.fromWarehouseId),warehouseFor(db,body.toWarehouseId)]);
  const [source,destination]=await Promise.all([db.prepare("SELECT quantity,reserved_quantity FROM inventory_stocks WHERE product_id=? AND warehouse_id=?").bind(body.productId,fromWarehouse.id).first<Record<string,number>>(),db.prepare("SELECT quantity FROM inventory_stocks WHERE product_id=? AND warehouse_id=?").bind(body.productId,toWarehouse.id).first<Record<string,number>>()]); if(!source||!destination)throw new Error("Stock record not found."); assertStock(source.quantity-source.reserved_quantity,qty,product.name); const ref=`TRF-${Date.now()}`;
  await db.batch([db.prepare("UPDATE inventory_stocks SET quantity=quantity-?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(qty,now,body.productId,fromWarehouse.id),db.prepare("UPDATE inventory_stocks SET quantity=quantity+?,updated_at=? WHERE product_id=? AND warehouse_id=?").bind(qty,now,body.productId,toWarehouse.id),movement(db,body.productId,fromWarehouse.id,-qty,"TRANSFER_OUT",ref,actor,now),movement(db,body.productId,toWarehouse.id,qty,"TRANSFER_IN",ref,actor,now),activity(db,"WAREHOUSE_TRANSFERRED","Product",body.productId,`${qty} × ${product.name} transferred`,actor,now)]);
}

async function recordPayment(db:D1,body:Record<string,any>,actor:Actor,now:string){
  const inv=await db.prepare("SELECT * FROM invoices WHERE id=? AND company_id=?").bind(body.invoiceId,COMPANY_ID).first<Record<string,any>>(); if(!inv)throw new Error("Invoice not found."); const amount=Math.round(Number(body.amount)*100); const balance=inv.total_cents-inv.paid_cents; if(!Number.isInteger(amount)||amount<=0||amount>balance)throw new Error(`Payment must be between ${money(1)} and ${money(balance)}.`); const paid=inv.paid_cents+amount; const status=invoiceStatus(inv.total_cents,paid,inv.due_date); const paymentId=id("pay"); const entryId=id("je"); const isSales=inv.kind==="SALES"; const lines=isSales?[{debitCents:amount,creditCents:0},{debitCents:0,creditCents:amount}]:[{debitCents:amount,creditCents:0},{debitCents:0,creditCents:amount}]; assertBalanced(lines);
  const accountUpdates=isSales
    ? [db.prepare("UPDATE accounts SET balance_cents=balance_cents+? WHERE id='a1100' AND company_id=?").bind(amount,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=MAX(0,balance_cents-?) WHERE id='a1200' AND company_id=?").bind(amount,COMPANY_ID)]
    : [db.prepare("UPDATE accounts SET balance_cents=MAX(0,balance_cents-?) WHERE id='a2100' AND company_id=?").bind(amount,COMPANY_ID),db.prepare("UPDATE accounts SET balance_cents=balance_cents-? WHERE id='a1100' AND company_id=?").bind(amount,COMPANY_ID)];
  await db.batch([db.prepare("INSERT INTO payments VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(paymentId,COMPANY_ID,inv.id,inv.party_id,isSales?"CUSTOMER":"SUPPLIER",amount,body.method||"BANK_TRANSFER",body.reference||null,dateOnly(),now,now),db.prepare("UPDATE invoices SET paid_cents=?,status=?,updated_at=? WHERE id=? AND company_id=?").bind(paid,status,now,inv.id,COMPANY_ID),db.prepare(`UPDATE parties SET balance_cents=MAX(0,balance_cents-?),updated_at=? WHERE id=? AND company_id=?`).bind(amount,now,inv.party_id,COMPANY_ID),...accountUpdates,db.prepare("INSERT INTO journal_entries VALUES (?,?,?,?,?,?,?)").bind(entryId,COMPANY_ID,dateOnly(),`PAY-${Date.now()}`,`${isSales?"Customer receipt":"Supplier payment"} for ${inv.number}`,now,now),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,isSales?"a1100":"a2100",amount,0),db.prepare("INSERT INTO journal_entry_lines VALUES (?,?,?,?,?)").bind(id("jl"),entryId,isSales?"a1200":"a1100",0,amount),activity(db,isSales?"PAYMENT_RECEIVED":"SUPPLIER_PAYMENT","Invoice",inv.id,`${money(amount)} applied to ${inv.number}`,actor,now)]);
}
