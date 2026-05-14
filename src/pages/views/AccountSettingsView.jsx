import React,{useState,useEffect} from 'react';
import { useAuth } from '../../lib/AuthContext';
import { useUpdateProfile } from '../../lib/useSupabase';
import { supabase } from '../../lib/supabase';

export default function AccountSettingsView(){
  const { user, profile } = useAuth();
  const { updateProfile } = useUpdateProfile();
  const [tab,setTab]=useState('personal');
  const [info,setInfo]=useState({first_name:'',last_name:'',date_of_birth:'',phone:'',address:'',city:'',postcode:''});
  const [pw,setPw]=useState({current:'',next:'',confirm:''});
  const [saved,setSaved]=useState(false);
  const [saving,setSaving]=useState(false);
  const [pwMsg,setPwMsg]=useState(null);

  useEffect(()=>{
    if(profile){
      setInfo({
        first_name: profile.first_name||'',
        last_name: profile.last_name||'',
        date_of_birth: profile.date_of_birth||'',
        phone: profile.phone||'',
        address: profile.address||'',
        city: profile.city||'',
        postcode: profile.postcode||'',
      });
    }
  },[profile]);

  const saveProfile=async()=>{
    setSaving(true);
    await updateProfile(info);
    setSaving(false); setSaved(true); setTimeout(()=>setSaved(false),2500);
  };

  const changePassword=async()=>{
    if(pw.next!==pw.confirm) return;
    setSaving(true); setPwMsg(null);
    const { error } = await supabase.auth.updateUser({ password: pw.next });
    setSaving(false);
    if(error) setPwMsg({type:'error',text:error.message});
    else { setPwMsg({type:'success',text:'✓ Password updated successfully.'}); setPw({current:'',next:'',confirm:''}); }
  };

  return(
    <div className="view-root">
      <h2 className="view-title">Account Settings</h2>
      {saved&&<div className="alert-success">✓ Changes saved successfully.</div>}
      <div className="view-tabs">
        {['personal','security'].map(t=>(
          <button key={t} className={`db-tab${tab===t?' db-tab--active':''}`} onClick={()=>setTab(t)}>
            {t==='personal'?'Personal Details':'Security'}
          </button>
        ))}
      </div>
      {tab==='personal'&&(
        <div className="view-card mt-20">
          <h3 className="view-sub">Personal Information</h3>
          <p style={{fontSize:11,color:'#888',marginBottom:12}}>Email: {user?.email}</p>
          <div className="form-grid">
            <div className="form-field"><label>First Name</label><input className="form-input" value={info.first_name} onChange={e=>setInfo({...info,first_name:e.target.value})}/></div>
            <div className="form-field"><label>Last Name</label><input className="form-input" value={info.last_name} onChange={e=>setInfo({...info,last_name:e.target.value})}/></div>
            <div className="form-field"><label>Date of Birth</label><input type="date" className="form-input" value={info.date_of_birth||''} onChange={e=>setInfo({...info,date_of_birth:e.target.value})}/></div>
            <div className="form-field"><label>Mobile Number</label><input className="form-input" value={info.phone} onChange={e=>setInfo({...info,phone:e.target.value})} placeholder="+44 7700 900123"/></div>
            <div className="form-field"><label>Address</label><input className="form-input" value={info.address} onChange={e=>setInfo({...info,address:e.target.value})}/></div>
            <div className="form-field"><label>City</label><input className="form-input" value={info.city} onChange={e=>setInfo({...info,city:e.target.value})}/></div>
            <div className="form-field"><label>Postcode</label><input className="form-input" value={info.postcode} onChange={e=>setInfo({...info,postcode:e.target.value})}/></div>
          </div>
          <button className="btn-primary mt-12" onClick={saveProfile} disabled={saving}>{saving?'Saving…':'Save Changes'}</button>
        </div>
      )}
      {tab==='security'&&(
        <div className="view-card mt-20">
          <h3 className="view-sub">Change Password</h3>
          {pwMsg&&<div style={{background:pwMsg.type==='success'?'#e8f5e9':'#fce4ec',border:`1px solid ${pwMsg.type==='success'?'#a5d6a7':'#ef9a9a'}`,color:pwMsg.type==='success'?'#2e7d32':'#c62828',borderRadius:6,padding:'10px 14px',fontSize:13,fontWeight:600,marginBottom:14}}>{pwMsg.text}</div>}
          <div className="form-grid" style={{gridTemplateColumns:'1fr'}}>
            <div className="form-field"><label>New Password</label><input type="password" className="form-input" value={pw.next} onChange={e=>setPw({...pw,next:e.target.value})} placeholder="Min 8 chars, upper, lower, number, symbol"/></div>
            <div className="form-field"><label>Confirm New Password</label><input type="password" className="form-input" value={pw.confirm} onChange={e=>setPw({...pw,confirm:e.target.value})} placeholder="Repeat new password"/></div>
          </div>
          {pw.next&&pw.confirm&&pw.next!==pw.confirm&&<p style={{color:'#c62828',fontSize:12,marginTop:6}}>Passwords do not match.</p>}
          <button className="btn-primary mt-12" onClick={changePassword} disabled={!pw.next||pw.next!==pw.confirm||saving}>{saving?'Updating…':'Update Password'}</button>
        </div>
      )}
    </div>
  );
}
