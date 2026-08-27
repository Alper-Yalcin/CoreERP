"use client";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { money, shortDate } from "../../lib/format";
import { PageHeader, StatCard, StatusBadge } from "../../components/ERPUI";
import type { ERPData, ViewKey } from "../../types/erp";

const colors=["#246bfd","#62a2ff","#ff5d55","#ffbf3f","#8bd7c5"];
export function DashboardView({data,onNavigate}:{data:ERPData;onNavigate:(v:ViewKey)=>void}){
  const totalProductRevenue=data.dashboard.topProducts.reduce((s,p)=>s+Number(p.revenue),0)||1;
  const donut=data.dashboard.topProducts.map((p,i)=>({...p,value:Number(p.revenue),color:colors[i%colors.length]}));
  const low=data.products.filter(p=>Number(p.totalStock)<=Number(p.reorder_level)).slice(0,4);
  return <>
    <PageHeader title="Dashboard" description="Welcome back, Alper. Here’s what’s happening across your business." secondary={<button className="filter-btn">This month <ChevronDown size={14}/></button>}/>
    <section className="kpi-grid"><StatCard label="Total Sales" value={money(data.dashboard.totalSales)} delta="+12.5%"/><StatCard label="Total Purchases" value={money(data.dashboard.totalPurchases)} delta="+8.2%"/><StatCard label="Gross Profit" value={money(data.dashboard.profit)} delta="+15.7%"/><StatCard label="Low Stock Items" value={String(data.dashboard.lowStock)} delta="Needs review" negative/></section>
    <section className="dashboard-grid top-grid">
      <article className="panel sales-panel"><div className="panel-head"><div><h2>Sales Overview</h2><p>Revenue from live sales orders</p></div><button className="filter-btn small">This month <ChevronDown size={13}/></button></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.dashboard.salesSeries} margin={{top:10,right:8,left:-5,bottom:0}}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2d74ff" stopOpacity={.18}/><stop offset="100%" stopColor="#2d74ff" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1f6"/><XAxis dataKey="day" tick={{fontSize:10,fill:"#8b96a8"}} axisLine={false} tickLine={false}/><YAxis tickFormatter={v=>`₺${Math.round(v/100000)}K`} tick={{fontSize:10,fill:"#8b96a8"}} axisLine={false} tickLine={false}/><Tooltip formatter={v=>[money(Number(v)),"Sales"]}/><Area type="linear" dataKey="value" stroke="#2d74ff" strokeWidth={2.2} fill="url(#salesFill)"/></AreaChart></ResponsiveContainer></div></article>
      <article className="panel products-panel"><div className="panel-head"><div><h2>Top Selling Products</h2><p>By database revenue share</p></div><button className="text-btn" onClick={()=>onNavigate("reports")}>View report</button></div><div className="donut-layout"><div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donut} innerRadius={48} outerRadius={70} paddingAngle={2} dataKey="value" stroke="none">{donut.map(item=><Cell key={item.name} fill={item.color}/>)}</Pie></PieChart></ResponsiveContainer><div className="donut-center"><strong>{money(totalProductRevenue)}</strong><span>Revenue</span></div></div><div className="legend">{donut.map(item=><div key={item.name}><i style={{background:item.color}}/><span>{item.name}</span><b>{Math.round(item.value/totalProductRevenue*100)}%</b></div>)}</div></div></article>
    </section>
    <section className="dashboard-grid bottom-grid">
      <article className="panel activity-panel"><div className="panel-head"><div><h2>Recent Activity</h2><p>Latest updates across your workspace</p></div></div><div className="activity-list">{data.activities.slice(0,5).map((a,i)=><div className="activity" key={a.id}><span className={`activity-icon ${["blue","orange","green","purple"][i%4]}`}>{a.entity?.slice(0,2).toUpperCase()}</span><div><strong>{a.description}</strong><p>{a.user_name} · {shortDate(a.created_at)}</p></div><span className="activity-dot">•</span></div>)}</div></article>
      <article className="panel stock-panel"><div className="panel-head"><div><h2>Low Stock Alerts</h2><p>Current stock at or below reorder level</p></div><button className="text-btn" onClick={()=>onNavigate("inventory")}>View inventory <ArrowRight size={11}/></button></div><div className="table-scroll"><table><thead><tr><th>Product</th><th>Total stock</th><th>Reorder level</th><th>Stock value</th><th>Status</th></tr></thead><tbody>{low.map(p=><tr key={p.id}><td><b>{p.name}</b><span>{p.sku}</span></td><td>{p.totalStock}</td><td>{p.reorder_level}</td><td>{money(p.totalStock*p.cost_cents)}</td><td><StatusBadge status={p.totalStock===0?"OUT_OF_STOCK":"LOW_STOCK"}/></td></tr>)}</tbody></table></div></article>
    </section>
  </>;
}
