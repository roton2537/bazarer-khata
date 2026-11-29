import React from 'react';
import { t } from '../lib/language.js';
import { fmtMoney } from '../lib/format.js';

export default function MemberTransfers({ transfers, memberId, group, onPay }) {
  return <ul className="member-transfers">
    {transfers.map((transfer) => {
      const outgoing = transfer.from === memberId;
      return <li key={transfer.from + ':' + transfer.to}>
        <div>
          <small>{outgoing ? t("যাঁকে দেবেন") : t("যাঁর কাছ থেকে পাবেন")}</small>
          <b>{outgoing ? transfer.to_name : transfer.from_name}</b>
        </div>
        <strong>{fmtMoney(transfer.amount, group)}</strong>
        {outgoing && onPay && <button className="btn small noprint"
          onClick={() => onPay({ to: transfer.to, amount: transfer.amount })}>
          {t("পরিশোধ লিখুন")}
        </button>}
      </li>;
    })}
  </ul>;
}
