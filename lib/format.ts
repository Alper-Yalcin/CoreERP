export const money = (cents:number=0) => new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",minimumFractionDigits:0,maximumFractionDigits:0}).format(cents/100);
export const date = (value:string, locale:"tr"|"en"="tr") => value ? new Intl.DateTimeFormat(locale==="tr"?"tr-TR":"en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(`${value.slice(0,10)}T12:00:00`)) : "—";
export const shortDate = (value:string, locale:"tr"|"en"="tr") => value ? new Intl.DateTimeFormat(locale==="tr"?"tr-TR":"en-GB",{day:"2-digit",month:"short"}).format(new Date(`${value.slice(0,10)}T12:00:00`)) : "—";
export const titleCase = (value:string="") => value.toLowerCase().replaceAll("_"," ").replace(/\b\w/g,(c)=>c.toUpperCase());
export function downloadCsv(filename:string, rows:Record<string,unknown>[]){
  if(!rows.length)return;
  const keys=Object.keys(rows[0]); const escape=(v:unknown)=>`"${String(v??"").replaceAll('"','""')}"`;
  const csv=[keys.map(escape).join(","),...rows.map(row=>keys.map(k=>escape(row[k])).join(","))].join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); const link=document.createElement("a"); link.href=url; link.download=filename; link.click(); URL.revokeObjectURL(url);
}
