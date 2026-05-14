import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo/Logo';
import { useAuth } from '../lib/AuthContext';
import { useAccounts, useTransactions } from '../lib/useSupabase';
import { supabase } from '../lib/supabase';
import AccountsView from './views/AccountsView';
import LoanView from './views/LoanView';
import GlobalLinkView from './views/GlobalLinkView';
import BillsView from './views/BillsView';
import PaymentsView from './views/PaymentsView';
import TransfersView from './views/TransfersView';
import OrdersView from './views/OrdersView';
import EStatementsView from './views/eStatementsView';
import CardManagementView from './views/CardManagementView';
import PreferenceView from './views/PreferenceView';
import AccountSettingsView from './views/AccountSettingsView';
import './Dashboard.css';
import './DashboardResponsive.css';

const fmt = n => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n);

const NAV = [
  { id: 'overview', label: 'Overview', icon: '⊞' },
  { id: 'accounts', label: 'Accounts', icon: '👥' },
  { id: 'loan', label: 'Loans', icon: '🏦' },
  { id: 'global', label: 'Global Link', icon: '🌐' },
  { id: 'bills', label: 'Bills', icon: '📄' },
  { id: 'payments', label: 'Payments', icon: '💸' },
  { id: 'transfers', label: 'Transfers', icon: '🔁' },
  { id: 'orders', label: 'Orders', icon: '📋' },
  { id: 'estatements', label: 'eStatements', icon: '📑' },
  { id: 'cards', label: 'Card Management', icon: '💳' },
  { id: 'preference', label: 'My Preference', icon: '⚙' },
  { id: 'settings', label: 'Account Settings', icon: '🔧' },
];

