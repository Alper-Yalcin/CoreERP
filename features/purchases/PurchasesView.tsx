"use client";
import { MoreHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { date, downloadCsv, money, titleCase } from "../../lib/format";
import { EmptyState, ExportButton, PageHeader, SearchFilter, StatusBadge } from "../../components/ERPUI";
import type { ERPData, Row } from "../../types/erp";

export function PurchasesView({data,onCreate,onReceive,onInvoice}:{data:ERPData;onCreate:()=>void;onReceive:(o:Row)=>void;onInvoice:(o:Row)=>void}){
  const[query,setQuery]=useState(""); const[status,setStatus]=useState("ALL");
  const rows=useMemo(()=>data.purchaseOrders.filter(o=>(status==="ALL"||o.status===status)&&`${o.number} ${o.supplierName}`.toLowerCase().includes(query.toLowerCase())),[data,query,status]);
  return <><PageHeader title="Purchase Orders" description="Manage supplier orders, goods receipts and payables." actionLabel="New Purchase Order" onAction={onCreate} secondary={<ExportButton onClick={()=>downloadCsv("purchase-orders.csv",rows)}/>}/><article className="panel table-panel">
    <div className="status-tabs">{["ALL","DRAFT","SENT","PARTIALLY_RECEIVED","RECEIVED","CANCELLED"].map(s=><button key={s} className={status===s?"active":""} onClick={()=>setStatus(s)}>{titleCase(s)}<span>{s==="ALL"?data.purchaseOrders.length:data.purchaseOrders.filter(o=>o.status===s).length}</span></button>)}</div>
    <SearchFilter value={query} onChange={setQuery} placeholder="Search purchase orders..."/>
    {rows.length?<div className="table-scroll"><table><thead><tr><th>PO Number</th><th>Supplier</th><th>Order Date</th><th>Expected Date</th><th>Warehouse</th><th>Total</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(o=><tr key={o.id}><td><b className="link-text">{o.number}</b></td><td><b>{o.supplierName}</b></td><td>{date(o.order_date)}</td><td>{date(o.expected_date)}</td><td>{o.warehouseName}</td><td><b>{money(o.total_cents)}</b></td><td><StatusBadge status={o.status}/></td><td>{!["RECEIVED","CANCELLED"].includes(o.status)?<button className="table-action" onClick={()=>onReceive(o)}>Receive goods</button>:o.status==="RECEIVED"&&!o.invoiceId?<button className="table-action" onClick={()=>onInvoice(o)}>Create invoice</button>:<button className="icon-btn row-menu"><MoreHorizontal size={15}/></button>}</td></tr>)}</tbody></table></div>:<EmptyState title="No purchase orders" description="Create a purchase order to begin receiving stock." action="New Purchase Order" onAction={onCreate}/>} 
  </article></>;
}
