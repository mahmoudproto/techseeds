import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import ChallengeApp from '@/components/challenge/ChallengeApp';
import '../../../challenge.css';

export const metadata: Metadata = {
  title: 'Weekly screen challenge | TechSeeds Academy',
  description: 'The parents’ page for logging the weekly screen challenge.',
  // A page for enrolled families: keep it out of search results.
  robots: { index: false, follow: false },
};

export default function ChallengePageEn() {
  return (
    <>
      <SiteHeader cta="whatsapp" lang="en" otherHref="/challenge" />
      <main className="main" id="main" tabIndex={-1}>
        <ChallengeApp lang="en" />
      </main>
      <SiteFooter lang="en" />
    </>
  );
}
