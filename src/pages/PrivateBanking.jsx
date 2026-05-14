import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo/Logo';
import { useAuth } from '../lib/AuthContext';
import './PrivateBanking.css';

/* ── Eye Icon ── */
const EyeOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20C5 20 1 12 1 12a18.45 18.45 0 0 1 5.06-5.94" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
  </svg>
);
const EyeOnIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6"/>
  </svg>
);



const PrivateBanking = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('login'); // 'login' | 'signup'
  const { signIn, signUp } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [lang, setLang] = useState('English');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    document.title = 'Standard Chartered Global Private Bank';
    return () => { document.title = 'Standard Chartered'; };
  }, []);

  /* Convert username → Supabase email (username@scprivatebank.co.uk) */
  const toEmail = (uname) => {
    const u = uname.trim().toLowerCase();
    return u.includes('@') ? u : `${u}@scprivatebank.co.uk`;
  };

  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    const { error } = await signIn(toEmail(username), password);
    setAuthLoading(false);
    if (error) {
      setAuthError('Invalid username or password. Please try again.');
    }
    // No manual navigate — PublicRoute watches auth state and redirects
    // automatically once user + profile are fully loaded. Calling navigate
    // here would race against the auth state update and cause a blank page.
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!username || !password) { setAuthError('Please fill in all required fields.'); return; }
    if (password.length < 6) { setAuthError('Password must be at least 6 characters.'); return; }
    setAuthError('');
    setAuthLoading(true);
    const { error } = await signUp(toEmail(username), password, {
      first_name: firstName || null,
      last_name:  lastName  || null,
    });
    setAuthLoading(false);
    if (error) setAuthError(error.message);
    else setAuthError('✓ Account created! You can now log in.');
  };

  const languages = ['English', '中文', 'Bahasa', 'العربية'];

  return (
    <div className="pvb-root">

      {/* ══ Top nav bar ══ */}
      <div className="pvb-topnav">
        <nav className="pvb-topnav__links">
          <a href="https://www.sc.com/en/help/" target="_blank" rel="noopener noreferrer">Online Guide</a>
          <span className="pvb-topnav__sep">|</span>
          <a href="https://www.sc.com/en/terms-of-use/" target="_blank" rel="noopener noreferrer">Terms of Use</a>
          <span className="pvb-topnav__sep">|</span>
          <a href="https://www.sc.com/en/cyber-security-and-fraud-safety/" target="_blank" rel="noopener noreferrer">Security Tips</a>
          <span className="pvb-topnav__sep">|</span>
          <a href="https://www.sc.com/en/about/fighting-financial-crime/" target="_blank" rel="noopener noreferrer">Fighting Fraud</a>
          <span className="pvb-topnav__sep">|</span>
          <a href="https://www.sc.com/en/contact-us/" target="_blank" rel="noopener noreferrer">Contact Us</a>
          <span className="pvb-topnav__sep">|</span>
          <a href="https://www.sc.com/en/privacy-policy/" target="_blank" rel="noopener noreferrer">Privacy Notice</a>
        </nav>
        <button className="pvb-topnav__sclink" onClick={() => navigate('/')} aria-label="Back to sc.com">
          <div className="pvb-logo">
            <Logo className="pvb-logo__svg" />
            <span className="pvb-logo__sub">global private bank</span>
          </div>
        </button>
      </div>

      {/* ══ Hero section ══ */}
      <div className="pvb-hero">

        {/* Language dropdown — top right inside hero */}
        <div className="pvb-lang">
          <button
            className="pvb-lang__btn"
            onClick={() => setLangOpen(!langOpen)}
            aria-haspopup="listbox"
            aria-expanded={langOpen}
          >
            {lang}
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          {langOpen && (
            <ul className="pvb-lang__menu" role="listbox">
              {languages.map(l => (
                <li key={l} role="option" aria-selected={lang === l}>
                  <button onClick={() => { setLang(l); setLangOpen(false); }}>{l}</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ── Left: Market Insights panel ── */}
        <div className="pvb-insights">
          <p className="pvb-insights__label">MARKET INSIGHTS</p>
          <h2 className="pvb-insights__heading">The earnings bedrock</h2>
          <ul className="pvb-insights__bullets">
            <li>
              US Q1 earnings have beaten estimates, led by the tech sector, providing strong
              foundation for the equity market rebound.
            </li>
            <li>
              This week, leading US tech firms reiterated strong guidance on AI capex growth
              and monetisation. This supports our bullish view on US and Asia ex-Japan equities
              which are likely to benefit the mo...
            </li>
          </ul>
          <button className="pvb-insights__cta" onClick={() => window.open('https://www.sc.com/en/wealth-retail-banking/wealth-solutions/wealth-insights/', '_blank', 'noopener,noreferrer')}>
            Read more
          </button>
        </div>

        {/* ── Right: Login card ── */}
        <div className="pvb-card">
          <h1 className="pvb-card__title">
            Welcome to Standard Chartered<br />Global Private Bank
          </h1>

          {/* Tabs */}
          <div className="pvb-tabs" role="tablist">
            <button
              role="tab"
              className={`pvb-tab ${activeTab === 'login' ? 'pvb-tab--active' : ''}`}
              aria-selected={activeTab === 'login'}
              onClick={() => setActiveTab('login')}
            >
              Login
            </button>
            <span className="pvb-tabs__sep">|</span>
            <button
              role="tab"
              className={`pvb-tab ${activeTab === 'signup' ? 'pvb-tab--active' : ''}`}
              aria-selected={activeTab === 'signup'}
              onClick={() => setActiveTab('signup')}
            >
              Sign Up
            </button>
          </div>

          {activeTab === 'login' ? (
            <form className="pvb-form" onSubmit={handleSubmit} noValidate>
              {/* Username */}
              <div className="pvb-field">
                <input
                  id="pvb-username"
                  type="text"
                  className="pvb-field__input"
                  placeholder="Case Sensitive Username *"
                  value={username}
                  autoComplete="username"
                  onChange={e => setUsername(e.target.value)}
                  aria-label="Case Sensitive Username"
                  required
                />
              </div>

              {/* Password */}
              <div className="pvb-field pvb-field--password">
                <input
                  id="pvb-password"
                  type={showPassword ? 'text' : 'password'}
                  className="pvb-field__input"
                  placeholder="Case Sensitive Password *"
                  value={password}
                  autoComplete="current-password"
                  onChange={e => setPassword(e.target.value)}
                  aria-label="Case Sensitive Password"
                  required
                />
                <button
                  type="button"
                  className="pvb-field__eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOnIcon /> : <EyeOffIcon />}
                </button>
              </div>

              {/* Error message */}
              {authError && (
                <p style={{fontSize:12,marginTop:4,color:authError.startsWith('✓')?'#2e7d32':'#c62828',fontWeight:600}}>{authError}</p>
              )}

              {/* LOGIN button */}
              <button type="submit" id="pvb-login-btn" className="pvb-btn--login" disabled={authLoading}>
                {authLoading ? 'Signing in…' : 'LOGIN'}
              </button>

              {/* Forgot links */}
              <div className="pvb-forgot">
                <a href="https://www.sc.com/en/help/" target="_blank" rel="noopener noreferrer" className="pvb-forgot__link">Forgot Username</a>
                <a href="https://www.sc.com/en/help/" target="_blank" rel="noopener noreferrer" className="pvb-forgot__link">Forgot Password</a>
              </div>
            </form>
          ) : (
            /* Sign Up tab — username-based Supabase registration */
            <form className="pvb-form" onSubmit={handleSignUp} noValidate>
              <div className="pvb-field">
                <input id="pvb-su-first" type="text" className="pvb-field__input" placeholder="First Name *" value={firstName} onChange={e=>setFirstName(e.target.value)} autoComplete="given-name" required/>
              </div>
              <div className="pvb-field">
                <input id="pvb-su-last" type="text" className="pvb-field__input" placeholder="Last Name *" value={lastName} onChange={e=>setLastName(e.target.value)} autoComplete="family-name" required/>
              </div>
              <div className="pvb-field">
                <input id="pvb-su-username" type="text" className="pvb-field__input" placeholder="Choose a Username *" value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required/>
              </div>
              <div className="pvb-field pvb-field--password">
                <input id="pvb-su-password" type={showPassword?'text':'password'} className="pvb-field__input" placeholder="Create Password (min 6 chars) *" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" required/>
                <button type="button" className="pvb-field__eye" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOnIcon/>:<EyeOffIcon/>}</button>
              </div>
              {authError && <p style={{fontSize:12,color:authError.startsWith('✓')?'#2e7d32':'#c62828',fontWeight:600}}>{authError}</p>}
              <button type="submit" className="pvb-btn--login" disabled={authLoading}>{authLoading?'Creating…':'CREATE ACCOUNT'}</button>
              <p style={{fontSize:12,color:'#888',marginTop:8}}>By registering you agree to our Terms of Use and Privacy Policy.</p>
            </form>
          )}
        </div>
      </div>

      {/* ══ Bottom notice bar ══ */}
      <div className="pvb-notice">
        <span className="pvb-notice__icon">⚠</span>
        <span className="pvb-notice__bold">Important Notice</span>
        <span className="pvb-notice__text">
          &nbsp;Protect your Personal Digital Keys; Beware of Fraudulent Links. Please be aware that there have been multiple reports of scammers, at times impor...
        </span>
        <button className="pvb-notice__cta" onClick={() => window.open('https://www.sc.com/en/cyber-security-and-fraud-safety/', '_blank', 'noopener,noreferrer')}>
          READ MORE
        </button>
      </div>
    </div>
  );
};

export default PrivateBanking;
