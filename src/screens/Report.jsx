import { t, language } from '../lib/language.js';
import ProductReport from './ProductReport.jsx';
import ReportInsights from './ReportInsights.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { Header, Avatar, Empty } from './parts.jsx';
import { fmtMoney, parseMoney, minorToInput, toBnDigits, monthLabel, dateLabel, dayLabel, todayDhaka, monthOf, addMonths, correctionWindowOpen, newToken } from '../lib/format.js';
import { Btn, Field, Sheet, Tag, useAction, useConfirm, useToast } from '../ui.jsx';
import { rpc } from '../lib/supabase.js';

const KIND = { add: 'নতুন বাজার যোগ', edit: 'বাজার সংশোধন', delete: 'বাজার মোছা' };

export default function Report() {
  const s = useStore(); const g = s.group; const rep = s.data.report; const toast = useToast();
  const finalized = rep.status === 'finalized';
  const today = todayDhaka();
  const monthStart = `${s.month.slice(0, 7)}-01`;
  const monthEnd = new Date(Date.UTC(Number(s.month.slice(0, 4)), Number(s.month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const maxCloseDate = s.month === monthOf(today) ? today : monthEnd;
  const [selectedDate, setSelectedDate] = useState(s.month === monthOf(today) ? today : monthStart);
  useEffect(() => { setSelectedDate(s.month === monthOf(today) ? today : monthStart); }, [s.month, today]);
  const [ask, confirmNode] = useConfirm();
  const [busy, run] = useAction();
  useEffect(() => {
    const expanded = new Set();
    const prepare = () => {
      for (const detail of document.querySelectorAll('details.fold:not([open])')) {
        expanded.add(detail);
        detail.open = true;
      }
    };
    const restore = () => {
      for (const detail of expanded) detail.open = false;
      expanded.clear();
    };
    window.addEventListener('beforeprint', prepare);
    window.addEventListener('afterprint', restore);
    return () => {
      window.removeEventListener('beforeprint', prepare);
      window.removeEventListener('afterprint', restore);
    };
  }, []);
  const shareSummary = async () => {
    const members = (rep.members || []).filter((m) => Number(m.purchased || 0) || Number(m.share || 0) || Number(m.balance || 0));
    const settlements = rep.settlements || [];
    const lines = [
      `🧾 ${g.name} — ${monthLabel(s.month)}`,
      `অবস্থা: ${finalized ? 'চূড়ান্ত হিসাব' : 'খসড়া হিসাব'}`,
      `মোট বাজার: ${fmtMoney(rep.total, g)}`,
      '',
      'সদস্যভিত্তিক হিসাব:',
      ...members.map((m) => {
        const balance = Number(m.balance || 0);
        const status = balance < 0 ? 'দিতে হবে' : balance > 0 ? 'পাবেন' : 'মিটেছে';
        return `• ${m.name}: বাজার ${fmtMoney(m.purchased, g)} | ভাগ ${fmtMoney(m.share, g)} | ${status} ${fmtMoney(Math.abs(balance), g)}`;
      }),
      '',
      'দেনা-পাওনা মেটানোর প্রস্তাব:',
      ...(settlements.length
        ? settlements.map((item) => `• ${item.from_name} → ${item.to_name}: ${fmtMoney(item.amount, g)}`)
        : ['• এই মাসে আলাদা করে পরিশোধের প্রস্তাব নেই।']),
      '',
      'নোট: এটি রিপোর্টের সারাংশ। চূড়ান্ত দেনা-পাওনার জন্য অ্যাপের হিসাব দেখুন।',
    ];
    const text = lines.join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: `${g.name} — ${monthLabel(s.month)}`, text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast(t("সারাংশ কপি হয়েছে।"));
      } else {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Copy unavailable');
        toast(t("সারাংশ কপি হয়েছে।"));
      }
    } catch (e) {
      if (e?.name !== 'AbortError') toast(t("শেয়ার করা যায়নি।"), true);
    }
  };
  const pendingCorr = s.data.corrections.filter((c) => c.status === 'pending');
  const doneCorr = s.data.corrections.filter((c) => c.status !== 'pending');

  const closeDate = async () => {
    if (!await ask({title: dayLabel(selectedDate) + ' তারিখের বাজার বন্ধ করবেন?', body:t("এই দিনের খরচ ও ভাগ সংরক্ষিত থাকবে। একই সদস্যরা অন্য তারিখে বাজার লিখতে পারবেন।"), confirmText:t("তারিখ বন্ধ করুন")})) return;
    run(async () => { await rpc('close_ledger_date', {p_group:s.gid,p_date:selectedDate}); await s.reloadGroup(); }, t("তারিখ বন্ধ হয়েছে।"));
  };

  return (
    <>
      <Header title={t("মাসিক রিপোর্ট")} />
      <div className="card khai-report-summary report-overview" style={{ marginTop: 12 }}>
        {finalized && <p className="small muted">{t("চূড়ান্ত করেছেন ")}{rep.finalized_by_name || t("অ্যাডমিন")} · {dateLabel(new Date(rep.finalized_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }))}</p>}
        <div className="btn-row noprint">
          <button className="btn small secondary" onClick={shareSummary}>{t("সারাংশ শেয়ার করুন")}</button>
          <button className="btn small secondary" onClick={() => window.print()}>{t("PDF / প্রিন্ট")}</button>
        </div>
      </div>

      <ReportInsights />
      <details className="section fold">
        <summary><h2>{t("পণ্যভিত্তিক রিপোর্ট")}</h2></summary>
        <ProductReport />
      </details>
      <MemberBreakdown purchases={s.data.purchases} members={s.data.members} group={g} />
      {!finalized && (pendingCorr.length > 0 || doneCorr.length > 0) ? (
        <details className="section fold">
          <summary><h2>{t("সংশোধনের অনুরোধ")}</h2><small>{toBnDigits(pendingCorr.length)} {t("টি অপেক্ষায়")}</small></summary>
          {[...pendingCorr, ...doneCorr].map((c) => <CorrectionCard key={c.id} c={c} g={g} />)}
        </details>
      ) : null}

      {((s.isAdmin && !finalized) || s.data.closures.length > 0) && <section className="section card stack">
        {s.isAdmin && !finalized && <form className="stack" onSubmit={e => {e.preventDefault(); closeDate();}}>
          <Field label={t("বাজার বন্ধের তারিখ")}><input type="date" required min={monthStart} max={maxCloseDate} value={selectedDate} onChange={e => setSelectedDate(e.target.value)} /></Field>
          <Btn busy={busy} disabled={s.data.closures.some(d => d.ledger_date === selectedDate)}>{t("এই তারিখ বন্ধ করুন")}</Btn>
        </form>}
        {s.data.closures.map(d => <details key={d.ledger_date}><summary>{dayLabel(d.ledger_date)}{t(" · বন্ধ · ")}{fmtMoney(d.report.total,g)}</summary>
          {d.report.purchases.map(p => <div className="item" key={p.id}><b>{p.description} · {fmtMoney(p.amount,g)}</b><div>{p.buyer}</div>{(p.shares || []).map((x,i) => <small key={i}>{x.member} · {fmtMoney(x.share,g)} </small>)}</div>)}
        </details>)}
      </section>}

      {confirmNode}
    </>
  );
}

