import React,{useState} from 'react';
import { useAccounts, useTransactions, useTransfer } from '../../lib/useSupabase';

const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);

export default function TransfersView(){
  const { data: accounts, loading, refetch: refetchAccounts } = useAccounts();
  const { data: txns, refetch: refetchTxns } = useTransactions();
  const { transfer } = useTransfer();
  const [fromIdx,setFromIdx]=useState(0);
  const [toIdx,setToIdx]=useState(1);
  const [amt,setAmt]=useState('');
  const [ref,setRef]=useState('');
  const [sending,setSending]=useState(false);
  const [msg,setMsg]=useState(null);
  const anyRestricted = accounts.some((a) => a.frozen);

  const submit=async(e)=>{
    e.preventDefault();
    if(fromIdx===toIdx||!amt) return;
    if (anyRestricted) {
      setMsg({ type:'error', text:'Transfers are restricted while your account is on hold. Please contact support.' });
      return;
    }
    setSending(true); setMsg(null);
    const { error } = await transfer({
      fromId: accounts[fromIdx].id,
      toId: accounts[toIdx].id,
      amount: amt,
      reference: ref || 'Internal transfer',
    });
    setSending(false);
    if(error) setMsg({type:'error',text:error.message});
    else { setMsg({type:'success',text:`✓ Transfer of ${fmt(parseFloat(amt))} completed!`}); setAmt(''); setRef(''); refetchAccounts(); refetchTxns(); }
  };

  const transferTxns = txns.filter(t=>t.name?.includes('Transfer')).slice(0,5);

  if(loading) return <div className="view-root"><p className="loading-text">Loading…</p></div>;
  if(accounts.length<2) return <div className="view-root"><h2 className="view-title">Transfers</h2><div className="view-card"><p style={{color:'#888',textAlign:'center',padding:20}}>You need at least 2 accounts to make transfers.</p></div></div>;

  return(
    <div className="view-root">
      <h2 className="view-title">Transfers</h2>
      <div className="stats-row">
        {accounts.map(a=>(
          <div key={a.id} className={`stat-card stat-card--${a.type.includes('Checking')?'blue':a.type.includes('ISA')?'green':'purple'}`}>
            <p style={{fontSize:11}}>{a.type} •••{a.account_number?.slice(-4)}</p><strong>{fmt(a.balance)}</strong>
          </div>
        ))}
      </div>
      <div className="view-card mt-20" style={{maxWidth:520}}>
        {anyRestricted && (
          <div style={{background:'#fce4ec',border:'1px solid #ef9a9a',color:'#c62828',borderRadius:6,padding:'10px 14px',fontSize:13,fontWeight:700,marginBottom:14}}>
            Transfers are temporarily restricted because your account is on hold.
          </div>
        )}
        {msg&&<div className={msg.type==='success'?'alert-success':'alert-error'} style={msg.type==='error'?{background:'#fce4ec',border:'1px solid #ef9a9a',color:'#c62828',borderRadius:6,padding:'10px 14px',fontSize:13,fontWeight:600,marginBottom:14}:{}}>{msg.text}</div>}
        <h3 className="view-sub">Transfer Between Accounts</h3>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-field"><label>From Account</label>
            <select className="form-input" value={fromIdx} onChange={e=>setFromIdx(Number(e.target.value))}>
              {accounts.map((a,i)=><option key={a.id} value={i}>{a.type} •••{a.account_number?.slice(-4)} — {fmt(a.balance)}</option>)}
            </select>
          </div>
          <div className="form-field" style={{display:'flex',alignItems:'center',justifyContent:'center',paddingTop:24}}>
            <button type="button" className="swap-btn" onClick={()=>{setFromIdx(toIdx);setToIdx(fromIdx);}}>⇅ Swap</button>
          </div>
          <div className="form-field"><label>To Account</label>
            <select className="form-input" value={toIdx} onChange={e=>setToIdx(Number(e.target.value))}>
              {accounts.map((a,i)=><option key={a.id} value={i}>{a.type} •••{a.account_number?.slice(-4)} — {fmt(a.balance)}</option>)}
            </select>
          </div>
          <div className="form-field"><label>Amount (£)</label><input required type="number" className="form-input" value={amt} onChange={e=>setAmt(e.target.value)} placeholder="0.00" min="0.01" step="0.01"/></div>
          <div className="form-field"><label>Reference (optional)</label><input className="form-input" value={ref} onChange={e=>setRef(e.target.value)} placeholder="e.g. Savings top-up"/></div>
          <div className="form-field" style={{alignSelf:'flex-end'}}><button type="submit" className="btn-primary" style={{width:'100%'}} disabled={sending||fromIdx===toIdx||anyRestricted}>{sending?'Transferring…':'Transfer Now'}</button></div>
        </form>
        {fromIdx===toIdx&&<p style={{color:'#c62828',fontSize:12,marginTop:8}}>⚠ Please select different accounts.</p>}
      </div>
      <div className="view-card mt-20">
        <h3 className="view-sub">Recent Transfers</h3>
        {transferTxns.length===0 ? <p style={{color:'#888',textAlign:'center',padding:16}}>No recent transfers.</p> : (
        <table className="db-table">
          <thead><tr><th>Description</th><th>Reference</th><th>Amount</th><th>Date</th></tr></thead>
          <tbody>{transferTxns.map(t=>(
            <tr key={t.id}>
              <td style={{fontWeight:600}}>{t.name}</td>
              <td style={{color:'#888'}}>{t.reference||'—'}</td>
              <td style={{fontWeight:700,color:t.amount>0?'#2e7d32':'#c62828'}}>{t.amount>0?'+':''}{fmt(t.amount)}</td>
              <td>{new Date(t.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td>
            </tr>
          ))}</tbody>
        </table>
        )}
      </div>
    </div>
  );
}
