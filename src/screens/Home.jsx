import { t } from '../lib/language.js';
import React from 'react';
import MemberTransfers from './MemberTransfers.jsx';
import { useStore } from '../store.jsx';
import { Header, Avatar, Empty } from './parts.jsx';
import { fmtMoney, dayLabel, todayDhaka, monthOf } from '../lib/format.js';
import { go } from '../App.jsx';
import { rpc } from '../lib/supabase.js';
import { Btn, useAction } from '../ui.jsx';

export default function Home() {
  const s = useStore(); const g = s.group; const rep = s.data.report;
  const my = s.myRow;
  const balance = my?.balance;
  const balanceLabel = balance > 0 ? t('আপনি পাবেন') : balance < 0 ? t('আপনি দেবেন') : t('আপনার দেনা–পাওনা');
  const incoming = (rep.payments || []).filter(p => p.status === 'pending' && p.to === s.me?.id);
  const outgoing = (rep.payments || []).filter(p => p.status === 'pending' && p.from === s.me?.id);
  const recently = id => { const t = s.data.paymentMeta?.[id]?.reminded_at; return !!t && Date.now() - new Date(t).getTime() < 864e5; };
  const [busy, run] = useAction();
  const nameOf = id => s.data.members.find(m => m.id === id)?.display_name || '';
  const recent = s.data.purchases.slice(0, 4);
  const personalTransfers = (rep.settlements || []).filter(
    (transfer) => transfer.from === s.me?.id || transfer.to === s.me?.id
  );
  const remind = p => run(async () => { await rpc('remind_payment', { p_id: p.id }); await s.reloadGroup(); }, `${p.to_name}-কে মনে করানো হয়েছে।`);
  const confirm = id => run(async () => { await rpc('confirm_payment', { p_id: id }); await s.reloadGroup(); }, t("নিশ্চিত করা হয়েছে।"));

  return (
    <div className="khai-home">
      <Header />
      <section className="hero khai-hero" aria-label={t("মাসের হিসাব")}>
        <div className="split">
          <div className="mini">
            <span className="lbl">{t("এ মাসে মোট বাজার")}</span>
            <strong className="v">{fmtMoney(rep.total, g)}</strong>
          </div>
          <div className="mini">
            <span className="lbl">{t("আপনার ভাগ")}</span>
            <strong className="v">{fmtMoney(my?.share ?? 0, g)}</strong>
          </div>
          <div className="mini">
            <span className="lbl">{t("আপনি বাজার করেছেন")}</span>
            <strong className="v">{fmtMoney(my?.purchased ?? 0, g)}</strong>
          </div>
          <div className="mini">
            <span className="lbl">{balanceLabel}</span>
            <strong className="v">{balance == null ? '—' : balance === 0 ? t("মিটেছে ✓") : fmtMoney(Math.abs(balance), g)}</strong>
          </div>
        </div>
      </section>

      {s.isActive && rep.status !== 'finalized' && s.month === monthOf(todayDhaka()) && <div className="home-actions" aria-label={t("খাতার কাজ")}><a className="btn" href="#/add">{t("+ বাজার লিখুন")}</a></div>}
      {s.isAdmin && s.data.members.filter(member => !member.left_on).length === 1 &&
        <section className="card stack khai-card"><h2>{t("সদস্য আমন্ত্রণ করুন")}</h2><p>{t("লিংক পাঠিয়ে ইমেইল অ্যাকাউন্ট ছাড়াই সদস্য যোগ করুন।")}</p><a href="#/members">{t("আমন্ত্রণ লিংক তৈরি করুন →")}</a></section>}

      {outgoing.map(p => <div className="banner" key={p.id}>{t("\n        আপনার লেখা ")}<b>{fmtMoney(p.amount, g)}</b>{t(" পরিশোধ ")}<b>{p.to_name}</b>{t("-এর নিশ্চিতের অপেক্ষায় আছে।\n        ")}<div className="btn-row">{recently(p.id) ? <span className="small muted">{t("আজ মনে করানো হয়েছে ✓")}</span>
          : <Btn busy={busy} className="small secondary" onClick={() => remind(p)}>{t("মনে করিয়ে দিন")}</Btn>}</div>
      </div>)}
      {incoming.map(p => <div className="banner" key={p.id}>
        <b>{p.from_name}</b>{t(" আপনাকে ")}<b>{fmtMoney(p.amount, g)}</b>{t(" দিয়েছেন বলে জানিয়েছেন। টাকা পেলে নিশ্চিত করুন।\n        ")}<div className="btn-row"><Btn busy={busy} className="small" onClick={() => confirm(p.id)}>{t("হ্যাঁ, পেয়েছি")}</Btn>
          <button className="btn small secondary" onClick={() => go('#/report')}>{t("রিপোর্টে দেখুন")}</button></div>
      </div>)}

      <section className="card khai-card personal-settlement">
        <div className="khai-section-head"><h2>{t("আপনার দেনা–পাওনা")}</h2><a href="#/report">{t("পুরো হিসাব দেখুন")}</a></div>
        {personalTransfers.length > 0
          ? <MemberTransfers transfers={personalTransfers} memberId={s.me.id} group={g} />
          : <p className="small muted">{t("এই মাসে আপনার কোনো বাকি নেই।")}</p>}
      </section>

      <section className="card khai-card" aria-label={t("সাম্প্রতিক বাজার")}>
        <div className="khai-section-head"><h2>{t("সাম্প্রতিক বাজার")}</h2><a href="#/list">{t("সব দেখুন")}</a></div>
        {recent.length === 0 ? <Empty title={t("এ মাসে এখনও কোনো বাজার নেই")}>{s.isActive && rep.status !== 'finalized' && s.month === monthOf(todayDhaka()) && <p className="small">{t("প্রথম বাজারটি লিখে শুরু করুন।")}</p>}</Empty>
          : recent.map(p => <div className="khai-due" key={p.id}>
            <Avatar name={nameOf(p.buyer_id)} id={p.buyer_id} />
            <div className="grow"><b className="break">{p.description}</b><div className="small muted">{nameOf(p.buyer_id)} · {dayLabel(p.bazar_date)}</div></div>
            <strong className="khai-due-value">{fmtMoney(p.amount, g)}</strong>
          </div>)}
      </section>
    </div>
  );
}
