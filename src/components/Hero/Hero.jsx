import React from 'react';
import './Hero.css';

const Hero = () => {
  return (
    <section className="scca-block__hero-main">
      <ul className="hero__row">
        <li className="hero__item is-style-hero-fixed-height">
          <picture>
            <source
              media="( (max-width: 430px) and (orientation: portrait) )"
              srcSet="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-02-L0-Mobile-390x390-03-1777284278.jpg?resize=390%2C383 1x, https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-02-L0-Mobile-390x390-03-1777284278.jpg?resize=390%2C383 2x"
            />
            <source
              media="( (max-width: 640px) and (orientation: landscape) )"
              srcSet="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-02-L0-Mobile-390x390-03-1777284278.jpg?resize=390%2C383 1x, https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L0-Tablet-1180x1052-1777274421.jpg?resize=1180%2C800 2x"
            />
            <source
              media="( (max-width: 820px) and (orientation: portrait) )"
              srcSet="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L0-Tablet-1180x1052-1777274421.jpg?resize=820%2C1052 1x, https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L0-Tablet-1180x1052-1777274421.jpg 2x"
            />
            <source
              media="( (max-width: 1180px) and (orientation: landscape) )"
              srcSet="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L0-Tablet-1180x1052-1777274421.jpg?resize=1180%2C800"
            />
            <source
              media="(max-width: 1920px)"
              srcSet="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L1-Desktop-1920x696-03-1-1777283428-scaled.jpg?resize=1920%2C845"
            />
            <img
              width="2880"
              height="1044"
              className="hero__image"
              alt="Q1 2026 results Standard Chartered"
              src="https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L1-Desktop-1920x696-03-1-1777283428-scaled.jpg"
            />
          </picture>
          <div className="hero__container">
            <div className="hero__content">
              <p className="hero__overline"></p>
              <div className="hero__inner">
                <h1 className="hero__title">First quarter results 2026</h1>
                <p className="hero__description">
                  See how we&#8217;re performing.
                </p>
              </div>
              <div className="hero__cta wp-block-buttons">
                <div className="wp-block-buttons">
                  <div className="wp-block-button is-style-icon-right-arrow">
                    <a
                      className="wp-block-button__link wp-element-button"
                      href="/login/pvb"
                      style={{ borderRadius: '27px' }}
                    >
                      Online banking / login
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </li>
      </ul>
    </section>
  );
};

export default Hero;
