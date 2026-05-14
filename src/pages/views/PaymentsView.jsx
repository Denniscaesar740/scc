import React,{useState} from 'react';
import { useAccounts, useTransactions, useSendPayment } from '../../lib/useSupabase';

const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);

export default function PaymentsView(){
  const { data: accounts } = useAccounts();
  const { data: recentTxns, loading: txLoading, refetch: refetchTxns } = useTransactions();
  const { sendPayment } = useSendPayment();
  const [tab,setTab]=useState('make');
  const [form,setForm]=useState({accountIdx:0,payee:'',account:'',sortcode:'',amount:'',ref:'',date:''});
  const [sending,setSending]=useState(false);
  const [msg,setMsg]=useState(null);
  const anyRestricted = accounts.some((a) => a.frozen);

  const submit=async(e)=>{
    e.preventDefault();
    if(!form.payee||!form.amount) return;
    if (anyRestricted) {
      setMsg({ type:'error', text:'Payments are restricted while your account is on hold. Please contact support.' });
      return;
    }
    setSending(true); setMsg(null);
    const fromAccount = accounts[form.accountIdx];
    if(!fromAccount){ setMsg({type:'error',text:'Select an account'}); setSending(false); return; }
    const { error } = await sendPayment({
      fromAccountId: fromAccount.id,
      payee: form.payee,
      accountNumber: form.account,
      sortCode: form.sortcode,
      amount: form.amount,
      reference: form.ref,
      paymentDate: form.date || undefined,
    });
    setSending(false);
    if(error) setMsg({type:'error',text:error.message});
    else { setMsg({type:'success',text:'✓ Payment sent successfully!'}); setForm({accountIdx:0,payee:'',account:'',sortcode:'',amount:'',ref:'',date:''}); refetchTxns(); }
  };

  const sentTxns = recentTxns.filter(t=>t.amount<0).slice(0,10);

  return(
    <div className="view-root">
      <h2 className="view-title">Payments</h2>
      <div className="view-tabs">
        {['make','recent'].map(t=>(
          <button key={t} className={`db-tab${tab===t?' db-tab--active':''}`} onClick={()=>setTab(t)}>
            {t==='make'?'Make Payment':'Recent Payments'}
          </button>
        ))}
      </div>
      {tab==='make'&&(
        <div className="view-card mt-20">
          {anyRestricted && (
            <div style={{background:'#fce4ec',border:'1px solid #ef9a9a',color:'#c62828',borderRadius:6,padding:'10px 14px',fontSize:13,fontWeight:700,marginBottom:14}}>
              Payments are temporarily restricted because your account is on hold.
            </div>
          )}
          {msg&&<div className={msg.type==='success'?'alert-success':'alert-error'} style={msg.type==='error'?{background:'#fce4ec',border:'1px solid #ef9a9a',color:'#c62828',borderRadius:6,padding:'10px 14px',fontSize:13,fontWeight:600,marginBottom:14}:{}}>{msg.text}</div>}
          <h3 className="view-sub">New Payment</h3>
          <form className="form-grid" onSubmit={submit}>
            <div className="form-field"><label>Pay From</label>
              <select className="form-input" value={form.accountIdx} onChange={e=>setForm({...form,accountIdx:Number(e.target.value)})}>
                {accounts.map((a,i)=><option key={a.id} value={i}>{a.type} •••{a.account_number?.slice(-4)} — {fmt(a.balance)}</option>)}
              </select>
            </div>
            <div className="form-field"><label>Payee Name</label><input required className="form-input" value={form.payee} onChange={e=>setForm({...form,payee:e.target.value})} placeholder="Full name"/></div>
            <div className="form-field"><label>Account Number</label><input required className="form-input" value={form.account} onChange={e=>setForm({...form,account:e.target.value})} placeholder="12345678"/></div>
            <div className="form-field"><label>Sort Code</label><input required className="form-input" value={form.sortcode} onChange={e=>setForm({...form,sortcode:e.target.value})} placeholder="00-00-00"/></div>
            <div className="form-field"><label>Amount (£)</label><input required type="number" className="form-input" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00" min="0.01" step="0.01"/></div>
            <div className="form-field"><label>Reference</label><input className="form-input" value={form.ref} onChange={e=>setForm({...form,ref:e.target.value})} placeholder="Invoice #"/></div>
            <div className="form-field"><label>Payment Date</label><input type="date" className="form-input" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
            <div className="form-field" style={{alignSelf:'flex-end'}}><button type="submit" className="btn-primary" style={{width:'100%'}} disabled={sending || anyRestricted}>{sending?'Sending…':'Send Payment'}</button></div>
          </form>
        </div>
      )}
      {tab==='recent'&&(
        <div className="view-card mt-20">
          {txLoading ? <p className="loading-text">Loading…</p> : sentTxns.length===0 ? <p style={{color:'#888',textAlign:'center',padding:16}}>No recent payments.</p> : (
          <table className="db-table">
            <thead><tr><th>Payee</th><th>Reference</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>{sentTxns.map(r=>(
              <tr key={r.id}>
                <td style={{fontWeight:600}}>{r.name}</td><td style={{color:'#888'}}>{r.reference||'—'}</td>
                <td style={{fontWeight:700,color:'#c62828'}}>{fmt(r.amount)}</td>
                <td>{new Date(r.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td>
              </tr>
            ))}</tbody>
          </table>
          )}
        </div>
      )}
    </div>
  );
}
