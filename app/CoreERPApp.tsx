"use client";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { Topbar } from "../components/Topbar";
import { ActionModal } from "../components/ActionModal";
import { ConfirmDialog, LoadingState, PageHeader, EmptyState } from "../components/ERPUI";
import { DashboardView } from "../features/dashboard/DashboardView";
import { InvoicesView, ReturnsView, SalesOrdersView } from "../features/sales/SalesViews";
import { PurchasesView } from "../features/purchases/PurchasesView";
import { AdjustmentsView, InventoryView, MovementsView, WarehousesView } from "../features/inventory/InventoryView";
import { PartiesView, ProductsView } from "../features/master/MasterDataViews";
import { AccountingOverview, AccountsView, JournalsView, PaymentsView } from "../features/accounting/AccountingViews";
import { ReportsView } from "../features/reports/ReportsView";
import { SettingsView } from "../features/settings/SettingsView";
import { useI18n } from "../lib/i18n";
import type { ERPData, FormKind, Row, ViewKey } from "../types/erp";

type Confirmation={title:string;message:string;run:()=>Promise<void>}|null;
const actionFor:Record<Exclude<FormKind,null>,string>={"sales-order":"create_sales_order","purchase-order":"create_purchase_order",product:"create_product",customer:"create_party",supplier:"create_party",transfer:"transfer_stock",adjust:"adjust_stock",payment:"record_payment"};

