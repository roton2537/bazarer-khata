import { t } from '../lib/language.js';
import React, {useState} from 'react';
import {useStore} from '../store.jsx';
import {fmtMoney, toBnDigits} from '../lib/format.js';
import {Field, useAction, useConfirm, useToast} from '../ui.jsx';
import {rpc} from '../lib/supabase.js';

export default function ProductReport(){
  const s=useStore();
  const [search,setSearch]=useState('');
  const [buyer,setBuyer]=useState('');
  const [date,setDate]=useState('');
  const [editing,setEditing]=useState('');
  const [newName,setNewName]=useState('');
  const [busy,run]=useAction();
  const [ask,confirmNode]=useConfirm();
  const toast=useToast();
  const canRename=s.isAdmin && s.data.report.status!=='finalized';
  const rows=new Map();
  for(const p of s.data.purchases){
    if (buyer && p.buyer_id!==buyer || date && p.bazar_date!==date) continue;
    const products=p.purchase_items?.length?p.purchase_items:[{name:p.description,amount:p.amount}];
    for(const item of products){
      const name=String(item.name || p.description || '').trim();
      if (!name) continue;
      const key=name.normalize('NFC').toLocaleLowerCase();
      if(!key.includes(search.trim().normalize('NFC').toLocaleLowerCase()))continue;
      const row=rows.get(key)||{name,count:0,total:0};
      row.count++;row.total+=Number(item.amount);rows.set(key,row);
    }
  }
  const products=[...rows.values()].sort((a,b)=>b.total-a.total);
  const beginRename=(name)=>{setEditing(name);setNewName(name);};
  const saveRename=async(name)=>{
    const next=newName.trim();
    if(!next || next===name) return toast(t("নতুন পণ্যের নাম লিখুন।"),true);
    if(!await ask({
      title:t("পণ্যের নাম পরিবর্তন করবেন?"),
      body:t("এই মাসে সব সদস্যের বাজারে একই নামের পণ্য পরিবর্তন হবে। দাম, তারিখ, ক্রেতা ও ভাগ অপরিবর্তিত থাকবে।"),
      confirmText:t("নাম পরিবর্তন করুন")
    })) return;
    const changed=await run(async()=>{
      const count=await rpc('rename_month_product',{
        p_group:s.gid,p_month:s.month,p_old_name:name,p_new_name:next
      });
      await s.reloadGroup();
      return count;
    });
    if(changed!==undefined){
      setEditing('');
      toast(t("পণ্যের নাম পরিবর্তন হয়েছে।")+" "+toBnDigits(changed)+t("টি আইটেম আপডেট হয়েছে।"));
    }
  };
  return <section className="card section stack product-report">
    <h2>{t("পণ্যভিত্তিক রিপোর্ট")}</h2>
    <div role="group" aria-label={t("ফিল্টার")} className="noprint report-filter-grid">
      <Field label={t("পণ্য খুঁজুন")}><input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></Field>
      <Field label={t("ক্রেতা")}><select value={buyer} onChange={e=>setBuyer(e.target.value)}><option value="">{t("সব সদস্য")}</option>{s.data.members.map(m=><option key={m.id} value={m.id}>{m.display_name}</option>)}</select></Field>
      <Field label={t("তারিখ")}><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
      <button className="btn small secondary" onClick={()=>{setSearch('');setBuyer('');setDate('');}}>{t("সব পণ্য দেখুন")}</button>
    </div>
    {canRename&&<p className="small muted noprint">{t("অ্যাডমিন যেকোনো সদস্যের এই মাসের পণ্যের নাম পরিবর্তন করতে পারবেন।")}</p>}
    {s.isAdmin&&s.data.report.status==='finalized'&&<p className="small muted noprint">{t("চূড়ান্ত মাসে পণ্যের নাম পরিবর্তন বন্ধ থাকে।")}</p>}
    <div className="report-product-summary">
      <div><span>{t("মোট পণ্য")}</span><b>{toBnDigits(products.length)}</b></div>
      <div><span>{t("মোট পণ্য খরচ")}</span><b>{fmtMoney(products.reduce((n,p)=>n+p.total,0),s.group)}</b></div>
      <div><span>{t("সর্বোচ্চ খরচের পণ্য")}</span><b>{products[0]?.name || '—'}</b></div>
    </div>
    <table className="product-table">
      <thead><tr><th>{t("পণ্য")}</th><th style={{textAlign:'center'}}>{t("কতবার")}</th><th style={{textAlign:'right'}}>{t("মোট খরচ")}</th></tr></thead>
      <tbody>{products.map(p=><tr key={p.name} style={{borderTop:'1px solid var(--line)'}}>
        <td className="break" style={{padding:'10px 0'}}>
          {editing===p.name ? <div className="noprint" style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
            <input aria-label={t("নতুন পণ্যের নাম")} maxLength={100} value={newName} onChange={e=>setNewName(e.target.value)} style={{flex:'1 1 140px',minWidth:0}}/>
            <button type="button" className="btn small" disabled={busy} onClick={()=>saveRename(p.name)}>{t("সংরক্ষণ")}</button>
            <button type="button" className="btn small secondary" disabled={busy} onClick={()=>setEditing('')}>{t("বাতিল")}</button>
          </div> : <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
            <span>{p.name}</span>
            {canRename&&<button type="button" className="btn small secondary noprint" disabled={busy} onClick={()=>beginRename(p.name)}>{t("নাম পরিবর্তন")}</button>}
          </div>}
        </td>
        <td style={{textAlign:'center'}}>{toBnDigits(p.count)}</td>
        <td style={{textAlign:'right'}}>{fmtMoney(p.total,s.group)}</td>
      </tr>)}</tbody>
      <tfoot><tr><th>{t("সর্বমোট")}</th><th style={{textAlign:'center'}}>{toBnDigits(products.reduce((n,p)=>n+p.count,0))}</th><th style={{textAlign:'right'}}>{fmtMoney(products.reduce((n,p)=>n+p.total,0),s.group)}</th></tr></tfoot>
    </table>
    {!products.length&&<p className="muted">{t("কোনো পণ্য পাওয়া যায়নি।")}</p>}
    {confirmNode}
  </section>;
}
