import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import { SITE } from '@/lib/site-content';
import TestFlow from '@/components/TestFlow';
import { allPublicTests } from '@/lib/content';

export const metadata: Metadata = {
  title: 'اختبار تحديد المستوى المجاني | TechSeeds Academy',
  description:
    'اختبار قصير ومجاني يساعدنا على معرفة مستوى طفلك في التكنولوجيا والمسار الأنسب له في أكاديمية TechSeeds.',
};

export default function TestPage() {
  // Only the answer-free version of the questions is passed to the browser.
  const tests = allPublicTests('ar');
  return (
    <>
      <SiteHeader cta="whatsapp" lang="ar" otherHref="/en/test" />
      <main className="main" id="main" tabIndex={-1}>
        <TestFlow tests={tests} lang="ar" />
      </main>
      <SiteFooter lang="ar" />
      <WhatsAppFloat label={SITE.ar.whatsappLabel} text={SITE.ar.whatsappText} />
    </>
  );
}
