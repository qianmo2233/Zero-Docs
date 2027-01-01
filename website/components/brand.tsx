import { withBasePath } from '@/lib/base-path';

// The four glyphs share the grid of the project banner (docs/assets/zero.svg).
export function Wordmark() {
  return (
    <svg
      className="wordmark"
      viewBox="0 0 40 12"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <path d="M0 0h10v3H9v1H8v1H7v1H6v1H5v1H4v1h6v3H0V9h1V8h1V7h1V6h1V5h1V4h1V3H0z" />
      <path d="M13 3h7v1h1v5h-6v1h6v2h-8v-1h-1V4h1z M15 5v2h3V5z" />
      <path d="M23 3h3v1h1V3h3v3h-4v6h-3z" />
      <path d="M32 3h7v1h1v7h-1v1h-7v-1h-1V4h1z M34 5v5h3V5z" />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <Wordmark />
      <span className="sr-only">Zero</span>
    </span>
  );
}

export function Spark() {
  return (
    <svg className="spark" viewBox="0 0 13 13" fill="currentColor" aria-hidden="true">
      <path d="M6 0h1v3h1v2h2v1h3v1h-3v1H8v2H7v3H6v-3H5V8H3V7H0V6h3V5h2V3h1z" />
    </svg>
  );
}

function Daylight() {
  return (
    <div className="day-sky">
      <svg className="sun" viewBox="0 0 42 42" fill="currentColor">
        <path
          fill="#fff6ac"
          d="M20 0h2v5h-2zM20 37h2v5h-2zM0 20h5v2H0zM37 20h5v2h-5zM6 6h2v2h2v2H8V8H6zM34 6h2v2h-2v2h-2V8h2zM6 34h2v-2h2v2H8v2H6zM32 32h2v2h2v2h-2v-2h-2z"
        />
        <path
          fill="#ffb750"
          d="M16 7h10v2h4v3h3v4h2v10h-2v4h-3v3h-4v2H16v-2h-4v-3H9v-4H7V16h2v-4h3V9h4z"
        />
        <path
          fill="#ffdc61"
          d="M16 7h10v2h4v3h3v4h2v8h-2v4h-3v3h-4v2H16v-2h-4v-3H9v-4H7v-8h2v-4h3V9h4z"
        />
        <path fill="#fff6b7" d="M16 7h10v2H16zM12 9h4v2h-4zM9 12h3v4H9zM7 16h2v7H7zM26 9h4v2h-4z" />
      </svg>
      <img className="clouds" alt="" width="1440" height="324" src={withBasePath('/clouds.svg')} />
      <svg className="birds" viewBox="0 0 64 29" fill="currentColor">
        <path d="M18 11h5v2h3v2h2v-2h3v-2h4V9h3v3h-5v2h-3v2h-2v2h-3v-2h-2v-2h-5z" />
        <path d="M39 2h4v1h2v2h2V3h2V2h3V0h2v3h-4v2h-2v2h-4V5h-2V4h-3z" />
        <path
          opacity=".72"
          d="M0 18h3v1h2v2h2v-2h2v-1h4v2h-3v1H8v2H4v-2H2v-1H0zM53 24h3v1h2v1h1v-2h3v-1h2v2h-2v1h-2v2h-3v-2h-4z"
        />
      </svg>
      <img className="valley" alt="" width="1440" height="354" src={withBasePath('/valley-day.svg')} />
    </div>
  );
}

export function Landscape() {
  return (
    <div className="landscape" aria-hidden="true">
      <svg className="stars" viewBox="0 0 480 120" preserveAspectRatio="none">
        <g fill="currentColor">
          <path d="M10 26h1v1h-1zM26 9h1v1h-1zM45 44h1v1h-1zM60 18h1v1h-1zM94 10h1v1h-1zM116 37h1v1h-1zM148 11h1v1h-1zM165 50h1v1h-1zM183 33h1v1h-1zM210 14h1v1h-1zM251 9h1v1h-1zM288 20h1v1h-1zM311 47h1v1h-1zM326 12h1v1h-1zM358 38h1v1h-1zM389 20h1v1h-1zM424 52h1v1h-1zM452 7h1v1h-1zM467 31h1v1h-1z" />
          <path
            opacity=".58"
            d="M16 49h1v1h-1zM35 22h1v1h-1zM61 67h1v1h-1zM99 58h1v1h-1zM122 21h1v1h-1zM137 54h1v1h-1zM175 19h1v1h-1zM224 8h1v1h-1zM299 31h1v1h-1zM339 54h1v1h-1zM371 8h1v1h-1zM380 68h1v1h-1zM406 37h1v1h-1zM445 16h1v1h-1zM463 54h1v1h-1z"
          />
          <path
            opacity=".68"
            d="M7 12h.6v.6H7zM46 7h.6v.6H46zM52 25h.6v.6H52zM81 22h.6v.6H81zM107 35h.6v.6H107zM127 9h.6v.6H127zM152 45h.6v.6H152zM193 15h.6v.6H193zM270 5h.6v.6H270zM307 13h.6v.6H307zM335 36h.6v.6H335zM353 24h.6v.6H353zM366 56h.6v.6H366zM415 19h.6v.6H415zM434 34h.6v.6H434zM454 50h.6v.6H454z"
          />
        </g>
      </svg>
      <svg className="moon" viewBox="0 0 23 23" fill="currentColor">
        <path d="M7 1h7v2h-4v2H8v3H7v5h2v3h3v2h5v-1h3v-2h2v4h-2v2h-4v1H7v-2H4v-2H2v-3H1V8h1V5h2V3h3z" />
        <path fill="#ffce99" d="M1 13h2v3h2v2h3v2h9v-1h3v-2h2v2h-2v2h-4v1H7v-2H4v-2H2v-3H1z" />
      </svg>
      <svg className="meteor" viewBox="0 0 50 24" fill="currentColor">
        <path d="M3 17h5v1H3zM8 15h5v1H8zM13 13h5v1h-5z" />
        <path opacity=".7" d="M18 11h5v1h-5zM23 9h5v1h-5zM28 7h5v1h-5z" />
        <path opacity=".35" d="M33 5h5v1h-5zM38 3h5v1h-5zM43 1h5v1h-5z" />
        <path d="M3 15h1v2h1v1h2v1H5v1H4v3H3v-3H2v-1H0v-1h2v-1h1z" />
      </svg>
      <div className="twinkles">
        <Spark />
        <Spark />
        <Spark />
        <Spark />
        <Spark />
        <Spark />
        <Spark />
      </div>
      <img className="valley" alt="" width="1440" height="354" src={withBasePath('/valley.svg')} />
      <Daylight />
    </div>
  );
}
