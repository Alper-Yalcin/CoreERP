"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

export type Locale = "tr" | "en";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  text: (english: string, turkish: string) => string;
  label: (value: unknown) => string;
  dataText: (value: unknown) => string;
  message: (value: unknown) => string;
  errorMessage: (value: unknown) => string;
};

const codedLabels: Record<string, [string, string]> = {
  ALL: ["All", "Tümü"], DRAFT: ["Draft", "Taslak"], CONFIRMED: ["Confirmed", "Onaylandı"],
  SHIPPED: ["Shipped", "Sevk Edildi"], DELIVERED: ["Delivered", "Teslim Edildi"], CANCELLED: ["Cancelled", "İptal Edildi"],
  SENT: ["Sent", "Gönderildi"], PARTIALLY_RECEIVED: ["Partially Received", "Kısmen Teslim Alındı"], RECEIVED: ["Received", "Teslim Alındı"],
  PAID: ["Paid", "Ödendi"], PARTIALLY_PAID: ["Partially Paid", "Kısmen Ödendi"], ISSUED: ["Issued", "Düzenlendi"],
  OPEN: ["Open", "Açık"], OVERDUE: ["Overdue", "Gecikmiş"], ACTIVE: ["Active", "Aktif"], INACTIVE: ["Inactive", "Pasif"],
  IN_STOCK: ["In Stock", "Stokta"], LOW_STOCK: ["Low Stock", "Düşük Stok"], OUT_OF_STOCK: ["Out of Stock", "Stokta Yok"],
  POSTED: ["Posted", "Muhasebeleştirildi"], RETURN_TO_STOCK: ["Return to Stock", "Stoka İade"],
  SALE_RETURN: ["Sales Return", "Satış İadesi"], PURCHASE_RECEIPT: ["Purchase Receipt", "Satın Alma Girişi"],
  TRANSFER_IN: ["Transfer In", "Transfer Girişi"], TRANSFER_OUT: ["Transfer Out", "Transfer Çıkışı"],
  ADJUSTMENT_IN: ["Adjustment In", "Düzeltme Girişi"], ADJUSTMENT_OUT: ["Adjustment Out", "Düzeltme Çıkışı"],
  SALE_SHIPMENT: ["Sales Shipment", "Satış Sevkiyatı"],
  OWNER: ["Owner", "Sahip"], ADMIN: ["Admin", "Yönetici"], SALES: ["Sales", "Satış"], PURCHASING: ["Purchasing", "Satın Alma"],
  WAREHOUSE: ["Warehouse", "Depo"], ACCOUNTING: ["Accounting", "Muhasebe"], VIEWER: ["Viewer", "Görüntüleyici"],
  BANK_TRANSFER: ["Bank Transfer", "Banka Havalesi"], CASH: ["Cash", "Nakit"], CREDIT_CARD: ["Credit Card", "Kredi Kartı"], OTHER: ["Other", "Diğer"],
  CUSTOMER: ["Customer", "Müşteri"], SUPPLIER: ["Supplier", "Tedarikçi"],
  ASSET: ["Asset", "Varlık"], LIABILITY: ["Liability", "Yükümlülük"], EQUITY: ["Equity", "Özkaynak"], REVENUE: ["Revenue", "Gelir"], EXPENSE: ["Expense", "Gider"],
  PCS: ["pcs", "adet"], BOX: ["box", "kutu"], KG: ["kg", "kg"],
  PHYSICAL_COUNT: ["Physical Count", "Fiziki Sayım"], DAMAGED: ["Damaged", "Hasarlı"], LOST: ["Lost", "Kayıp"], CORRECTION: ["Correction", "Düzeltme"],
};

