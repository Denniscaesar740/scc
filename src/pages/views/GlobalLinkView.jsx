import React,{useState} from 'react';
const fmt=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n);
const rates=[
  {ccy:'USD',flag:'🇺🇸',buy:1.2741,sell:1.2698},
  {ccy:'EUR',flag:'🇪🇺',buy:1.1823,sell:1.1789},
  {ccy:'JPY',flag:'🇯🇵',buy:193.42,sell:192.98},
  {ccy:'AED',flag:'🇦🇪',buy:4.6780,sell:4.6650},
  {ccy:'SGD',flag:'🇸🇬',buy:1.7120,sell:1.7085},
  {ccy:'HKD',flag:'🇭🇰',buy:9.9530,sell:9.9240},
];
export default function GlobalLinkView(){
  const [amt,setAmt]=useState('');
  const [ccy,setCcy]=useState('USD');
  const rate=rates.find(r=>r.ccy===ccy)?.buy||1;
  const converted=parseFloat(amt||0)*rate;
  return(
    <div className="view-root">
      <h2 className="view-title">Global Link</h2>
      <div className="view-card">
        <h3 className="view-sub">Live FX Rates (Base: GBP)</h3>
        <table className="db-table">
          <thead><tr><th>Currency</th><th>We Buy</th><th>We Sell</th><th>Change</th></tr></thead>
          <tbody>{rates.map(r=>(
            <tr key={r.ccy}>
              <td>{r.flag} {r.ccy}</td>
              <td style={{fontWeight:700}}>{r.buy.toFixed(4)}</td>
              <td>{r.sell.toFixed(4)}</td>
              <td style={{color:'#2e7d32'}}>▲ 0.12%</td>
            </tr>
          ))}</tbody>
        </table>
        <p style={{fontSize:11,color:'#aaa',marginTop:8}}>Rates updated: {new Date().toLocaleTimeString('en-GB')} · For indicative purposes only</p>
      </div>
      <div className="view-card mt-20">
        <h3 className="view-sub">Currency Converter</h3>
        <div className="form-grid">
          <div className="form-field"><label>Amount (GBP £)</label><input type="number" value={amt} onChange={e=>setAmt(e.target.value)} className="form-input" placeholder="1000"/></div>
          <div className="form-field"><label>Convert To</label>
            <select className="form-input" value={ccy} onChange={e=>setCcy(e.target.value)}>
              {rates.map(r=><option key={r.ccy}>{r.ccy}</option>)}
            </select>
          </div>
        </div>
        {amt&&<div className="convert-result">{fmt(parseFloat(amt))} = <strong>{converted.toFixed(2)} {ccy}</strong></div>}
      </div>
      <div className="view-card mt-20">
        <h3 className="view-sub">International Transfer</h3>
        <div className="form-grid">
          <div className="form-field"><label>Beneficiary Name</label><input className="form-input" placeholder="Full legal name"/></div>
          <div className="form-field"><label>IBAN / Account Number</label><input className="form-input" placeholder="GB29 NWBK 6016 13..."/></div>
          <div className="form-field"><label>SWIFT / BIC Code</label><input className="form-input" placeholder="NWBKGB2L"/></div>
          <div className="form-field"><label>Amount (£)</label><input type="number" className="form-input" placeholder="500"/></div>
          <div className="form-field"><label>Destination Currency</label>
            <select className="form-input">{rates.map(r=><option key={r.ccy}>{r.ccy}</option>)}</select>
          </div>
          <div className="form-field"><label>Reference</label><input className="form-input" placeholder="Invoice #123"/></div>
        </div>
        <button className="btn-primary mt-12">Send International Transfer</button>
      </div>
    </div>
  );
}
