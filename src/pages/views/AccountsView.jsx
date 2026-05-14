import React, { useState } from 'react';
import { useAccounts, useTransactions } from '../../lib/useSupabase';

const fmt = n => new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);

function parsePendingHold(category = '') {
  if (!category.includes('ADMIN_CREDIT')) return null;
  const parts = category.split('|');
  const out = { method: 'Other', holdUntil: '', status: 'RELEASED' };
  parts.forEach((part) => {
    const [k, v] = part.split(':');
    if (k === 'METHOD') out.method = v || 'Other';
    if (k === 'HOLD_UNTIL') out.holdUntil = v || '';
    if (k === 'STATUS') out.status = v || 'RELEASED';
  });
  return out.status === 'PENDING' ? out : null;
}

export default function AccountsView() {
  const { data: accounts, loading } = useAccounts();
  const [selectedId, setSelectedId] = useState(null);
  const { data: txns, loading: txLoading } = useTransactions(selectedId);

  if (loading) return <div className="view-root"><p className="loading-text">Loading accounts…</p></div>;

  if (accounts.length === 0) {
    return (
      <div className="view-root">
        <h2 className="view-title">My Accounts</h2>
        <div className="view-card"><p style={{color:'#888',textAlign:'center',padding:20}}>No accounts found. Please contact your branch to set up an account.</p></div>
      </div>
    );
  }

  return (
    <div className="view-root">
      <h2 className="view-title">My Accounts</h2>
      <div className="acc-cards">
        {accounts.map(a => (
          <div key={a.id} className="acc-card" style={{borderTop:`4px solid ${a.color || '#1565c0'}`}} onClick={()=>setSelectedId(selectedId===a.id?null:a.id)}>
            <div className="acc-card__type">{a.type}</div>
            <div className="acc-card__num">{a.iban || a.account_number || 'N/A'}</div>
            <div className="acc-card__sort">Sort Code: {a.sort_code || 'N/A'}</div>
            <div className="acc-card__bal" style={{color:a.color||'#1565c0'}}>{fmt(a.balance)}</div>
            <div className="acc-card__avail">Available: {fmt(a.available)}</div>
            {a.maturity_date && <div className="acc-card__meta">Rate: {a.interest_rate}% · Matures: {new Date(a.maturity_date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</div>}
            <button className="acc-card__btn" style={{background:a.color||'#1565c0'}}>View Details</button>
          </div>
        ))}
      </div>

      {selectedId && (
        <div className="view-card mt-20">
          <h3 className="view-sub">Recent Transactions — {accounts.find(a=>a.id===selectedId)?.type}</h3>
          {txns.some((t) => parsePendingHold(t.category)) && (
            <div className="alert-success" style={{ marginBottom: 10 }}>
              Some incoming credits are currently pending hold and will be released automatically after the selected period.
            </div>
          )}
          {txLoading ? <p className="loading-text">Loading…</p> : txns.length === 0 ? (
            <p style={{color:'#888',textAlign:'center',padding:16}}>No transactions yet.</p>
          ) : (
            <div className="db-transactions">
              {txns.map(t => {
                const isCredit = t.amount > 0;
                const hold = parsePendingHold(t.category);
                const holdDate = hold?.holdUntil ? new Date(hold.holdUntil) : null;
                return (
                  <div key={t.id} className="db-tx">
                    <div className="db-tx__left">
                      <div className="db-tx__icon" data-type={isCredit ? 'in' : 'out'}>
                        {isCredit ? '↓' : '↑'}
                      </div>
                      <div>
                        <div className="db-tx__name">{t.name}</div>
                        <div className="db-tx__type">
                          Ref: {t.reference || 'N/A'}
                          {hold && (
                            <span style={{ color: '#c62828', display: 'block', marginTop: 2 }}>
                              Pending hold{holdDate && !isNaN(holdDate) ? ` until ${holdDate.toLocaleString('en-GB')}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="db-tx__right">
                      <div className={`db-tx__amount db-tx__amount--${isCredit ? 'in' : 'out'}`}>
                        {isCredit ? '+' : ''}{fmt(t.amount)}
                      </div>
                      <div className="db-tx__date">
                        {new Date(t.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
