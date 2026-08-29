"use client";
import { Bell, Box, Building2, FileText, Languages, Menu, Package, Plus, Search, ShoppingCart, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "../lib/i18n";
import type { ERPData, FormKind, ViewKey } from "../types/erp";

export function Topbar({data,onMenu,onOpenForm,onNavigate,onReadNotifications}:{data:ERPData;onMenu:()=>void;onOpenForm:(kind:FormKind)=>void;onNavigate:(v:ViewKey)=>void;onReadNotifications:()=>void}){
  const {locale,setLocale,text,message}=useI18n();
  const [search,setSearch]=useState(""); const [quick,setQuick]=useState(false); const [notifs,setNotifs]=useState(false);
  const results=useMemo(()=>{const q=search.trim().toLowerCase();if(!q)return[];return [
    ...data.products.filter(x=>`${x.name} ${x.sku}`.toLowerCase().includes(q)).map(x=>({type:text("Product","Ürün"),name:x.name,meta:x.sku,view:"products" as ViewKey,icon:Package})),
    ...data.customers.filter(x=>`${x.name} ${x.code}`.toLowerCase().includes(q)).map(x=>({type:text("Customer","Müşteri"),name:x.name,meta:x.code,view:"customers" as ViewKey,icon:Building2})),
    ...data.suppliers.filter(x=>`${x.name} ${x.code}`.toLowerCase().includes(q)).map(x=>({type:text("Supplier","Tedarikçi"),name:x.name,meta:x.code,view:"suppliers" as ViewKey,icon:Box})),
    ...data.salesOrders.filter(x=>`${x.number} ${x.customerName}`.toLowerCase().includes(q)).map(x=>({type:text("Sales Order","Satış Siparişi"),name:x.number,meta:x.customerName,view:"sales-orders" as ViewKey,icon:ShoppingCart})),
    ...data.invoices.filter(x=>`${x.number} ${x.partyName}`.toLowerCase().includes(q)).map(x=>({type:text("Invoice","Fatura"),name:x.number,meta:x.partyName,view:"sales-invoices" as ViewKey,icon:FileText})),
  ].slice(0,8)},[search,data,text]);
  return <header className="topbar">
    <button className="icon-btn mobile-menu" onClick={onMenu} aria-label={text("Open menu","Menüyü aç")}><Menu size={18}/></button>
    <div className="search-area"><label className="global-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} aria-label={text("Search anything","Her yerde ara")} placeholder={text("Search products, customers, orders...","Ürün, müşteri, sipariş ara...")} />{search&&<button onClick={()=>setSearch("")} aria-label={text("Clear search","Aramayı temizle")}><X size={13}/></button>}</label>{search&&<div className="search-results">{results.length?results.map((r,i)=><button key={`${r.type}-${r.name}-${i}`} onClick={()=>{onNavigate(r.view);setSearch("")}}><span><r.icon size={15}/></span><div><b>{r.name}</b><small>{r.type} · {r.meta}</small></div></button>):<p>{text("No matching records","Eşleşen kayıt bulunamadı")}</p>}</div>}</div>
    <div className="top-actions">
      <div className="lang-switch" role="group" aria-label={text("Language","Dil")}><Languages size={14}/><button className={locale==="tr"?"active":""} onClick={()=>setLocale("tr")} aria-pressed={locale==="tr"}>TR</button><button className={locale==="en"?"active":""} onClick={()=>setLocale("en")} aria-pressed={locale==="en"}>EN</button></div>
      <div className="popover-wrap"><button className="quick-btn" onClick={()=>setQuick(!quick)}><Plus size={15}/> {text("Quick create","Hızlı oluştur")}</button>{quick&&<div className="popover quick-menu">{[[text("Sales order","Satış siparişi"),"sales-order"],[text("Purchase order","Satın alma siparişi"),"purchase-order"],[text("Product","Ürün"),"product"],[text("Customer","Müşteri"),"customer"],[text("Supplier","Tedarikçi"),"supplier"]].map(([itemLabel,kind])=><button key={kind} onClick={()=>{onOpenForm(kind as FormKind);setQuick(false)}}><Plus size={14}/>{itemLabel}</button>)}</div>}</div>
      <div className="popover-wrap"><button className="icon-btn notification" onClick={()=>setNotifs(!notifs)} aria-label={text("Notifications","Bildirimler")}><Bell size={18}/>{data.notifications.some(n=>!n.read)&&<i/>}</button>{notifs&&<div className="popover notification-menu"><div><b>{text("Notifications","Bildirimler")}</b><button onClick={onReadNotifications}>{text("Mark all read","Tümünü okundu işaretle")}</button></div>{data.notifications.slice(0,5).map(n=><article key={n.id} className={!n.read?"unread":""}><strong>{message(n.title)}</strong><p>{message(n.message)}</p></article>)}</div>}</div>
      <div className="avatar">AY</div>
    </div>
  </header>
}
