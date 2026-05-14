import React,{useState} from 'react';
import { useStandingOrders } from '../../lib/useSupabase';

const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);

export default function OrdersView(){
  const { data: orders, loading, addOrder, cancelOrder } = useStandingOrders();
  const [tab,setTab]=useState('standing');
  const [form,setForm]=useState({payee:'',amount:'',frequency:'Monthly',next_date:''});
  const [showForm,setShowForm]=useState(false);
  const [saving,setSaving]=useState(false);

  const add=async()=>{
    if(!form.payee||!form.amount)return;
    setSaving(true);
    await addOrder({ payee:form.payee, reference:'New Order', amount:parseFloat(form.amount), frequency:form.frequency, next_date:form.next_date||null, status:'Active' });
    setForm({payee:'',amount:'',frequency:'Monthly',next_date:''});setShowForm(false);setSaving(false);
  };

  if(loading) return <div className="view-root"><p className="loading-text">Loading orders…</p></div>;

  return(
    <div className="view-root">
      <h2 className="view-title">Orders</h2>
      <div className="view-tabs">
        {['standing','direct'].map(t=>(
          <button key={t} className={`db-tab${tab===t?' db-tab--active':''}`} onClick={()=>setTab(t)}>
            {t==='standing'?'Standing Orders':'Direct Debits'}
          </button>
        ))}
      </div>
      {tab==='standing'&&(
        <>
          <div className="view-header mt-20">
            <h3 className="view-sub">Standing Orders</h3>
            <button className="btn-primary" onClick={()=>setShowForm(!showForm)}>+ New Order</button>
          </div>
          {showForm&&(
            <div className="view-card mt-12">
              <div className="form-grid">
                <div className="form-field"><label>Payee Name</label><input className="form-input" value={form.payee} onChange={e=>setForm({...form,payee:e.target.value})} placeholder="Recipient name"/></div>
                <div className="form-field"><label>Amount (£)</label><input type="number" className="form-input" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00"/></div>
                <div className="form-field"><label>Frequency</label>
                  <select className="form-input" value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}>
                    {['Weekly','Monthly','Quarterly','Annually'].map(f=><option key={f}>{f}</option>)}
                  </select>
                </div>
                <div className="form-field"><label>Start Date</label><input type="date" className="form-input" value={form.next_date} onChange={e=>setForm({...form,next_date:e.target.value})}/></div>
              </div>
              <div style={{display:'flex',gap:10,marginTop:12}}>
                <button className="btn-primary" onClick={add} disabled={saving}>{saving?'Creating…':'Create Order'}</button>
                <button className="btn-outline" onClick={()=>setShowForm(false)}>Cancel</button>
              </div>
            </div>
          )}
          <div className="view-card mt-12">
            {orders.length===0 ? <p style={{color:'#888',textAlign:'center',padding:16}}>No standing orders yet.</p> : (
            <table className="db-table">
              <thead><tr><th>Payee</th><th>Reference</th><th>Amount</th><th>Frequency</th><th>Next Date</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{orders.map(o=>(
                <tr key={o.id}>
                  <td style={{fontWeight:600}}>{o.payee}</td><td style={{color:'#888'}}>{o.reference||'—'}</td>
                  <td style={{fontWeight:700}}>{fmt(o.amount)}</td><td>{o.frequency}</td>
                  <td>{o.next_date ? new Date(o.next_date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : 'TBC'}</td>
                  <td><span className="badge" style={{background:o.status==='Active'?'#e8f5e9':'#fce4ec',color:o.status==='Active'?'#2e7d32':'#c62828'}}>{o.status}</span></td>
                  <td>{o.status==='Active'&&<button className="btn-sm btn-sm--danger" onClick={()=>cancelOrder(o.id)}>Cancel</button>}</td>
                </tr>
              ))}</tbody>
            </table>
            )}
          </div>
        </>
      )}
      {tab==='direct'&&(
        <div className="view-card mt-20">
          <p style={{fontSize:12,color:'#888',marginBottom:12}}>Direct debits are set up by organisations with your authorisation. Contact the company directly to cancel.</p>
          <p style={{color:'#888',textAlign:'center',padding:16}}>No direct debits found.</p>
        </div>
      )}
    </div>
  );
}
