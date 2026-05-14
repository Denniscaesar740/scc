import React, { useState } from 'react';
import { useCards, useAccounts } from '../../lib/useSupabase';
import { useAuth } from '../../lib/AuthContext';

const fmt = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n);

export default function CardManagementView() {
  const { profile } = useAuth();
  const { data: cards, loading, updateCard, createCard } = useCards();
  const { data: accounts, loading: accLoading } = useAccounts();
  
  const [selIdx, setSelIdx] = useState(0);
  const [limit, setLimit] = useState(2000);
  const [saving, setSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  
  const [newCardData, setNewCardData] = useState({ card_type: 'Visa Debit', account_id: '' });
  const [msg, setMsg] = useState(null);

  // Safely grab card and update local limit if selection changes
  const card = cards[selIdx] || null;
  React.useEffect(() => {
    if (card) setLimit(card.spending_limit);
  }, [card]);

  const displayName = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Card Holder';

  const toggle = async () => {
    if (!card) return;
    setSaving(true);
    await updateCard(card.id, { frozen: !card.frozen });
    setSaving(false);
  };

  const saveLimit = async () => {
    if (!card) return;
    setSaving(true);
    const { error } = await updateCard(card.id, { spending_limit: limit });
    setSaving(false);
    setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: 'Spending limit updated successfully.' });
  };

  const handlePinAction = () => {
    setMsg({ type: 'success', text: 'PIN operations require secure verification. Please use in-branch or verified support channels.' });
  };

  const handleReplacement = () => {
    setMsg({ type: 'success', text: 'Replacement card request submitted. Your current card remains active until replacement is issued.' });
  };

  const handleReportLost = async () => {
    if (!card) return;
    setSaving(true);
    const { error } = await updateCard(card.id, { frozen: true });
    setSaving(false);
    setMsg(error ? { type: 'error', text: error.message } : { type: 'success', text: 'Card reported lost/stolen and frozen immediately.' });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newCardData.account_id) {
      setMsg({ type: 'error', text: 'Please select an account to link the card to.' });
      return;
    }
    
    setSaving(true);
    setMsg(null);
    
    // Generate random 4 digits and future expiry date (e.g. +3 years)
    const last_four = Math.floor(1000 + Math.random() * 9000).toString();
    const expDate = new Date();
    expDate.setFullYear(expDate.getFullYear() + 3);
    const expiry = `${String(expDate.getMonth() + 1).padStart(2, '0')}/${String(expDate.getFullYear()).slice(-2)}`;

    const { error } = await createCard({
      card_type: newCardData.card_type,
      account_id: newCardData.account_id === 'unlinked' ? null : newCardData.account_id,
      last_four,
      expiry,
      frozen: false,
      spending_limit: 2000,
      daily_atm_limit: 500
    });

    setSaving(false);
    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      setMsg({ type: 'success', text: 'Your new card is ready!' });
      setIsCreating(false);
      setNewCardData({ card_type: 'Visa Debit', account_id: '' });
    }
  };

  if (loading || accLoading) return <div className="view-root"><p className="loading-text">Loading cards…</p></div>;

  if (isCreating) {
    return (
      <div className="view-root">
        <h2 className="view-title">💳 Request New Card</h2>
        <div className="view-card">
          <p className="view-sub" style={{marginBottom:24}}>Instantly generate a secure virtual or physical card linked to your account.</p>
          {msg && <div className={msg.type === 'error' ? 'alert-danger' : 'alert-success'} style={{marginBottom:16, padding:12, borderRadius:8, background: msg.type==='error'?'#fce4ec':'#e8f5e9', color: msg.type==='error'?'#c62828':'#2e7d32'}}>{msg.text}</div>}
          
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="form-field">
              <label>Card Type</label>
              <select className="form-input" value={newCardData.card_type} onChange={e => setNewCardData({...newCardData, card_type: e.target.value})}>
                <option value="Visa Debit">Visa Debit (Physical)</option>
                <option value="Mastercard Credit">Mastercard Credit</option>
                <option value="Virtual Premium">Virtual Premium Card</option>
              </select>
            </div>
            
            <div className="form-field">
              <label>Linked Account</label>
              <select className="form-input" value={newCardData.account_id} onChange={e => setNewCardData({...newCardData, account_id: e.target.value})} required>
                <option value="">-- Select an Account --</option>
                {accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.type} - {a.account_number} (Bal: {fmt(a.balance)})</option>
                ))}
                <option value="unlinked">Independent Credit Line</option>
              </select>
            </div>
            
            <div style={{gridColumn:'1/-1', marginTop:16, display:'flex', gap:12}}>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Generating...' : 'Issue Card Now'}</button>
              <button type="button" className="btn-outline" onClick={() => setIsCreating(false)} disabled={saving}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="view-root">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 className="view-title" style={{ margin: 0 }}>Card Management</h2>
        <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 13 }} onClick={() => setIsCreating(true)}>+ New Card</button>
      </div>
      {msg && <div className={msg.type === 'error' ? 'alert-danger' : 'alert-success'} style={{marginBottom:16, padding:12, borderRadius:8, background: msg.type==='error'?'#fce4ec':'#e8f5e9', color: msg.type==='error'?'#c62828':'#2e7d32'}}>{msg.text}</div>}

      {cards.length === 0 ? (
        <div className="view-card"><p style={{color:'#888',textAlign:'center',padding:20}}>No cards found. Click above to request one.</p></div>
      ) : (
        <>
          <div style={{display:'flex',gap:16,flexWrap:'wrap',marginBottom:20}}>
            {cards.map((c,i)=>(
              <div key={c.id} className={`mini-card${selIdx===i?' mini-card--active':''}`} onClick={() => setSelIdx(i)}>
                <div style={{fontSize:11,opacity:.8}}>{c.card_type}</div>
                <div style={{fontWeight:700,letterSpacing:2}}>•••• •••• •••• {c.last_four}</div>
                <div style={{fontSize:11,marginTop:4}}>Exp: {c.expiry}</div>
              </div>
            ))}
          </div>

          {card && (
            <>
              <div className="db-card" style={{maxWidth:360,marginBottom:20}}>
                <div className="db-card__top"><span className="db-card__name">{displayName}</span><span style={{fontSize:11,opacity:.7}}>{card.card_type}</span></div>
                <div style={{fontSize:22,fontWeight:800,margin:'18px 0',letterSpacing:3}}>•••• •••• •••• {card.last_four}</div>
                <div className="db-card__bottom"><span>Exp: {card.expiry}</span>{card.frozen&&<span style={{background:'#c62828',padding:'3px 10px',borderRadius:12,fontSize:11}}>FROZEN</span>}</div>
              </div>
              <div className="stats-row">
                <div className={`stat-card${card.frozen?' stat-card--red':' stat-card--blue'}`}><p>Card Status</p><strong>{card.frozen?'Frozen':'Active'}</strong></div>
                <div className="stat-card stat-card--green"><p>Spending Limit</p><strong>{fmt(card.spending_limit)}</strong></div>
                <div className="stat-card stat-card--purple"><p>Daily ATM Limit</p><strong>{fmt(card.daily_atm_limit)}</strong></div>
              </div>
              <div className="view-card mt-20">
                <h3 className="view-sub">Card Controls</h3>
                <div className="controls-grid">
                  <button className={`control-btn${card.frozen?' control-btn--red':' control-btn--blue'}`} onClick={toggle} disabled={saving}>
                    {card.frozen?'🔓 Unfreeze Card':'❄ Freeze Card'}
                  </button>
                  <button className="control-btn control-btn--gray" onClick={handlePinAction}>🔑 View / Change PIN</button>
                  <button className="control-btn control-btn--gray" onClick={handleReplacement}>📦 Request Replacement</button>
                  <button className="control-btn control-btn--red" onClick={handleReportLost} disabled={saving}>⚠ Report Lost / Stolen</button>
                </div>
                <div style={{marginTop:20}}>
                  <label style={{fontWeight:600,fontSize:13}}>Adjust Spending Limit: {fmt(limit)}</label>
                  <input type="range" min="100" max="10000" step="100" value={limit} onChange={e=>setLimit(Number(e.target.value))} style={{width:'100%',marginTop:8}}/>
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#888'}}><span>£100</span><span>£10,000</span></div>
                  <button className="btn-primary mt-12" onClick={saveLimit} disabled={saving}>{saving?'Saving…':'Save Limit'}</button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
