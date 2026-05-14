import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo/Logo';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { createClient } from '@supabase/supabase-js';
import './Dashboard.css';
import './AdminDashboard.css';
import './DashboardResponsive.css';

const fmt = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n);

const HOLD_CATEGORY_PREFIX = 'ADMIN_CREDIT';

function buildCreditCategory({ method, holdHours }) {
  const holdUntil = holdHours ? new Date(Date.now() + holdHours * 60 * 60 * 1000).toISOString() : '';
  return [
    HOLD_CATEGORY_PREFIX,
    `METHOD:${method}`,
    `HOLD_HOURS:${holdHours || 0}`,
    `HOLD_UNTIL:${holdUntil}`,
    `STATUS:${holdHours ? 'PENDING' : 'RELEASED'}`,
  ].join('|');
}

function parseCreditCategory(category = '') {
  if (!category.includes(HOLD_CATEGORY_PREFIX)) return null;
  const parts = category.split('|');
  const out = { method: 'Other', holdHours: 0, holdUntil: '', status: 'RELEASED' };
  parts.forEach((part) => {
    const [k, v] = part.split(':');
    if (k === 'METHOD') out.method = v || 'Other';
    if (k === 'HOLD_HOURS') out.holdHours = Number(v || 0);
    if (k === 'HOLD_UNTIL') out.holdUntil = v || '';
    if (k === 'STATUS') out.status = v || 'RELEASED';
  });
  return out;
}

function StatusModal({ msg, onClose }) {
  if (!msg) return null;
  const isError = msg.type === 'error';
  return (
    <div className="admin-status-modal__overlay" onClick={onClose}>
      <div className="admin-status-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="admin-status-modal__title" style={{ color: isError ? '#c62828' : '#2e7d32' }}>
          {isError ? 'Action Failed' : 'Action Successful'}
        </h3>
        <p className="admin-status-modal__text">{msg.text}</p>
        <button className="btn-primary" onClick={onClose}>OK</button>
      </div>
    </div>
  );
}

// ── ADMIN VIEWS ──

