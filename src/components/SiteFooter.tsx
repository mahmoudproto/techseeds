import Link from 'next/link';
import { WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '@/lib/labels';
import { SITE, whatsappLink, type Lang } from '@/lib/site-content';
import LogoLink from './LogoLink';
import { Logo } from './SiteHeader';
import { FACEBOOK, FacebookIcon, INSTAGRAM, InstagramIcon } from './Social';

export default function SiteFooter({ lang }: { lang: Lang }) {
  const t = SITE[lang];
  return (
    <footer className="footer" id="contact">
      <div className="footer__inner">
        <span className="footer__brand">
          <LogoLink home={t.home}>
            <Logo boxed />
          </LogoLink>
          <span className="footer__slogan">{t.footer.slogan}</span>
        </span>

        <nav className="footer__nav" aria-label={t.header.menu}>
          {t.nav.slice(0, 5).map((item) => (
            <Link key={item.href} href={item.href} className="footer__link">
              {item.label}
            </Link>
          ))}
          <Link href={lang === 'en' ? '/en/test' : '/test'} className="footer__link">
            {t.footer.test}
          </Link>
        </nav>

        <div className="footer__contact">
          <a
            className="footer__link"
            href={whatsappLink(WHATSAPP_NUMBER, t.whatsappText)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.footer.whatsapp} <span dir="ltr">{WHATSAPP_DISPLAY}</span>
          </a>
          <span className="footer__text">{t.footer.address}</span>
          {/* Buttons sit on the side away from the floating WhatsApp button */}
          <span className="footer__social">
            <a className="social-btn" href={FACEBOOK} target="_blank" rel="noopener noreferrer">
              <FacebookIcon />
              <span>{t.footer.facebook}</span>
            </a>
            <a className="social-btn" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
              <InstagramIcon />
              <span>{t.footer.instagram}</span>
            </a>
          </span>
        </div>
      </div>
      <p className="footer__copy">
        © {t.footer.rights} {new Date().getFullYear()} TechSeeds Academy
        <span className="footer__credit"> · {t.footer.photos}</span>
      </p>
    </footer>
  );
}
