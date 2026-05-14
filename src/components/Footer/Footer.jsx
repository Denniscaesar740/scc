import React from 'react';
import Logo from '../Logo/Logo';
import { footerMenus, socialLinks } from '../../data/navigation';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <h2 className="screen-reader-text">Site footer</h2>

      <div className="footer__site-branding">
        <a href="https://www.sc.com/en/" className="site-branding__link" rel="home">
          <Logo />
        </a>
      </div>

      <div className="footer__menu-container">
        <div className="footer__menu-container-inner">
          {footerMenus.map((menu, menuIndex) => (
            <div key={menuIndex} className="footer__menu">
              <nav role="navigation" aria-label={`Footer Menu ${menuIndex}`}>
                <h2 className="screen-reader-text">Footer Menu {menuIndex}</h2>
                <ul id={`footer-menu-${menuIndex + 1}`} className={`menu menu__desktop-${menuIndex}`}>
                  {menu.map((item) => (
                    <li key={item.label} className="menu-item">
                      <a href={item.href}>{item.label}</a>
                    </li>
                  ))}
                  {menuIndex === 1 && (
                    <li className="menu-item">
                      <a className="ot-sdk-show-settings" href="https://www.sc.com/en/cookie-policy/" target="_blank" rel="noopener noreferrer">
                        Manage cookies
                      </a>
                    </li>
                  )}
                </ul>
              </nav>
            </div>
          ))}
        </div>

        <div className="footer__menu--social-credits">
          <nav className="footer__menu--social" role="navigation" aria-label="Social Media Menu">
            <h3 className="screen-reader-text">Social Menu</h3>
            <ul>
              {socialLinks.map((social) => (
                <li key={social.name}>
                  <a
                    className={social.className}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="screen-reader-text">{social.name}</span>
                    <span className="screen-reader-text target-blank">(Opens in a new window)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <p className="footer__legal">
            &copy; Standard Chartered 2026. <br />
            All Rights Reserved.
          </p>
        </div>
      </div>

      <div className="footer__additional-info">
        <div className="footer__additional-info__left"></div>
        <div className="footer__additional-info__right"></div>
      </div>
    </footer>
  );
};

export default Footer;
