import React from 'react';
import Hero from '../components/Hero/Hero';
import FluidCards from '../components/FluidCards/FluidCards';
import Banner from '../components/Banner/Banner';

const Home = () => {
  return (
    <main id="content" className="main">
      <article className="content content__page">
        <Hero />
        <FluidCards />
        <Banner />
      </article>
    </main>
  );
};

export default Home;