function CorrectionCard({ c, g }) {
  const [kind, label] = c.status === 'pending' ? ['amber', t("অপেক্ষায়")] : c.status === 'approved' ? ['', t("অনুমোদিত")] : ['red', t("বাতিল")];
  return (
    <div className="card" style={{ marginTop: 8 }}>
      <div className="row between"><b>{t(KIND[c.kind])}</b><Tag kind={kind}>{t(label)}</Tag></div>
      <p className="small muted">{t("অনুরোধ করেছেন ")}{c.requested_by_name}{c.reason ? ` · কারণ: ${c.reason}` : ''}</p>
      {c.kind !== 'delete' ? (
        <div className="kv"><span className="k">{t("তারিখ")}</span><span>{c.date ? dayLabel(c.date) : ''}</span><span className="k">{t("কী")}</span><span className="break">{c.description}</span><span className="k">{t("ক্রেতা")}</span><span>{c.buyer_name}</span><span className="k">{t("টাকা")}</span><b>{fmtMoney(c.amount, g)}</b></div>) : null}
      {c.old ? <div className="small muted" style={{ marginTop: 6 }}>{c.kind === 'delete' ? t("যে বাজার মুছবে") : t("আগে ছিল")}: {dayLabel(c.old.date)} · {c.old.description} · {fmtMoney(c.old.amount, g)}</div> : null}
      {c.status === 'pending' ? (
        <>
          <div className="small muted" style={{ marginTop: 8 }}>{c.kind === 'delete' ? t("এই সদস্যদের ভাগ কমবে:") : t("নতুন ভাগ:")}</div>
          <div className="shares">{(c.kind === 'delete' ? c.old?.shares || [] : c.new_shares).map((x) => <React.Fragment key={x.member_id}><span>{x.name}</span><span>{fmtMoney(x.share, g)}</span></React.Fragment>)}</div>
          {c.kind === 'edit' && c.old ? <div className="small muted" style={{ marginTop: 6 }}>{t("আগের ভাগ: ")}{c.old.shares.map((x) => `${x.name} ${fmtMoney(x.share, g)}`).join(', ')}</div> : null}
        </>
      ) : null}
    </div>
  );
}