/* ── Overview — reads real data ── */
function OverviewView({ setNav }) {
  const { data: accounts, loading: accLoading } = useAccounts();
  const { data: txns, loading: txLoading } = useTransactions();
  const { profile } = useAuth();
  const [tab, setTab] = useState('budget');

  const displayName = profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Card Holder';
  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);

  return (
    <div className="view-root">
      {accLoading ? <p className="loading-text">Loading…</p> : (
        accounts.length === 0 ? (
          <div className="view-card" style={{ marginTop: 8 }}>
            <h3 className="view-sub">No accounts yet</h3>
            <p style={{ color: '#666', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
              This dashboard shows real data from Supabase. Once an account is created for your profile, balances and transactions will appear here.
            </p>
            <button className="btn-primary mt-12" onClick={() => setNav('accounts')}>
              Go to Accounts
            </button>
          </div>
        ) : (
          <div className="stats-row">
            {accounts.map(a => (
              <div key={a.id} className={`stat-card stat-card--${a.type.includes('Checking') ? 'blue' : a.type.includes('ISA') ? 'green' : 'purple'}`} onClick={() => setNav('accounts')} style={{ cursor: 'pointer' }}>
                <p>{a.type}</p><strong>{fmt(a.balance)}</strong>
              </div>
            ))}
          </div>
        )
      )}

      <section className="db-section mt-20">
        <h2 className="db-section__title">Debit Card</h2>
        <div className="db-tabs">
          {['budget', 'spending', 'balance'].map(t => (
            <button key={t} className={`db-tab${tab === t ? ' db-tab--active' : ''}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="db-card">
          <div className="db-card__top">
            <span className="db-card__name">{displayName}</span>
            <div className="db-card__logo"><Logo className="db-card__logo-svg" /></div>
          </div>
          <div className="db-card__balance">{fmt(totalBalance)}</div>
          <div className="db-card__bottom">
            <span className="db-card__number">•••• •XXX XXXX XXXX</span>
            <div className="db-card__chip">
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <circle cx="18" cy="18" r="16" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
                <circle cx="18" cy="18" r="9" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
                <line x1="2" y1="18" x2="34" y2="18" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
                <line x1="18" y1="2" x2="18" y2="34" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="db-section mt-20">
        <h2 className="db-section__title">Recent Transactions</h2>
        {txLoading ? <p className="loading-text">Loading…</p> : txns.length === 0 ? (
          <p style={{ color: '#888', textAlign: 'center', padding: 16 }}>No transactions yet.</p>
        ) : (
          <div className="db-transactions">
            {txns.slice(0, 7).map(tx => (
              <div key={tx.id} className="db-tx">
                <div className="db-tx__left">
                  <div className="db-tx__icon" data-type={tx.amount > 0 ? 'in' : 'out'}>{tx.amount > 0 ? '↓' : '↑'}</div>
                  <div><p className="db-tx__name">{tx.name}</p><p className="db-tx__type">{tx.type || '—'}</p></div>
                </div>
                <div className="db-tx__right">
                  <span className={`db-tx__amount db-tx__amount--${tx.amount > 0 ? 'in' : 'out'}`}>{tx.amount > 0 ? '+' : ''}{fmt(tx.amount)}</span>
                  <span className="db-tx__date">{new Date(tx.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ── Dashboard shell ── */
export default function Dashboard() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { data: accounts } = useAccounts();
  const { data: txns } = useTransactions();
  const [nav, setNav] = useState('overview');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [onlineAdmins, setOnlineAdmins] = useState(0);
  const [chatBusy, setChatBusy] = useState(false);
  const [adminTyping, setAdminTyping] = useState(false);
  const typingTimeoutRef = React.useRef(null);
  const typingChannelRef = React.useRef(null);
  const [notifications, setNotifications] = useState(0);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [lastTxnCount, setLastTxnCount] = useState(0);
  const [ticketStatus, setTicketStatus] = useState('open');
  const dropdownRef = React.useRef(null);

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

  const generatedNotifications = React.useMemo(() => {
    return txns.filter(tx => {
      const isCredit = tx.amount > 0;
      const isTransfer = (tx.type || '').toLowerCase().includes('transfer');
      const isHold = (tx.category || '').includes('ACCOUNT_ACCESS') || (tx.name || '').toLowerCase().includes('hold') || (tx.name || '').toLowerCase().includes('suspension');
      return isCredit || isTransfer || isHold;
    }).slice(0, 5).map(tx => {
      let title = '';
      if ((tx.category || '').includes('ACCOUNT_ACCESS') || (tx.name || '').toLowerCase().includes('suspension')) title = 'Security Alert';
      else if ((tx.name || '').toLowerCase().includes('hold')) title = 'Account Hold';
      else if (tx.amount > 0) title = 'Credit Received';
      else title = 'Transfer Initiated';
      return {
        id: tx.id,
        title,
        message: tx.name + (tx.amount ? ` • ${fmt(tx.amount)}` : ''),
        date: new Date(tx.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      }
    });
  }, [txns]);

  React.useEffect(() => {
    if (txns.length > lastTxnCount && lastTxnCount > 0) {
      setNotifications(n => n + (txns.length - lastTxnCount));
    }
    if (txns.length > 0 && lastTxnCount === 0) {
      setLastTxnCount(txns.length);
    }
  }, [txns.length, lastTxnCount]);

  // Idle check effect for support tickets (5 mins)
  React.useEffect(() => {
    if (!user || ticketStatus === 'closed') return;
    const interval = setInterval(async () => {
      const { data } = await supabase.from('support_tickets').select('updated_at, status').eq('user_id', user.id).single();
      if (data && data.status === 'open' && (Date.now() - new Date(data.updated_at).getTime() > 5 * 60 * 1000)) {
         await supabase.from('support_tickets').update({ status: 'closed', closed_at: new Date().toISOString() }).eq('user_id', user.id);
         setTicketStatus('closed');
      }
    }, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [user, ticketStatus]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login/pvb');
  };

  const displayName = profile
    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
    : 'User';

  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' Hours';
  
  const hour = now.getHours();
  let greeting = 'Good evening';
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 18) greeting = 'Good afternoon';
  const lastLogin = user?.last_sign_in_at
    ? new Date(user.last_sign_in_at).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '—';

  // Compute monthly spending from accounts
  const monthlySpending = accounts.length > 0 ? Math.round(totalBalance * 0.02) : 0;
  const anyFrozenAccount = accounts.some((a) => a.frozen);
  const latestAccessEvent = txns.find((t) => (t.category || '').includes('ACCOUNT_ACCESS|STATE:'));
  const holdState = latestAccessEvent?.category?.includes('STATE:INACTIVE') ? 'inactive' : (anyFrozenAccount ? 'frozen' : 'active');

  React.useEffect(() => {
    if (!user) return;
    let mounted = true;
    let msgChannel;
    let presenceChannel;
    let typingChannel;

    const loadMessages = async () => {
      const { data: ticketData } = await supabase.from('support_tickets').select('*').eq('user_id', user.id).single();
      if (ticketData) {
        if (ticketData.status === 'open' && (Date.now() - new Date(ticketData.updated_at).getTime() > 5 * 60 * 1000)) {
          await supabase.from('support_tickets').update({ status: 'closed', closed_at: new Date().toISOString() }).eq('user_id', user.id);
          if (mounted) setTicketStatus('closed');
        } else {
          if (mounted) setTicketStatus(ticketData.status);
        }
      }

      const { data } = await supabase
        .from('support_messages')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(200);
      if (mounted) setChatMessages(data || []);
    };

    loadMessages();

    msgChannel = supabase
      .channel(`support-messages-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_messages', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setChatMessages((prev) => {
              if (prev.some(m => m.id === payload.new.id)) return prev;
              return [...prev, payload.new];
            });
            if (payload.new.sender_role === 'admin') {
              setNotifications((n) => n + 1);
            }
          }
        }
      )
      .subscribe();

    presenceChannel = supabase
      .channel('support-admin-presence')
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const count = Object.values(state).flat().filter((p) => p.role === 'admin').length;
        setOnlineAdmins(count);
      })
      .subscribe();

    typingChannel = supabase
      .channel(`support-typing-${user.id}`)
      .on('presence', { event: 'sync' }, () => {
        const state = typingChannel.presenceState();
        const adminsTyping = Object.values(state)
          .flat()
          .some((p) => p.role === 'admin' && p.typing);
        setAdminTyping(adminsTyping);
      });
    typingChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        typingChannelRef.current = typingChannel;
        await typingChannel.track({ role: 'user', userId: user.id, typing: false, ts: Date.now() });
      }
    });

    return () => {
      mounted = false;
      if (msgChannel) supabase.removeChannel(msgChannel);
      if (presenceChannel) supabase.removeChannel(presenceChannel);
      if (typingChannel) supabase.removeChannel(typingChannel);
      typingChannelRef.current = null;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [user, holdState]);

  const trackUserTyping = async () => {
    if (!user || !typingChannelRef.current) return;
    await typingChannelRef.current.track({ role: 'user', userId: user.id, typing: true, ts: Date.now() });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(async () => {
      if (typingChannelRef.current) {
        await typingChannelRef.current.track({ role: 'user', userId: user.id, typing: false, ts: Date.now() });
      }
    }, 1200);
  };

  const sendSupportMessage = async () => {
    if (!chatInput.trim() || !user) return;
    setChatBusy(true);
    
    // Optimistic local update for instant Apple-like chat feel
    const messageContent = chatInput.trim();
    const tempId = crypto.randomUUID();
    const optimisticMsg = {
      id: tempId,
      user_id: user.id,
      sender_id: user.id,
      sender_role: 'user',
      message: messageContent,
      created_at: new Date().toISOString()
    };
    
    setChatMessages((prev) => [...prev, optimisticMsg]);
    setChatInput('');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (typingChannelRef.current) {
      typingChannelRef.current.track({ role: 'user', userId: user.id, typing: false, ts: Date.now() });
    }

    await supabase.from('support_tickets').upsert(
      { user_id: user.id, status: 'open', updated_at: new Date().toISOString(), closed_at: null },
      { onConflict: 'user_id' }
    );
    setTicketStatus('open');
    const { data, error } = await supabase.from('support_messages').insert({
      user_id: user.id,
      sender_id: user.id,
      sender_role: 'user',
      message: messageContent,
    }).select().single();
    
    if (!error && data) {
       // Replace the temp message with the actual database record
       setChatMessages(prev => prev.map(m => m.id === tempId ? data : m));
    }
    
    setChatBusy(false);
  };

  const viewMap = {
    overview: <OverviewView setNav={setNav} />,
    accounts: <AccountsView />,
    loan: <LoanView />,
    global: <GlobalLinkView />,
    bills: <BillsView />,
    payments: <PaymentsView />,
    transfers: <TransfersView />,
    orders: <OrdersView />,
    estatements: <EStatementsView />,
    cards: <CardManagementView />,
    preference: <PreferenceView />,
    settings: <AccountSettingsView />,
  };

  const [sidebarOpen, setSidebarOpen] = useState(false);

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
          <button className="db-footer-btn" onClick={() => { setChatOpen(true); setSidebarOpen(false); }}>💬 Chat</button>
          <button className="db-footer-btn" onClick={() => { setChatOpen(true); setSidebarOpen(false); }}>ℹ Help Chat</button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="db-main">
        <div className="db-topbar-gradient" />

        {/* Header panel — now dynamic */}
        <div className="db-header-panel">
          <div className="db-header-panel__greeting">
            <div className="db-greeting">{greeting},</div>
            <h2 className="db-user-name">{displayName}</h2>
          </div>
          <div className="db-header-panel__balance">
            <div className="db-balance-col">
              <p className="db-label">Total Balance:</p>
              <p className="db-balance-amount">{fmt(totalBalance)} <span className="db-balance-currency">GBP</span></p>
            </div>
            <div className="db-balance-col">
              <p className="db-label">Spending</p>
              <p className="db-spending">~{fmt(monthlySpending)} / month</p>
            </div>
          </div>
          <div className="db-header-panel__info">
            {[['🕐', 'Date:', dateStr], ['🕐', 'Time:', timeStr], ['📄', 'Last Logged In:', lastLogin]].map(([ic, lb, vl], i) => (
              <div key={i} className="db-info-row">
                <span className="db-info-icon">{ic}</span>
                <div><span className="db-info-label">{lb}</span><span className="db-info-value">{vl}</span></div>
              </div>
            ))}
          </div>
          <div className="db-header-panel__user" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: '20px' }}>
              <div className="db-avatar-wrapper" style={{ position: 'relative' }}>
                <div className="db-avatar">
                  <svg viewBox="0 0 40 40" width="46" height="46" fill="none">
                    <circle cx="20" cy="20" r="20" fill="#e2e8f0" />
                    <circle cx="20" cy="16" r="7" fill="#94a3b8" />
                    <ellipse cx="20" cy="34" rx="12" ry="8" fill="#94a3b8" />
                  </svg>
                </div>
                {holdState === 'active' && (
                  <div className="db-account-active-badge">Active</div>
                )}
              </div>
              <div ref={dropdownRef} style={{ display: 'flex', gap: '12px', position: 'relative' }}>
                <button className="db-icon-btn" onClick={() => { setNotifications(0); setShowNotificationsDropdown(!showNotificationsDropdown); }} title="Notifications" style={{ position: 'relative' }}>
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
                      <h3>Notifications</h3>
                      <button onClick={() => setShowNotificationsDropdown(false)}>✕</button>
                    </div>
                    <div className="db-notifications-dropdown__list">
                      {generatedNotifications.length === 0 ? (
                        <div className="db-notifications-dropdown__empty">No recent notifications</div>
                      ) : (
                        generatedNotifications.map(n => (
                          <div key={n.id} className="db-notification-item">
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
            {holdState !== 'active' && (
              <div className="alert-danger" style={{ background: '#fce4ec', color: '#c62828', padding: 12, borderRadius: 8, fontWeight: 700 }}>
                Your account is currently on hold ({holdState.toUpperCase()}). Sending money, withdrawals and selected payment features are restricted until reactivated.
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button className="btn-primary" style={{ padding: '6px 12px' }} onClick={() => setChatOpen(true)}>
                    Contact Support Chatbot
                  </button>
                  <span style={{ fontSize: 12, color: onlineAdmins > 0 ? '#2e7d32' : '#8a6d3b' }}>
                    {onlineAdmins > 0 ? `${onlineAdmins} admin(s) online now` : 'No admin online now - messages will queue'}
                  </span>
                </div>
              </div>
            )}
            {viewMap[nav]}
          </div>
          <aside className="db-right-panel">
            <button className="db-customize-btn">⚙ Customise Menu</button>
            <div className="db-widget">
              <h3 className="db-widget__title">Expenses</h3>
              <div className="db-expenses">
                {[['Daily', Math.round(monthlySpending / 30)], ['Weekly', Math.round(monthlySpending / 4)], ['Monthly', monthlySpending]].map(([l, v]) => (
                  <div key={l} className="db-expense-row"><span>{l}:</span><strong>{fmt(v)}</strong></div>
                ))}
              </div>
            </div>
            <div className="db-widget">
              <h3 className="db-widget__title">Quick Links</h3>
              <div className="db-quick-links">
                {[['🔁', 'Transfer', 'transfers'], ['📄', 'Pay Bills', 'bills'], ['🌐', 'Global Links', 'global']].map(([ic, lb, id]) => (
                  <button key={id} className="db-quick-link" onClick={() => setNav(id)}>{ic} {lb}</button>
                ))}
              </div>
            </div>
            <div className="db-widget db-go-green">
              <p className="db-go-green__title">Go Green</p>
              <p className="db-go-green__sub">Sign Up for<br />eStatement Now</p>
              <button className="db-go-green__plant" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 42 }} onClick={() => setNav('estatements')}>🌱</button>
            </div>
          </aside>
        </div>
      </div>

      {chatOpen && (
        <div className="branch-modal-overlay" onClick={() => setChatOpen(false)}>
          <div className="branch-modal" style={{ maxWidth: 620, textAlign: 'left' }} onClick={(e) => e.stopPropagation()}>
            <button className="branch-modal__close" onClick={() => setChatOpen(false)}>×</button>
            <h3 className="branch-modal__title">Support Chatbot</h3>
            <p className="branch-modal__desc">Real-time support with active admins for account hold issues.</p>
            <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid #e0e4ea', borderRadius: 8, padding: 10, background: '#fafafa' }}>
              {chatMessages.length === 0 ? (
                <p style={{ color: '#777', fontSize: 13 }}>Start a chat and an active admin will respond here.</p>
              ) : chatMessages.map((m) => (
                <div key={m.id} style={{ marginBottom: 8, textAlign: m.sender_role === 'user' ? 'right' : 'left' }}>
                  <div style={{
                    display: 'inline-block',
                    background: m.sender_role === 'user' ? '#e8f0fe' : '#e8f5e9',
                    borderRadius: 8,
                    padding: '8px 10px',
                    maxWidth: '84%',
                    fontSize: 13
                  }}>
                    <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 2 }}>
                      {m.sender_role === 'user' ? 'You' : 'Support Admin'}
                    </div>
                    {m.message}
                  </div>
                </div>
              ))}
            </div>
            {adminTyping && ticketStatus !== 'closed' && (
              <div style={{ marginTop: 8, fontSize: 12, color: '#2e7d32', fontWeight: 600 }}>
                Admin is typing...
              </div>
            )}
            {ticketStatus === 'closed' ? (
              <div style={{ marginTop: 12, padding: 12, background: '#f1f5f9', borderRadius: 8, textAlign: 'center' }}>
                <p style={{ color: '#64748b', fontSize: 13, marginBottom: 8 }}>This support case has been closed due to inactivity.</p>
                <button className="btn-primary" onClick={async () => {
                  setChatBusy(true);
                  setChatMessages([]);
                  await supabase.from('support_messages').delete().eq('user_id', user.id);
                  await supabase.from('support_tickets').upsert({ user_id: user.id, status: 'open', updated_at: new Date().toISOString(), closed_at: null }, { onConflict: 'user_id' });
                  setTicketStatus('open');
                  setChatBusy(false);
                }} disabled={chatBusy}>
                  {chatBusy ? 'Starting...' : 'Start New Chat'}
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  value={chatInput}
                  onChange={(e) => {
                    setChatInput(e.target.value);
                    trackUserTyping();
                  }}
                  placeholder="Describe your issue..."
                />
                <button className="btn-primary" onClick={sendSupportMessage} disabled={chatBusy || !chatInput.trim()}>
                  {chatBusy ? 'Sending...' : 'Send'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
