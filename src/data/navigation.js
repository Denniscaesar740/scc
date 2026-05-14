// Navigation data extracted from the original HTML
export const onlineBankingCountries = [
  { name: 'Bahrain', url: 'https://retail.sc.com/bh/ibank/foa/login.htm' },
  { name: 'Bangladesh', url: 'https://retail.sc.com/bd/ibank/foa/login.htm' },
  { name: 'Botswana', url: 'https://retail.sc.com/afr/ibank/bw/foa/login.htm' },
  { name: 'Brunei Darussalam', url: 'https://retail.sc.com/bn/ibank/foa/login.htm' },
  { name: 'Chinese Mainland', url: 'https://retail.cn.sc.com/nfs/login.htm?lang=zh_CN' },
  { name: 'Ghana', url: 'https://retail.sc.com/afr/ibank/gh/foa/login.htm' },
  { name: 'Hong Kong', url: 'https://retail.sc.com/hk/nfs/login.htm?lang=en_US' },
  { name: 'India', url: 'https://retail.sc.com/in/nfs/login.htm' },
  { name: 'Indonesia', url: 'https://retail.sc.com/id/ibank/foa/login.htm' },
  { name: 'Jersey', url: 'https://retail.sc.com/je/ibank/' },
  { name: 'Kenya', url: 'https://retail.sc.com/afr/ibank/ke/foa/login.htm' },
  { name: 'Malaysia', url: 'https://retail.sc.com/my/nfs/login.htm' },
  { name: 'Nepal', url: 'https://retail.sc.com/np/ibank/foa/login.htm' },
  { name: 'Nigeria', url: 'https://retail.sc.com/afr/ibank/ng/foa/login.htm' },
  { name: 'Pakistan', url: 'https://retail.sc.com/pk/ibank/pk/foa/login.htm' },
  { name: 'Singapore', url: 'https://retail.sc.com/sg/nfs/login.htm' },
  { name: 'Sri Lanka', url: 'https://retail.sc.com/lk/ibank/foa/login.htm' },
  { name: 'Taiwan', url: 'https://ebank.standardchartered.com.tw/scb/public/login?lang=tw' },
  { name: 'Uganda', url: 'https://retail.sc.com/afr/ibank/ug/foa/login.htm' },
  { name: 'United Arab Emirates', url: 'https://retail.sc.com/ae/ibank/ae/foa/login.htm' },
  { name: 'Vietnam', url: 'https://retail.sc.com/vn/ibank/foa/login.htm' },
  { name: 'Zambia', url: 'https://retail.sc.com/afr/ibank/zm/foa/login.htm' },
];

