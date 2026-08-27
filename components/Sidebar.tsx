"use client";
import { Box, Building2, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, FileBarChart, LayoutDashboard, Package, Settings, ShoppingBag, ShoppingCart, Users, X } from "lucide-react";
import { useState } from "react";
import type { ViewKey } from "../types/erp";

const items = [
  {label:"Dashboard",icon:LayoutDashboard,view:"dashboard"},
  {label:"Sales",icon:ShoppingCart,view:"sales-orders",children:[["Orders","sales-orders"],["Invoices","sales-invoices"],["Returns","sales-returns"]]},
  {label:"Purchases",icon:ShoppingBag,view:"purchase-orders",children:[["Purchase Orders","purchase-orders"],["Purchase Invoices","purchase-invoices"],["Returns","purchase-returns"]]},
  {label:"Inventory",icon:Box,view:"inventory",children:[["Overview","inventory"],["Warehouses","warehouses"],["Stock Movements","movements"],["Stock Adjustments","adjustments"]]},
  {label:"Products",icon:Package,view:"products",children:[["All Products","products"]]},
  {label:"Customers",icon:Users,view:"customers"},
  {label:"Suppliers",icon:Building2,view:"suppliers"},
  {label:"Accounting",icon:CircleDollarSign,view:"accounting",children:[["Overview","accounting"],["Chart of Accounts","accounts"],["Journal Entries","journals"],["Payments","payments"],["Receipts","receipts"]]},
  {label:"Reports",icon:FileBarChart,view:"reports"},
  {label:"Settings",icon:Settings,view:"settings"},
] as const;

export function Sidebar({view,onNavigate,collapsed,setCollapsed,mobileOpen,setMobileOpen}:{view:ViewKey;onNavigate:(v:ViewKey)=>void;collapsed:boolean;setCollapsed:(v:boolean)=>void;mobileOpen:boolean;setMobileOpen:(v:boolean)=>void}){
  const [expanded,setExpanded]=useState<string[]>(["Sales","Purchases","Inventory","Accounting"]);
  const navigate=(v:ViewKey)=>{onNavigate(v);setMobileOpen(false)};
  return <aside className={`sidebar ${collapsed?"collapsed":""} ${mobileOpen?"mobile-open":""}`}>
    <div className="brand"><span className="brand-mark">C</span><span>CoreERP</span><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X size={17}/></button></div>
    <nav aria-label="Primary navigation">{items.map(item=>{const active=view===item.view||item.children?.some(([,v])=>v===view);const open=expanded.includes(item.label);return <div className="nav-group" key={item.label}>
      <button className={`nav-item ${active?"active":""}`} title={collapsed?item.label:undefined} onClick={()=>{navigate(item.view as ViewKey);if(item.children)setExpanded(x=>x.includes(item.label)?x.filter(y=>y!==item.label):[...x,item.label])}}><item.icon size={17} strokeWidth={1.8}/><span>{item.label}</span>{item.children&&<ChevronDown className={`nav-chevron ${open?"open":""}`} size={13}/>}</button>
      {item.children&&open&&!collapsed&&<div className="subnav">{item.children.map(([label,key])=><button key={key} className={view===key?"active":""} onClick={()=>navigate(key as ViewKey)}>{label}</button>)}</div>}
    </div>})}</nav>
    <button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronRight size={15}/>:<><ChevronLeft size={15}/><span>Collapse sidebar</span></>}</button>
    <div className="profile-mini"><div className="avatar">AY</div><div><strong>Alper Yalçın</strong><span>Workspace Owner</span></div><ChevronDown size={14}/></div>
  </aside>
}
