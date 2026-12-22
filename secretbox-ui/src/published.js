import { supabase } from './supabase';
export async function loadPublic() {
 if(!supabase)return null;
 const [net,branches,hours,menus]=await Promise.all(['sb_networks','sb_branches','sb_hours','sb_menus'].map(t=>supabase.from(t).select('*')));
 if([net,branches,hours,menus].some(x=>x.error))throw Error('Published catalog unavailable');
 const names=new Map(net.data.map(n=>[n.id,n.name])), schedules=new Map(hours.data.map(h=>[h.branch_id,h]));
 return {networks:net.data,branches:branches.data.map(b=>({...b,shop:names.get(b.network_id),schedule:schedules.get(b.id)||null})),menus:menus.data};
}
export function flattenMenu(document) {
 const rows=[];
 for(const item of document?.items||[])for(const variant of item.variants||[]){
  const match=String(variant.measure||'').match(/^\s*(\d+)\s*(?:мл|ml)\s*$/i);
  const name=item.name+(variant.measure&&!match?' ('+variant.measure+')':'');
  if(typeof variant.price==='number'&&Number.isFinite(variant.price)&&variant.price>=0)rows.push({name,size_ml:match?Number(match[1]):null,price:variant.price});
 }
 // Retain conflicting source rows; disambiguate distinct prices before comparison.
 const counts=new Map();for(const r of rows){const k=JSON.stringify([r.name,r.size_ml]);counts.set(k,(counts.get(k)||0)+1);}
 const seen=new Map();return rows.map(r=>{const k=JSON.stringify([r.name,r.size_ml]);if(counts.get(k)===1)return r;const i=(seen.get(k)||0)+1;seen.set(k,i);return {...r,name:r.name+' / '+i};});
}