const dataLabels: Record<string, string> = {
  "CoreERP Demo Company": "CoreERP Demo Şirketi", "Main Warehouse": "Ana Depo", "Ankara Warehouse": "Ankara Deposu", "Izmir Warehouse": "İzmir Deposu",
  Mouse: "Fare", Laptop: "Dizüstü Bilgisayar", Monitor: "Monitör", Keyboard: "Klavye", Phone: "Telefon", Camera: "Kamera",
  Headphone: "Kulaklık", Audio: "Ses", Accessory: "Aksesuar", Storage: "Depolama",
  Assets: "Varlıklar", "Cash & Bank": "Kasa ve Banka", "Accounts Receivable": "Ticari Alacaklar", Inventory: "Stoklar",
  Liabilities: "Yükümlülükler", "Accounts Payable": "Ticari Borçlar", Equity: "Özkaynaklar", "Sales Revenue": "Satış Gelirleri",
  "Cost of Goods Sold": "Satılan Malın Maliyeti", "Operating Expenses": "Faaliyet Giderleri",
  "Advanced wireless mouse with ultra-fast scrolling, ergonomic design and customizable buttons.": "Ultra hızlı kaydırma, ergonomik tasarım ve özelleştirilebilir düğmelere sahip gelişmiş kablosuz fare.",
  "15-inch professional laptop for demanding teams.": "Yoğun çalışan ekipler için 15 inç profesyonel dizüstü bilgisayar.",
  "4K business monitor with USB-C connectivity.": "USB-C bağlantılı 4K iş monitörü.", "Compact wireless mechanical keyboard.": "Kompakt kablosuz mekanik klavye.",
  "128 GB smartphone in midnight finish.": "Gece yarısı renginde 128 GB akıllı telefon.", "M3 Pro workstation for creative teams.": "Yaratıcı ekipler için M3 Pro iş istasyonu.",
  "Full HD webcam for meetings.": "Toplantılar için Full HD web kamerası.", "Noise-cancelling wireless headphones.": "Gürültü engelleme özellikli kablosuz kulaklık.",
  "Conference speakerphone.": "Konferans hoparlörü ve mikrofonu.", "Universal USB-C docking station.": "Evrensel USB-C bağlantı istasyonu.",
  "Premium 4K webcam.": "Premium 4K web kamerası.", "Portable encrypted solid-state drive.": "Taşınabilir şifreli katı hâl sürücüsü.",
  "30 days": "30 gün", "15 days": "15 gün", "45 days": "45 gün", Cash: "Peşin", "Customer return": "Müşteri iadesi",
};

const exactErrors: Record<string, string> = {
  "Unable to load workspace.": "Çalışma alanı yüklenemedi.", "Operation failed.": "İşlem başarısız oldu.",
  "You are not a member of this CoreERP workspace.": "Bu CoreERP çalışma alanının üyesi değilsiniz.",
  "Document sequence is unavailable.": "Belge numara sırası kullanılamıyor.", "Unable to load CoreERP.": "CoreERP yüklenemedi.",
  "Product name and SKU are required.": "Ürün adı ve SKU zorunludur.", "Enter valid non-negative cost and sale prices.": "Geçerli ve negatif olmayan maliyet ile satış fiyatları girin.",
  "Tax rate must be a whole number between 0 and 100.": "Vergi oranı 0 ile 100 arasında bir tam sayı olmalıdır.", "Reorder level must be a non-negative whole number.": "Yeniden sipariş seviyesi negatif olmayan bir tam sayı olmalıdır.",
  "Credit limit must be a non-negative amount.": "Kredi limiti negatif olmayan bir tutar olmalıdır.", "Select a valid warehouse.": "Geçerli bir depo seçin.",
  "Select a valid product.": "Geçerli bir ürün seçin.", "Select a valid customer.": "Geçerli bir müşteri seçin.",
  "Select a valid supplier and product.": "Geçerli bir tedarikçi ve ürün seçin.",
  "Adjustment quantity must be a non-zero whole number.": "Düzeltme miktarı sıfırdan farklı bir tam sayı olmalıdır.",
  "An adjustment reason is required.": "Düzeltme nedeni zorunludur.", "Stock record not found.": "Stok kaydı bulunamadı.",
  "Unknown operation.": "Bilinmeyen işlem.", "Sales order not found.": "Satış siparişi bulunamadı.",
  "Only a delivered order can be returned.": "Yalnızca teslim edilmiş bir sipariş iade edilebilir.",
  "Only a delivered order can be invoiced.": "Yalnızca teslim edilmiş bir sipariş faturalanabilir.",
  "This sales order already has an invoice.": "Bu satış siparişinin zaten bir faturası var.",
  "Purchase order not found.": "Satın alma siparişi bulunamadı.", "There are no remaining goods to receive.": "Teslim alınacak ürün kalmadı.",
  "Goods must be fully received before the supplier invoice is posted.": "Tedarikçi faturası işlenmeden önce ürünlerin tamamı teslim alınmalıdır.",
  "This purchase order already has a supplier invoice.": "Bu satın alma siparişinin zaten bir tedarikçi faturası var.",
  "Source and destination warehouses must be different.": "Kaynak ve hedef depolar farklı olmalıdır.", "Product not found.": "Ürün bulunamadı.",
  "Invoice not found.": "Fatura bulunamadı.",
  "Quantity must be a positive integer.": "Miktar pozitif bir tam sayı olmalıdır.", "Unit price is invalid.": "Birim fiyat geçersiz.",
  "Quantity must be greater than zero.": "Miktar sıfırdan büyük olmalıdır.", "Receipt quantity must be positive.": "Teslim alma miktarı pozitif olmalıdır.",
  "Return quantity must be positive.": "İade miktarı pozitif olmalıdır.", "Return quantity must be a positive integer.": "İade miktarı pozitif bir tam sayı olmalıdır.",
  "Discount must be between 0 and 100.": "İndirim 0 ile 100 arasında olmalıdır.", "Tax rate must be between 0 and 100.": "Vergi oranı 0 ile 100 arasında olmalıdır.",
  "Line total is too large.": "Satır toplamı çok büyük.",
  "This operation has already been completed. Refresh the record to see its current status.": "Bu işlem zaten tamamlandı. Güncel durumu görmek için kaydı yenileyin.",
};

