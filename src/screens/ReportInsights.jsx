import React, { useEffect, useMemo, useState } from 'react';
import { t } from '../lib/language.js';
import { useStore } from '../store.jsx';
import { rpc } from '../lib/supabase.js';
import { addMonths, dateLabel, fmtMoney, monthLabel, monthOf, todayDhaka, toBnDigits } from '../lib/format.js';

const sum = (rows, key) => (rows || []).reduce((n, row) => n + (Number(row[key]) || 0), 0);
const csvCell = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
const csvMoney = (minor, decimals = 2) => { const value = Number(minor || 0); const scale = 10 ** decimals; const abs = Math.abs(value); const whole = Math.floor(abs / scale); const fraction = abs % scale; return (value < 0 ? '-' : '') + whole + (fraction ? '.' + String(fraction).padStart(decimals, '0') : ''); };

export default function ReportInsights() {
  const s = useStore();
  const { report: rep, purchases, paymentMeta, corrections, closures } = s.data;
  const g = s.group;
  const [trend, setTrend] = useState([]);
  const [trendLoading, setTrendLoading] = useState(false);
  const opening = (rep.members || []).reduce((n, member) => n + Math.max(0, Number(member.opening_balance || 0)), 0);
  const totalDue = (rep.settlements || []).reduce((n, item) => n + Number(item.amount || 0), 0);
  const confirmedSent = sum(rep.members, 'sent');


  useEffect(() => {
    let live = true;
    setTrendLoading(true);
    const months = Array.from({ length: 6 }, (_, i) => addMonths(s.month, i - 5));
    Promise.all(months.map(async month => {
      try {
        const data = month === s.month ? rep : await rpc('month_report', { p_group: s.gid, p_month: month });
        return { month, total: Number(data?.total || 0) };
      } catch {
        return { month, total: 0, unavailable: true };
      }
    })).then(rows => { if (live) setTrend(rows); })
      .finally(() => { if (live) setTrendLoading(false); });
    return () => { live = false; };
  }, [s.gid, s.month, rep]);

  const daily = useMemo(() => {
    const map = new Map();
    for (const p of purchases || []) {
      const key = p.bazar_date;
      map.set(key, (map.get(key) || 0) + (Number(p.amount) || 0));
    }
    return [...map].map(([date, total]) => ({ date, total })).sort((a, b) => a.date.localeCompare(b.date));
  }, [purchases]);
  const dailyTotal = sum(daily, 'total');
  const productRows = useMemo(() => {
    const map = new Map();
    for (const purchase of purchases || []) {
      const items = purchase.purchase_items?.length ? purchase.purchase_items : [{ name: purchase.description, amount: purchase.amount }];
      for (const item of items) {
        const name = String(item.name || '').trim();
        const key = name.normalize('NFC').toLocaleLowerCase();
        if (!key) continue;
        const row = map.get(key) || { name, count: 0, total: 0 };
        row.count += 1; row.total += Number(item.amount) || 0; map.set(key, row);
      }
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [purchases]);
  const peak = daily.reduce((best, row) => row.total > (best?.total || 0) ? row : best, null);
  const maxDaily = Math.max(1, ...daily.map(row => row.total));
  const monthDays = new Date(Number(s.month.slice(0, 4)), Number(s.month.slice(5, 7)), 0).getDate();
  const elapsedDays = s.month === monthOf(todayDhaka()) ? Number(todayDhaka().slice(8, 10)) : monthDays;
  const maxTrend = Math.max(1, ...trend.map(row => row.total));
  const memberRows = rep.members || [];
  const paymentRows = rep.payments || [];
  const correctionRows = corrections || [];

  const exportCsv = () => {
    const rows = [
      [g.name, monthLabel(s.month), rep.status === 'finalized' ? t('চূড়ান্ত') : t('খসড়া')],
      [],
      [t('সদস্য'), t('বাজার করেছেন'), t('ভাগ'), t('শুরুতে বাকি'), t('এই মাসের পরিবর্তন'), t('পাঠিয়েছেন'), t('পেয়েছেন'), t('বর্তমান ব্যালেন্স')].map(v => v + ' (' + g.currency_code + ')'),
      ...memberRows.map(m => [m.name, csvMoney(m.purchased, g.currency_decimals), csvMoney(m.share, g.currency_decimals), csvMoney(m.opening_balance, g.currency_decimals), csvMoney(m.month_balance, g.currency_decimals), csvMoney(m.sent, g.currency_decimals), csvMoney(m.received, g.currency_decimals), csvMoney(m.balance, g.currency_decimals)]),
      [],
      [t('পণ্য'), t('কতবার'), t('মোট খরচ') + ' (' + g.currency_code + ')'],
      ...productRows.map(p => [p.name, p.count, csvMoney(p.total, g.currency_decimals)]),
      [],
      [t('তারিখ'), t('দৈনিক বাজার') + ' (' + g.currency_code + ')'],
      ...daily.map(d => [d.date, csvMoney(d.total, g.currency_decimals)]),
      [],
      [t('পরিশোধ'), t('প্রেরক'), t('প্রাপক'), t('পরিমাণ') + ' (' + g.currency_code + ')', t('অবস্থা'), t('নোট')],
      ...paymentRows.map(p => [p.created_at, p.from_name, p.to_name, csvMoney(p.amount, g.currency_decimals), p.status, paymentMeta?.[p.id]?.note || '']),
      [],
      [t('সংশোধনের ইতিহাস'), t('অনুরোধকারী'), t('অবস্থা'), t('কারণ')],
      ...correctionRows.map(c => [c.kind, c.requested_by_name, c.status, c.reason || '']),
      [],
      [t('বন্ধ দিনের রিপোর্ট'), t('মোট বাজার') + ' (' + g.currency_code + ')'],
      ...(closures || []).map(c => [c.ledger_date, csvMoney(c.report?.total || 0, g.currency_decimals)]),
    ];
    const csv = '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url; link.download = `bazarer-khata-${s.month}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  };

  return <div className="report-insights stack">
    <section className="card section stack report-financial">
      <div className="report-section-title"><h2>{t('সদস্যভিত্তিক আর্থিক রিপোর্ট')}</h2><small>{rep.status === 'finalized' ? t('চূড়ান্ত') : t('খসড়া')}</small></div>
      <div className="report-financial-grid">
        <div><span>{t('মোট বাজার')}</span><strong>{fmtMoney(rep.total, g)}</strong></div>
        <div><span>{t('শুরুর ব্যালেন্স')}</span><strong>{fmtMoney(opening, g)}</strong></div>
        <div><span>{t('নিশ্চিত পরিশোধ')}</span><strong>{fmtMoney(confirmedSent, g)}</strong></div>
        <div><span>{t('মোট বাকি')}</span><strong>{fmtMoney(totalDue, g)}</strong></div>
      </div>
      <p className="small muted">{t('বাজারের পার্থক্য ও প্রকৃত দেনা-পাওনা আলাদা। নিচের ব্যালেন্সে Opening balance এবং নিশ্চিত পরিশোধ অন্তর্ভুক্ত।')}</p>
      <div className="report-table-wrap">
        <table className="report-data-table">
          <thead><tr><th>{t('সদস্য')}</th><th>{t('বাজার')}</th><th>{t('ভাগ')}</th><th>{t('শুরুতে বাকি')}</th><th>{t('এই মাসের পরিবর্তন')}</th><th>{t('পাঠিয়েছেন')}</th><th>{t('পেয়েছেন')}</th><th>{t('বর্তমান ব্যালেন্স')}</th></tr></thead>
          <tbody>{memberRows.map(m => <tr key={m.id}>
            <td>{m.name}{m.left ? <small> · {t('সাবেক সদস্য')}</small> : ''}</td>
            <td>{fmtMoney(m.purchased, g)}</td><td>{fmtMoney(m.share, g)}</td><td>{fmtMoney(m.opening_balance, g)}</td><td>{fmtMoney(m.month_balance, g)}</td>
            <td>{fmtMoney(m.sent, g)}</td><td>{fmtMoney(m.received, g)}</td>
            <td className={Number(m.balance) < 0 ? 'report-negative' : Number(m.balance) > 0 ? 'report-positive' : ''}>
              <b>{Number(m.balance) < 0 ? t('দিতে হবে') : Number(m.balance) > 0 ? t('পাবেন') : t('মিটেছে')}</b><br/>{fmtMoney(Math.abs(Number(m.balance || 0)), g)}
            </td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="report-member-mobile">
        {memberRows.map(m => {
          const balance = Number(m.balance || 0);
          return <article className="report-member-card" key={m.id}>
            <div className="row between report-member-card-head">
              <b>{m.name}{m.left ? <small> · {t('সাবেক সদস্য')}</small> : ''}</b>
              <strong className={balance < 0 ? 'report-negative' : balance > 0 ? 'report-positive' : ''}>
                {balance < 0 ? t('দিতে হবে') : balance > 0 ? t('পাবেন') : t('মিটেছে')} · {fmtMoney(Math.abs(balance), g)}
              </strong>
            </div>
            <div className="report-member-card-grid">
              <div><span>{t('বাজার')}</span><b>{fmtMoney(m.purchased, g)}</b></div>
              <div><span>{t('ভাগ')}</span><b>{fmtMoney(m.share, g)}</b></div>
              <div><span>{t('শুরুতে বাকি')}</span><b>{fmtMoney(m.opening_balance, g)}</b></div>
              <div><span>{t('এই মাসের পরিবর্তন')}</span><b>{fmtMoney(m.month_balance, g)}</b></div>
            </div>
            <details className="report-member-more">
              <summary>{t('পরিশোধের বিস্তারিত')}</summary>
              <div><span>{t('পাঠিয়েছেন')}</span><b>{fmtMoney(m.sent, g)}</b></div>
              <div><span>{t('পেয়েছেন')}</span><b>{fmtMoney(m.received, g)}</b></div>
            </details>
          </article>;
        })}
      </div>
      <small className="muted">{t('নোট: পাঠিয়েছেন ও পেয়েছেন—শুধু নিশ্চিত পেমেন্ট। অপেক্ষমাণ পেমেন্ট ব্যালেন্সে যোগ হয়নি।')}</small>
    </section>

    <section className="card section stack">
      <div className="report-section-title"><h2>{t('মাসভিত্তিক বাজারের তুলনা')}</h2><small>{t('শেষ ৬ মাস')}</small></div>
      {trendLoading ? <p className="muted">{t('রিপোর্ট লোড হচ্ছে…')}</p> : trend.length ? <>
        <div className="report-trend-chart">{trend.map(item => <div className="report-trend-column" key={item.month}>
          <strong>{fmtMoney(item.total, g)}</strong>
          <div className="report-trend-track"><i style={{ height: `${Math.max(0, item.total / maxTrend * 100)}%` }} /></div>
          <span>{monthLabel(item.month).split(' ')[0]}</span>
        </div>)}</div>
        {trend.length > 1 && <p className="small muted">{t('সর্বশেষ মাসের বাজার')}: <b>{fmtMoney(trend[5]?.total || 0, g)}</b> · {t('আগের মাসের তুলনায়')}: <b>{fmtMoney((trend[5]?.total || 0) - (trend[4]?.total || 0), g)}</b></p>}
      </> : <p className="muted">{t('এখনও মাসভিত্তিক হিসাব নেই')}</p>}
    </section>

    <section className="card section stack">
      <div className="report-section-title"><h2>{t('দৈনিক খরচের বিশ্লেষণ')}</h2><small>{toBnDigits(daily.length)} {t('দিনে বাজার')}</small></div>
      {daily.length ? <>
        <div className="report-daily-stats">
          <div><span>{t('দৈনিক গড় খরচ')}</span><b>{fmtMoney(Math.round(dailyTotal / Math.max(1, elapsedDays)), g)}</b></div>
          <div><span>{t('সবচেয়ে বেশি খরচের দিন')}</span><b>{dateLabel(peak.date)} · {fmtMoney(peak.total, g)}</b></div>
        </div>
        <div className="report-daily-list">{daily.map(d => <div key={d.date} className="report-daily-row">
          <span>{dateLabel(d.date)}</span><div><i style={{ width: `${d.total / maxDaily * 100}%` }} /></div><b>{fmtMoney(d.total, g)}</b>
        </div>)}</div>
      </> : <p className="muted">{t('এই মাসে দৈনিক খরচের তথ্য নেই।')}</p>}
    </section>

    <section className="card section stack">
      <h2>{t('পেমেন্ট ও অডিট হিস্ট্রি')}</h2>
      <div className="report-audit-summary">
        <span>{t('নিশ্চিত পেমেন্ট')}: <b>{toBnDigits(paymentRows.filter(p => p.status === 'confirmed').length)}</b></span>
        <span>{t('অপেক্ষমাণ')}: <b>{toBnDigits(paymentRows.filter(p => p.status === 'pending').length)}</b></span>
        <span>{t('সংশোধন')}: <b>{toBnDigits(correctionRows.length)}</b></span>
      </div>
      <p className="small muted">{t('বিস্তারিত পেমেন্ট হিস্ট্রি ও নিশ্চিতকরণ হিসাব ট্যাবে দেখুন।')} <a href="#/settlement">{t('হিসাব খুলুন')}</a></p>
      {correctionRows.length ? correctionRows.map(c => <div className="report-audit-row" key={c.id}>
        <div><b>{t(c.kind === 'add' ? 'নতুন বাজার যোগ' : c.kind === 'edit' ? 'বাজার সংশোধন' : 'বাজার মোছা')}</b><small>{c.requested_by_name} · {c.reason || t('কারণ উল্লেখ নেই')}</small></div>
        <div><b>{t(c.status === 'pending' ? 'অপেক্ষায়' : c.status === 'approved' ? 'অনুমোদিত' : 'বাতিল')}</b><small>{c.date || ''}</small></div>
      </div>) : null}
      {closures?.length ? <p className="small muted">{t('বন্ধ দিনের রিপোর্ট')}: {closures.map(c => dateLabel(c.ledger_date)).join(', ')}</p> : null}
    </section>
    <div className="btn-row noprint report-export-actions">
      <button className="btn secondary" type="button" onClick={exportCsv}>{t('CSV ডাউনলোড')}</button>
      <button className="btn secondary" type="button" onClick={() => window.print()}>{t('PDF / প্রিন্ট')}</button>
    </div>
  </div>;
}
