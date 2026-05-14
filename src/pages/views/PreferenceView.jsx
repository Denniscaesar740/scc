import React,{useState} from 'react';
export default function PreferenceView(){
  const [prefs,setPrefs]=useState({
    language:'English',theme:'light',currency:'GBP',notifications:{email:true,sms:true,push:false,marketing:false},
    twoFA:true,biometric:false,fontSize:'Medium',dashboard:'overview',
  });
  const set=(k,v)=>setPrefs(p=>({...p,[k]:v}));
  const setN=(k,v)=>setPrefs(p=>({...p,notifications:{...p.notifications,[k]:v}}));
  const [saved,setSaved]=useState(false);
  const save=()=>{setSaved(true);setTimeout(()=>setSaved(false),2500);};
  const Toggle=({on,onChange,label})=>(
    <div className="toggle-row">
      <span>{label}</span>
      <button className={`toggle${on?' toggle--on':''}`} onClick={()=>onChange(!on)}>
        <span className="toggle__dot"/>
      </button>
    </div>
  );
  return(
    <div className="view-root">
      <h2 className="view-title">My Preference</h2>
      {saved&&<div className="alert-success">✓ Preferences saved successfully.</div>}
      <div className="pref-grid">
        <div className="view-card">
          <h3 className="view-sub">Display &amp; Language</h3>
          <div className="form-field"><label>Language</label>
            <select className="form-input" value={prefs.language} onChange={e=>set('language',e.target.value)}>
              {['English','French','Arabic','Mandarin','Spanish'].map(l=><option key={l}>{l}</option>)}
            </select>
          </div>
          <div className="form-field mt-12"><label>Font Size</label>
            <select className="form-input" value={prefs.fontSize} onChange={e=>set('fontSize',e.target.value)}>
              {['Small','Medium','Large'].map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-field mt-12"><label>Default Dashboard View</label>
            <select className="form-input" value={prefs.dashboard} onChange={e=>set('dashboard',e.target.value)}>
              {['overview','accounts','payments'].map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="view-card">
          <h3 className="view-sub">Notifications</h3>
          <Toggle on={prefs.notifications.email} onChange={v=>setN('email',v)} label="Email Alerts"/>
          <Toggle on={prefs.notifications.sms} onChange={v=>setN('sms',v)} label="SMS Alerts"/>
          <Toggle on={prefs.notifications.push} onChange={v=>setN('push',v)} label="Push Notifications"/>
          <Toggle on={prefs.notifications.marketing} onChange={v=>setN('marketing',v)} label="Marketing Emails"/>
        </div>
        <div className="view-card">
          <h3 className="view-sub">Security &amp; Access</h3>
          <Toggle on={prefs.twoFA} onChange={v=>set('twoFA',v)} label="Two-Factor Authentication"/>
          <Toggle on={prefs.biometric} onChange={v=>set('biometric',v)} label="Biometric Login"/>
        </div>
      </div>
      <button className="btn-primary mt-20" onClick={save}>Save Preferences</button>
    </div>
  );
}
