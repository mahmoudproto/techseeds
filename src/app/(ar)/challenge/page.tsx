import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import ChallengeApp from '@/components/challenge/ChallengeApp';
import '../../challenge.css';

export const metadata: Metadata = {
  title: 'تحدي الشاشات الأسبوعي | TechSeeds Academy',
  description: 'صفحة أولياء الأمور لتسجيل تحدي الشاشات الأسبوعي.',
  // A page for enrolled families: keep it out of search results.
  robots: { index: false, follow: false },
};

export default function ChallengePage() {
  return (
    <>
      <SiteHeader cta="whatsapp" lang="ar" otherHref="/en/challenge" />
      <main className="main" id="main" tabIndex={-1}>
        <ChallengeApp lang="ar" />
      </main>
      <SiteFooter lang="ar" />
    </>
  );
}
