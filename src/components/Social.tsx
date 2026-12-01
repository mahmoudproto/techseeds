export const FACEBOOK = 'https://www.facebook.com/profile.php?id=61595067910231';
export const INSTAGRAM = 'https://www.instagram.com/tech_seedsacademy';

export function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 8.5V6.8c0-.8.5-1 .9-1H17V2.2L14.1 2.2C10.9 2.2 10.2 4.6 10.2 6.2v2.3H8v3.7h2.2V22H14v-9.8h2.7l.4-3.7z" />
    </svg>
  );
}

export function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Round icon-only Facebook and Instagram buttons, for the header and the phone menu. */
export function SocialIcons({ facebook, instagram, className = '' }: { facebook: string; instagram: string; className?: string }) {
  return (
    <span className={`social-icons ${className}`.trim()}>
      <a className="social-icon" href={FACEBOOK} target="_blank" rel="noopener noreferrer" aria-label={facebook} title={facebook}>
        <FacebookIcon />
      </a>
      <a className="social-icon" href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label={instagram} title={instagram}>
        <InstagramIcon />
      </a>
    </span>
  );
}
