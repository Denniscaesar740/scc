import React from 'react';
import './FluidCards.css';

const cardsData = [
  {
    id: 1,
    image: 'https://www.sc.com/en/tachyon/sites/66/content/images/WRB_Large-FluidCard-1208x1136px-1751281200.jpg?resize=555%2C555',
    alt: 'Businessman smiling with his hands clasped',
    heading: 'Wealth & Retail Banking',
    description: 'Wealth & Retail Banking serves the local and international banking needs of clients across the wealth continuum from Personal to Priority and Private Banking, as well as Small and Medium Enterprises.',
    link: 'https://www.sc.com/en/wealth-retail-banking/',
    linkText: 'Learn more',
  },
  {
    id: 2,
    image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Two-professionals-talk-in-an-office-homepage-fluid-card-2.jpg?resize=555%2C555',
    alt: 'Two professionals talk in an office',
    heading: 'Corporate & Investment Banking',
    description: 'Corporate & Investment Banking supports large corporations, development organisations, governments, banks and investors to access cross-border trade and investment opportunities.',
    link: 'https://www.sc.com/en/corporate-investment-banking/',
    linkText: 'Learn more',
  },
  {
    id: 3,
    image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Fraud_Large-FluidCard-1208x1136px-1751281189.jpg?resize=555%2C555',
    alt: 'Man with car key using mobile phone',
    heading: 'Be fraud aware',
    description: 'Stay informed about the latest methods and find out how you can report suspicious activity to help us fight back against fraud.',
    link: 'https://www.sc.com/en/cyber-security-and-fraud-safety/',
    linkText: 'Learn more',
  },
  {
    id: 4,
    image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Career_Small-FluidCard-936x1136px-1751281186.jpg?resize=555%2C555',
    alt: 'Smiling asian woman in a meeting',
    heading: 'Make a difference',
    description: 'Explore careers with Standard Chartered and find a role which expands your horizons.',
    link: '/en/global-careers/',
    linkText: 'Learn more',
  },
];

const FluidCards = () => {
  return (
    <section className="wp-block-scca-card-section-fluid scca-block__card-section-fluid">
      <ul className="card-fluid__row">
        {cardsData.map((card, index) => (
          <li key={card.id} className="wp-block-scca-card-fluid scca-block__card-fluid">
            <div className="card__image">
              <img
                loading={index === 0 ? undefined : 'lazy'}
                decoding="async"
                width="555"
                height="555"
                alt={card.alt}
                src={card.image}
              />
            </div>
            <div className="card__content">
              <h3 className="card__heading">{card.heading}</h3>
              <p className="card__description">{card.description}</p>
              <div className="card__cta">
                <div className="wp-block-button is-style-icon-right-arrow">
                  <a
                    className="wp-block-button__link wp-element-button"
                    href={card.link}
                  >
                    {card.linkText}
                  </a>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default FluidCards;
