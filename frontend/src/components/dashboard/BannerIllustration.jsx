export default function BannerIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Graduation cap */}
      <rect x="120" y="40" width="80" height="60" rx="4" fill="#DFBC73" fillOpacity="0.3" />
      <rect x="130" y="50" width="60" height="6" rx="2" fill="#DFBC73" fillOpacity="0.6" />
      <rect x="130" y="62" width="45" height="4" rx="2" fill="#DFBC73" fillOpacity="0.4" />
      <rect x="130" y="72" width="52" height="4" rx="2" fill="#DFBC73" fillOpacity="0.4" />
      <rect x="130" y="82" width="38" height="4" rx="2" fill="#DFBC73" fillOpacity="0.4" />

      {/* Document 2 */}
      <rect x="60" y="60" width="70" height="55" rx="4" fill="white" fillOpacity="0.3" />
      <rect x="70" y="70" width="50" height="5" rx="2" fill="white" fillOpacity="0.5" />
      <rect x="70" y="80" width="40" height="4" rx="2" fill="white" fillOpacity="0.3" />
      <rect x="70" y="88" width="45" height="4" rx="2" fill="white" fillOpacity="0.3" />

      {/* Star */}
      <path
        d="M240 55l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z"
        fill="#DFBC73"
        fillOpacity="0.5"
      />

      {/* Checkmarks */}
      <circle cx="80" cy="140" r="12" fill="#DFBC73" fillOpacity="0.2" />
      <path d="M74 140l4 4 8-8" stroke="#DFBC73" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.6" />

      <circle cx="240" cy="130" r="10" fill="white" fillOpacity="0.2" />
      <path d="M235 130l3 3 7-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.4" />
    </svg>
  );
}
