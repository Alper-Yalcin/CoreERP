"use client";
import { MoreHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { date, downloadCsv, money } from "../../lib/format";
import { useI18n } from "../../lib/i18n";
import { EmptyState, ExportButton, PageHeader, SearchFilter, StatusBadge } from "../../components/ERPUI";
import type { ERPData, Row } from "../../types/erp";

export function PurchasesView({data,onCreate,onReceive,onInvoice}:{data:ERPData;onCreate:()=>void;onReceive:(o:Row)=>void;onInvoice:(o:Row)=>void}){
  const {locale,text,label,dataText}=useI18n();
  const[query,setQuery]=useState(""); const[status,setStatus]=useState("ALL");
  const rows=useMemo(()=>data.purchaseOrders.filter(o=>(status==="ALL"||o.status===status)&&`${o.number} ${o.supplierName}`.toLowerCase().includes(query.toLowerCase())),[data,query,status]);
  return <><PageHeader title={text("Purchase Orders","Satın Alma Siparişleri")} description={text("Manage supplier orders, goods receipts and payables.","Tedarikçi siparişlerini, mal kabullerini ve borçları yönetin.")} actionLabel={text("New Purchase Order","Yeni Satın Alma Siparişi")} onAction={onCreate} secondary={<ExportButton onClick={()=>downloadCsv("purchase-orders.csv",rows)}/>}/><article className="panel table-panel">
    <div className="status-tabs">{["ALL","DRAFT","SENT","PARTIALLY_RECEIVED","RECEIVED","CANCELLED"].map(s=><button key={s} className={status===s?"active":""} onClick={()=>setStatus(s)}>{label(s)}<span>{s==="ALL"?data.purchaseOrders.length:data.purchaseOrders.filter(o=>o.status===s).length}</span></button>)}</div>
    <SearchFilter value={query} onChange={setQuery} placeholder={text("Search purchase orders...","Satın alma siparişi ara...")}/>
    {rows.length?<div className="table-scroll"><table><thead><tr><th>{text("PO Number","Sipariş No.")}</th><th>{text("Supplier","Tedarikçi")}</th><th>{text("Order Date","Sipariş Tarihi")}</th><th>{text("Expected Date","Beklenen Tarih")}</th><th>{text("Warehouse","Depo")}</th><th>{text("Total","Toplam")}</th><th>{text("Status","Durum")}</th><th>{text("Action","İşlem")}</th></tr></thead><tbody>{rows.map(o=><tr key={o.id}><td><b className="link-text">{o.number}</b></td><td><b>{o.supplierName}</b></td><td>{date(o.order_date,locale)}</td><td>{date(o.expected_date,locale)}</td><td>{dataText(o.warehouseName)}</td><td><b>{money(o.total_cents)}</b></td><td><StatusBadge status={o.status}/></td><td>{!["RECEIVED","CANCELLED"].includes(o.status)?<button className="table-action" onClick={()=>onReceive(o)}>{text("Receive goods","Ürünleri teslim al")}</button>:o.status==="RECEIVED"&&!o.invoiceId?<button className="table-action" onClick={()=>onInvoice(o)}>{text("Create invoice","Fatura oluştur")}</button>:<button className="icon-btn row-menu" aria-label={text("More actions","Diğer işlemler")}><MoreHorizontal size={15}/></button>}</td></tr>)}</tbody></table></div>:<EmptyState title={text("No purchase orders","Satın alma siparişi yok")} description={text("Create a purchase order to begin receiving stock.","Stok girişine başlamak için bir satın alma siparişi oluşturun.")} action={text("New Purchase Order","Yeni Satın Alma Siparişi")} onAction={onCreate}/>}
  </article></>;
}
