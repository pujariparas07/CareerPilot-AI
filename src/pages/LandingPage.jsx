import { LandingNav } from '@/features/landing/LandingNav';
import { Hero } from '@/features/landing/Hero';
import { Features, HowItWorks, LogoStrip } from '@/features/landing/Features';
import { Testimonials, Pricing, Faq, FooterCta } from '@/features/landing/Sections';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg">
      <LandingNav />
      <main>
        <Hero />
        <LogoStrip />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Pricing />
        <Faq />
      </main>
      <FooterCta />
    </div>
  );
}
