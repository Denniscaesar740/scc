import React,{useState} from 'react';
import { useBills } from '../../lib/useSupabase';

const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
const statusColor={Scheduled:'#1565c0',Paid:'#2e7d32',Overdue:'#c62828'};

export default function BillsView(){
  const { data: bills, loading, addBill, payBill } = useBills();
  const [show,setShow]=useState(false);
  const [form,setForm]=useState({payee:'',amount:'',due_date:'',category:'Utilities'});
  const [saving,setSaving]=useState(false);

  const add=async()=>{
    if(!form.payee||!form.amount||!form.due_date)return;
    setSaving(true);
    await addBill({ payee:form.payee, category:form.category, amount:parseFloat(form.amount), due_date:form.due_date, status:'Scheduled', reference:'BILL-'+Date.now() });
    setForm({payee:'',amount:'',due_date:'',category:'Utilities'});setShow(false);setSaving(false);
  };

  const handlePay=async(id)=>{
    await payBill(id);
  };

  if(loading) return <div className="view-root"><p className="loading-text">Loading bills…</p></div>;

  return(
    <div className="view-root">
      <div className="view-header">
        <h2 className="view-title">Bills</h2>
        <button className="btn-primary" onClick={()=>setShow(!show)}>+ Add Bill</button>
      </div>
      <div className="stats-row">
        <div className="stat-card stat-card--blue"><p>Total Due This Month</p><strong>{fmt(bills.filter(b=>b.status==='Scheduled').reduce((s,b)=>s+Number(b.amount),0))}</strong></div>
        <div className="stat-card stat-card--green"><p>Bills Paid</p><strong>{bills.filter(b=>b.status==='Paid').length}</strong></div>
        <div className="stat-card stat-card--orange"><p>Pending</p><strong>{bills.filter(b=>b.status==='Scheduled').length}</strong></div>
      </div>
      {show&&(
        <div className="view-card mt-20">
          <h3 className="view-sub">New Bill / Payee</h3>
          <div className="form-grid">
            <div className="form-field"><label>Payee Name</label><input className="form-input" value={form.payee} onChange={e=>setForm({...form,payee:e.target.value})} placeholder="e.g. Virgin Media"/></div>
            <div className="form-field"><label>Amount (£)</label><input type="number" className="form-input" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="45.00"/></div>
            <div className="form-field"><label>Due Date</label><input type="date" className="form-input" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})}/></div>
            <div className="form-field"><label>Category</label>
              <select className="form-input" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                {['Utilities','Telecom','Government','Entertainment','Insurance','Other'].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{display:'flex',gap:10,marginTop:12}}>
            <button className="btn-primary" onClick={add} disabled={saving}>{saving?'Saving…':'Save Bill'}</button>
            <button className="btn-outline" onClick={()=>setShow(false)}>Cancel</button>
          </div>
        </div>
      )}
      <div className="view-card mt-20">
        {bills.length===0 ? <p style={{color:'#888',textAlign:'center',padding:20}}>No bills yet. Click "+ Add Bill" to create one.</p> : (
        <table className="db-table">
          <thead><tr><th>Payee</th><th>Category</th><th>Amount</th><th>Due Date</th><th>Reference</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{bills.map(b=>(
            <tr key={b.id}>
              <td style={{fontWeight:600}}>{b.payee}</td>
              <td><span className="badge badge--gray">{b.category}</span></td>
              <td style={{fontWeight:700}}>{fmt(b.amount)}</td>
              <td>{b.due_date ? new Date(b.due_date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '—'}</td>
              <td style={{fontSize:11,color:'#888'}}>{b.reference||'—'}</td>
              <td><span className="badge" style={{background:(statusColor[b.status]||'#888')+'22',color:statusColor[b.status]||'#888'}}>{b.status}</span></td>
              <td>{b.status==='Scheduled'&&<button className="btn-sm" onClick={()=>handlePay(b.id)}>Pay Now</button>}</td>
            </tr>
          ))}</tbody>
        </table>
        )}
      </div>
    </div>
  );
}
