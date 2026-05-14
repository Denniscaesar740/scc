import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccounts, useTransactions } from '../../lib/useSupabase';

const fmt = (n) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n);

export default function eStatementsView() {
  const navigate = useNavigate();
  const [filter,setFilter]=useState('All');
  const [year,setYear]=useState('2026');
  const [msg,setMsg]=useState('');

  const { data: accounts } = useAccounts();
  const { data: txns } = useTransactions();

  const accountOptions = useMemo(() => {
    const names = Array.from(new Set((accounts || []).map((a) => a.type).filter(Boolean)));
    return ['All', ...names];
  }, [accounts]);

  const [availableYears, setAvailableYears] = useState(['All']);
  useEffect(() => {
    const years = Array.from(
      new Set((txns || []).map((t) => (t.created_at ? new Date(t.created_at).getFullYear() : null)).filter(Boolean))
    ).sort((a, b) => b - a);
    setAvailableYears(['All', ...years.map(String)]);
    if (year !== 'All' && years.length > 0 && !years.includes(Number(year))) {
      setYear('All');
    }
  }, [txns]); // eslint-disable-line react-hooks/exhaustive-deps

  const statements = useMemo(() => {
    // Derive statement-like rows from real transactions grouped by month/account.
    const byKey = new Map();
    const accById = new Map((accounts || []).map((a) => [a.id, a]));

    (txns || []).forEach((t) => {
      const dt = t.created_at ? new Date(t.created_at) : null;
      if (!dt || Number.isNaN(dt.getTime())) return;
      const y = dt.getFullYear();
      const m = dt.getMonth(); // 0-based
      const accountId = t.account_id || 'unknown';
      const key = `${accountId}:${y}:${m}`;
      const acc = accById.get(accountId);
      const accountName = acc?.type || 'Account';
      const period = dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

      if (!byKey.has(key)) {
        byKey.set(key, {
          id: key,
          period,
          account: accountName,
          year: String(y),
          credits: 0,
          debits: 0,
          txns: 0,
        });
      }
      const row = byKey.get(key);
      const amt = Number(t.amount || 0);
      if (amt >= 0) row.credits += amt;
      else row.debits += Math.abs(amt);
      row.txns += 1;
    });

    return Array.from(byKey.values()).sort((a, b) => {
      // Sort newest first by year/month inferred from period string is unreliable; keep stable by id fallback.
      return String(b.id).localeCompare(String(a.id));
    });
  }, [accounts, txns]);

  const shown = statements.filter((s) => (filter === 'All' || s.account === filter) && (year === 'All' || s.year === year));

  const downloadStatement = (s) => {
    const content = [
      `Statement: ${s.period}`,
      `Account: ${s.account}`,
      `Credits: ${fmt(s.credits)}`,
      `Debits: ${fmt(s.debits)}`,
      `Transactions: ${s.txns}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statement-${s.period.replace(/\s+/g, '-').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMsg(`Downloaded statement for ${s.period} (${s.account}).`);
  };

  const emailStatements = () => {
    window.location.href = 'mailto:?subject=Statement delivery request&body=Please enable emailed statements for my account.';
  };
  return(
    <div className="view-root">
      <h2 className="view-title">eStatements</h2>
      {msg && <div className="alert-success">{msg}</div>}
      <div className="view-card">
        <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
          <div className="form-field" style={{margin:0,minWidth:200}}>
            <label>Account</label>
            <select className="form-input" value={filter} onChange={e=>setFilter(e.target.value)}>
              {accountOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{margin:0}}>
            <label>Year</label>
            <select className="form-input" value={year} onChange={e=>setYear(e.target.value)}>
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="view-card mt-20">
        <table className="db-table">
          <thead><tr><th>Period</th><th>Account</th><th>Credits</th><th>Debits</th><th>Transactions</th><th>Download</th></tr></thead>
          <tbody>{shown.map(s=>(
            <tr key={s.id}>
              <td style={{fontWeight:600}}>{s.period}</td>
              <td>{s.account}</td>
              <td style={{color:'#2e7d32',fontWeight:700}}>+{fmt(s.credits)}</td>
              <td style={{color:'#c62828',fontWeight:700}}>-{fmt(s.debits)}</td>
              <td style={{textAlign:'center'}}>{s.txns}</td>
              <td>
                <button className="btn-sm" onClick={()=>downloadStatement(s)}>
                  ↓ PDF
                </button>
              </td>
            </tr>
          ))}</tbody>
        </table>
        {shown.length===0&&<p style={{textAlign:'center',color:'#aaa',padding:20}}>No statements found for the selected filters.</p>}
      </div>
      <div className="view-card mt-20">
        <h3 className="view-sub">Go Paperless</h3>
        <p style={{color:'#555',fontSize:13,lineHeight:1.7}}>You are currently enrolled in eStatements. Your statements are securely stored for 7 years. You can download them any time in PDF format.</p>
        <div style={{display:'flex',gap:10,marginTop:12}}>
          <button className="btn-primary" onClick={emailStatements}>Email Statements</button>
          <button className="btn-outline" onClick={()=>navigate('/dashboard')}>Manage Delivery Preferences</button>
        </div>
      </div>
    </div>
  );
}