export const mainNavItems = [
  {
    label: 'About us',
    href: 'https://www.sc.com/en/about/',
    description: 'Discover our strategy, business model, people and where we operate.',
    ctaLabel: 'See who we are',
    ctaHref: '/en/about/',
    mediaImage: 'https://www.sc.com/en/tachyon/sites/66/content/images/Q1-SCCom-L0-Tablet-1180x1052-1777274421.jpg?w=1180&h=1052',
    mediaOverline: 'First quarter results 2026',
    mediaHeading: "We've released our results for the first quarter. See how we're performing.",
    mediaCtaLabel: 'View results',
    mediaCtaHref: '/en/investors/financial-results/',
    subItems: [
      {
        label: 'Who we are',
        href: 'https://www.sc.com/en/about/who-we-are/',
        children: [
          { label: 'About Standard Chartered', href: 'https://www.sc.com/en/about/' },
          { label: 'Our strategy', href: 'https://www.sc.com/en/about/our-strategy/' },
          { label: 'Our business model', href: 'https://www.sc.com/en/about/our-business-model/' },
          { label: 'Our leadership and people', href: 'https://www.sc.com/en/about/our-people/' },
          { label: 'Our locations', href: 'https://www.sc.com/en/our-locations/' },
        ],
      },
      {
        label: 'Our purpose and culture',
        href: 'https://www.sc.com/en/about/who-we-are/',
        children: [
          { label: 'Our purpose', href: 'https://www.sc.com/en/about/who-we-are/' },
          { label: 'Our culture', href: 'https://www.sc.com/en/about/standard-chartered-culture/' },
          { label: 'Our sponsorships', href: 'https://www.sc.com/en/about/sponsorships/' },
          { label: 'Investing in communities', href: 'https://www.sc.com/en/about/investing-in-communities/' },
        ],
      },
    ],
    extraItems: [
      {
        label: 'Sustainability',
        href: 'https://www.sc.com/en/about/sustainability/',
        children: [
          { label: 'Sustainability at Standard Chartered', href: 'https://www.sc.com/en/about/sustainability/' },
          { label: 'Sustainability library', href: 'https://www.sc.com/en/about/sustainability/sustainability-library/' },
        ],
      },
    ],
  },
  {
    label: 'Banking',
    href: 'https://www.sc.com/en/banking/',
    description: 'We serve clients in some of the world\'s most dynamic markets across Asia, Africa and the Middle East.',
    ctaLabel: 'View all banking services',
    ctaHref: '/en/banking/',
    subItems: [
      {
        label: 'Wealth & Retail Banking',
        href: 'https://www.sc.com/en/wealth-retail-banking/',
        children: [
          { label: 'Wealth solutions', href: 'https://www.sc.com/en/wealth-retail-banking/wealth-solutions/' },
          { label: 'Private Banking', href: 'https://www.sc.com/en/wealth-retail-banking/private-banking/' },
          { label: 'Find your local website', href: 'https://www.sc.com/en/country-popup/personal-banking/' },
        ],
      },
      {
        label: 'Corporate & Investment Banking',
        href: 'https://www.sc.com/en/corporate-investment-banking/',
        children: [
          { label: 'Transaction Banking', href: 'https://www.sc.com/en/corporate-investment-banking/transaction-banking/' },
          { label: 'Financial Markets', href: 'https://www.sc.com/en/corporate-investment-banking/financial-markets/' },
          { label: 'Lending & Advisory', href: 'https://www.sc.com/en/corporate-investment-banking/corporate-finance-advisory/' },
        ],
      },
    ],
    extraItems: [
      { label: 'SC Ventures', href: 'https://www.sc.com/en/banking/sc-ventures/' },
      { label: 'Banking for banks', href: 'https://www.sc.com/en/banking/correspondent-banking/' },
    ],
  },
  {
    label: 'Investors',
    href: 'https://www.sc.com/en/investors/',
    description: 'Quarterly financial results, dividends and shareholder information.',
    ctaLabel: 'View investor relations',
    ctaHref: '/en/investors/',
    subItems: [
      {
        label: 'Financial results',
        href: 'https://www.sc.com/en/investors/financial-results/',
        children: [
          { label: 'Quarterly results', href: 'https://www.sc.com/en/investors/financial-results/' },
          { label: 'Consensus', href: 'https://www.sc.com/en/investors/consensus/' },
          { label: 'Key updates', href: 'https://www.sc.com/en/investors/key-updates/' },
          { label: 'Annual Report', href: 'https://www.sc.com/en/investors/financial-results/annual-report/' },
        ],
      },
      {
        label: 'Events',
        href: 'https://www.sc.com/en/investors/events-and-presentations/',
        children: [
          { label: 'Financial calendar', href: 'https://www.sc.com/en/investors/events-and-presentations/#calendar' },
          { label: 'Investor events', href: 'https://www.sc.com/en/investors/events-and-presentations/#events' },
          { label: 'Conferences', href: 'https://www.sc.com/en/investors/events-and-presentations/#conferences' },
          { label: 'Shareholder meetings & events', href: 'https://www.sc.com/en/investors/events-and-presentations/#agm' },
        ],
      },
    ],
    extraItems: [
      { label: 'Credit ratings & fixed income', href: 'https://www.sc.com/en/investors/credit-ratings-fixed-income/' },
      { label: 'Shareholder information', href: 'https://www.sc.com/en/investors/shareholder-information/' },
      { label: 'ESG information', href: 'https://www.sc.com/en/about/sustainability/sustainability-library/' },
    ],
  },
  {
    label: 'Insights',
    href: 'https://www.sc.com/en/news/',
    description: 'Tap into deep local expertise with global insights designed to help you grow across borders.',
    ctaLabel: 'Learn more',
    ctaHref: 'https://www.sc.com/en/news/',
    subItems: [],
    cardItems: [
      {
        label: 'Business insights',
        href: 'https://www.sc.com/en/corporate-investment-banking/news-and-views/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Media-filler-Insights-Business-1776940614.png?w=440&h=676',
      },
      {
        label: 'Wealth insights',
        href: 'https://www.sc.com/en/wealth-retail-banking/wealth-solutions/wealth-insights/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Media-filler-Insights-Wealth-1776940631.png?w=440&h=676',
      },
      {
        label: 'Spotlight',
        href: 'https://www.sc.com/en/spotlight/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Media-filler-Insights-Spotlight-1776940623.png?w=440&h=676',
      },
    ],
  },
  {
    label: 'Media',
    href: 'https://www.sc.com/en/media/',
    description: 'Our latest press releases, media contacts and image library',
    ctaLabel: 'Learn more',
    ctaHref: '/en/media/',
    subItems: [],
    cardItems: [
      {
        label: 'Press releases',
        href: 'https://www.sc.com/en/media/press-releases/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/PR-media-filler-1776955603.jpg?w=440&h=676',
      },
      {
        label: 'Assets',
        href: 'https://www.sc.com/en/media/asset-library/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Media-filler-Media-Assets-1776940645.png?w=440&h=676',
      },
      {
        label: 'Media contacts',
        href: 'https://www.sc.com/en/media/media-contacts/',
        image: 'https://www.sc.com/en/tachyon/sites/66/content/images/Media-filler-Media-Contacts-1776940650.png?w=440&h=676',
      },
    ],
  },
  {
    label: 'Careers',
    href: '#',
    description: "If you're looking for a career with purpose and want to work for a bank making a difference, we'd love to hear from you.",
    ctaLabel: 'Learn more',
    ctaHref: '/en/global-careers/',
    subItems: [
      {
        label: 'Early Careers',
        href: 'https://www.sc.com/en/global-careers/early-careers/',
        children: [
          { label: 'Our early careers programmes', href: 'https://sc.com/en/global-careers/early-careers/our-programmes/' },
          { label: 'About our selection process', href: 'https://sc.com/en/global-careers/early-careers/apply/' },
          { label: 'Search for a job', href: 'https://jobs.standardchartered.com/content/Search-Result-Page/?employment_type=early_careers&utm_source=careersite' },
        ],
      },
      {
        label: 'Experienced Careers',
        href: 'https://www.sc.com/en/global-careers/experienced-hire/',
        children: [
          { label: 'Spotlight opportunities', href: 'https://www.sc.com/en/global-careers/experienced-hire/spotlight-career-opportunities/' },
          { label: 'About the hiring process', href: 'https://www.sc.com/en/global-careers/experienced-hire/hiring-process/' },
          { label: 'Search for a job', href: 'https://jobs.standardchartered.com/content/Search-Result-Page/?employment_type=professional_hires&utm_source=careersite' },
        ],
      },
    ],
    extraItems: [
      { label: 'Our business areas', href: 'https://www.sc.com/en/global-careers/business-areas/' },
      { label: 'Life at Standard Chartered', href: 'https://www.sc.com/en/global-careers/about-us/' },
      { label: 'Our employee stories', href: 'https://www.sc.com/en/global-careers/our-employee-stories/' },
      { label: 'Join our Talent Network', href: 'https://sc.com/en/global-careers/join-our-talent-network/' },
    ],
  },
];

