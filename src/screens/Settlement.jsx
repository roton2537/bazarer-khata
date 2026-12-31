import React, { useMemo, useState } from 'react';
import { t } from '../lib/language.js';
import { useStore } from '../store.jsx';
import { Header, Empty } from './parts.jsx';
import { fmtMoney, dayLabel, todayDhaka, monthOf, monthLabel, toBnDigits } from '../lib/format.js';
import { Btn, Tag, useAction, useToast, useConfirm } from '../ui.jsx';
import { rpc } from '../lib/supabase.js';
import { PaySheet, AdjustSheet, SettlementCards } from './Report.jsx';

const PAY_STATUS = {
  pending: ['amber', 'নিশ্চিতের অপেক্ষায়'],
  confirmed: ['', 'নিশ্চিত'],
  rejected: ['red', 'প্রাপক পাননি বলেছেন'],
  cancelled: ['gray', 'বাতিল'],
  expired: ['gray', 'অনিশ্চিত থেকে গেছে'],
};

export default function Settlement() {
  const s = useStore();
  const g = s.group;
  const rep = s.data.report;
  const meId = s.me?.id;
  const finalized = rep.status === 'finalized';
  const today = todayDhaka();
  const canPay = !finalized && s.month <= monthOf(today) && !!s.me;
  const [paySheet, setPaySheet] = useState(null);
  const [adjSheet, setAdjSheet] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busy, run] = useAction();
  const [ask, confirmNode] = useConfirm();
  const toast = useToast();
  const payments = rep.payments || [];
  const settlements = rep.settlements || [];
  const pendingIncoming = payments.filter(p => p.status === 'pending' && p.to === meId);
  const pendingOutgoing = payments.filter(p => p.status === 'pending' && p.from === meId);
  const myOwe = settlements.filter(x => x.from === meId).reduce((sum, x) => sum + x.amount, 0);
  const myReceive = settlements.filter(x => x.to === meId).reduce((sum, x) => sum + x.amount, 0);
  const pendingSent = pendingOutgoing.reduce((sum, p) => sum + p.amount, 0);
  const pendingReceived = pendingIncoming.reduce((sum, p) => sum + p.amount, 0);
  const totalDue = settlements.reduce((sum, x) => sum + x.amount, 0);
  const openingRows = (rep.members || []).filter(m => Number(m.opening_balance || 0) !== 0);
  const hasPendingFinalizeItems = Number(rep.pending_payments || 0) > 0 || Number(rep.pending_corrections || 0) > 0;
  const meta = id => s.data.paymentMeta?.[id] || {};

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return payments.filter(p => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      const note = meta(p.id).note || '';
      return [p.from_name, p.to_name, note].some(v => String(v || '').toLocaleLowerCase().includes(q));
    });
  }, [payments, filter, search, s.data.paymentMeta]);

  const finalizeMonth = async () => {
    const pendingText = hasPendingFinalizeItems
      ? `\n\n${Number(rep.pending_payments || 0)} ${t('টি অপেক্ষমাণ পেমেন্ট')} এবং ${Number(rep.pending_corrections || 0)} ${t('টি সংশোধনের অনুরোধ')} চূড়ান্ত করার সময় যথাক্রমে Expired ও Rejected হবে; এগুলো হিসাব থেকে বাদ থাকবে।`
      : '';
    if (!await ask({ title: `${monthLabel(s.month)} ${t('মাসের হিসাব চূড়ান্ত করবেন?')}`, body: t('চূড়ান্ত রিপোর্ট স্থায়ী হবে। বাকি টাকা পরের মাসের Opening Balance হবে।') + pendingText, confirmText: t('চূড়ান্ত করুন') })) return;
    run(async () => {
      const result = await rpc('finalize_month', { p_group: s.gid, p_month: s.month, p_force: hasPendingFinalizeItems });
      if (!result?.ok) throw new Error(t('মাস চূড়ান্ত করা যায়নি। অপেক্ষমাণ আইটেমগুলো আবার দেখুন।'));
      await s.reloadGroup();
    }, t('মাস চূড়ান্ত হয়েছে। বকেয়া পরের মাসে Carry Forward হবে।'));
  };
  const signedBalance = amount => amount === 0 ? fmtMoney(0, g) : `${amount < 0 ? t('দিতে হবে') : t('পাবেন')} · ${fmtMoney(Math.abs(amount), g)}`;
  const payAct = (fn, id, msg) => run(async () => {
    await rpc(fn, { p_id: id });
    await s.reloadGroup();
  }, msg);

  const shareSummary = async () => {
    const lines = [
      `${g.name} — ${monthLabel(s.month)}`,
      `${t('মোট বাকি')}: ${fmtMoney(totalDue, g)}`,
      ...settlements.map(x => `• ${x.from_name} → ${x.to_name}: ${fmtMoney(x.amount, g)}`),
      ...pendingIncoming.map(p => `${t('আপনার কাছে নিশ্চিতের অপেক্ষায়')}: ${p.from_name} · ${fmtMoney(p.amount, g)}`),
    ];
    const summary = lines.join('\\n');
    try {
      if (navigator.share) await navigator.share({ title: t('দেনা-পাওনার সারাংশ'), text: summary });
      else { await navigator.clipboard.writeText(summary); toast(t('সারাংশ কপি হয়েছে।')); }
    } catch (e) { if (e?.name !== 'AbortError') toast(t('শেয়ার করা যায়নি।'), true); }
  };

  const counts = {
    all: payments.length,
    pending: payments.filter(p => p.status === 'pending').length,
    confirmed: payments.filter(p => p.status === 'confirmed').length,
    rejected: payments.filter(p => p.status === 'rejected').length,
  };

  return (
    <>
      <Header title={t('দেনা-পাওনা ও পরিশোধ')} />
      {rep.previous_month_has_activity && !rep.previous_month_finalized && <div className="banner amber section">
        {monthLabel(rep.unfinalized_month || rep.previous_month)} {t('মাসের হিসাব এখনো চূড়ান্ত হয়নি। আগের মাস Finalize করলে তার বকেয়া এখানে যুক্ত হবে।')}
      </div>}

}

      {(rep.previous_month_finalized || openingRows.length > 0) && <section className="section card settlement-carry">
        <div className="report-section-title"><h2>{t('আগের মাস থেকে Carry Forward')}</h2><small>{rep.carry_source_month ? monthLabel(rep.carry_source_month) : (rep.previous_month ? monthLabel(rep.previous_month) : '')}</small></div>
        {openingRows.length ? <div className="settlement-carry-list">
          {openingRows.map(m => <div className="settlement-carry-row" key={m.id}>
            <b>{m.name}</b>
            <div><span>{t('আগের বকেয়া')}</span><strong>{signedBalance(Number(m.opening_balance || 0))}</strong></div>
            <div><span>{t('এই মাসের পরিবর্তন')}</span><strong>{signedBalance(Number(m.month_balance || 0))}</strong></div>
            <div><span>{t('বর্তমান মোট বাকি')}</span><strong>{signedBalance(Number(m.balance || 0))}</strong></div>
          </div>)}
        </div> : <p className="small muted">{t('আগের মাস থেকে কোনো বকেয়া Carry Forward হয়নি।')}</p>}
        <p className="small muted">{t('আগের মাসের কেনাকাটা পুনরায় যোগ করা হয় না; শুধু বকেয়া ব্যালেন্স বহন করা হয়।')}</p>
      </section>}

      <section className="card settlement-hero">
        <div className="settlement-hero-top">
          <div><span>{t('মোট বাকি (আগের বকেয়াসহ)')}</span><strong>{fmtMoney(totalDue, g)}</strong></div>
          <Tag kind={finalized ? '' : 'amber'}>{finalized ? t('চূড়ান্ত') : t('চলমান হিসাব')}</Tag>
        </div>
        <div className="settlement-personal-grid">
          <div><span>{t('আমাকে দিতে হবে')}</span><strong>{fmtMoney(myOwe, g)}</strong></div>
          <div><span>{t('আমি পাব')}</span><strong>{fmtMoney(myReceive, g)}</strong></div>
          <div><span>{t('আমার পাঠানো অপেক্ষায়')}</span><strong>{fmtMoney(pendingSent, g)}</strong></div>
          <div><span>{t('আমার কাছে অপেক্ষায়')}</span><strong>{fmtMoney(pendingReceived, g)}</strong></div>
        </div>
        <p className="small muted">{t('অপেক্ষমাণ পরিশোধ প্রাপক নিশ্চিত না করা পর্যন্ত বাকি হিসাব থেকে কমবে না।')}</p>
        <div className="btn-row noprint">
          <button className="btn small secondary" onClick={shareSummary}>{t('সারাংশ শেয়ার করুন')}</button>
          {canPay && <button className="btn small" onClick={() => setPaySheet({})}>{t('+ পরিশোধ লিখুন')}</button>}
        </div>
      </section>

      {(pendingIncoming.length > 0 || pendingOutgoing.length > 0) && (
        <section className="section settlement-attention">
          <h2>{t('আপনার করণীয়')}</h2>
          {pendingIncoming.length > 0 && <div className="card settlement-attention-card">
            <b>{t('আপনার কাছে নিশ্চিতের অপেক্ষায়')} · {toBnDigits(pendingIncoming.length)}</b>
            {pendingIncoming.map(p => <div className="item" key={p.id}>
              <div className="row between"><span>{p.from_name} → {t('আপনি')}</span><strong className="amt">{fmtMoney(p.amount, g)}</strong></div>
              <small className="muted">{meta(p.id).note || dayLabel(new Date(p.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }))}</small>
              {!finalized && <div className="btn-row">
                <Btn busy={busy} className="small" onClick={() => payAct('confirm_payment', p.id, t('নিশ্চিত করা হয়েছে।'))}>{t('হ্যাঁ, পেয়েছি')}</Btn>
                <Btn busy={busy} className="small danger secondary" onClick={() => payAct('reject_payment', p.id, t('জানানো হয়েছে।'))}>{t('পাইনি')}</Btn>
              </div>}
            </div>)}
          </div>}
          {pendingOutgoing.length > 0 && <div className="card settlement-attention-card">
            <b>{t('আপনার পাঠানো অপেক্ষায়')} · {toBnDigits(pendingOutgoing.length)}</b>
            {pendingOutgoing.map(p => <div className="item" key={p.id}>
              <div className="row between"><span>{t('আপনি')} → {p.to_name}</span><strong className="amt">{fmtMoney(p.amount, g)}</strong></div>
              <small className="muted">{meta(p.id).note || dayLabel(new Date(p.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }))}</small>
              {!finalized && <div className="btn-row">
                <Btn busy={busy} className="small secondary" onClick={() => payAct('remind_payment', p.id, `${p.to_name}-কে মনে করানো হয়েছে।`)}>{t('মনে করিয়ে দিন')}</Btn>
                <Btn busy={busy} className="small danger secondary" onClick={() => payAct('cancel_payment', p.id, t('বাতিল করা হয়েছে।'))}>{t('লেখাটি বাতিল করুন')}</Btn>
              </div>}
            </div>)}
          </div>}
        </section>
      )}

      <section className="section">
        <div className="report-section-title"><h2>{t('কে কাকে কত দেবেন')}</h2><small>{t('পরিশোধের সংখ্যা')} · {toBnDigits(settlements.length)}</small></div>
        {settlements.length ? <SettlementCards settlements={settlements} group={g} meId={meId} canPay={canPay} onPay={setPaySheet} /> :
          <div className="card"><Empty icon="report" title={rep.members?.length && rep.total ? t('সবার হিসাব মিটেছে ✓') : t('এখনও কোনো দেনা-পাওনা নেই')} /></div>}
      </section>

      <section className="section">
        <div className="report-section-title"><h2>{t('পেমেন্ট হিস্ট্রি')}</h2><small>{toBnDigits(payments.length)}</small></div>
        {canPay && <div className="btn-row noprint"><button className="btn secondary" onClick={() => setPaySheet({})}>{t('+ অন্য পরিশোধ লিখুন')}</button></div>}
        {payments.length > 0 ? <div className="card settlement-history">
          <input className="settlement-search" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t('সদস্য বা নোট খুঁজুন')} aria-label={t('সদস্য বা নোট খুঁজুন')} />
          <div className="settlement-filters" role="group" aria-label={t('পেমেন্ট ফিল্টার')}>
            {['all','pending','confirmed','rejected'].map(key => <button type="button" key={key} aria-pressed={filter === key} className={filter === key ? 'on' : ''} onClick={() => setFilter(key)}>
              {t(({all:'সব',pending:'অপেক্ষায়',confirmed:'নিশ্চিত',rejected:'প্রত্যাখ্যাত'})[key])} <span>{toBnDigits(counts[key])}</span>
            </button>)}
          </div>
          {filteredPayments.length ? filteredPayments.map(p => {
            const [kind, label] = PAY_STATUS[p.status] || ['gray', p.status];
            return <div className="item settlement-payment-row" key={p.id}>
              <div className="row between settlement-payment-top">
                <div className="grow break"><b>{p.from_name}</b> → <b>{p.to_name}</b>
                  {meta(p.id).note && meta(p.id).kind !== 'adjustment' && <div className="small muted">{t('নোট')}: {meta(p.id).note}</div>}
                  {meta(p.id).kind === 'adjustment' && <div className="small muted">{t('সমন্বয়')}: {meta(p.id).note}</div>}
                  <div className="small muted">{dayLabel(new Date(p.created_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }))}</div>
                </div>
                <div className="settlement-payment-amount"><strong className="amt">{fmtMoney(p.amount, g)}</strong><Tag kind={kind}>{t(label)}</Tag></div>
              </div>
              {p.status === 'pending' && p.to === meId && !finalized && <div className="btn-row">
                <Btn busy={busy} className="small" onClick={() => payAct('confirm_payment', p.id, t('নিশ্চিত করা হয়েছে।'))}>{t('হ্যাঁ, পেয়েছি')}</Btn>
                <Btn busy={busy} className="small danger secondary" onClick={() => payAct('reject_payment', p.id, t('জানানো হয়েছে।'))}>{t('পাইনি')}</Btn>
              </div>}
              {p.status === 'pending' && p.from === meId && !finalized && <div className="btn-row">
                <Btn busy={busy} className="small secondary" onClick={() => payAct('remind_payment', p.id, `${p.to_name}-কে মনে করানো হয়েছে।`)}>{t('মনে করিয়ে দিন')}</Btn>
                <Btn busy={busy} className="small danger secondary" onClick={() => payAct('cancel_payment', p.id, t('বাতিল করা হয়েছে।'))}>{t('লেখাটি বাতিল করুন')}</Btn>
              </div>}
            </div>;
          }) : <div className="empty small muted">{t('এই ফিল্টারে কোনো পরিশোধ নেই।')}</div>}
        </div> : <div className="card"><Empty icon="report" title={t('এখনও কোনো পরিশোধ লেখা হয়নি')} /></div>}
      </section>

      {s.isAdmin && !finalized && s.month === monthOf(today) && <section className="section noprint">
        <h2>{t('সমন্বয় ভুক্তি')}</h2>
        <p className="small muted">{t('চূড়ান্ত হয়ে যাওয়া আগের মাসের ভুল সরাসরি বদলানো যায় না। এখানে চলতি মাসে একটি নিশ্চিত সমন্বয় যোগ করে দুজনের হিসাব শুধরে নিন।')}</p>
        <button className="btn secondary" disabled={s.data.members.filter(m => !m.left_on).length < 2} onClick={() => setAdjSheet(true)}>{t('+ সমন্বয় যোগ করুন')}</button>
      </section>}

      {s.isAdmin && <section className="section card settlement-finalize-card noprint" aria-labelledby="monthly-finalize-title">
        <div className="report-section-title">
          <h2 id="monthly-finalize-title">{t('মাস চূড়ান্ত ও বকেয়া Carry Forward')}</h2>
          <Tag kind={s.month < monthOf(today) && !finalized ? 'amber' : finalized ? '' : 'gray'}>
            {finalized ? t('চূড়ান্ত') : s.month < monthOf(today) ? t('চূড়ান্ত করার জন্য প্রস্তুত') : s.month === monthOf(today) ? t('মাস শেষ হলে উপলভ্য') : t('ভবিষ্যৎ মাস')}
          </Tag>
        </div>
        {finalized ? <>
          <p className="small muted">{t('এই মাসের হিসাব ইতিমধ্যে চূড়ান্ত হয়েছে।')}</p>
        </> : s.month < monthOf(today) ? <>
          <p className="small muted">{t('মাসের রিপোর্ট স্থায়ীভাবে সংরক্ষণ হবে। চূড়ান্ত পাওনা-দেনা পরের মাসের Opening Balance হবে। আগে সব পেমেন্ট নিশ্চিত বা নিষ্পত্তি করুন।')}</p>
          {hasPendingFinalizeItems && <p className="small muted">{t('অপেক্ষমাণ আইটেম আছে। Force Finalize করলে পেমেন্ট Expired এবং সংশোধন Rejected হবে।')}</p>}
          <Btn busy={busy} onClick={finalizeMonth}>{t('মাস চূড়ান্ত করুন ও বকেয়া বহন করুন')}</Btn>
        </> : s.month === monthOf(today) ? <>
          <p className="small muted">{t('চলতি মাসের হিসাব মাস শেষ হওয়ার পর চূড়ান্ত করা যাবে। এখনো কোনো তথ্য পরিবর্তন করা হবে না।')}</p>
          <Btn disabled>{t('মাস শেষ হলে চূড়ান্ত করুন')}</Btn>
        </> : <>
          <p className="small muted">{t('ভবিষ্যৎ মাস এখনো চূড়ান্ত করা যাবে না।')}</p>
          <Btn disabled>{t('মাস চূড়ান্ত করা যাবে না')}</Btn>
        </>}
      </section>}

      {finalized && rep.pending_payments > 0 && <div className="banner" style={{ marginTop: 16 }}>{t('এই মাস চূড়ান্ত হওয়ার সময় কিছু পরিশোধ নিশ্চিত হয়নি। সেগুলো হিসাবে ধরা হয়নি।')}</div>}
      {paySheet && <PaySheet init={paySheet} onClose={() => setPaySheet(null)} />}
      {adjSheet && <AdjustSheet onClose={() => setAdjSheet(false)} />}
      {confirmNode}
    </>
  );
}
