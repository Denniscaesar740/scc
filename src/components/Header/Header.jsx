import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../Logo/Logo';
import { mainNavItems, onlineBankingCountries } from '../../data/navigation';
import './Header.css';

const CountryList = () => (
  <ul className="country-list-scrollable">
    {onlineBankingCountries.map((country) => (
      <li key={country.name} className="menu-item main-menu__item">
        <a className="main-menu__link" href={country.url} target="_blank" rel="noopener noreferrer">
          {country.name}
        </a>
      </li>
    ))}
  </ul>
);

const SubMenuLevel1 = ({ item, isOpen, onToggle }) => {
  return (
    <li className={`main-menu__item has_children is-menu-accordion ${isOpen ? 'is-active' : ''}`}>
      <a
        tabIndex={0}
        className="main-menu__link"
        href={item.href}
        onClick={(e) => {
          e.preventDefault();
          onToggle();
        }}
      >
        {item.label}
      </a>
      <div className={`sub-menu-lv-1 ${isOpen ? 'is-visible' : ''}`}>
        <div className="sub-menu-content-container" tabIndex={-1}>
          <div className="card__content desktop-nav-only">
            <button type="button" className="sub-menu__back-button" onClick={onToggle}>
              {item.label}
            </button>
            <div className="card__text">
              <h3 className="card__heading">{item.label}</h3>
            </div>
            <p className="card__description"></p>
            <div className="card__cta">
              <div className="wp-block-buttons">
                <div className="wp-block-button">
                  <a href={item.href} tabIndex={0} className="wp-block-button__link" aria-label={`Learn more - ${item.label}`}>
                    Learn more
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div className="card__content mobile-nav-only">
            <a href={item.href} className="main-menu__link">{item.label}</a>
          </div>
        </div>
        {item.children && (
          <ul className="sub-menu">
            {item.children.map((child) => (
              <li key={child.label} className="main-menu__item">
                <a tabIndex={0} className="main-menu__link" href={child.href}>
                  {child.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
};

const MegaMenu = ({ navItem, isOpen, onOpen, onClose }) => {
  const [activeSubMenu, setActiveSubMenu] = useState(null);
  const menuRef = useRef(null);

  const handleSubToggle = (index) => {
    setActiveSubMenu(activeSubMenu === index ? null : index);
  };

  return (
    <li
      ref={menuRef}
      className={`main-menu__item has_children ${isOpen ? 'is-active' : ''}`}
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      <a
        tabIndex={0}
        className="main-menu__link"
        href={navItem.href}
        onClick={(e) => {
          e.preventDefault();
          isOpen ? onClose() : onOpen();
        }}
      >
        {navItem.label}
      </a>
      <div className={`sub-menu-lv-0 ${isOpen ? 'is-visible' : ''}`}>
        <div className="sub-menu-content-container" tabIndex={-1}>
          <div className="card__content desktop-nav-only">
            <button type="button" className="sub-menu__back-button" onClick={onClose}>
              {navItem.description ? navItem.label : navItem.label}
            </button>
            <div className="card__text">
              <h3 className="card__heading">{navItem.label}</h3>
            </div>
            {navItem.description && (
              <p className="card__description">{navItem.description}</p>
            )}
            {navItem.ctaHref && (
              <div className="card__cta">
                <div className="wp-block-buttons">
                  <div className="wp-block-button">
                    <a
                      href={navItem.ctaHref}
                      tabIndex={0}
                      className="wp-block-button__link"
                      aria-label={`${navItem.ctaLabel} - ${navItem.label}`}
                    >
                      {navItem.ctaLabel}
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>

          {navItem.mediaImage && (
            <div className="menu-media-filler desktop-nav-only media-type-image has-gradient">
              <div
                className="card__image"
                style={{ backgroundImage: `url(${navItem.mediaImage})` }}
              >
                <div className="card__text">
                  <p className="card__preheader">{navItem.mediaOverline}</p>
                  <h4 className="card__heading">{navItem.mediaHeading}</h4>
                </div>
              </div>
              <div className="card__content">
                <div className="card__cta">
                  <div className="wp-block-buttons">
                    <div className="wp-block-button is-style-buttons-tertiary is-style-icon-right-arrow">
                      <a href={navItem.mediaCtaHref} className="wp-block-button__link">
                        {navItem.mediaCtaLabel}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="card__content mobile-nav-only">
            <div className="card__text">
              <h3 className="card__heading highlights-secondary">
                <a href={navItem.href} className="card__heading__link">
                  {navItem.label}
                </a>
              </h3>
            </div>
          </div>
        </div>

        {/* Regular sub-menu items with accordions */}
        {navItem.subItems && navItem.subItems.length > 0 && (
          <ul className="sub-menu">
            {navItem.subItems.map((sub, idx) => (
              <SubMenuLevel1
                key={sub.label}
                item={sub}
                isOpen={activeSubMenu === idx}
                onToggle={() => handleSubToggle(idx)}
              />
            ))}
            {navItem.extraItems && (
              <ul className="sub-menu-extra">
                {navItem.extraItems.map((extra) => (
                  <li key={extra.label} className="main-menu__item">
                    <a tabIndex={0} className="main-menu__link" href={extra.href}>
                      {extra.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </ul>
        )}

        {/* Card-style items (Insights, Media) */}
        {navItem.cardItems && navItem.cardItems.length > 0 && (
          <ul className="sub-menu">
            {navItem.cardItems.map((card) => (
              <li key={card.label} className="main-menu__item column-position-1 menu-item-has-small-media">
                <a tabIndex={0} className="desktop-nav-only" href={card.href}>
                  <div className="menu-small-media-filler media-type-image">
                    <div className="card__body bg-color-white has-image">
                      <div
                        className="card__image"
                        style={{ backgroundImage: `url(${card.image})` }}
                      ></div>
                    </div>
                    <div className="card__content">
                      <span className="main-menu__link">{card.label}</span>
                    </div>
                  </div>
                </a>
                <a tabIndex={0} className="main-menu__link mobile-nav-only" href={card.href}>
                  {card.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
};

const Header = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [eyebrowDropdownOpen, setEyebrowDropdownOpen] = useState(false);
  
  // Branch & Location Modal State
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [branchInput, setBranchInput] = useState('');
  const [branchResults, setBranchResults] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleBranchSearch = async (e) => {
    e.preventDefault();
    const query = branchInput.trim();
    if (!query) return;

    setIsSearching(true);
    setBranchResults(null);

    try {
      // Use OpenStreetMap Nominatim for real city/zipcode lookup
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5`);
      const data = await res.json();
      
      if (data && data.length > 0) {
        // Map the results to simulated branches near those real locations
        const locations = data.map((item, index) => {
          const city = item.address?.city || item.address?.town || item.address?.village || item.name || 'Unknown City';
          const zip = item.address?.postcode || '';
          return {
            id: item.place_id || index,
            name: `SC Branch - ${item.name || city}`,
            address: item.display_name,
            city: city,
            zip: zip
          };
        });
        setBranchResults(locations);
      } else {
        setBranchResults([]);
      }
    } catch (err) {
      console.error('Error fetching location:', err);
      setBranchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = (branch) => {
    setSelectedLocation(branch);
    setBranchModalOpen(false);
    setBranchResults(null);
    setBranchInput('');
  };

  // Close menus on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
        setMobileMenuOpen(false);
        setSearchOpen(false);
        setBranchModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  return (
    <>
      <header className={`header ${mobileMenuOpen ? 'mobile-menu-open' : ''}`}>
        <div className="header__eyebrow">
          <nav>
            <ul className="eyebrow__menu">
              <li className="menu-item" style={{ display: 'flex', alignItems: 'center' }}>
                <a href="#" onClick={(e) => { e.preventDefault(); setBranchModalOpen(true); }}>
                  Branch & ATM
                </a>
                {selectedLocation && (
                  <span className="selected-location-badge">
                    📍 {selectedLocation.name} ({selectedLocation.city.toUpperCase()})
                  </span>
                )}
              </li>
              <li className="menu-item">
                <a href="/en/contact-us/">Contact us</a>
              </li>
              <li className="menu-item">
                <a target="_blank" rel="noopener noreferrer" href="https://s2b.standardchartered.com/">
                  Straight2Bank
                </a>
              </li>
              <li
                className={`mobile-eyebrow-link menu-item menu-item-has-children ${eyebrowDropdownOpen ? 'is-active' : ''}`}
                onMouseEnter={() => setEyebrowDropdownOpen(true)}
                onMouseLeave={() => setEyebrowDropdownOpen(false)}
              >
                <a
                  href="https://www.sc.com/en/country-popup/online/"
                  onClick={(e) => {
                    e.preventDefault();
                    setEyebrowDropdownOpen(false);
                    navigate('/login/pvb');
                  }}
                >
                  Online banking
                </a>
                {eyebrowDropdownOpen && (
                  <ul className="sub-menu">
                    <li className="highlights-primary sticky menu-item">
                      <a
                        href="/login/pvb"
                        onClick={(e) => {
                          e.preventDefault();
                          setEyebrowDropdownOpen(false);
                          navigate('/login/pvb');
                        }}
                      >
                        Private banking
                      </a>
                    </li>
                    <li className="menu-item main-menu__item highlights-secondary sticky">
                      <span className="main-menu__link">Your local website</span>
                    </li>
                    <li className="country-list-wrapper">
                      <CountryList />
                    </li>
                  </ul>
                )}
              </li>
            </ul>
          </nav>
        </div>

        <div className="header__global">
          <div className="header__site-branding" id="site-branding">
            <a href="https://www.sc.com/en/" className="site-branding__link" rel="home">
              <Logo />
            </a>
          </div>

          <div className="header__container">
            <div className="header__navigation-container">
              <nav className="header__navigation" role="navigation" aria-label="Primary Navigation">
                {/* Mobile menu toggle */}
                <button
                  className={`mobile-menu__hamburger ${mobileMenuOpen ? 'is-active' : ''}`}
                  aria-label="Toggle menu"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  <span></span>
                  <span></span>
                  <span></span>
                </button>

                <div className={`header__navigation__main-menu ${mobileMenuOpen ? 'is-open' : ''}`} id="header-main-menu">
                  <div className="mobile-menu__hamburger-container">
                    <button
                      className="mobile-menu__hamburger mobile-menu__hamburger--close"
                      aria-label="Close menu"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span></span>
                      <span></span>
                      <span></span>
                    </button>
                  </div>

                  <ul id="main-menu" className="header__navigation main-menu">
                    {mainNavItems.map((navItem, index) => (
                      <MegaMenu
                        key={navItem.label}
                        navItem={navItem}
                        isOpen={activeMenu === index}
                        onOpen={() => setActiveMenu(index)}
                        onClose={() => setActiveMenu(null)}
                      />
                    ))}
                  </ul>
                </div>
              </nav>
              <button
                type="button"
                className={`header__search-toggle ${searchOpen ? 'is-active' : ''}`}
                aria-expanded={searchOpen}
                aria-label="Search"
                onClick={() => setSearchOpen(!searchOpen)}
              ></button>
            </div>
          </div>
        </div>
      </header>

      <section id="search" className={`header__search-form ${searchOpen ? 'is-visible' : ''}`}>
        <div className="search-form__container">
          <form role="search" method="get" className="search-form" action="https://www.sc.com/en/">
            <label className="search-form__label">
              <span className="screen-reader-text">Search for:</span>
              <input
                type="search"
                className="search-form__field"
                placeholder="Search sc.com"
                name="s"
              />
            </label>
            <button type="submit" className="search-form__submit">
              <span className="search-form__submit__label">Search</span>
            </button>
          </form>
        </div>
      </section>

      {(activeMenu !== null || mobileMenuOpen) && (
        <div
          className="overlay is-visible"
          onClick={() => {
            setActiveMenu(null);
            setMobileMenuOpen(false);
          }}
        ></div>
      )}

      {/* Branch & Location Modal */}
      {branchModalOpen && (
        <div className="branch-modal-overlay">
          <div className="branch-modal">
            <button className="branch-modal__close" onClick={() => { setBranchModalOpen(false); setBranchResults(null); setBranchInput(''); }}>×</button>
            <h3 className="branch-modal__title">Find a Branch or ATM</h3>
            <p className="branch-modal__desc">Enter your City or ZIP Code to find the nearest location.</p>
            <form 
              className="branch-modal__form"
              onSubmit={handleBranchSearch}
            >
              <input 
                type="text" 
                className="branch-modal__input" 
                placeholder="e.g. New York or 10036" 
                value={branchInput}
                onChange={(e) => setBranchInput(e.target.value)}
              />
              <button type="submit" className="branch-modal__btn" disabled={isSearching}>
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </form>
            
            {branchResults !== null && (
              <div className="branch-modal__results-container">
                {branchResults.length === 0 ? (
                  <p className="branch-modal__no-results">No locations found for "{branchInput}". Try "New York" or "London".</p>
                ) : (
                  <ul className="branch-modal__results-list">
                    {branchResults.map(branch => (
                      <li key={branch.id} className="branch-modal__result-item" onClick={() => handleSelectLocation(branch)}>
                        <h4 className="branch-result-name">{branch.name}</h4>
                        <p className="branch-result-address">{branch.address}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
