import { t } from '../lib/language.js';
import React from 'react';
import { useStore } from '../store.jsx';
import { Header, Avatar, Empty, Balance } from './parts.jsx';
import { fmtMoney, dayLabel, todayDhaka, monthOf, addMonths, toBnDigits, monthLabel } from '../lib/format.js';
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
  const memberBalances = [...(rep.members || [])].sort((a, b) => Number(a.balance || 0) - Number(b.balance || 0));
  const [monthlyTrend, setMonthlyTrend] = React.useState([]);
  const [monthlyBudget, setMonthlyBudget] = React.useState(null);
  React.useEffect(() => {
    let active = true;
    rpc('get_month_budget', { p_group: s.gid, p_month: s.month })
      .then(row => { if (active) setMonthlyBudget(row || null); })
      .catch(() => { if (active) setMonthlyBudget(null); });
    return () => { active = false; };
  }, [s.gid, s.month]);
  React.useEffect(() => {
    let active = true;
    const currentMonth = monthOf(todayDhaka());
    const months = Array.from({ length: 6 }, (_, index) => addMonths(currentMonth, index - 5));
    if (!months.length) {
      setMonthlyTrend([]);
      return () => { active = false; };
    }
    Promise.all(months.map(async month => {
      const report = await rpc('month_report', { p_group: s.gid, p_month: month });
      return { month, total: Math.max(0, Number(report?.total) || 0) };
    })).then(rows => {
      if (active) setMonthlyTrend(rows);
    }).catch(() => {
      if (active) setMonthlyTrend([]);
    });
    return () => { active = false; };
  }, [s.gid]);
  const trendMax = Math.max(1, ...monthlyTrend.map(row => row.total));
  const latestTrend = monthlyTrend[monthlyTrend.length - 1];
  const previousTrend = monthlyTrend[monthlyTrend.length - 2];
  const trendChange = previousTrend?.total > 0
    ? Math.round(((latestTrend.total - previousTrend.total) / previousTrend.total) * 100)
    : null;
  const today = todayDhaka();
  const currentMonth = s.month === monthOf(today);
  const daysInSelectedMonth = new Date(Number(s.month.slice(0, 4)), Number(s.month.slice(5, 7)), 0).getDate();
  const elapsedDays = currentMonth ? Number(today.slice(8, 10)) : daysInSelectedMonth;
  const dailyTotals = s.data.purchases.reduce((map, purchase) => {
    map[purchase.bazar_date] = (map[purchase.bazar_date] || 0) + Number(purchase.amount || 0);
    return map;
  }, {});
  const dailyEntries = Object.entries(dailyTotals).sort(([a], [b]) => a.localeCompare(b));
  const averageDailySpend = elapsedDays > 0 ? Math.round(Number(rep.total || 0) / elapsedDays) : 0;
  const todaySpend = currentMonth ? dailyTotals[today] || 0 : 0;
  const peakDay = dailyEntries.reduce((best, entry) => !best || entry[1] > best[1] ? entry : best, null);
  const unusuallyHighToday = currentMonth && averageDailySpend > 0 && todaySpend >= averageDailySpend * 1.5;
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

      {monthlyBudget && <section className="card khai-card khai-budget-card" aria-label={t("মাসিক বাজেট")}>
        <div className="khai-section-head"><h2>{t("মাসিক বাজেট")}</h2><a href="#/settings">{t("বাজেট পরিবর্তন")}</a></div>
        <div className="khai-budget-numbers"><strong>{fmtMoney(rep.total, g)}</strong><span className="small muted">{t("বাজেট")} {fmtMoney(monthlyBudget.amount, g)}</span></div>
        <div className="khai-budget-track" role="meter" aria-label={t("বাজেটের ব্যবহার")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(rep.total / monthlyBudget.amount * 100))}>
          <i className={rep.total > monthlyBudget.amount ? "over" : ""} style={{width: Math.min(100, rep.total / monthlyBudget.amount * 100) + "%"}} />
        </div>
        <div className="khai-budget-foot"><span className="small">{rep.total > monthlyBudget.amount ? t("বাজেট অতিক্রম") : t("অবশিষ্ট বাজেট")} {fmtMoney(Math.abs(monthlyBudget.amount - rep.total), g)}</span><b className={rep.total > monthlyBudget.amount ? "khai-budget-over" : ""}>{toBnDigits(Math.round(rep.total / monthlyBudget.amount * 100))}%</b></div>
        {rep.total >= monthlyBudget.amount * 0.8 && <p className="small khai-budget-warning">{rep.total > monthlyBudget.amount ? t("মাসিক বাজেট অতিক্রম হয়েছে।") : t("সতর্কতা: বাজেটের ৮০% ব্যবহার হয়েছে।")}</p>}
      </section>}

      <section className="card khai-card khai-insights-card" aria-label={t("দৈনিক খরচের বিশ্লেষণ")}>
        <div className="khai-section-head">
          <h2>{t("স্মার্ট খরচের বিশ্লেষণ")}</h2>
          <span className="small muted">{t("দৈনিক হিসাব")}</span>
        </div>
        <div className="khai-insight-grid">
          <div className="khai-insight-stat">
            <span className="small muted">{currentMonth ? t("আজকের খরচ") : t("মাসের দৈনিক গড়")}</span>
            <strong>{fmtMoney(currentMonth ? todaySpend : averageDailySpend, g)}</strong>
          </div>
          <div className="khai-insight-stat">
            <span className="small muted">{t("দৈনিক গড় খরচ")}</span>
            <strong>{fmtMoney(averageDailySpend, g)}</strong>
          </div>
          <div className="khai-insight-stat">
            <span className="small muted">{t("সবচেয়ে বেশি খরচের দিন")}</span>
            <strong>{peakDay ? dayLabel(peakDay[0]) : "—"}</strong>
            {peakDay && <span className="small muted">{fmtMoney(peakDay[1], g)}</span>}
          </div>
        </div>
        {unusuallyHighToday && <p className="khai-insight-alert" role="status">
          <b>{t("আজ খরচ বেশি হয়েছে")}</b> — {t("আজকের খরচ দৈনিক গড়ের অন্তত ১.৫ গুণ।")}
        </p>}
        {dailyEntries.length === 0 && <p className="small muted">{t("এই মাসে দৈনিক খরচের তথ্য নেই।")}</p>}
      </section>

      <section className="card khai-card" aria-label={t("মাসভিত্তিক বাজারের তুলনা")}>
        <div className="khai-section-head">
          <h2>{t("মাসভিত্তিক বাজারের তুলনা")}</h2>
          <span className="small muted">{t("শেষ ৬ মাস")}</span>
        </div>
        {monthlyTrend.length === 0 ? <Empty title={t("এখনও মাসভিত্তিক হিসাব নেই")} /> : <>
          <div className="khai-trend-summary">
            <div><span className="small muted">{t("সর্বশেষ মাসের বাজার")}</span><strong>{fmtMoney(latestTrend.total, g)}</strong></div>
            <span className={trendChange == null ? "small muted" : trendChange > 0 ? "small khai-trend-up" : trendChange < 0 ? "small khai-trend-down" : "small muted"}>
              {trendChange == null ? t("আগের মাসের তথ্য নেই") : `${trendChange > 0 ? "+" : ""}${toBnDigits(trendChange)}% ${t("আগের মাসের তুলনায়")}`}
            </span>
          </div>
          <div className="khai-trend-chart" role="img" aria-label={t("মাসভিত্তিক বাজারের তুলনা")}>
            {monthlyTrend.map(row => {
              const height = row.total > 0 ? Math.max(5, Math.round(row.total / trendMax * 100)) : 0;
              return <div className="khai-trend-column" key={row.month} title={`${monthLabel(row.month)}: ${fmtMoney(row.total, g)}`}>
                <div className="khai-trend-track"><i style={{ height: height + "%" }} /></div>
                <span>{monthLabel(row.month)}</span>
              </div>;
            })}
          </div>
        </>}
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

      <section className="card khai-card" aria-label={t("কে কত বাজার করেছেন")}>
        <div className="khai-section-head"><h2>{t("কে কত বাজার করেছেন")}</h2><span className="small muted">{t("এই মাস")}</span></div>
        {rep.members.length === 0 ? <Empty title={t("এখনও কোনো হিসাব নেই")} /> : rep.members.map(m => {
          const percent = rep.total > 0 ? Math.max(0, Math.min(100, Math.round(m.purchased / rep.total * 100))) : 0;
          return <div className="khai-spender" key={m.id}>
            <div className="khai-spender-row">
              <span className="grow"><b>{m.name}</b>{m.id === s.me?.id ? <span className="small muted">{t(" (আমি)")}</span> : null}</span>
              <span className="small muted">{fmtMoney(m.purchased, g)} · {toBnDigits(percent)}%</span>
            </div>
            <div className="khai-bar" role="meter" aria-label={m.name + t(" এর বাজার")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><i style={{width:percent + '%'}} /></div>
          </div>;
        })}
      </section>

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
