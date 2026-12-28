import React from 'react';
import { useData } from '../context/DataContext.jsx';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import Hero from '../components/portfolio/Hero.jsx';
import About from '../components/portfolio/About.jsx';
import FeaturedProjects from '../components/portfolio/FeaturedProjects.jsx';
import Experience from '../components/portfolio/Experience.jsx';
import Credentials from '../components/portfolio/Credentials.jsx';
import Contact from '../components/portfolio/Contact.jsx';

export default function Home() {
  const { profile, projects } = useData();
  return (
    <>
      <Navbar />
      <main>
        <Hero profile={profile} />
        <About profile={profile} />
        <FeaturedProjects projects={projects} />
        <Experience experience={profile.experience} />
        <Credentials profile={profile} />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