export function CoreERPApp(){
  const {text,errorMessage}=useI18n();
  const[data,setData]=useState<ERPData|null>(null);const[view,setView]=useState<ViewKey>("dashboard");const[collapsed,setCollapsed]=useState(false);const[mobileOpen,setMobileOpen]=useState(false);const[form,setForm]=useState<FormKind>(null);const[context,setContext]=useState<Row|null>(null);const[confirm,setConfirm]=useState<Confirmation>(null);const[busy,setBusy]=useState(false);const[error,setError]=useState("");const[toast,setToast]=useState("");
  const load=useCallback(async()=>{try{setError("");const res=await fetch("/api/erp",{cache:"no-store"});const json=await res.json() as ERPData&{error?:string};if(!res.ok)throw new Error(json.error??"Unable to load workspace.");setData(json)}catch(e){setError(errorMessage(e instanceof Error?e.message:"Unable to load workspace."))}},[errorMessage]);
  useEffect(()=>{const initialLoad=setTimeout(()=>void load(),0);return()=>clearTimeout(initialLoad)},[load]);
  const post=async(payload:Record<string,unknown>)=>{setBusy(true);setError("");try{const res=await fetch("/api/erp",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const json=await res.json() as {error?:string;data?:ERPData};if(!res.ok||!json.data)throw new Error(json.error??"Operation failed.");setData(json.data);setForm(null);setContext(null);setConfirm(null);setToast(text("Changes saved and connected records updated.","Değişiklikler kaydedildi ve bağlantılı kayıtlar güncellendi."));setTimeout(()=>setToast(""),3500)}catch(e){setError(errorMessage(e instanceof Error?e.message:"Operation failed."))}finally{setBusy(false)}};
  const openForm=(kind:FormKind,row?:Row)=>{setContext(row??null);setForm(kind)};
  const submitForm=(values:Record<string,unknown>)=>{if(!form)return;post({action:actionFor[form],...values})};
  const confirmAction=(title:string,message:string,payload:Record<string,unknown>)=>setConfirm({title,message,run:()=>post(payload)});
  const orderAction=(order:Row,transition:string)=>confirmAction(`${transition==="invoice"?text("Create invoice from","Fatura oluştur:"):transition==="return"?text("Return stock from","Stok iadesi:"):text("Update","Güncelle:")} ${order.number}?`,transition==="ship"?text("Physical stock will decrease and a shipment movement will be recorded.","Fiziki stok azalacak ve bir sevkiyat hareketi kaydedilecek."):transition==="confirm"?text("Available stock will be reserved for this order.","Kullanılabilir stok bu sipariş için rezerve edilecek."):transition==="deliver"?text("The order will be completed and made ready for invoicing.","Sipariş tamamlanacak ve faturalamaya hazır hâle getirilecek."):transition==="invoice"?text("Accounts Receivable and a balanced sales journal will be created.","Ticari alacak ve dengeli bir satış yevmiye kaydı oluşturulacak."):transition==="return"?text("One unit from every order line will return to stock with an auditable movement.","Her sipariş kaleminden bir adet, izlenebilir hareketle stoka dönecek."):text("Any unshipped reservation will be released.","Sevk edilmemiş rezervasyonlar serbest bırakılacak."),{action:"advance_sales_order",orderId:order.id,transition});

  if(!data)return <div className="app-loading"><div className="brand"><span className="brand-mark">C</span><span>CoreERP</span></div>{error?<div className="load-error"><AlertTriangle size={22}/><b>{text("Workspace could not load","Çalışma alanı yüklenemedi")}</b><p>{error}</p><button className="primary-btn" onClick={load}>{text("Try again","Tekrar dene")}</button></div>:<LoadingState/>}</div>;
  const content=()=>{switch(view){
    case"dashboard":return <DashboardView data={data} onNavigate={setView}/>;
    case"sales-orders":return <SalesOrdersView data={data} onCreate={()=>openForm("sales-order")} onAction={orderAction}/>;
    case"sales-invoices":return <InvoicesView data={data} kind="SALES" onPay={r=>openForm("payment",r)}/>;
    case"sales-returns":return <ReturnsView kind="sales" data={data}/>;
    case"purchase-orders":return <PurchasesView data={data} onCreate={()=>openForm("purchase-order")} onReceive={o=>confirmAction(text(`Receive ${o.number}?`,`${o.number} teslim alınsın mı?`),text(`All remaining items will be received into ${o.warehouseName}.`,`Kalan tüm ürünler ${o.warehouseName} deposuna alınacak.`),{action:"receive_purchase_order",orderId:o.id})} onInvoice={o=>confirmAction(text(`Create supplier invoice for ${o.number}?`,`${o.number} için tedarikçi faturası oluşturulsun mu?`),text("Accounts Payable and a balanced inventory journal will be posted.","Ticari borç ve dengeli stok yevmiye kaydı işlenecek."),{action:"invoice_purchase_order",orderId:o.id})}/>;
    case"purchase-invoices":return <InvoicesView data={data} kind="PURCHASE" onPay={r=>openForm("payment",r)}/>;
    case"purchase-returns":return <ReturnsView kind="purchase" data={data}/>;
    case"inventory":return <InventoryView data={data} onTransfer={()=>openForm("transfer")} onAdjust={()=>openForm("adjust")}/>;
    case"warehouses":return <WarehousesView data={data}/>;
    case"movements":return <MovementsView data={data}/>;
    case"adjustments":return <AdjustmentsView data={data} onAdjust={()=>openForm("adjust")}/>;
    case"products":return <ProductsView data={data} onCreate={()=>openForm("product")}/>;
    case"customers":return <PartiesView data={data} kind="CUSTOMER" onCreate={()=>openForm("customer")}/>;
    case"suppliers":return <PartiesView data={data} kind="SUPPLIER" onCreate={()=>openForm("supplier")}/>;
    case"accounting":return <AccountingOverview data={data}/>;
    case"accounts":return <AccountsView data={data}/>;
    case"journals":return <JournalsView/>;
    case"payments":return <PaymentsView data={data} kind="payments"/>;
    case"receipts":return <PaymentsView data={data} kind="receipts"/>;
    case"reports":return <ReportsView data={data}/>;
    case"settings":return <SettingsView data={data}/>;
    default:return <><PageHeader title={text("Module","Modül")}/><EmptyState/></>;
  }};
  return <div className="erp-shell"><Sidebar view={view} onNavigate={setView} collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}/><main className={`workspace ${collapsed?"sidebar-collapsed":""}`}><Topbar data={data} onMenu={()=>setMobileOpen(true)} onOpenForm={openForm} onNavigate={setView} onReadNotifications={()=>post({action:"mark_notifications_read"})}/><div className="content">{error&&<div className="error-banner"><AlertTriangle size={15}/><span>{error}</span><button onClick={()=>setError("")} aria-label={text("Dismiss error","Hatayı kapat")}>×</button></div>}{content()}</div></main>{form&&<ActionModal kind={form} data={data} context={context} busy={busy} onClose={()=>{setForm(null);setContext(null)}} onSubmit={submitForm}/>} {confirm&&<ConfirmDialog title={confirm.title} message={confirm.message} busy={busy} onCancel={()=>setConfirm(null)} onConfirm={confirm.run}/>} {toast&&<div className="toast"><CheckCircle2 size={16}/>{toast}</div>} {busy&&!form&&!confirm&&<div className="blocking-progress"><Loader2 className="spin" size={18}/></div>}</div>;
}