export function PaySheet({ init, onClose }) {
  const s = useStore(); const g = s.group; const dec = g.currency_decimals;
  const others = s.data.members.filter((m) => m.id !== s.me.id && m.user_id);
  // রিপোর্টের "কে কাকে কত দেবেন" থেকে: আমি যাঁকে যত দেব।
  const owedTo = (id) => (s.data.report?.settlements || []).filter((x) => x.from === s.me.id && x.to === id).reduce((sum, x) => sum + Number(x.amount || 0), 0);
  // প্রাপক না দিলে যাঁকে সবচেয়ে বেশি দেওয়ার বাকি, তাঁকেই আগে থেকে বেছে দেওয়া হয়।
  const biggest = init.to ? null : others.map((m) => ({ id: m.id, owed: owedTo(m.id) })).filter((x) => x.owed > 0).sort((x, y) => y.owed - x.owed)[0];
  const [to, setTo] = useState(init.to || biggest?.id || others[0]?.id || '');
  const [amt, setAmt] = useState(init.amount ? minorToInput(init.amount, dec) : biggest ? minorToInput(biggest.owed, dec) : '');
  const [amtEdited, setAmtEdited] = useState(false);
  // নিজে টাকা না লিখে থাকলে প্রাপক বদলালে তাঁর বাকি টাকাই বসে যায়।
  const pickTo = (id) => {
    setTo(id);
    if (!amtEdited) { const o = owedTo(id); setAmt(o > 0 ? minorToInput(o, dec) : ''); }
  };
  const owed = owedTo(to);
  const [note, setNote] = useState('');
  const [busy, run] = useAction(); const toast = useToast();
  const token = useMemo(() => newToken(), []);
  const submit = (e) => {
    e.preventDefault();
    const a = parseMoney(amt, dec);
    if (!to) return toast(t("কাকে দিয়েছেন বেছে নিন।"), true);
    if (!a || a <= 0) return toast(t("পরিশোধের টাকা লিখুন।"), true);
    run(async () => {
      await rpc('add_payment', { p_group: s.gid, p_token: token, p_month: s.month, p_to: to, p_amount: a, p_note: note.trim() || null });
      toast(t("পরিশোধ লেখা হয়েছে। প্রাপক নিশ্চিত করলে হিসাবে যোগ হবে।"));
      await s.reloadGroup();
      onClose();
    });
  };
  return (
    <Sheet title={t("পরিশোধ লিখুন")} onClose={onClose}>
      <form onSubmit={submit}>
        <div className={`banner ${s.month < monthOf(todayDhaka()) ? '' : 'green'}`}>এই পরিশোধ <b>{monthLabel(s.month)}</b>-এর হিসাবে যাবে।{s.month < monthOf(todayDhaka()) ? ' (আগের মাস। মাস বদলাতে উপরের তীর ব্যবহার করুন।)' : ''}</div>
        <Field label={t("কাকে দিয়েছেন")}><select value={to} onChange={(e) => pickTo(e.target.value)}>{others.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select></Field>
        <Field label={language()==='en' ? 'Amount ('+g.currency_code+')' : `কত ${g.currency_name}`}><input type="text" inputMode="decimal" value={amt} onChange={(e) => { setAmt(e.target.value); setAmtEdited(true); }} autoFocus /></Field>
        {owed > 0 && parseMoney(amt, dec) !== owed && <div className="btn-row"><button type="button" className="btn small secondary" onClick={() => { setAmt(minorToInput(owed, dec)); setAmtEdited(false); }}>{t("পুরো বাকি")} · {fmtMoney(owed, g)}</button></div>}
        <Field label={t("নোট (ঐচ্ছিক)")}><input type="text" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("যেমন: বিকাশে পাঠানো হয়েছে")} /></Field>
        <p className="small muted">{t("প্রাপকের কাছে নিশ্চিত করার অনুরোধ যাবে। তিনি নিশ্চিত করার পরই আপনার বাকি কমবে।")}</p>
        <div className="btn-row"><button type="button" className="btn secondary" onClick={onClose}>{t("থাক")}</button><Btn busy={busy} type="submit">{t("লিখে রাখুন")}</Btn></div>
      </form>
    </Sheet>
  );
}

