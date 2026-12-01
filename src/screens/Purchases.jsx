import { t } from '../lib/language.js';
import React, { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Header, Avatar, Empty } from './parts.jsx';
import { addMonths, fmtMoney, parseMoney, minorToInput, todayDhaka, monthOf, dayLabel, newToken, fmtNum } from '../lib/format.js';
import { Btn, Field, useAction, useConfirm, useToast } from '../ui.jsx';
import { rpc, supabase, q } from '../lib/supabase.js';
import { go } from '../App.jsx';

export function PurchaseList() {
  const s = useStore(); const g = s.group;
  const [open, setOpen] = useState(null);
  const [search, setSearch] = useState(''); const [who, setWho] = useState('');
  const toast = useToast();
  const [hist, setHist] = useState({});
  const loadHistory = async (id) => {
    if (hist[id]) return;
    try { const rows = await q(supabase.from('purchase_history').select('*').eq('purchase_id', id).order('changed_at')); setHist((h) => ({ ...h, [id]: rows })); }
    catch { toast(t("পরিবর্তনের ইতিহাস আনা যায়নি। আবার খুলে চেষ্টা করুন।"), true); }
  };
  const [ask, confirmNode] = useConfirm();
  const [busy, run] = useAction();
  const canEdit = (p) => !s.data.closures.some(d => d.ledger_date === p.bazar_date) && s.isActive && s.data.report.status !== 'finalized' && (p.buyer_id === s.me.id || s.isAdmin);
  const nameOf = (id) => s.data.members.find((m) => m.id === id)?.display_name || '';
  const del = async (p) => {
    const ok = await ask({ title: t("বাজারটি মুছবেন?"), body: `“${p.description}” (${fmtMoney(p.amount, g)}) মুছে ফেললে সবার হিসাব থেকে এটি বাদ যাবে। খবরের তালিকায় মোছার কথা দেখাবে।`, confirmText: t("হ্যাঁ, মুছুন"), danger: true });
    if (ok) run(async () => { await rpc('delete_purchase', { p_id: p.id }); await s.reloadGroup(); }, t("মুছে ফেলা হয়েছে।"));
  };
  const list = s.data.purchases.filter((p) => (!who || p.buyer_id === who) && (!search.trim() || p.description.toLowerCase().includes(search.trim().toLowerCase())
    || p.purchase_items.some((i) => i.name.toLowerCase().includes(search.trim().toLowerCase()))));
  const filtered = Boolean(search.trim() || who);
  const ACT = { created: t("লেখা হয়েছে"), edited: t("সংশোধন হয়েছে (আগে ছিল)"), deleted: t("মুছে ফেলা হয়েছে (আগে ছিল)") };
  let lastDate = '';
  return (
    <>
      <Header title={t("বাজারের তালিকা")} />
      {s.data.purchases.length > 0 && <div className="filters noprint">
        <input type="search" aria-label={t("বাজার খুঁজুন")} placeholder={t("কী কিনেছেন খুঁজুন…")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label={t("ক্রেতা অনুযায়ী")} value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">{t("সব ক্রেতা")}</option>{s.data.members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}
        </select>
      </div>}
      {filtered && s.data.purchases.length > 0 && <p className="small muted" style={{ marginTop: 8 }}>{fmtNum(list.length)}{t("টি বাজার, মোট ")}{fmtMoney(list.reduce((a, p) => a + p.amount, 0), g)}</p>}
      <div className="card" style={{ marginTop: 6 }}>
        {s.data.purchases.length === 0 ? <Empty title={t("এ মাসে কোনো বাজার নেই")} /> : list.length === 0 ? <Empty title={t("কিছু পাওয়া যায়নি")}><button type="button" className="btn small secondary" onClick={() => { setSearch(''); setWho(''); }}>{t("সব বাজার দেখুন")}</button></Empty> : list.map((p) => {
          const head = p.bazar_date !== lastDate ? <div className="date-head">{dayLabel(p.bazar_date)}</div> : null;
          lastDate = p.bazar_date;
          return (
            <div key={p.id}>
              {head}
              <div className="item">
                <button type="button" className="row purchase-toggle" aria-expanded={open === p.id} onClick={() => { setOpen(open === p.id ? null : p.id); if (open !== p.id) loadHistory(p.id); }}>
                  <Avatar name={nameOf(p.buyer_id)} id={p.buyer_id} />
                  <span className="grow"><span className="t break" style={{whiteSpace: 'pre-line'}}>{p.description}</span><small className="muted">{t("ক্রেতা: ")}{nameOf(p.buyer_id)}</small></span>
                  <span className="amt">{fmtMoney(p.amount, g)}</span>
                  <span aria-hidden="true">{open === p.id ? "−" : "+"}</span>
                </button>
                {open === p.id ? (
                  <div style={{ marginTop: 8 }}>
                    {p.purchase_items.length > 0 ? (
                      <div className="kv" style={{ marginBottom: 8 }}>{p.purchase_items.map((i) => <React.Fragment key={i.id}><span className="k">{i.name}{i.quantity != null ? <small className="muted"> · {fmtNum(i.quantity)} {i.unit}</small> : null}</span><span>{fmtMoney(i.amount, g)}</span></React.Fragment>)}</div>
                    ) : null}
                    <div className="small muted">{t("যাঁদের ভাগে:")}</div>
                    <div className="shares">{p.purchase_shares.map((x) => <React.Fragment key={x.member_id}><span>{nameOf(x.member_id)}</span><span>{fmtMoney(x.share, g)}</span></React.Fragment>)}</div>
                    {(hist[p.id] || []).length > 1 ? <details className="hist"><summary className="small">{t("পরিবর্তনের ইতিহাস (")}{fmtNum(hist[p.id].length)})</summary>
                      {hist[p.id].map((h) => <div className="small" key={h.id}>{new Date(h.changed_at).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' })} · {nameOf(h.changed_by) || t("কেউ")} {ACT[h.action]}{h.action !== 'created' ? `: ${h.snapshot.description}, ${fmtMoney(h.snapshot.amount, g)}` : ''}</div>)}
                    </details> : null}
                    {canEdit(p) ? <div className="btn-row">
                      <button className="btn small secondary" onClick={() => go(`#/edit/${p.id}`)}>{t("সংশোধন")}</button>
                      {(!s.isAdmin || p.buyer_id === s.me?.id) ? <Btn busy={busy} className="small danger secondary" onClick={() => del(p)}>{t("মুছুন")}</Btn> : null}</div> : null}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {s.isActive && s.data.report.status !== 'finalized' && s.month === monthOf(todayDhaka()) ? <div className="cta-bar"><button className="btn" onClick={() => go('#/add')}>{t("+ বাজার যোগ করুন")}</button></div> : null}
      {confirmNode}
    </>
  );
}

export function PurchaseForm({ editId }) {
  const s = useStore(); const g = s.group; const toast = useToast();
  const dec = g.currency_decimals;
  const editing = editId ? s.data.purchases.find((p) => p.id === editId) : null;
  const today = todayDhaka(); const cm = monthOf(today);
  const [ask, confirmNode] = useConfirm();
  const [busy, run] = useAction();
  const [date, setDate] = useState(editing?.bazar_date || today);
  const [items, setItems] = useState(() => editing?.purchase_items?.length
    ? editing.purchase_items.map(i => ({name:i.name,quantity:i.quantity == null ? '' : String(i.quantity),unit:i.unit || '',amount:minorToInput(i.amount,dec),token:newToken()}))
    : [{name:editing?.description || '',quantity:'',unit:'',amount:editing ? minorToInput(editing.amount,dec) : '',token:newToken()}]);
  const [preview, setPreview] = useState([]);
  const [productNames, setProductNames] = useState([]);

  // Load product names from every non-deleted purchase in this group, not just the selected month.
  useEffect(() => {
    let active = true;
    const loadProductNames = async () => {
      try {
        const rows = [];
        const pageSize = 1000;
        for (let offset = 0; ; offset += pageSize) {
          const page = await q(supabase.from('purchases')
            .select('description,purchase_items(name)')
            .eq('group_id', s.gid)
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(offset, offset + pageSize - 1));
          rows.push(...page);
          if (page.length < pageSize) break;
        }
        const counts = new Map();
        const addName = (value) => {
          const name = String(value || '').trim().replace(/\s+/g, ' ');
          if (!name) return;
          const key = name.toLocaleLowerCase();
          const existing = counts.get(key);
          counts.set(key, { name: existing?.name || name, count: (existing?.count || 0) + 1 });
        };
        for (const row of rows) {
          const names = (row.purchase_items || []).map(item => item.name).filter(Boolean);
          if (names.length) names.forEach(addName);
          else addName(row.description);
        }
        const suggestions = [...counts.values()]
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'bn'))
          .map(item => item.name);
        if (active) setProductNames(suggestions);
      } catch {
        // Product suggestions are optional; manual product entry remains available.
      }
    };
    loadProductNames();
    return () => { active = false; };
  }, [s.gid]);
  const legacyItems = !!editing?.purchase_items?.length;
  const adminNameOnly = !!editing && s.isAdmin && editing.buyer_id !== s.me?.id;
  const itemsMinor = items.map(i => ({name:i.name.trim(),quantity:Number(i.quantity),unit:i.unit.trim(),amount:parseMoney(i.amount,dec),token:i.token}));
  const amount = itemsMinor.reduce((sum,i) => sum + (i.amount || 0), 0);
  const validItems = itemsMinor.every(i => i.name && i.amount > 0 && (adminNameOnly || (Number.isFinite(i.quantity) && i.quantity > 0 && i.unit)));

  useEffect(() => {
    if (!amount || amount <= 0) { setPreview([]); return undefined; }
    let current = true;
    setPreview([]);
    const t = setTimeout(async () => {
      try {
        const splits = await Promise.all((legacyItems ? [amount] : itemsMinor.map(i=>i.amount).filter(a=>a>0)).map(a=>rpc('preview_split',{p_group:s.gid,p_date:date,p_amount:a})));
        const combined = new Map();
        for (const rows of splits) for (const row of rows) {
          combined.set(row.member_id,{...row,share:(combined.get(row.member_id)?.share || 0)+Number(row.share)});
        }
        const shares = [...combined.values()];
        if (current) setPreview(shares);
      } catch { /* The preview stays empty when the request fails. */ }
    }, 250);
    return () => { current = false; clearTimeout(t); };
  }, [amount, date, s.gid, items]);

  const setItem = (i, k, v) => setItems((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const submit = (e) => {
    e.preventDefault();
    if (!validItems) return toast(t("প্রতিটি পণ্যের নাম, পরিমাণ, একক ও মোট দাম দিন।"), true);
    run(async () => {
      if (editing) {
        await rpc('update_purchase', {p_id:editing.id,p_date:date,p_buyer:editing.buyer_id,
          p_desc:legacyItems ? itemsMinor.map(i=>i.name).join(', ').slice(0,200) : itemsMinor[0].name,p_amount:amount,
          p_items:itemsMinor.map(({name,amount}) => ({name,amount}))});
        await rpc('update_purchase_item_details', {p_id:editing.id,p_rows:itemsMinor.map(({name,amount,quantity,unit})=>({name,amount,quantity:adminNameOnly && !(quantity > 0) ? null : quantity,unit:adminNameOnly && !unit ? null : unit}))});
      } else await rpc('add_products', {p_group:s.gid,p_date:date,p_rows:itemsMinor});
      await s.reloadGroup(); go(editing ? '#/list' : '#/');
      toast(editing ? t("সংশোধন সংরক্ষিত হয়েছে।") : t("বাজার যোগ হয়েছে।"));
    });
  };
  const remove = async () => {
    const ok = await ask({ title: t("বাজারটি মুছবেন?"), body: t("মুছে ফেললে সবার হিসাব থেকে এটি বাদ যাবে।"), confirmText: t("হ্যাঁ, মুছুন"), danger: true });
    if (ok) run(async () => { await rpc('delete_purchase', { p_id: editing.id }); await s.reloadGroup(); go('#/list'); }, t("মুছে ফেলা হয়েছে।"));
  };
  if (!s.isActive || (!editId && (s.month !== cm || s.data.report.status === 'finalized')) || (editId && (!editing || (editing.buyer_id !== s.me?.id && !s.isAdmin) || s.data.closures.some(d => d.ledger_date === editing.bazar_date) || s.data.report.status === 'finalized'))) return <div className="app no-nav"><p className="muted center" style={{ marginTop: 60 }}>{t("বাজারটি পাওয়া যায়নি।")}</p><button className="btn" onClick={() => go('#/list')}>{t("ফিরে যান")}</button></div>;

  return (
    <div className="app no-nav">
      <div className="topbar form-header"><div className="row"><button className="monthbar nb" style={{ width: 44, height: 44, borderRadius: 50, border: '1.5px solid var(--line)', background: 'var(--card)', color: 'var(--green)', fontSize: 20 }} onClick={() => go(editing ? '#/list' : '#/')} aria-label={t("ফিরে যান")}>←</button><h1 className="grow">{editing ? t("বাজার সংশোধন") : t("বাজার যোগ করুন")}</h1></div></div>
      <form className="card" onSubmit={submit}>
        <div className="purchase-items-list">{items.map((it,i) => <section className="purchase-line-card" key={it.token}>
          <div className="purchase-line-head"><span className="purchase-line-number">{i+1}</span><b>{t("পণ্যের তথ্য")}</b>{items.length>1 && !adminNameOnly && <button type="button" className="purchase-remove" aria-label={t("পণ্য সরান")} onClick={()=>setItems(a=>a.filter((_,j)=>j!==i))}>×</button>}</div>
          <Field label={t("পণ্যের নাম")}><input required list={`product-suggestions-${it.token}`} maxLength={legacyItems || !editing ? 100 : 200} value={it.name} onChange={e=>setItem(i,'name',e.target.value)} placeholder={t("চাল")} /><datalist id={`product-suggestions-${it.token}`}>{productNames.map(name => <option key={name.toLocaleLowerCase()} value={name} />)}</datalist></Field>
          <div className="purchase-line-grid">
            <Field label={t("পরিমাণ")}><input required type="number" inputMode="decimal" min="0.001" step="0.001" value={it.quantity} disabled={adminNameOnly} onChange={e=>setItem(i,'quantity',e.target.value)} placeholder="e.g. 5" /></Field>
            <Field label={t("একক")}><input required list="purchase-unit-suggestions" maxLength={24} value={it.unit} disabled={adminNameOnly} onChange={e=>setItem(i,'unit',e.target.value)} placeholder="kg, pcs..." /></Field>
          </div>
          <Field label={t("মোট দাম (SAR)")}><input required inputMode="decimal" value={it.amount} disabled={adminNameOnly} onChange={e=>setItem(i,'amount',e.target.value)} placeholder={t("০")} /></Field>
        </section>)}</div>
        <datalist id="purchase-unit-suggestions">{['kg','g','litre','ml','pcs','packet','pack','box','bottle','bag','dozen','tray'].map(unit=><option key={unit} value={unit}/>)}</datalist>
        {(!editing || (legacyItems && !adminNameOnly)) && <button type="button" className="btn secondary" disabled={items.length>=100} onClick={()=>setItems(a=>[...a,{name:'',quantity:'',unit:'',amount:'',token:newToken()}])}>{t("+ আরেকটি পণ্য যোগ করুন")}</button>}
        <div className="row between" style={{marginTop:16}}><b>{t("মোট")}</b><b>{fmtMoney(amount,g)}</b></div>
        <Field label={t("বাজারের তারিখ")}><input type="date" disabled={adminNameOnly} value={date} min={editing?.month || cm} max={editing && editing.month < cm ? new Date(Date.parse(addMonths(editing.month, 1)) - 86400000).toISOString().slice(0, 10) : today} onChange={(e) => setDate(e.target.value)} required /></Field>
        <p className="small muted">{t("ক্রেতা: ")}{editing ? (s.data.members.find(m => m.id === editing.buyer_id)?.display_name || '') : s.me?.display_name}</p>
        {editing && s.isAdmin && editing.buyer_id !== s.me?.id && <p className="small muted">{t("অ্যাডমিন হিসেবে এই সদস্যের বাজার সংশোধন করছেন।")}</p>}

        <div className="card" style={{ marginTop: 16, background: '#f4efdc', boxShadow: 'none' }}>
          <h3>{t("কারা ভাগে আছেন")}</h3>
          {preview.length === 0 ? <p className="small muted">{t("টাকা লিখলে প্রত্যেকের ভাগ এখানে দেখাবে।")}</p> : (
            <>
              <div className="shares" style={{ marginTop: 6 }}>{preview.map((x) => <React.Fragment key={x.member_id}><span>{x.name}</span><b>{fmtMoney(x.share, g)}</b></React.Fragment>)}</div>
              <p className="small muted">{t("ঐ তারিখে খাওয়ায় সক্রিয় সবাই সমান ভাগ করবেন।")}</p>
            </>
          )}
        </div>
        {editing && (!s.isAdmin || editing.buyer_id === s.me?.id) ? <div style={{ marginTop: 14 }}><Btn busy={busy} type="button" className="danger secondary" onClick={remove}>{t("বাজারটি মুছুন")}</Btn></div> : null}
        {s.data.closures.some(d => d.ledger_date === date) && <p role="status">{t("এই তারিখ বন্ধ। অন্য তারিখ বেছে নিন।")}</p>}
        <div className="cta-bar form"><Btn disabled={s.data.closures.some(d => d.ledger_date === date)} busy={busy} type="submit">{editing ? t("সংশোধন সংরক্ষণ করুন") : t("সংরক্ষণ করুন")}</Btn></div>
      </form>
      {confirmNode}
    </div>
  );
}