export const footerMenus = [
  [
    { label: 'Accessibility', href: 'https://www.sc.com/en/accessibility/' },
    { label: 'Cookie policy', href: 'https://www.sc.com/en/cookie-policy/' },
    { label: 'Terms of use', href: 'https://www.sc.com/en/terms-of-use/' },
    { label: 'Privacy policy', href: 'https://www.sc.com/en/privacy-policy/' },
    { label: 'Modern slavery statement', href: 'https://www.sc.com/en/uploads/sites/66/content/docs/modern-slavery-statement.pdf' },
    { label: 'Regulatory disclosures', href: 'https://www.sc.com/en/regulatory-disclosures/' },
    { label: 'Straight2Bank onboarding portal', href: 'https://s2b.standardchartered.com/cib/cbm/api/static/login' },
    { label: 'Our Code of Conduct and Ethics', href: 'https://www.sc.com/en/uploads/sites/66/content/docs/code-of-conduct.pdf' },
  ],
  [
    { label: 'Cyber & fraud protection', href: 'https://www.sc.com/en/cyber-security-and-fraud-safety/' },
    { label: 'Fighting financial crime', href: 'https://www.sc.com/en/about/fighting-financial-crime/' },
    { label: 'Our suppliers', href: 'https://www.sc.com/en/suppliers/' },
    { label: 'FAQs', href: 'https://www.sc.com/en/faqs/' },
    { label: 'Our locations', href: 'https://www.sc.com/en/our-locations/' },
    { label: 'Contact us', href: 'https://www.sc.com/en/contact-us/' },
    { label: 'Sitemap', href: 'https://www.sc.com/en/site-map/' },
  ],
];

export const socialLinks = [
  { name: 'Facebook', href: 'https://www.facebook.com/standardchartered', className: 'social-icon--facebook' },
  { name: 'Instagram', href: 'https://www.instagram.com/stanchart/', className: 'social-icon--instagram' },
  { name: 'Twitter', href: 'https://www.twitter.com/stanchart', className: 'social-icon--twitter' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/standardchartered/', className: 'social-icon--linkedin' },
  { name: 'YouTube', href: 'https://www.youtube.com/standardchartered', className: 'social-icon--youtube' },
];
