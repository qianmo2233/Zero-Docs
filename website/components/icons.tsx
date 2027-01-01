const marks = {
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  outbound: (
    <path fill="currentColor" stroke="none" shapeRendering="crispEdges"
      d="M6 3h15v15h-3V9h-3v3h-3v3H9v3H6v3H3v-3h3v-3h3v-3h3V9h3V6H6z" />
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </>
  ),
  menu: <path d="M3 5h18M3 12h18M3 19h18" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
    </>
  ),
  moon: <path d="M20.6 13.2a8.8 8.8 0 0 1-10-10A9 9 0 1 0 20.6 13.2Z" />,
  language: (
    <path d="M2 5h12M8 2v3m3.5 0C11 11 7 15 3 17m2-9c1.5 3.5 3.5 5.5 6 7m1 6 5-12 5 12m-8-4h6" />
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 .8a11.4 11.4 0 0 0-3.6 22.2c.6.1.8-.3.8-.6v-2.2c-3.2.7-3.9-1.3-3.9-1.3-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.7 2.7 1.2 3.3.9.1-.7.4-1.2.8-1.5-2.6-.3-5.3-1.3-5.3-5.7 0-1.2.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11.1 11.1 0 0 1 5.8 0C17.1 5 18.1 5.3 18.1 5.3c.6 1.6.2 2.8.1 3.1.7.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1 .8 2.1v3.1c0 .3.2.7.8.6A11.4 11.4 0 0 0 12 .8Z"
    />
  ),
};

export function Icon({ name, size = 20 }: { name: keyof typeof marks; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {marks[name]}
    </svg>
  );
}
