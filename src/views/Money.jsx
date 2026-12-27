import React from 'react';
import { formatDay, todayLocal } from '../lib/dates.js';
import { money } from './common.jsx';

const GROUPS = [
  { id: 'dated', title: 'Due on a date', intro: 'In the order the money leaves.', totalLabel: 'Total due on a date' },
  { id: 'undated', title: 'Due, but no charge date given', intro: 'Owed, but the booking does not say when the card is charged.', totalLabel: 'Total with no charge date' },
  { id: 'unclear', title: 'Booked, charge not confirmed', intro: 'The emails give a price but do not say whether the card has been charged. Check a card statement.', totalLabel: 'Total to check' },
  { id: 'paid', title: 'Already charged', intro: 'What the receipts show as paid.', totalLabel: 'Total charged' },
];

const groupOf = (p) => (p.status === 'due' ? (p.date ? 'dated' : 'undated') : p.status);
const usd = (p) => p.usd ?? p.amount;
const sum = (rows) => rows.reduce((n, p) => n + usd(p), 0);
const isRough = (rows) => rows.some((p) => p.approx || p.currency !== 'USD');
const about = (n) => `about $${Math.round(n).toLocaleString('en-US')}`;
const total = (rows) => (isRough(rows) ? about(sum(rows)) : money(sum(rows)));
const byDate = (a, b) => (a.date ?? '').localeCompare(b.date ?? '');
const fullDay = (date) => `${formatDay(date)}, ${date.slice(0, 4)}`;

/** The payment groups that have rows, each sorted by date (undated rows keep file order). */
export const paymentGroups = (payments) => GROUPS
  .map((g) => ({ ...g, rows: payments.filter((p) => groupOf(p) === g.id).sort(byDate) }))
  .filter((g) => g.rows.length);

function Amount({ p }) {
  if (p.currency === 'USD') return <>{p.approx ? about(p.amount) : money(p.amount)}</>;
  return <>{p.currency} {p.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}<div className="dim small">{about(p.usd)}</div></>;
}

export function PaymentTable({ group }) {
  return (
    <div className="tablewrap">
      <table className="table">
        <thead><tr><th>Date</th><th>Charge</th><th>Card</th><th className="num">Amount</th></tr></thead>
        <tbody>
          {group.rows.map((p) => (
            <tr key={p.id}>
              <td data-label="Date">
                {p.when ?? fullDay(p.date)}
                {p.status === 'due' && p.date && p.date < todayLocal() && <> <span className="badge badge--dim">Date passed</span></>}
              </td>
              <td data-label="Charge"><strong>{p.what}</strong><div>{p.note}</div></td>
              <td data-label="Card">{p.card ?? <span className="dim">Not stated</span>}</td>
              <td data-label="Amount" className="num"><Amount p={p} /></td>
            </tr>
          ))}
          <tr className="table__total"><td colSpan={3}><strong>{group.totalLabel}</strong></td><td className="num"><strong>{total(group.rows)}</strong></td></tr>
        </tbody>
      </table>
    </div>
  );
}

export default function Money({ data }) {
  const due = data.payments.filter((p) => p.status === 'due');
  const next = due.filter((p) => p.date && p.date >= todayLocal()).sort(byDate)[0];
  return (
    <section>
      <h1>Money due</h1>
      <p>
        Still to pay on what is booked: <strong>{total(due)}</strong>.
        {next && <> Next: <strong><Amount p={next} /></strong> on {fullDay(next.date)}, {next.what}{next.card ? `, on the ${next.card}` : ''}.</>}
      </p>

      {paymentGroups(data.payments).map((g) => (
        <div key={g.id} className="block">
          <h2>{g.title}</h2>
          <p className="dim">{g.intro}</p>
          <PaymentTable group={g} />
        </div>
      ))}

      <p className="notice">{data.paymentsNote} See the <a href="#/plan">Plan page</a>.</p>
    </section>
  );
}
