"use client";
import { Bell, Box, Building2, FileText, Menu, Package, Plus, Search, ShoppingCart, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ERPData, FormKind, ViewKey } from "../types/erp";

export function Topbar({data,onMenu,onOpenForm,onNavigate,onReadNotifications}:{data:ERPData;onMenu:()=>void;onOpenForm:(kind:FormKind)=>void;onNavigate:(v:ViewKey)=>void;onReadNotifications:()=>void}){
  const [search,setSearch]=useState(""); const [quick,setQuick]=useState(false); const [notifs,setNotifs]=useState(false);
  const results=useMemo(()=>{const q=search.trim().toLowerCase();if(!q)return[];return [
    ...data.products.filter(x=>`${x.name} ${x.sku}`.toLowerCase().includes(q)).map(x=>({type:"Product",name:x.name,meta:x.sku,view:"products" as ViewKey,icon:Package})),
    ...data.customers.filter(x=>`${x.name} ${x.code}`.toLowerCase().includes(q)).map(x=>({type:"Customer",name:x.name,meta:x.code,view:"customers" as ViewKey,icon:Building2})),
    ...data.suppliers.filter(x=>`${x.name} ${x.code}`.toLowerCase().includes(q)).map(x=>({type:"Supplier",name:x.name,meta:x.code,view:"suppliers" as ViewKey,icon:Box})),
    ...data.salesOrders.filter(x=>`${x.number} ${x.customerName}`.toLowerCase().includes(q)).map(x=>({type:"Sales Order",name:x.number,meta:x.customerName,view:"sales-orders" as ViewKey,icon:ShoppingCart})),
    ...data.invoices.filter(x=>`${x.number} ${x.partyName}`.toLowerCase().includes(q)).map(x=>({type:"Invoice",name:x.number,meta:x.partyName,view:"sales-invoices" as ViewKey,icon:FileText})),
  ].slice(0,8)},[search,data]);
  return <header className="topbar">
    <button className="icon-btn mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu size={18}/></button>
    <div className="search-area"><label className="global-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search anything" placeholder="Search products, customers, orders..." />{search&&<button onClick={()=>setSearch("")}><X size={13}/></button>}</label>{search&&<div className="search-results">{results.length?results.map((r,i)=><button key={`${r.type}-${r.name}-${i}`} onClick={()=>{onNavigate(r.view);setSearch("")}}><span><r.icon size={15}/></span><div><b>{r.name}</b><small>{r.type} · {r.meta}</small></div></button>):<p>No matching records</p>}</div>}</div>
    <div className="top-actions">
      <div className="popover-wrap"><button className="quick-btn" onClick={()=>setQuick(!quick)}><Plus size={15}/> Quick create</button>{quick&&<div className="popover quick-menu">{[["Sales order","sales-order"],["Purchase order","purchase-order"],["Product","product"],["Customer","customer"],["Supplier","supplier"]].map(([label,kind])=><button key={kind} onClick={()=>{onOpenForm(kind as FormKind);setQuick(false)}}><Plus size={14}/>{label}</button>)}</div>}</div>
      <div className="popover-wrap"><button className="icon-btn notification" onClick={()=>setNotifs(!notifs)} aria-label="Notifications"><Bell size={18}/>{data.notifications.some(n=>!n.read)&&<i/>}</button>{notifs&&<div className="popover notification-menu"><div><b>Notifications</b><button onClick={onReadNotifications}>Mark all read</button></div>{data.notifications.slice(0,5).map(n=><article key={n.id} className={!n.read?"unread":""}><strong>{n.title}</strong><p>{n.message}</p></article>)}</div>}</div>
      <div className="avatar">AY</div>
    </div>
  </header>
}
