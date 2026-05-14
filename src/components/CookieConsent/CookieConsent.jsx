import React, { useState, useEffect } from 'react';
import './CookieConsent.css';

const CookieConsent = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has already consented
    const consent = localStorage.getItem('sc-cookie-consent');
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('sc-cookie-consent', 'accepted');
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('sc-cookie-consent', 'declined');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-consent-overlay">
      <div className="cookie-consent-container">
        <div className="cookie-consent-content">
          <h2>Your Privacy</h2>
          <p>
            We use cookies to ensure you get the best experience on our website. 
            By continuing to browse the site, you are agreeing to our use of cookies. 
            For more details about cookies and how to manage them, please see our{' '}
            <a href="#privacy">Cookie Policy</a>.
          </p>
        </div>
        <div className="cookie-consent-actions">
          <button className="cookie-btn-decline" onClick={handleDecline}>
            Manage Settings
          </button>
          <button className="cookie-btn-accept" onClick={handleAccept}>
            Accept All Cookies
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
