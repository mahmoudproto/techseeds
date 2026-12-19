/** Line icons for the challenge page, drawn in the same style as the site's LandingIcon. */
export type ChallengeIconName = 'moon' | 'game' | 'phone' | 'link' | 'gift' | 'flame';

const PATHS: Record<ChallengeIconName, React.ReactNode> = {
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  game: (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="5" />
      <path d="M7 10.5v3M5.5 12h3M15.5 11h.01M18 13h.01" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18h2" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  gift: (
    <>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v8.5h14V12M12 8v12.5" />
      <path d="M12 8c-1.5-3.5-5.5-4-5.5-1.5S10 8 12 8zM12 8c1.5-3.5 5.5-4 5.5-1.5S14 8 12 8z" />
    </>
  ),
  flame: (
    <path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.3 2.4-5 3.5-8 .6 1.8 1.7 2.8 2.8 3.3C12 7 13.3 4.6 15 3c.3 3.4 3.5 5.8 3.5 10.5 0 4.1-2.8 7.5-6.5 7.5z" />
  ),
};

export default function ChallengeIcon({ name, size = 18 }: { name: ChallengeIconName; size?: number }) {
  return (
    <svg
      className="ch-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