// 1. USERS VIEW
function AdminUsersView({ users, loadData }) {
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({ first_name: '', last_name: '', username: '', email: '', password: '', phone: '', is_admin: false });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase().includes(q) ||
        (u.id || '').toLowerCase().includes(q);
      const matchesRole =
        roleFilter === 'all' ||
        (roleFilter === 'admin' && u.is_admin) ||
        (roleFilter === 'standard' && !u.is_admin);
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const saveUser = async (e) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.from('profiles').update({
      first_name: editing.first_name?.trim() || null,
      last_name: editing.last_name?.trim() || null,
      phone: editing.phone?.trim() || null,
      is_admin: editing.is_admin ?? false,
    }).eq('id', editing.id);

    if (!error) {
      const shouldFreeze = editing.account_access_state === 'frozen' || editing.account_access_state === 'inactive';
      const { error: accErr } = await supabase
        .from('accounts')
        .update({ frozen: shouldFreeze })
        .eq('user_id', editing.id);

      if (!accErr) {
        await supabase.from('cards').update({ frozen: shouldFreeze }).eq('user_id', editing.id);
        const { data: oneAccount } = await supabase
          .from('accounts')
          .select('id')
          .eq('user_id', editing.id)
          .limit(1)
          .maybeSingle();
        if (oneAccount?.id) {
          const state = (editing.account_access_state || 'active').toUpperCase();
          await supabase.from('transactions').insert({
            user_id: editing.id,
            account_id: oneAccount.id,
            name: shouldFreeze ? `Account access set to ${state}` : 'Account access restored to ACTIVE',
            amount: 0,
            type: 'System',
            reference: `ACC-${Date.now().toString().slice(-6)}`,
            category: `ACCOUNT_ACCESS|STATE:${state}`,
          });
        }
        if (shouldFreeze) {
          await supabase.from('support_tickets').upsert(
            {
              user_id: editing.id,
              status: 'open',
              updated_at: new Date().toISOString(),
              closed_at: null,
            },
            { onConflict: 'user_id' }
          );
        } else {
          await supabase
            .from('support_tickets')
            .update({ status: 'closed', closed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
            .eq('user_id', editing.id);
        }
      }
    }

    setBusy(false);
    if (error) setMsg({ type: 'error', text: error.message });
    else {
      setMsg({ type: 'success', text: 'User updated successfully.' });
      setEditing(null);
      loadData();
    }
  };

  const openEditUser = async (u) => {
    setBusy(true);
    const [{ data: userAccounts }, { data: stateEvents }] = await Promise.all([
      supabase.from('accounts').select('id, frozen').eq('user_id', u.id),
      supabase
        .from('transactions')
        .select('category, created_at')
        .eq('user_id', u.id)
        .ilike('category', 'ACCOUNT_ACCESS|STATE:%')
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    let accountAccessState = 'active';
    if (userAccounts?.length && userAccounts.every((a) => a.frozen)) accountAccessState = 'frozen';
    const latestCategory = stateEvents?.[0]?.category || '';
    if (latestCategory.includes('STATE:INACTIVE')) accountAccessState = 'inactive';
    if (latestCategory.includes('STATE:FROZEN')) accountAccessState = 'frozen';
    if (latestCategory.includes('STATE:ACTIVE')) accountAccessState = 'active';

    setEditing({ ...u, account_access_state: accountAccessState });
    setBusy(false);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);

    const toEmail = (uname) => {
      const u = uname.trim().toLowerCase();
      return u.includes('@') ? u : `${u}@scprivatebank.co.uk`;
    };

    const finalEmail = newUser.email.trim() || toEmail(newUser.username);

    // 1. Create User in Auth using a temporary anon client to avoid signing out the admin
    const tempClient = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: authData, error: authErr } = await tempClient.auth.signUp({
      email: finalEmail,
      password: newUser.password,
      options: {
        data: { first_name: newUser.first_name, last_name: newUser.last_name }
      }
    });

    if (authErr) {
      setMsg({ type: 'error', text: authErr.message || 'Auth creation failed' });
      setBusy(false);
      return;
    }

    const userId = authData.user?.id;
    if (!userId) {
      setMsg({ type: 'error', text: 'Failed to retrieve user ID after signup' });
      setBusy(false);
      return;
    }

    // 2. Upsert Profile (DB trigger fires async; upsert is safe regardless of timing)
    const { error: profErr } = await supabase.from('profiles').upsert({
      id: userId,
      first_name: newUser.first_name.trim() || null,
      last_name: newUser.last_name.trim() || null,
      phone: newUser.phone.trim() || null,
      is_admin: newUser.is_admin ?? false,
    }, { onConflict: 'id' });

    if (profErr) {
      setMsg({ type: 'error', text: profErr.message });
      setBusy(false);
      return;
    }

    setBusy(false);
    // Default accounts are created by the DB trigger (create_default_accounts_for_user).
    // No manual insert needed here to avoid duplicates.
    setMsg({ type: 'success', text: 'New user account and default banking profiles created successfully.' });
    setCreating(false);
    setNewUser({ first_name: '', last_name: '', username: '', email: '', password: '', phone: '', is_admin: false });
    loadData();
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Are you sure? This deletes the profile and all linked accounts/transactions/cards.")) return;
    
    setBusy(true);
    setMsg(null);

    try {
      const { error: authDeleteErr } = await supabase.rpc('admin_delete_auth_user', { target_user_id: id });

      if (authDeleteErr) {
        setMsg({
          type: 'error',
          text: `Failed to delete auth account: ${authDeleteErr.message}. Run supabase/admin-delete-auth-user.sql and retry.`
        });
        return;
      }

      setMsg({ type: 'success', text: 'User deleted from authentication and all related records removed.' });
      loadData();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (creating) {
    return (
      <>
      <div className="view-card">
        <h2 className="view-title">➕ Add New User</h2>
        <p className="view-sub">Create a new user account and profile.</p>
        <form className="form-grid" onSubmit={handleCreateUser}>
          <div className="form-field">
            <label>First Name</label>
            <input type="text" className="form-input" value={newUser.first_name} onChange={e => setNewUser({ ...newUser, first_name: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Last Name</label>
            <input type="text" className="form-input" value={newUser.last_name} onChange={e => setNewUser({ ...newUser, last_name: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Username (Used for login)</label>
            <input type="text" className="form-input" value={newUser.username} onChange={e => setNewUser({ ...newUser, username: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Email Address (Optional)</label>
            <input type="email" className="form-input" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Password (Min 6 chars)</label>
            <input type="password" className="form-input" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} required minLength="6" />
          </div>
          <div className="form-field">
            <label>Phone Number (Optional)</label>
            <input type="text" className="form-input" value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} />
          </div>
          <div className="form-field" style={{ display: 'flex', flexDirection:'row', alignItems: 'center', gap: 10, marginTop: 15 }}>
            <input type="checkbox" id="adm_new" checked={newUser.is_admin} onChange={e => setNewUser({ ...newUser, is_admin: e.target.checked })} style={{ width: 18, height: 18 }} />
            <label htmlFor="adm_new" style={{ margin: 0, fontWeight: 600 }}>Grant Admin Privileges</label>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 20, gridColumn:'1/-1' }}>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Creating...' : 'Create Account'}</button>
            <button type="button" className="btn-outline" onClick={() => setCreating(false)} disabled={busy}>Cancel</button>
          </div>
        </form>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
      </>
    );
  }

  if (editing) {
    return (
      <>
      <div className="view-card">
        <h2 className="view-title">👤 Edit User: {editing.first_name} {editing.last_name}</h2>
        <p className="view-sub">Modify user profile and administrative permissions.</p>
        <form className="form-grid" onSubmit={saveUser}>
          <div className="form-field">
            <label>First Name</label>
            <input type="text" className="form-input" value={editing.first_name || ''} onChange={e => setEditing({ ...editing, first_name: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Last Name</label>
            <input type="text" className="form-input" value={editing.last_name || ''} onChange={e => setEditing({ ...editing, last_name: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Phone Number</label>
            <input type="text" className="form-input" value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} />
          </div>
          <div className="form-field" style={{ display: 'flex', flexDirection:'row', alignItems: 'center', gap: 10, marginTop: 15 }}>
            <input type="checkbox" id="adm" checked={editing.is_admin} onChange={e => setEditing({ ...editing, is_admin: e.target.checked })} style={{ width: 18, height: 18 }} />
            <label htmlFor="adm" style={{ margin: 0 }}>Grant Admin Privileges</label>
          </div>
          <div className="form-field">
            <label>Account Access State</label>
            <select
              className="form-input"
              value={editing.account_access_state || 'active'}
              onChange={e => setEditing({ ...editing, account_access_state: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="frozen">Frozen</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 20, gridColumn:'1/-1' }}>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save Changes'}</button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
          </div>
        </form>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
      </>
    );
  }

  return (
    <div className="view-root">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 className="view-title" style={{ margin: 0 }}>👥 Manage Users</h2>
        <button className="btn-primary" style={{ padding: '8px 16px', fontSize: 14 }} onClick={() => setCreating(true)}>+ Add New User</button>
      </div>
      <div className="admin-toolbar">
        <input
          type="text"
          className="form-input"
          placeholder="Search user by name or id..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-input"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ maxWidth: 200 }}
        >
          <option value="all">All Roles</option>
          <option value="admin">Administrators</option>
          <option value="standard">Standard Users</option>
        </select>
        <button className="btn-outline" onClick={loadData}>Refresh Users</button>
      </div>

      <div className="view-card" style={{padding:0}}>
        <table className="db-table">
          <thead>
            <tr>
              <th>User Details</th>
              <th>Member Since</th>
              <th>Access Level</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id}>
                <td>
                  <div className="admin-data-primary">{u.first_name || '—'} {u.last_name || ''}</div>
                  <div className="admin-data-secondary">ID: {(u.id || '').slice(0, 8)}...</div>
                </td>
                <td>
                  <div style={{ fontWeight: 500 }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</div>
                </td>
                <td>
                  {u.is_admin ? <span className="badge" style={{background:'#e8f0fe', color:'#1565c0'}}>Administrator</span> : <span className="badge badge--gray">Standard User</span>}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn-sm" onClick={() => openEditUser(u)} style={{marginRight:8}} disabled={busy}>Edit</button>
                  <button className="btn-sm btn-sm--danger" onClick={() => deleteUser(u.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                  No users found for current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

// 2. ACCOUNTS VIEW
function AdminAccountsView({ accounts, loadData }) {
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedOwnerId, setSelectedOwnerId] = useState(null);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      const matchesSearch =
        !q ||
        (a.account_number || '').toLowerCase().includes(q) ||
        (a.type || '').toLowerCase().includes(q) ||
        `${a.profiles?.first_name || ''} ${a.profiles?.last_name || ''}`.toLowerCase().includes(q);
      const matchesStatus =
        status === 'all' ||
        (status === 'frozen' && a.frozen) ||
        (status === 'active' && !a.frozen);
      return matchesSearch && matchesStatus;
    });
  }, [accounts, search, status]);

  const ownersList = useMemo(() => {
    const map = {};
    filteredAccounts.forEach(a => {
      const uid = a.user_id;
      if (!map[uid]) {
        map[uid] = {
          user_id: uid,
          name: `${a.profiles?.first_name || 'Unknown'} ${a.profiles?.last_name || ''}`.trim() || 'Unknown',
          accounts: [],
          totalBalance: 0,
          frozenCount: 0
        };
      }
      map[uid].accounts.push(a);
      map[uid].totalBalance += Number(a.balance || 0);
      if (a.frozen) map[uid].frozenCount += 1;
    });
    return Object.values(map);
  }, [filteredAccounts]);

  const saveAccount = async (e) => {
    e.preventDefault();
    setMsg(null);

    const originalBalance = Number(editing.original_balance || 0);
    const newBalance = Number(editing.balance);

    const { error } = await supabase.from('accounts').update({
      type: editing.type,
      account_number: editing.account_number,
      balance: editing.balance,
      available: editing.available,
      frozen: editing.frozen
    }).eq('id', editing.id);

    if (error) {
      setMsg({ type: 'error', text: error.message });
      return;
    }

    // TRUE LEDGER ADJUSTMENT: Log transaction if balance changed
    if (newBalance !== originalBalance) {
      const diff = newBalance - originalBalance;
      await supabase.from('transactions').insert({
        user_id: editing.user_id,
        account_id: editing.id,
        name: diff > 0 ? 'System Credit (Admin)' : 'System Debit (Admin)',
        amount: diff,
        type: diff > 0 ? 'Incoming' : 'Outgoing',
        reference: 'SYS-ADJ-' + Date.now().toString().slice(-6),
        category: 'System Adjustment'
      });
    }

    setMsg({ type: 'success', text: 'Account updated & ledger adjusted.' });
    setEditing(null);
    loadData();
  };

  const deleteAccount = async (id) => {
    if (!window.confirm("Are you sure? This deletes the account and all its transactions.")) return;
    
    const { error: accErr } = await supabase.from('accounts').delete().eq('id', id);
    if (accErr) setMsg({ type: 'error', text: accErr.message });
    else {
      setMsg({ type: 'success', text: 'Account deleted successfully.' });
      loadData();
    }
  };

  const handleEditClick = (a) => {
    setEditing({ ...a, original_balance: a.balance });
  };

  if (editing) {
    return (
      <div className="view-card">
        <h2 className="view-title">🏦 Edit Account: {editing.account_number}</h2>
        <p className="view-sub">Owner: {editing.profiles?.first_name} {editing.profiles?.last_name}</p>
        <form className="form-grid" onSubmit={saveAccount}>
          <div className="form-field">
            <label>Account Type</label>
            <input type="text" className="form-input" value={editing.type || ''} onChange={e => setEditing({ ...editing, type: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Account Number</label>
            <input type="text" className="form-input" value={editing.account_number || ''} onChange={e => setEditing({ ...editing, account_number: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Ledger Balance (£)</label>
            <input type="number" step="0.01" className="form-input" value={editing.balance} onChange={e => setEditing({ ...editing, balance: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Available Balance (£)</label>
            <input type="number" step="0.01" className="form-input" value={editing.available} onChange={e => setEditing({ ...editing, available: e.target.value })} required />
          </div>
          <div className="form-field" style={{ display: 'flex', flexDirection:'row', alignItems: 'center', gap: 10, marginTop: 15 }}>
            <input type="checkbox" id="frz" checked={editing.frozen} onChange={e => setEditing({ ...editing, frozen: e.target.checked })} style={{ width: 18, height: 18 }} />
            <label htmlFor="frz" style={{ margin: 0, color: '#c62828' }}>Freeze Account</label>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 20, gridColumn:'1/-1' }}>
            <button type="submit" className="btn-primary">Save Changes</button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      </div>
    );
  }

  if (selectedOwnerId) {
    const owner = ownersList.find(o => o.user_id === selectedOwnerId);
    if (!owner) {
      // If filtering removes the active owner, return to list
      return (
        <div className="view-root">
          <button className="btn-outline" onClick={() => setSelectedOwnerId(null)}>← Back to Owners</button>
          <p style={{marginTop: 20}}>Owner filtered out.</p>
        </div>
      );
    }
    return (
      <div className="view-root">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
          <button className="btn-outline" onClick={() => setSelectedOwnerId(null)}>← Back to Owners</button>
          <h2 className="view-title" style={{ margin: 0 }}>🏦 {owner.name}'s Accounts</h2>
        </div>
        <div className="view-card" style={{padding:0}}>
          <table className="db-table">
            <thead>
              <tr>
                <th>Account Details</th>
                <th>Current Balance</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {owner.accounts.map(a => (
                <tr key={a.id}>
                  <td>
                    <div className="admin-data-primary">{a.type || '—'}</div>
                    <div className="admin-data-secondary">{a.account_number || 'N/A'}</div>
                  </td>
                  <td>
                    <div className="admin-data-primary" style={{ color: '#2e7d32' }}>{fmt(a.balance)}</div>
                  </td>
                  <td>
                    {a.frozen ? <span className="badge" style={{background:'#fce4ec',color:'#c62828'}}>Frozen</span> : <span className="badge" style={{background:'#e8f5e9',color:'#2e7d32'}}>Active</span>}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn-sm" onClick={() => handleEditClick(a)} style={{marginRight:8}}>Edit</button>
                    <button className="btn-sm btn-sm--danger" onClick={() => deleteAccount(a.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <StatusModal msg={msg} onClose={() => setMsg(null)} />
      </div>
    );
  }

  return (
    <div className="view-root">
      <h2 className="view-title">🏦 Manage Accounts</h2>
      <div className="admin-toolbar">
        <input
          type="text"
          className="form-input"
          placeholder="Search owner or account..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="frozen">Frozen</option>
        </select>
        <button className="btn-outline" onClick={loadData}>Refresh Accounts</button>
      </div>

      <div className="view-card" style={{padding:0}}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Account Owner</th>
              <th>Total Accounts</th>
              <th>Combined Balance</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {ownersList.map(o => (
              <tr key={o.user_id}>
                <td>
                  <div className="admin-data-primary">{o.name}</div>
                  <div className="admin-data-secondary">ID: {o.user_id.split('-')[0]}...</div>
                </td>
                <td>
                  <div className="admin-data-primary">{o.accounts.length}</div>
                </td>
                <td>
                  <div className="admin-data-primary" style={{ color: '#2e7d32' }}>{fmt(o.totalBalance)}</div>
                </td>
                <td>
                  {o.frozenCount > 0 ? <span className="badge" style={{background:'#fce4ec',color:'#c62828'}}>{o.frozenCount} Frozen</span> : <span className="badge" style={{background:'#e8f5e9',color:'#2e7d32'}}>All Active</span>}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn-primary btn-sm" onClick={() => setSelectedOwnerId(o.user_id)}>View Accounts</button>
                </td>
              </tr>
            ))}
            {ownersList.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                  No account owners found for current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

// 3. TRANSACTIONS VIEW
function AdminTransactionsView({ transactions }) {
  const [search, setSearch] = useState('');
  const [direction, setDirection] = useState('all');

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesSearch =
        !q ||
        (t.name || '').toLowerCase().includes(q) ||
        (t.reference || '').toLowerCase().includes(q) ||
        `${t.accounts?.profiles?.first_name || ''} ${t.accounts?.profiles?.last_name || ''}`.toLowerCase().includes(q);
      const matchesDirection =
        direction === 'all' ||
        (direction === 'incoming' && Number(t.amount) > 0) ||
        (direction === 'outgoing' && Number(t.amount) < 0);
      return matchesSearch && matchesDirection;
    });
  }, [transactions, search, direction]);

  return (
    <div className="view-root">
      <h2 className="view-title">💸 Platform Transfers Log</h2>
      <p className="view-sub" style={{marginBottom:15}}>Real-time audit log of all system and user-initiated transactions.</p>
      <div className="admin-toolbar">
        <input
          type="text"
          className="form-input"
          placeholder="Search description, reference, or user..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-input" value={direction} onChange={(e) => setDirection(e.target.value)} style={{ maxWidth: 220 }}>
          <option value="all">All Directions</option>
          <option value="incoming">Incoming Only</option>
          <option value="outgoing">Outgoing Only</option>
        </select>
      </div>

      <div className="view-card" style={{padding:0}}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>User & Account</th>
              <th>Description</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map(t => (
              <tr key={t.id}>
                <td>
                  <div style={{ fontWeight: 500 }}>{new Date(t.created_at).toLocaleString()}</div>
                </td>
                <td>
                  <div className="admin-data-primary">{t.accounts?.profiles?.first_name || '—'} {t.accounts?.profiles?.last_name || ''}</div>
                  <div className="admin-data-secondary">ACC: {t.accounts?.account_number || 'N/A'}</div>
                </td>
                <td>
                  <div className="admin-data-primary">{t.name || '—'}</div>
                  <div className="admin-data-secondary">Ref: {t.reference || 'N/A'}</div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className={`badge ${t.amount > 0 ? 'badge--green' : 'badge--red'}`} style={t.amount > 0 ? {background:'#e8f5e9',color:'#2e7d32'} : {background:'#fce4ec',color:'#c62828'}}>
                    {t.amount > 0 ? '+' : ''}{fmt(t.amount)}
                  </span>
                </td>
              </tr>
            ))}
            {filteredTransactions.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                  No transactions found for current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 4. CARDS VIEW
function AdminCardsView({ cards, loadData }) {
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      const matchesSearch =
        !q ||
        `${c.profiles?.first_name || ''} ${c.profiles?.last_name || ''}`.toLowerCase().includes(q) ||
        (c.last_four || '').toLowerCase().includes(q) ||
        (c.card_type || '').toLowerCase().includes(q);
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && !c.frozen) ||
        (status === 'frozen' && c.frozen);
      return matchesSearch && matchesStatus;
    });
  }, [cards, search, status]);

  const saveCard = async (e) => {
    e.preventDefault();
    setMsg(null);
    const { error } = await supabase.from('cards').update({
      frozen: editing.frozen,
      spending_limit: editing.spending_limit,
      daily_atm_limit: editing.daily_atm_limit
    }).eq('id', editing.id);

    if (error) setMsg({ type: 'error', text: error.message });
    else {
      setMsg({ type: 'success', text: 'Card updated successfully.' });
      setEditing(null);
      loadData();
    }
  };

  const deleteCard = async (id) => {
    if (!window.confirm("Are you sure? This cancels the card completely.")) return;
    
    const { error } = await supabase.from('cards').delete().eq('id', id);
    if (error) setMsg({ type: 'error', text: error.message });
    else {
      setMsg({ type: 'success', text: 'Card cancelled successfully.' });
      loadData();
    }
  };

  if (editing) {
    return (
      <div className="view-card">
        <h2 className="view-title">💳 Manage Card: **** **** **** {editing.last_four}</h2>
        <p className="view-sub">Adjust card limits and security status for {editing.profiles?.first_name} {editing.profiles?.last_name}.</p>
        <form className="form-grid" onSubmit={saveCard}>
          <div className="form-field">
            <label>Global Spending Limit (£)</label>
            <input type="number" step="0.01" className="form-input" value={editing.spending_limit || ''} onChange={e => setEditing({ ...editing, spending_limit: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Daily ATM Limit (£)</label>
            <input type="number" step="0.01" className="form-input" value={editing.daily_atm_limit || ''} onChange={e => setEditing({ ...editing, daily_atm_limit: e.target.value })} />
          </div>
          <div className="form-field" style={{ display: 'flex', flexDirection:'row', alignItems: 'center', gap: 10, marginTop: 15 }}>
            <input type="checkbox" id="c_frz" checked={editing.frozen} onChange={e => setEditing({ ...editing, frozen: e.target.checked })} style={{ width: 18, height: 18 }} />
            <label htmlFor="c_frz" style={{ margin: 0, color: '#c62828' }}>Block Card (Security Freeze)</label>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 20, gridColumn:'1/-1' }}>
            <button type="submit" className="btn-primary">Update Card</button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="view-root">
      <h2 className="view-title">💳 Card Console</h2>
      <div className="admin-toolbar">
        <input
          type="text"
          className="form-input"
          placeholder="Search cardholder, type, or last 4..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="all">All Card States</option>
          <option value="active">Active</option>
          <option value="frozen">Frozen</option>
        </select>
        <button className="btn-outline" onClick={loadData}>Refresh Cards</button>
      </div>

      <div className="view-card" style={{padding:0}}>
        <table className="db-table">
          <thead>
            <tr>
              <th>Cardholder</th>
              <th>Card Details</th>
              <th>Limits (GBP)</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCards.map(c => (
              <tr key={c.id}>
                <td>
                  <div className="admin-data-primary">{c.profiles?.first_name || '—'} {c.profiles?.last_name || ''}</div>
                </td>
                <td>
                  <div className="admin-data-primary">{c.card_type || 'Card'}</div>
                  <div className="admin-data-secondary">**** {c.last_four || '????'} | Exp: {c.expiry || 'N/A'}</div>
                </td>
                <td>
                  <div className="admin-data-secondary">
                    Limit: {fmt(c.spending_limit)}<br />
                    ATM: {fmt(c.daily_atm_limit)}
                  </div>
                </td>
                <td>
                  {c.frozen ? <span className="badge" style={{background:'#fce4ec',color:'#c62828'}}>Frozen</span> : <span className="badge" style={{background:'#e8f5e9',color:'#2e7d32'}}>Active</span>}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn-sm" onClick={() => setEditing(c)} style={{marginRight:8}}>Manage</button>
                  <button className="btn-sm btn-sm--danger" onClick={() => deleteCard(c.id)}>Cancel</button>
                </td>
              </tr>
            ))}
            {filteredCards.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#888', padding: 24 }}>
                  No cards found for current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

// 5. CREDIT ACCOUNT VIEW (Add Money)
function AdminCreditView({ users, accounts, loadData }) {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedAccId, setSelectedAccId] = useState('');
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [method, setMethod] = useState('ACH Transfer');
  const [creditSource, setCreditSource] = useState('');
  const [description, setDescription] = useState('');
  const [holdHours, setHoldHours] = useState('0');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleCredit = async (e) => {
    e.preventDefault();
    if (!selectedAccId || !amount || Number(amount) <= 0) return;
    setBusy(true);
    setMsg(null);

    const acc = accounts.find(a => a.id === selectedAccId);
    if (!acc) return;

    const hold = Number(holdHours);
    const isPending = hold > 0;
    const category = buildCreditCategory({ method, holdHours: hold });
    const source = creditSource.trim();
    const desc = description.trim();
    const methodLabel = method.toLowerCase();
    const txNameCore = source
      ? `A ${methodLabel} from ${source}`
      : `A ${methodLabel} credit`;
    const txNameBase = desc ? `${txNameCore} - ${desc}` : txNameCore;
    const txName = isPending ? `${txNameBase} - Pending` : txNameBase;
    const txReference = ref || desc || ('DEP-' + Date.now().toString().slice(-6));

    if (!isPending) {
      const newBalance = Number(acc.balance) + Number(amount);
      const newAvailable = Number(acc.available) + Number(amount);

      const { error: updErr } = await supabase.from('accounts').update({
        balance: newBalance,
        available: newAvailable
      }).eq('id', selectedAccId);

      if (updErr) {
        setMsg({ type: 'error', text: updErr.message });
        setBusy(false);
        return;
      }
    }

    const { error: txErr } = await supabase.from('transactions').insert({
      user_id: acc.user_id,
      account_id: acc.id,
      name: txName,
      amount: Number(amount),
      type: isPending ? 'Pending' : 'Incoming',
      reference: txReference,
      category
    });

    if (txErr) {
      setMsg({ type: 'error', text: txErr.message });
      setBusy(false);
      return;
    }

    setMsg({
      type: 'success',
      text: isPending
        ? `Credit of ${fmt(amount)} created as pending (${method}) for ${hold} hours. User will see pending hold notice.`
        : `Successfully credited ${fmt(amount)} to account ${acc.account_number} via ${method}.`
    });
    setAmount('');
    setRef('');
    setMethod('ACH Transfer');
    setCreditSource('');
    setDescription('');
    setHoldHours('0');
    setBusy(false);
    loadData();
  };

  const filteredAccounts = accounts.filter(a => a.user_id === selectedUserId);

  return (
    <div className="view-root">
      <h2 className="view-title">💰 Credit User Account</h2>
      <p className="view-sub">Add funds directly to a user's account and log a transaction.</p>

      <div className="view-card">
        <form className="form-grid" onSubmit={handleCredit}>
          
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Select Destination User</label>
            <select 
              className="form-input" 
              value={selectedUserId} 
              onChange={e => {
                setSelectedUserId(e.target.value);
                setSelectedAccId(''); // reset account when user changes
              }} 
              required
            >
              <option value="">-- Select a user --</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.first_name} {u.last_name}
                </option>
              ))}
            </select>
          </div>

          {selectedUserId && (
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Select Destination Account</label>
              <select 
                className="form-input" 
                value={selectedAccId} 
                onChange={e => setSelectedAccId(e.target.value)} 
                required
              >
                <option value="">-- Select an account --</option>
                {filteredAccounts.length === 0 && <option value="" disabled>No accounts found for this user.</option>}
                {filteredAccounts.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.type} ({a.account_number}) - Bal: {fmt(a.balance)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-field">
            <label>Amount to Add (£)</label>
            <input 
              type="number" 
              step="0.01" 
              className="form-input" 
              placeholder="0.00"
              value={amount} 
              onChange={e => setAmount(e.target.value)} 
              required 
            />
          </div>

          <div className="form-field">
            <label>Transaction Reference (Optional)</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Manual Credit"
              value={ref} 
              onChange={e => setRef(e.target.value)} 
            />
          </div>

          <div className="form-field">
            <label>Funding Method</label>
            <select className="form-input" value={method} onChange={e => setMethod(e.target.value)} required>
              <option>ACH Transfer</option>
              <option>Wire</option>
              <option>Cheque</option>
              <option>Other</option>
            </select>
          </div>

          <div className="form-field">
            <label>Credit Source (Who is it from?)</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. ABC Holdings Ltd"
              value={creditSource}
              onChange={e => setCreditSource(e.target.value)}
              required
            />
          </div>

          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Description</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Vendor settlement for invoice 2026-042"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>Hold / Pending Period</label>
            <select className="form-input" value={holdHours} onChange={e => setHoldHours(e.target.value)}>
              <option value="0">No Hold (instant credit)</option>
              <option value="24">Pending for 24 hours</option>
              <option value="48">Pending for 48 hours</option>
            </select>
          </div>

          <div style={{ marginTop: 20, gridColumn: '1 / -1' }}>
            <button type="submit" className="btn-primary" disabled={busy || !selectedAccId}>
              {busy ? 'Processing...' : 'Confirm Deposit'}
            </button>
          </div>
        </form>
      </div>
      <StatusModal msg={msg} onClose={() => setMsg(null)} />
    </div>
  );
}

function AdminSupportView({ users, adminUser, unreadSupport, setUnreadSupport }) {
  const [chatUsers, setChatUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [ticketStatus, setTicketStatus] = useState('open');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [userTyping, setUserTyping] = useState(false);
  const typingTimeoutRef = React.useRef(null);
  const typingChannelRef = React.useRef(null);
  const messagesEndRef = React.useRef(null);

  // Smart Auto-Scrolling
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-add users to chat list if they send a message and aren't listed
  useEffect(() => {
    const activeUids = Object.keys(unreadSupport).filter(uid => unreadSupport[uid] > 0);
    const missing = activeUids.filter(uid => !chatUsers.includes(uid));
    if (missing.length > 0) {
      setChatUsers(prev => {
        const toAdd = missing.filter(uid => !prev.includes(uid));
        return [...toAdd, ...prev];
      });
    }
  }, [unreadSupport, chatUsers]);

  useEffect(() => {
    let mounted = true;
    let convoChannel;
    let presenceChannel;
    let typingChannel;
    let ticketChannel;

    const loadConversations = async () => {
      const { data } = await supabase
        .from('support_messages')
        .select('user_id, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      const unique = [];
      const seen = new Set();
      (data || []).forEach((d) => {
        if (!seen.has(d.user_id)) {
          seen.add(d.user_id);
          unique.push(d.user_id);
        }
      });
      if (mounted) {
        setChatUsers(unique);
        if (!selectedUserId && unique.length) setSelectedUserId(unique[0]);
      }
    };

    const loadMessages = async () => {
      if (!selectedUserId) return;
      const { data } = await supabase
        .from('support_messages')
        .select('*')
        .eq('user_id', selectedUserId)
        .order('created_at', { ascending: true })
        .limit(300);
      if (mounted) setMessages(data || []);
    };

    const loadTicket = async () => {
      if (!selectedUserId) return;
      const { data } = await supabase
        .from('support_tickets')
        .select('status')
        .eq('user_id', selectedUserId)
        .single();
      if (mounted) setTicketStatus(data?.status || 'open');
    };

    loadConversations();
    loadMessages();
    loadTicket();

    if (selectedUserId) {
      convoChannel = supabase
        .channel(`admin-support-${selectedUserId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'support_messages', filter: `user_id=eq.${selectedUserId}` },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              setMessages((prev) => {
                if (prev.some(m => m.id === payload.new.id)) return prev;
                return [...prev, payload.new];
              });
              if (!chatUsers.includes(payload.new.user_id)) {
                setChatUsers((prev) => [payload.new.user_id, ...prev]);
              }
            }
          }
        )
        .subscribe();

      ticketChannel = supabase
        .channel(`admin-ticket-${selectedUserId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'support_tickets', filter: `user_id=eq.${selectedUserId}` },
          (payload) => {
            if (mounted) setTicketStatus(payload.new.status);
          }
        )
        .subscribe();

      typingChannel = supabase
        .channel(`support-typing-${selectedUserId}`)
        .on('presence', { event: 'sync' }, () => {
          const state = typingChannel.presenceState();
          const typing = Object.values(state).flat().some((p) => p.role === 'user' && p.typing);
          setUserTyping(typing);
        });
      typingChannel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          typingChannelRef.current = typingChannel;
          await typingChannel.track({ role: 'admin', userId: adminUser?.id, typing: false, ts: Date.now() });
        }
      });
    }

    // Mark admin as currently active in support presence.
    presenceChannel = supabase.channel('support-admin-presence').on('presence', { event: 'sync' }, () => {});
    presenceChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({ role: 'admin', userId: adminUser?.id, ts: Date.now() });
      }
    });

    return () => {
      mounted = false;
      if (convoChannel) supabase.removeChannel(convoChannel);
      if (presenceChannel) supabase.removeChannel(presenceChannel);
      if (ticketChannel) supabase.removeChannel(ticketChannel);
      if (typingChannel) supabase.removeChannel(typingChannel);
      typingChannelRef.current = null;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [selectedUserId, adminUser?.id]);

  useEffect(() => {
    if (!selectedUserId) return;
    setUnreadSupport((prev) => ({ ...prev, [selectedUserId]: 0 }));
  }, [selectedUserId, setUnreadSupport]);

  const trackAdminTyping = async () => {
    if (!typingChannelRef.current || !adminUser?.id || ticketStatus === 'closed') return;
    await typingChannelRef.current.track({ role: 'admin', userId: adminUser.id, typing: true, ts: Date.now() });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(async () => {
      if (typingChannelRef.current) {
        await typingChannelRef.current.track({ role: 'admin', userId: adminUser.id, typing: false, ts: Date.now() });
      }
    }, 1200);
  };

  const sendReply = async () => {
    if (!draft.trim() || !selectedUserId || !adminUser?.id || ticketStatus === 'closed') return;
    setBusy(true);
    
    // Optimistic UI update for instant feedback
    const messageContent = draft.trim();
    const tempId = crypto.randomUUID();
    const optimisticMsg = {
      id: tempId,
      user_id: selectedUserId,
      sender_id: adminUser.id,
      sender_role: 'admin',
      message: messageContent,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, optimisticMsg]);
    setDraft('');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (typingChannelRef.current) {
      typingChannelRef.current.track({ role: 'admin', userId: adminUser.id, typing: false, ts: Date.now() });
    }
    
    await supabase.from('support_tickets').upsert(
      { user_id: selectedUserId, status: 'open', updated_at: new Date().toISOString(), closed_at: null },
      { onConflict: 'user_id' }
    );
    const { data, error } = await supabase.from('support_messages').insert({
      user_id: selectedUserId,
      sender_id: adminUser.id,
      sender_role: 'admin',
      message: messageContent,
    }).select().single();
    
    if (!error && data) {
       // Replace temp message with actual database record
       setMessages(prev => prev.map(m => m.id === tempId ? data : m));
    }
    
    setBusy(false);
  };

  const userLookup = Object.fromEntries(users.map((u) => [u.id, u]));

  return (
    <div className="view-root">
      <h2 className="view-title">🤖 Support Chat Console</h2>
      <div className="view-card" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 14 }}>
        <div style={{ borderRight: '1px solid #e0e4ea', paddingRight: 10, maxHeight: 420, overflowY: 'auto' }}>
          <h3 className="view-sub" style={{ marginBottom: 8 }}>Users in Queue</h3>
          {chatUsers.length === 0 ? (
            <p style={{ color: '#888', fontSize: 13 }}>No active chats yet.</p>
          ) : chatUsers.map((uid) => (
            <button
              key={uid}
              className="db-quick-link"
              style={{ width: '100%', marginBottom: 6, background: selectedUserId === uid ? '#e8f0fe' : '#f5f7fa', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              onClick={() => setSelectedUserId(uid)}
            >
              <span>{(userLookup[uid]?.first_name || 'User')} {(userLookup[uid]?.last_name || uid.slice(0, 6))}</span>
              {unreadSupport[uid] > 0 && (
                <span style={{ background: '#c62828', color: '#fff', borderRadius: 999, padding: '2px 8px', fontSize: 11, fontWeight: 'bold' }}>
                  {unreadSupport[uid]}
                </span>
              )}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ flex: 1, maxHeight: 320, overflowY: 'auto', border: '1px solid #e0e4ea', borderRadius: 8, padding: 10, background: '#fafafa', display: 'flex', flexDirection: 'column' }}>
            {messages.length === 0 ? (
              <p style={{ color: '#888', fontSize: 13 }}>Select a user and respond to their support queries.</p>
            ) : messages.map((m) => (
              <div key={m.id} style={{ marginBottom: 8, textAlign: m.sender_role === 'admin' ? 'right' : 'left' }}>
                <div style={{
                  display: 'inline-block',
                  background: m.sender_role === 'admin' ? '#e8f0fe' : '#e8f5e9',
                  borderRadius: 8,
                  padding: '8px 12px',
                  maxWidth: '84%',
                  fontSize: 13,
                  textAlign: 'left'
                }}>
                  <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 4, color: m.sender_role === 'admin' ? '#1565c0' : '#2e7d32' }}>
                    {m.sender_role === 'admin' ? 'You (Admin)' : `${userLookup[m.user_id]?.first_name || 'User'}`}
                  </div>
                  <div style={{ lineHeight: '1.4' }}>{m.message}</div>
                  <div style={{ fontSize: 10, color: '#888', marginTop: 6, textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '4px' }}>
                    <span>{new Date(m.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    {m.sender_role === 'admin' && <span style={{ color: '#2196f3' }}>✓✓</span>}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          
          {userTyping && ticketStatus !== 'closed' && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#1565c0', fontWeight: 600 }}>
              User is typing...
            </div>
          )}
          
          <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
            {ticketStatus === 'closed' ? (
              <div style={{ flex: 1, background: '#f5f5f5', padding: '10px', borderRadius: '6px', textAlign: 'center', color: '#888', fontSize: '13px', border: '1px dashed #ccc' }}>
                This support ticket was automatically closed due to inactivity.
              </div>
            ) : (
              <>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    trackAdminTyping();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') sendReply();
                  }}
                  placeholder="Reply to user..."
                />
                <button className="btn-primary" onClick={sendReply} disabled={busy || !draft.trim() || !selectedUserId}>
                  {busy ? 'Sending...' : 'Send'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── MAIN ADMIN DASHBOARD SHELL ──
export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const [users, setUsers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [nav, setNav] = useState('users');
  const [unreadSupport, setUnreadSupport] = useState({});

  const NAV = [
    { id: 'users', label: 'Manage Users', icon: '👥' },
    { id: 'accounts', label: 'Manage Accounts', icon: '🏦' },
    { id: 'credit', label: 'Credit Account', icon: '💰' },
    { id: 'cards', label: 'Card Console', icon: '💳' },
    { id: 'transactions', label: 'Platform Logs', icon: '💸' },
    { id: 'support', label: 'Support Chat', icon: '🤖' },
  ];

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  // Admin console realtime refresh for CRUD changes across sessions.
  useEffect(() => {
    if (!user) return undefined;
    const channel = supabase
      .channel('admin-live-crud')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards' }, () => loadData())
      .subscribe();
      
    const queueChannel = supabase
      .channel('admin-global-queue')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, (payload) => {
        if (payload.new.sender_role === 'user') {
          setUnreadSupport((prev) => ({ ...prev, [payload.new.user_id]: (prev[payload.new.user_id] || 0) + 1 }));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(queueChannel);
    };
  }, [user]);

  const releaseDueHeldCredits = async () => {
    const { data: pendingTxns } = await supabase
      .from('transactions')
      .select('id, account_id, amount, category, name, type')
      .ilike('category', `${HOLD_CATEGORY_PREFIX}%`)
      .order('created_at', { ascending: false })
      .limit(300);

    if (!pendingTxns?.length) return;

    const now = Date.now();
    for (const txn of pendingTxns) {
      const parsed = parseCreditCategory(txn.category);
      if (!parsed || parsed.status !== 'PENDING' || !parsed.holdUntil) continue;
      if (new Date(parsed.holdUntil).getTime() > now) continue;

      const { data: account } = await supabase
        .from('accounts')
        .select('id, balance, available')
        .eq('id', txn.account_id)
        .single();
      if (!account) continue;

      await supabase.from('accounts').update({
        balance: Number(account.balance || 0) + Number(txn.amount || 0),
        available: Number(account.available || 0) + Number(txn.amount || 0),
      }).eq('id', account.id);

      const releasedCategory = txn.category.replace('STATUS:PENDING', 'STATUS:RELEASED');
      await supabase.from('transactions').update({
        category: releasedCategory,
        type: 'Incoming',
        name: (txn.name || 'Deposit Credit').replace(' - Pending', ' - Released'),
      }).eq('id', txn.id);
    }
  };

  const loadData = async () => {
    await releaseDueHeldCredits();
    const [uRes, aRes, tRes, cRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('accounts').select('*, profiles(first_name, last_name)').order('created_at', { ascending: false }),
      supabase.from('transactions').select('*, accounts(account_number, profiles(first_name, last_name))').order('created_at', { ascending: false }).limit(100),
      supabase.from('cards').select('*, profiles(first_name, last_name)').order('created_at', { ascending: false })
    ]);

    if (uRes.data) setUsers(uRes.data);
    if (aRes.data) setAccounts(aRes.data);
    if (tRes.data) setTransactions(tRes.data);
    if (cRes.data) setCards(cRes.data);
    setLoading(false);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login/pvb');
  };

  const downloadCsv = (filename, rows) => {
    if (!rows.length) {
      setBanner({ type: 'error', text: 'No records available to export.' });
      return;
    }
    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBanner({ type: 'success', text: `${filename} exported successfully.` });
  };

  const exportUsers = () => {
    const rows = [
      ['id', 'first_name', 'last_name', 'is_admin', 'created_at'],
      ...users.map((u) => [u.id, u.first_name, u.last_name, u.is_admin ? 'yes' : 'no', u.created_at]),
    ];
    downloadCsv('admin-users.csv', rows);
  };

  const exportTransactions = () => {
    const rows = [
      ['id', 'user', 'account', 'name', 'reference', 'amount', 'created_at'],
      ...transactions.map((t) => [
        t.id,
        `${t.accounts?.profiles?.first_name || ''} ${t.accounts?.profiles?.last_name || ''}`.trim(),
        t.accounts?.account_number || '',
        t.name,
        t.reference || '',
        t.amount,
        t.created_at,
      ]),
    ];
    downloadCsv('admin-transactions.csv', rows);
  };

  const openAlerts = () => {
    setNav('transactions');
    setBanner({ type: 'success', text: 'Opened platform logs to review compliance alerts.' });
  };

  const displayName = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Admin';
  const totalSystemBalance = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
  const frozenAccounts = accounts.filter((a) => a.frozen).length;
  const frozenCards = cards.filter((c) => c.frozen).length;
  const adminUsers = users.filter((u) => u.is_admin).length;

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' Hours';

  const hour = now.getHours();
  let greeting = 'Good evening';
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 18) greeting = 'Good afternoon';
  const lastLogin = user?.last_sign_in_at
    ? new Date(user.last_sign_in_at).toLocaleString('en-GB',{hour:'2-digit',minute:'2-digit',weekday:'long',day:'numeric',month:'long',year:'numeric'})
    : '—';

  const totalUnreadSupport = Object.values(unreadSupport).reduce((a, b) => a + b, 0);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dropdownRef = React.useRef(null);
  
  // Set notifications dynamically: +1 if there are frozen accounts, +total unread chat messages
  const baseNotifications = frozenAccounts > 0 ? 1 : 0;
  const notifications = baseNotifications + totalUnreadSupport;
  
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  React.useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotificationsDropdown(false);
      }
    }
    if (showNotificationsDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showNotificationsDropdown]);

  const generatedNotifications = [];
  if (frozenAccounts > 0) {
    generatedNotifications.push({ id: 'frozen', title: 'System Status', message: `${frozenAccounts} frozen accounts require review`, date: new Date().toLocaleDateString('en-GB') });
  }
  if (totalUnreadSupport > 0) {
    generatedNotifications.push({ id: 'support', title: 'Support Chat', message: `You have ${totalUnreadSupport} unread support messages`, date: new Date().toLocaleDateString('en-GB'), onClick: () => { setNav('support'); setShowNotificationsDropdown(false); } });
  }

  if (loading) {
    return <div className="db-root" style={{alignItems:'center',justifyContent:'center'}}><p className="loading-text">Loading Admin System…</p></div>;
  }
  const viewMap = {
    users: <AdminUsersView users={users} loadData={loadData} />,
    accounts: <AdminAccountsView accounts={accounts} loadData={loadData} />,
    credit: <AdminCreditView users={users} accounts={accounts} loadData={loadData} />,
    cards: <AdminCardsView cards={cards} loadData={loadData} />,
    transactions: <AdminTransactionsView transactions={transactions} />,
    support: <AdminSupportView users={users} adminUser={user} unreadSupport={unreadSupport} setUnreadSupport={setUnreadSupport} />,
  };


  return (
    <div className="db-root">
      {/* Mobile hamburger */}
      <button className="db-hamburger" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
        <span className={`db-hamburger__bar${sidebarOpen ? ' db-hamburger__bar--open' : ''}`} />
      </button>

      {/* Sidebar overlay for mobile */}
      {sidebarOpen && <div className="db-sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* ── Sidebar ── */}
      <aside className={`db-sidebar${sidebarOpen ? ' db-sidebar--open' : ''}`}>
        <div className="db-sidebar__logo"><Logo /></div>
        <nav className="db-nav">
          {NAV.map(item => (
            <button
              key={item.id}
              className={`db-nav__item${nav === item.id ? ' db-nav__item--active' : ''}`}
              onClick={() => { setNav(item.id); setSidebarOpen(false); }}
            >
              <span className="db-nav__icon">{item.icon}</span>
              <span className="db-nav__label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="db-sidebar__footer">
          <button className="db-footer-btn" onClick={() => { handleLogout(); setSidebarOpen(false); }} style={{color:'#c62828'}}>🔐 Logout Admin</button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="db-main">
        <div className="db-topbar-gradient" />

        {/* Header panel */}
        <div className="db-header-panel">
          <div className="db-header-panel__greeting">
            <div className="db-greeting">{greeting},</div>
            <h2 className="db-user-name">Admin: {displayName}</h2>
          </div>
          <div className="db-header-panel__balance">
            <div className="db-balance-col">
              <p className="db-label">Total Platform Assets:</p>
              <p className="db-balance-amount">{fmt(totalSystemBalance)} <span className="db-balance-currency">GBP</span></p>
            </div>
            <div className="db-balance-col">
              <p className="db-label">System Status</p>
              <p className="db-spending" style={{color:'#2e7d32'}}>● Operational ({accounts.length} Active)</p>
            </div>
          </div>
          <div className="db-header-panel__info">
            {[['🕐', 'Date:', dateStr], ['🕐', 'Time:', timeStr], ['👥', 'Registered Users:', users.length]].map(([ic, lb, vl], i) => (
              <div key={i} className="db-info-row">
                <span className="db-info-icon">{ic}</span>
                <div><span className="db-info-label">{lb}</span><span className="db-info-value">{vl}</span></div>
              </div>
            ))}
          </div>
          <div ref={dropdownRef} className="db-header-panel__user">
              <div className="db-avatar-wrapper" style={{ position: 'relative' }}>
                <div className="db-avatar">
                  <svg viewBox="0 0 40 40" width="46" height="46" fill="none">
                    <circle cx="20" cy="20" r="20" fill="#e2e8f0" />
                    <circle cx="20" cy="16" r="7" fill="#94a3b8" />
                    <ellipse cx="20" cy="34" rx="12" ry="8" fill="#94a3b8" />
                  </svg>
                </div>
                <div className="db-account-active-badge">Active</div>
              </div>
              <div style={{ display: 'flex', gap: '12px', position: 'relative' }}>
                <button className="db-icon-btn" onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)} title="Notifications" style={{ position: 'relative' }}>
                  <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                  {notifications > 0 && (
                    <span className="db-notification-badge">{notifications > 9 ? '9+' : notifications}</span>
                  )}
                </button>
                {showNotificationsDropdown && (
                  <div className="db-notifications-dropdown">
                    <div className="db-notifications-dropdown__header">
                      <h3>Admin Alerts</h3>
                      <button onClick={() => setShowNotificationsDropdown(false)}>✕</button>
                    </div>
                    <div className="db-notifications-dropdown__list">
                      {generatedNotifications.length === 0 ? (
                        <div className="db-notifications-dropdown__empty">No recent notifications</div>
                      ) : (
                        generatedNotifications.map(n => (
                          <div 
                            key={n.id} 
                            className="db-notification-item" 
                            onClick={n.onClick}
                            style={{ cursor: n.onClick ? 'pointer' : 'default' }}
                          >
                            <div className="db-notification-item__title">{n.title}</div>
                            <div className="db-notification-item__message">{n.message}</div>
                            <div className="db-notification-item__date">{n.date}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
                <button className="db-icon-btn db-icon-btn--logout" onClick={handleLogout} title="Secure Logout">
                  <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                </button>
              </div>
          </div>
        </div>

        {/* Body */}
        <div className="db-body">
          <div className="db-content">
            {banner && (
              <div className={banner.type === 'error' ? 'admin-banner admin-banner--error' : 'admin-banner'}>
                <span>{banner.text}</span>
                <button className="btn-sm" onClick={() => setBanner(null)}>Dismiss</button>
              </div>
            )}
            {viewMap[nav]}
          </div>
          
          <aside className="db-right-panel">
            <button className="db-customize-btn" onClick={() => loadData()}>🔄 Refresh Global State</button>
            
            <div className="db-widget" style={{ borderColor: '#fecaca', background: '#fef2f2' }}>
              <h3 className="db-widget__title" style={{ color: '#dc2626' }}>Action Required</h3>
              <div className="db-expenses">
                <div className="db-expense-row">
                  <span style={{color: '#991b1b'}}>Frozen Accounts:</span><strong style={{color: '#dc2626'}}>{frozenAccounts}</strong>
                </div>
                <div className="db-expense-row">
                  <span style={{color: '#991b1b'}}>Frozen Cards:</span><strong style={{color: '#dc2626'}}>{frozenCards}</strong>
                </div>
              </div>
            </div>

            <div className="db-widget">
              <h3 className="db-widget__title">Platform Pulse</h3>
              <div className="db-expenses">
                <div className="db-expense-row">
                  <span>Total Users:</span><strong>{users.length}</strong>
                </div>
                <div className="db-expense-row">
                  <span>Total Accounts:</span><strong>{accounts.length}</strong>
                </div>
                <div className="db-expense-row">
                  <span>Total Transactions:</span><strong>{transactions.length}</strong>
                </div>
                <div className="db-expense-row">
                  <span>Admin Count:</span><strong style={{color:'#1565c0'}}>{adminUsers}</strong>
                </div>
              </div>
            </div>

            <div className="db-widget">
              <h3 className="db-widget__title">Quick Commands</h3>
              <div className="db-quick-links">
                <button className="db-quick-link" onClick={() => setNav('credit')}>💰 Fast Credit Entry</button>
                <button className="db-quick-link" onClick={() => setNav('users')}>👥 Audit User List</button>
                <button className="db-quick-link" onClick={() => setNav('accounts')}>🏦 View Balances</button>
                <button className="db-quick-link" onClick={exportTransactions}>📥 Download Ops CSV</button>
              </div>
            </div>

            <div className="db-widget db-go-green" style={{background:'#e8f5e9', borderColor:'#a5d6a7'}}>
              <p className="db-go-green__title" style={{color:'#2e7d32'}}>System Secured</p>
              <p className="db-go-green__sub" style={{color:'#2e7d32'}}>Encryption & Logging Active</p>
              <button className="db-go-green__plant" onClick={openAlerts} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>🛡️</button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
