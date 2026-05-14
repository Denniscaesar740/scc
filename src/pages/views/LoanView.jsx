import React,{useState} from 'react';
const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
const schedule=[];
export default function LoanView(){
  const [tab,setTab]=useState('overview');
  return(
    <div className="view-root">
      <h2 className="view-title">Loans</h2>
      <div className="view-tabs">
        {['overview','schedule','apply'].map(t=>(
          <button key={t} className={`db-tab${tab===t?' db-tab--active':''}`} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab==='overview'&&(
        <>
          <div className="view-card mt-20">
            <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', textAlign: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '8px' }}>No Active Loans</h3>
              <p style={{ color:'#64748b', fontSize: '14px' }}>
                You do not have any active loan yet. Apply for a new loan from the "Apply" tab.
              </p>
            </div>
            <div className="stats-row mt-20">
              <div className="stat-card stat-card--blue"><p>Outstanding Balance</p><strong>{fmt(0)}</strong></div>
              <div className="stat-card stat-card--green"><p>Monthly Payment</p><strong>{fmt(0)}</strong></div>
              <div className="stat-card stat-card--purple"><p>Months Remaining</p><strong>0</strong></div>
              <div className="stat-card stat-card--orange"><p>Interest Rate</p><strong>--</strong></div>
            </div>
          </div>
        </>
      )}

      {tab==='schedule'&&(
        <div className="view-card mt-20">
          <h3 className="view-sub">Repayment Schedule</h3>
          {schedule.length === 0 ? (
            <p style={{ color:'#888', textAlign:'center', padding:16 }}>No repayment schedule available yet.</p>
          ) : (
            <table className="db-table">
              <thead><tr><th>Month</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead>
              <tbody>{schedule.map((r,i)=>(
                <tr key={i}>
                  <td>{r.month}</td><td>{fmt(r.payment)}</td><td>{fmt(r.principal)}</td>
                  <td style={{color:'#c62828'}}>{fmt(r.interest)}</td><td>{fmt(r.balance)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      )}

      {tab==='apply'&&(
        <div className="view-card mt-20">
          <h3 className="view-sub">Apply for a New Loan</h3>
          <div className="form-grid">
            <div className="form-field"><label>Loan Amount (£)</label><input type="number" placeholder="5000" className="form-input"/></div>
            <div className="form-field"><label>Loan Term</label>
              <select className="form-input"><option>12 months</option><option>24 months</option><option>36 months</option><option>48 months</option></select>
            </div>
            <div className="form-field"><label>Purpose</label>
              <select className="form-input"><option>Personal</option><option>Home Improvement</option><option>Vehicle</option><option>Education</option></select>
            </div>
            <div className="form-field"><label>Monthly Income (£)</label><input type="number" placeholder="3000" className="form-input"/></div>
          </div>
          <button className="btn-primary mt-12">Check Eligibility</button>
        </div>
      )}
    </div>
  );
}
