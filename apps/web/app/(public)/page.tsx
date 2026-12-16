import CTA from '@/components/landing/CTA';
import FAQ from '@/components/landing/FAQ';
import FeaturedPackages from '@/components/landing/FeaturedPackages';
import FieldNotes from '@/components/landing/FieldNotes';
import Hero from '@/components/landing/Hero';
import HowItWorks from '@/components/landing/HowItWorks';
import Intro from '@/components/landing/Intro';
import Footer from '@/components/layout/Footer';

// Landing page: each section lives in components/landing/<Section>.tsx.
// Section order matters for the torn paper edges: each one ends in the colour of the next.
export default function LandingPage() {
  return (
    <main className="bg-white">
      <Hero />
      <Intro />
      <FeaturedPackages />
      <FieldNotes />
      <HowItWorks />
      <CTA />
      <FAQ />
      <Footer edge="text-white" />
    </main>
  );
}
