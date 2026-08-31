"use client";
import { Box, Building2, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, FileBarChart, LayoutDashboard, Package, Settings, ShoppingBag, ShoppingCart, Users, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../lib/i18n";
import type { ViewKey } from "../types/erp";

type NavItem = {
  label: string;
  tr: string;
  icon: LucideIcon;
  view: ViewKey;
  children?: readonly (readonly [label: string, tr: string, view: ViewKey])[];
};

const items: readonly NavItem[] = [
  {label:"Dashboard",tr:"Gösterge Paneli",icon:LayoutDashboard,view:"dashboard"},
  {label:"Sales",tr:"Satış",icon:ShoppingCart,view:"sales-orders",children:[["Orders","Siparişler","sales-orders"],["Invoices","Faturalar","sales-invoices"],["Returns","İadeler","sales-returns"]]},
  {label:"Purchases",tr:"Satın Alma",icon:ShoppingBag,view:"purchase-orders",children:[["Purchase Orders","Satın Alma Siparişleri","purchase-orders"],["Purchase Invoices","Alış Faturaları","purchase-invoices"],["Returns","İadeler","purchase-returns"]]},
  {label:"Inventory",tr:"Stok",icon:Box,view:"inventory",children:[["Overview","Genel Bakış","inventory"],["Warehouses","Depolar","warehouses"],["Stock Movements","Stok Hareketleri","movements"],["Stock Adjustments","Stok Düzeltmeleri","adjustments"]]},
  {label:"Products",tr:"Ürünler",icon:Package,view:"products",children:[["All Products","Tüm Ürünler","products"]]},
  {label:"Customers",tr:"Müşteriler",icon:Users,view:"customers"},
  {label:"Suppliers",tr:"Tedarikçiler",icon:Building2,view:"suppliers"},
  {label:"Accounting",tr:"Muhasebe",icon:CircleDollarSign,view:"accounting",children:[["Overview","Genel Bakış","accounting"],["Chart of Accounts","Hesap Planı","accounts"],["Journal Entries","Yevmiye Kayıtları","journals"],["Payments","Ödemeler","payments"],["Receipts","Tahsilatlar","receipts"]]},
  {label:"Reports",tr:"Raporlar",icon:FileBarChart,view:"reports"},
  {label:"Settings",tr:"Ayarlar",icon:Settings,view:"settings"},
];

export function Sidebar({view,onNavigate,collapsed,setCollapsed,mobileOpen,setMobileOpen}:{view:ViewKey;onNavigate:(v:ViewKey)=>void;collapsed:boolean;setCollapsed:(v:boolean)=>void;mobileOpen:boolean;setMobileOpen:(v:boolean)=>void}){
  const {text}=useI18n();
  const [expanded,setExpanded]=useState<string[]>(["sales-orders","purchase-orders","inventory","accounting"]);
  const navigate=(v:ViewKey)=>{onNavigate(v);setMobileOpen(false)};
  return <aside className={`sidebar ${collapsed?"collapsed":""} ${mobileOpen?"mobile-open":""}`}>
    <div className="brand"><span className="brand-mark">C</span><span>CoreERP</span><button className="mobile-close" onClick={()=>setMobileOpen(false)} aria-label={text("Close menu","Menüyü kapat")}><X size={17}/></button></div>
    <nav aria-label={text("Primary navigation","Ana menü")}>{items.map(item=>{const active=view===item.view||item.children?.some(([, ,v])=>v===view);const open=expanded.includes(item.view);const itemLabel=text(item.label,item.tr);return <div className="nav-group" key={item.label}>
      <button className={`nav-item ${active?"active":""}`} title={collapsed?itemLabel:undefined} onClick={()=>{navigate(item.view as ViewKey);if(item.children)setExpanded(x=>x.includes(item.view)?x.filter(y=>y!==item.view):[...x,item.view])}}><item.icon size={17} strokeWidth={1.8}/><span>{itemLabel}</span>{item.children&&<ChevronDown className={`nav-chevron ${open?"open":""}`} size={13}/>}</button>
      {item.children&&open&&!collapsed&&<div className="subnav">{item.children.map(([label,tr,key])=><button key={key} className={view===key?"active":""} onClick={()=>navigate(key as ViewKey)}>{text(label,tr)}</button>)}</div>}
    </div>})}</nav>
    <button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?text("Expand sidebar","Kenar çubuğunu genişlet"):undefined}>{collapsed?<ChevronRight size={15}/>:<><ChevronLeft size={15}/><span>{text("Collapse sidebar","Kenar çubuğunu daralt")}</span></>}</button>
    <div className="profile-mini"><div className="avatar">AY</div><div><strong>Alper Yalçın</strong><span>{text("Workspace Owner","Çalışma Alanı Sahibi")}</span></div><ChevronDown size={14}/></div>
  </aside>
}
