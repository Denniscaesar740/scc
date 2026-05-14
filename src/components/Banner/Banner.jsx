import React from 'react';
import './Banner.css';

const Banner = () => {
  return (
    <div className="wp-block-scca-banner scca-block__banner alignfull">
      <div className="banner__content">
        <h2>About Standard Chartered</h2>
        <p>Discover our people, markets and business strategy.</p>
        <div className="buttons wp-block-buttons is-style-buttons-primary is-content-justification-center">
          <div className="wp-block-button is-style-icon-right-arrow">
            <a
              className="wp-block-button__link wp-element-button"
              href="/en/about/"
            >
              Explore our business
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Banner;