export function AdjustSheet({ onClose }) {
  const s = useStore(); const g = s.group; const dec = g.currency_decimals;
  const members = s.data.members.filter((m) => !m.left_on);
  const [from, setFrom] = useState(members[0]?.id || ''); const [to, setTo] = useState(members[1]?.id || '');
  const [amt, setAmt] = useState(''); const [why, setWhy] = useState('');
  const [busy, run] = useAction(); const toast = useToast();
  const token = useMemo(() => newToken(), []);
  const submit = (e) => {
    e.preventDefault();
    const a = parseMoney(amt, dec);
    if (!from || !to || from === to) return toast(t("দুজন আলাদা সদস্য বেছে নিন।"), true);
    if (!a || a <= 0) return toast(t("টাকার পরিমাণ লিখুন।"), true);
    if (!why.trim()) return toast(t("কারণ লিখুন।"), true);
    run(async () => { await rpc('add_adjustment', { p_group: s.gid, p_token: token, p_from: from, p_to: to, p_amount: a, p_reason: why.trim() }); await s.reloadGroup(); onClose(); }, t("সমন্বয় যোগ হয়েছে।"));
  };
  const name = (id) => members.find((m) => m.id === id)?.display_name || '';
  return (
    <Sheet title={t("সমন্বয় যোগ করুন")} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="small muted">“{name(from)}-এর কাছ থেকে {name(to)}-কে” মানে: {name(from)}-এর দেনা কমবে, {name(to)}-এর পাওনা কমবে। এটি সবার খবরে দেখা যাবে।</p>
        <Field label={t("যাঁর দেনা কমবে")}><select value={from} onChange={(e) => setFrom(e.target.value)}>{members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select></Field>
        <Field label={t("যাঁর পাওনা কমবে")}><select value={to} onChange={(e) => setTo(e.target.value)}>{members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select></Field>
        <Field label={language()==='en' ? 'Amount ('+g.currency_code+')' : `কত ${g.currency_name}`}><input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
        <Field label={t("কারণ (সবাই দেখবে)")}><input maxLength={200} placeholder={t("যেমন: নভেম্বরে চাল দুবার ধরা পড়েছিল")} value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
        <div className="btn-row"><button type="button" className="btn secondary" onClick={onClose}>{t("থাক")}</button><Btn busy={busy} type="submit">{t("যোগ করুন")}</Btn></div>
      </form>
    </Sheet>
  );
}

export function SettlementCards({ settlements, group, meId, canPay, onPay }) {
  return <ul className="settlement-list">
    {settlements.map((payment) => (
      <li key={payment.from + ':' + payment.to}
        className={'settlement-card transfer-route' + (payment.to === meId ? ' settlement-mine' : '')}>
        <div className="route-profile">
          <Avatar id={payment.from} name={payment.from_name} />
          <b>{payment.from_name}{payment.from === meId ? t(" (আমি)") : ''}</b>
          <small>{t("যিনি দেবেন")}</small>
        </div>
        <div className="route-amount">
          <strong>{fmtMoney(payment.amount, group)}</strong>
          <span className="route-arrow" aria-hidden="true" />
        </div>
        <div className="route-profile">
          <Avatar id={payment.to} name={payment.to_name} />
          <b>{payment.to_name}{payment.to === meId ? t(" (আমি)") : ''}</b>
          <small>{t("প্রাপক")}</small>
        </div>
        {canPay && payment.from === meId && (
          <button className="btn small noprint" onClick={() => onPay({ to: payment.to, amount: payment.amount })}>
            {t("পরিশোধ লিখুন")}
          </button>
        )}
      </li>
    ))}
  </ul>;
}


function MemberBreakdown({ purchases, members, group }) {
  const totals = new Map(members.map((member) => [member.id, {
    id: member.id,
    name: member.display_name,
    purchased: 0,
    share: 0,
  }]));

  for (const purchase of purchases) {
    const buyer = totals.get(purchase.buyer_id);
    if (buyer) buyer.purchased += Number(purchase.amount) || 0;
    for (const allocation of purchase.purchase_shares || []) {
      const member = totals.get(allocation.member_id);
      if (member) member.share += Number(allocation.share) || 0;
    }
  }

  const rows = [...totals.values()].filter((member) => member.purchased || member.share)
    .sort((a, b) => b.purchased - a.purchased || a.name.localeCompare(b.name));
  if (!rows.length) return null;

  return (
    <section className="section card stack member-breakdown">
      <h2>{t("সদস্যের বাজার ও ভাগ")}</h2>
      <details className="fold" open>
        <summary>{t("কে কত বাজার করেছেন, কার ভাগ কত")}</summary>
        <div className="stack" style={{ marginTop: 10 }}>
          {rows.map((member) => {
            const balance = member.purchased - member.share;
            return (
              <div className="item" key={member.id}>
                <div className="row between">
                  <b className="break">{member.name}</b>
                  <strong className="amt">{fmtMoney(member.purchased, group)}</strong>
                </div>
                <div className="row between small muted">
                  <span>{t("ভাগ")}: {fmtMoney(member.share, group)}</span>
                  <span>{t("পার্থক্য")}: {balance > 0 ? "+" : ""}{fmtMoney(balance, group)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </details>
    </section>
  );
}
