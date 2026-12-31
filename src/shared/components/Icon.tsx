import type { ReactNode } from 'react';

const shapes: Record<string, ReactNode> = {
  trophy: (
    <path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4M12 14v5m-4 2h8m-6-2h4" />
  ),
  star: (
    <path d="M12 3.6 14.6 8.9l5.8.85-4.2 4.1 1 5.8L12 16.9l-5.2 2.75 1-5.8-4.2-4.1 5.8-.85L12 3.6Z" />
  ),
  arrowLeft: <path d="M19 12H5m6-6-6 6 6 6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  download: <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />,
  zoom: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 6 6M10 7v6M7 10h6" />
    </>
  ),
  play: <path d="m8 4 12 8-12 8z" />,
  pause: <path d="M8.5 5v14M15.5 5v14" />,
  send: <path d="m3 3 18 9-18 9 4-9-4-9Zm4 9h14" />,
  mail: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="m3.5 7.5 8.5 6 8.5-6" />
    </>
  ),
  chevron: <path d="m6 9 6 6 6-6" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6v.01M4.5 12v.01M4.5 18v.01" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.25M12 16.25v.25" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2.5" />
      <path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.75" />
      <path d="M4.75 20c.9-3.6 3.75-5.5 7.25-5.5s6.35 1.9 7.25 5.5" />
    </>
  ),
  shield: (
    <path d="M12 3.25 19 6v5.25c0 4.3-2.9 8.05-7 9.5-4.1-1.45-7-5.2-7-9.5V6l7-2.75Z" />
  ),
  clip: (
    <path d="m20 11.5-8.3 8.2a5 5 0 0 1-7.1-7.1l8.6-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.7" />
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  eye: (
    <>
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  eyeOff: (
    <path d="m3 3 18 18M10.5 6.1 12 6c6 0 10 6 10 6s-1.1 1.7-3 3.2M6.2 7.8C3.6 9.5 2 12 2 12s4 6 10 6c1.7 0 3.2-.5 4.5-1.1" />
  ),
  folder: <path d="M3 6h7l2 2h9v11H3z" />,
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M9.5 4v16" />
    </>
  ),
  trash: <path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v6m4-6v6" />,
  pencil: (
    <path d="m14.5 5.5 4 4M4 20l1-5L15.5 4.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L9 19z" />
  ),
  lock: <path d="M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v2" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  code: (
    <>
      <path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18" />
    </>
  ),
  tasks: (
    <>
      <path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15" />
    </>
  ),
  lobby: (
    <>
      <path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 5l-4 14" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V11h3v9m4 0V6h3v14m4 0V2h3v18" />
    </>
  ),
  teacher: (
    <>
      <path d="M4 12h16l2 9H2zM7 12V8a5 5 0 0 1 10 0v4M9 5h6M8 16h8" />
    </>
  ),
  bell: (
    <>
      <path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 21h4M12 2v2" />
    </>
  ),
  pin: (
    <>
      <path d="M17 9c0 4-5 8-5 8s-5-4-5-8a5 5 0 0 1 10 0Z" />
      <circle cx="12" cy="9" r="1.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M2 21v-3a7 7 0 0 1 14 0v3zM16 3a3 3 0 0 1 0 6m2 4a5 5 0 0 1 4 5v3h-3" />
    </>
  ),
  file: (
    <>
      <path d="M5 2h9l5 5v15H5zM14 2v6h5m-11 7 3 3 5-6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M10 2h4M12 2v3m0 3v5l3 2" />
    </>
  ),
  github: (
    <>
      <path d="M9 20c-5 1-5-2-7-2m14 4v-4c0-1-.3-2-1-2 4-.5 6-2 6-6 0-2-.5-3-2-4 .2-1 0-3 0-3s-2-.2-4 1a14 14 0 0 0-6 0C7 3 5 3 5 3s-.2 2 0 3C3.5 7 3 8 3 10c0 4 2 5.5 6 6-.7.5-1 1-1 2v4" />
    </>
  ),
  discord: (
    <>
      <path d="M7 5 4 6 1 18l6 3 1-3h8l1 3 6-3-3-12-3-1-1 2H8z" />
      <circle cx="8" cy="13" r="1" />
      <circle cx="16" cy="13" r="1" />
    </>
  ),
  youtube: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <path d="m10 9 6 3-6 3z" />
    </>
  ),
  rerun: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.5" />,
  more: <path d="M12 5.5h.01M12 12h.01M12 18.5h.01" strokeWidth="3" />,
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  arrowDown: <path d="M12 5v14m-6-6 6 6 6-6" />,
  wrap: (
    <path d="M4 6h16M4 12h12.5a3.5 3.5 0 0 1 0 7H12m2.5-2.5L12 19l2.5 2.5M4 18h4" />
  ),
  x: (
    <>
      <path d="m3 3 18 18h-5L3 3h5l13 18M21 3 3 21" />
    </>
  ),
};

export function Icon({
  name,
  className = '',
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name] ?? shapes.code}
    </svg>
  );
}
