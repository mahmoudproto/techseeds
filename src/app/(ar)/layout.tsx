import type { Metadata, Viewport } from 'next';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import Tracking from '@/components/Tracking';
import '../globals.css';

export const metadata: Metadata = {
  title: 'TechSeeds Academy | تعليم البرمجة والتكنولوجيا للأطفال والناشئين في الفيوم',
  description:
    'أكاديمية حضورية في الفيوم لتعليم البرمجة وتطوير الألعاب والذكاء الاصطناعي والأمن السيبراني من 6 إلى 18 سنة، في مجموعات صغيرة مع مدرب ومساعد.',
  icons: { icon: '/logo-icon.svg' },
  metadataBase: new URL('https://techseedsacademy.com'),
  openGraph: { type: 'website', siteName: 'TechSeeds Academy', locale: 'ar_EG', images: [{ url: '/media/hero-class.webp' }] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2fa84f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        {children}
        <Tracking />
      </body>
    </html>
  );
}
