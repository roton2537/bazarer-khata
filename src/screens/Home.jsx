import { t } from '../lib/language.js';
import React from 'react';
import { useStore } from '../store.jsx';
import { Header, Avatar, Empty, Balance } from './parts.jsx';
import { fmtMoney, dayLabel, todayDhaka, monthOf, toBnDigits } from '../lib/format.js';
import { rpc } from '../lib/supabase.js';

export default function Home() {
  const s = useStore(); const g = s.group; const rep = s.data.report;
  const my = s.myRow;
  const balance = my?.balance;
  const balanceLabel = balance > 0 ? t('আপনি পাবেন') : balance < 0 ? t('আপনি দেবেন') : t('আপনার দেনা–পাওনা');
  const nameOf = id => s.data.members.find(m => m.id === id)?.display_name || '';
  const recent = s.data.purchases.slice(0, 4);
  const memberBalances = [...(rep.members || [])].sort((a, b) => Number(a.balance || 0) - Number(b.balance || 0));
  const [monthlyBudget, setMonthlyBudget] = React.useState(null);
  React.useEffect(() => {
    let active = true;
    rpc('get_month_budget', { p_group: s.gid, p_month: s.month })
      .then(row => { if (active) setMonthlyBudget(row || null); })
      .catch(() => { if (active) setMonthlyBudget(null); });
    return () => { active = false; };
  }, [s.gid, s.month]);
  const today = todayDhaka();
  const pendingCount = (rep.payments || []).filter(p => p.status === 'pending' && (p.to === s.me?.id || p.from === s.me?.id)).length;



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

      {monthlyBudget && <section className="card khai-card khai-budget-card" aria-label={t("মাসিক বাজেট")}>
        <div className="khai-section-head"><h2>{t("মাসিক বাজেট")}</h2><a href="#/settings">{t("বাজেট পরিবর্তন")}</a></div>
        <div className="khai-budget-numbers"><strong>{fmtMoney(rep.total, g)}</strong><span className="small muted">{t("বাজেট")} {fmtMoney(monthlyBudget.amount, g)}</span></div>
        <div className="khai-budget-track" role="meter" aria-label={t("বাজেটের ব্যবহার")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(rep.total / monthlyBudget.amount * 100))}>
          <i className={rep.total > monthlyBudget.amount ? "over" : ""} style={{width: Math.min(100, rep.total / monthlyBudget.amount * 100) + "%"}} />
        </div>
        <div className="khai-budget-foot"><span className="small">{rep.total > monthlyBudget.amount ? t("বাজেট অতিক্রম") : t("অবশিষ্ট বাজেট")} {fmtMoney(Math.abs(monthlyBudget.amount - rep.total), g)}</span><b className={rep.total > monthlyBudget.amount ? "khai-budget-over" : ""}>{toBnDigits(Math.round(rep.total / monthlyBudget.amount * 100))}%</b></div>
        {rep.total >= monthlyBudget.amount * 0.8 && <p className="small khai-budget-warning">{rep.total > monthlyBudget.amount ? t("মাসিক বাজেট অতিক্রম হয়েছে।") : t("সতর্কতা: বাজেটের ৮০% ব্যবহার হয়েছে।")}</p>}
      </section>}

      {s.isActive && rep.status !== 'finalized' && s.month === monthOf(todayDhaka()) && <div className="home-actions" aria-label={t("খাতার কাজ")}><a className="btn" href="#/add">{t("+ বাজার লিখুন")}</a></div>}
      {s.isAdmin && s.data.members.filter(member => !member.left_on).length === 1 &&
        <section className="card stack khai-card"><h2>{t("সদস্য আমন্ত্রণ করুন")}</h2><p>{t("লিংক পাঠিয়ে ইমেইল অ্যাকাউন্ট ছাড়াই সদস্য যোগ করুন।")}</p><a href="#/members">{t("আমন্ত্রণ লিংক তৈরি করুন →")}</a></section>}

      {pendingCount > 0 && <a className="banner khai-pending-link" href="#/settlement">
        {t("আপনার করণীয়")} · {toBnDigits(pendingCount)} {t("টি অপেক্ষমাণ পরিশোধ — হিসাব ট্যাবে দেখুন")}
      </a>}

      <section className="card khai-card" aria-label={t("সদস্যভিত্তিক দেনা-পাওনা")}>
        <div className="khai-section-head"><h2>{t("সদস্যভিত্তিক দেনা-পাওনা")}</h2><a href="#/report">{t("বিস্তারিত রিপোর্ট")}</a></div>
        {memberBalances.length === 0 ? <Empty icon="users" title={t("সদস্যের হিসাব পাওয়া যায়নি")} /> : memberBalances.map(m => (
          <div className="khai-member-balance" key={m.id}>
            <Avatar name={m.name} id={m.id} sm />
            <div className="grow khai-member-info">
              <b>{m.name}{m.id === s.me?.id ? <span className="small muted">{t(" (আমি)")}</span> : null}</b>
              <span className="small muted">{t("ভাগ")} {fmtMoney(m.share ?? 0, g)} · {t("বাজার")} {fmtMoney(m.purchased ?? 0, g)}</span>
            </div>
            <div className="khai-member-net"><Balance value={Number(m.balance ?? 0)} g={g} /></div>
          </div>
        ))}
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