const titleCase = (value: string) => value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());

function localizeMessage(value: unknown, locale: Locale) {
  const source = String(value ?? "");
  if (locale === "en" || !source) return source;
  const exact: Record<string, string> = {
    "Low Stock Alert": "Düşük Stok Uyarısı", "Invoice Due Soon": "Faturanın Vadesi Yaklaşıyor",
    "Keychron K2 is out of stock in Main Warehouse.": "Keychron K2 Ana Depo'da tükendi.",
    "Invoice INV-001027 has an outstanding balance.": "INV-001027 numaralı faturanın ödenmemiş bakiyesi var.",
  };
  if (exact[source]) return exact[source];
  const markedOrder = source.match(/^(.+) marked (confirmed|shipped|delivered|cancelled)$/);
  if (markedOrder) return `${markedOrder[1]} siparişi ${codedLabels[markedOrder[2].toUpperCase()]?.[1] ?? markedOrder[2]} olarak işaretlendi`;
  const patterns: Array<[RegExp, string]> = [
    [/^New Sales Order #(.+) created$/, "Yeni satış siparişi #$1 oluşturuldu"],
    [/^Purchase Order #(.+) created$/, "Satın alma siparişi #$1 oluşturuldu"],
    [/^Purchase Order #(.+) received$/, "Satın alma siparişi #$1 teslim alındı"],
    [/^Invoice #(.+) paid$/, "#$1 numaralı fatura ödendi"], [/^(.+) stock adjusted$/, "$1 stok düzeltmesi yapıldı"],
    [/^(.+) customer created$/, "$1 müşterisi oluşturuldu"], [/^(.+) received into inventory$/, "$1 stoka alındı"],
    [/^(.+) adjusted by (-?\d+): (.+)$/, "$1 stoğu $2 kadar düzeltildi: $3"],
    [/^Invoice #(.+) created from (.+)$/, "#$1 numaralı fatura $2 siparişinden oluşturuldu"],
    [/^Supplier invoice (.+) created from (.+)$/, "$1 numaralı tedarikçi faturası $2 siparişinden oluşturuldu"],
    [/^(.+) returned to stock from (.+)$/, "$1, $2 siparişinden stoka iade edildi"],
    [/^(\d+) × (.+) transferred$/, "$1 × $2 transfer edildi"], [/^(.+) applied to (.+)$/, "$1 tutarındaki ödeme $2 belgesine işlendi"],
    [/^(.+) created$/, "$1 oluşturuldu"],
  ];
  for (const [pattern, replacement] of patterns) if (pattern.test(source)) return source.replace(pattern, replacement);
  return dataLabels[source] ?? source;
}

function localizeError(value: unknown, locale: Locale) {
  const source = String(value ?? "");
  if (locale === "en" || !source) return source;
  if (exactErrors[source]) return exactErrors[source];
  const partyNameMatch = source.match(/^(Customer|Supplier) name is required\.$/);
  if (partyNameMatch) return `${partyNameMatch[1] === "Customer" ? "Müşteri" : "Tedarikçi"} adı zorunludur.`;
  const roleMatch = source.match(/^Your (.+) role cannot perform this action\.$/);
  if (roleMatch) return `${codedLabels[roleMatch[1].toUpperCase()]?.[1] ?? roleMatch[1]} rolünüz bu işlemi gerçekleştiremez.`;
  const orderTransition = source.match(/^A (.+) order cannot be (.+)\.$/);
  if (orderTransition) {
    const status = codedLabels[orderTransition[1].toUpperCase().replaceAll(" ", "_")]?.[1] ?? orderTransition[1];
    const action: Record<string, string> = { confirmed:"onaylama", shipped:"sevk", delivered:"teslim", cancelled:"iptal" };
    return `${status} durumundaki sipariş ${action[orderTransition[2]] ?? orderTransition[2]} işlemine alınamaz.`;
  }
  const patterns: Array<[RegExp, string]> = [
    [/^(.+) exceeds its credit limit\. Current exposure: (.+), new order: (.+)\.$/, "$1 kredi limitini aşıyor. Mevcut risk: $2, yeni sipariş: $3."],
    [/^(.+) cannot be adjusted below zero\. Current: (.+)\.$/, "$1 stoğu sıfırın altına indirilemez. Mevcut: $2."],
    [/^A (.+) purchase order cannot be received again\.$/, "$1 durumundaki satın alma siparişi yeniden teslim alınamaz."],
    [/^Payment must be between (.+) and (.+)\.$/, "Ödeme $1 ile $2 arasında olmalıdır."],
    [/^(.+) has insufficient stock\. Available: (.+), required: (.+)\.$/, "$1 için yeterli stok yok. Kullanılabilir: $2, gerekli: $3."],
    [/^Journal entry is not balanced\. Debit: (.+); credit: (.+)\.$/, "Yevmiye kaydı dengeli değil. Borç: $1; alacak: $2."],
  ];
  for (const [pattern, replacement] of patterns) if (pattern.test(source)) return source.replace(pattern, replacement);
  return source;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const getLocaleSnapshot = (): Locale => {
  const stored = window.localStorage.getItem("coreerp-locale");
  return stored === "en" ? "en" : "tr";
};
const getServerLocaleSnapshot = (): Locale => "tr";
const subscribeToLocale = (onStoreChange: () => void) => {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("coreerp-locale", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("coreerp-locale", onStoreChange);
  };
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribeToLocale, getLocaleSnapshot, getServerLocaleSnapshot);

  const setLocale = useCallback((nextLocale: Locale) => {
    window.localStorage.setItem("coreerp-locale", nextLocale);
    window.dispatchEvent(new Event("coreerp-locale"));
    document.documentElement.lang = nextLocale;
  }, []);
  const text = useCallback((english: string, turkish: string) => locale === "tr" ? turkish : english, [locale]);
  const label = useCallback((value: unknown) => {
    const source = String(value ?? ""); const key = source.trim().toUpperCase().replaceAll(" ", "_");
    return codedLabels[key]?.[locale === "tr" ? 1 : 0] ?? titleCase(source);
  }, [locale]);
  const dataText = useCallback((value: unknown) => locale === "tr" ? (dataLabels[String(value ?? "")] ?? String(value ?? "")) : String(value ?? ""), [locale]);
  const message = useCallback((value: unknown) => localizeMessage(value, locale), [locale]);
  const errorMessage = useCallback((value: unknown) => localizeError(value, locale), [locale]);
  const contextValue = useMemo(() => ({ locale, setLocale, text, label, dataText, message, errorMessage }), [locale, setLocale, text, label, dataText, message, errorMessage]);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <I18nContext.Provider value={contextValue}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}
