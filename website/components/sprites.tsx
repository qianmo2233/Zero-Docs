// Small, palette-limited objects drawn on the same grid as the landscape.
const sprites = {
  grass: (
    <>
      <path
        fill="#291e38"
        d="M2 10h2V9h2V8h2V7h2V6h2V5h4v1h2v1h2v1h2v1h2v1h2v11h-2v1h-2v1h-2v1h-2v1h-2v1h-4v-1h-2v-1H8v-1H6v-1H4v-1H2z"
      />
      <path fill="#bf7755" d="M3 11h11v14h-2v-1h-2v-1H8v-1H6v-1H4v-1H3z" />
      <path fill="#854260" d="M14 11h11v9h-1v1h-2v1h-2v1h-2v1h-2v1h-2z" />
      <path fill="#8e4851" d="M3 17h2v2H3zM7 19h2v2H7zM10 22h3v2h-3zM11 19h2v1h-2z" />
      <path fill="#efad72" d="M5 16h2v2H5zM9 20h2v2H9zM5 19h2v1H5z" />
      <path fill="#593358" d="M14 20h3v2h-3zM20 18h2v2h-2zM17 22h2v1h-2zM23 16h2v2h-2z" />
      <path fill="#b5685d" d="M17 18h2v2h-2zM22 19h2v1h-2zM15 23h2v1h-2z" />
      <path fill="#368354" d="M3 11h22v4h-2v2h-3v-1h-1v2h-3v2h-2v-1h-2v-2h-2v1H8v-2H6v-2H3z" />
      <path fill="#77bb46" d="M3 11h11v7h-2v-2h-2v1H8v-2H6v-2H3z" />
      <path
        fill="#a5e764"
        d="M3 10h2V9h2V8h2V7h2V6h6v1h2v1h2v1h2v1h2v1h-2v1h-2v1h-2v1h-2v1h-6v-1H9v-1H7v-1H5v-1H3z"
      />
      <path fill="#d9ff86" d="M6 10h4v1H6zM10 12h2v1h-2zM15 7h2v1h-2zM13 14h4v1h-4z" />
      <path fill="#64bf5e" d="M11 9h5v2h-5zM17 11h3v1h-3zM21 10h2v1h-2z" />
      <path fill="#328445" d="M13 6h1v2h2V7h2v2h-4v1h-1zM10 7h2v2h-2z" />
      <path fill="#f76157" d="M11 3h1V2h3v1h1v3h-5z" />
      <path fill="#ffad66" d="M12 3h2v1h-2z" />
    </>
  ),
  book: (
    <>
      <path
        fill="#302151"
        d="M3 8h2V6h3V5h3V4h3V3h5v2h2v2h2v2h2v12h-3v1h-3v1h-3v1h-3v1H8v-2H6v-2H4v-2H2V9h1z"
      />
      <path fill="#7047c2" d="M4 14h20v6h-3v1h-3v1h-3v1h-3v1H9v-2H7v-2H5z" />
      <path fill="#eac3a7" d="M9 16h3v-1h3v-1h3v-1h3v-1h2v6h-2v1h-3v1h-3v1h-3v1H9z" />
      <path fill="#fff0cc" d="M9 17h4v-1h3v-1h3v-1h4v2h-3v1h-3v1h-3v1h-3v1H9z" />
      <path fill="#ff7253" d="M17 17h3v7h-1v-1h-1v1h-1z" />
      <path fill="#57359c" d="M3 9h4v2h18v2h-3v1h-3v1h-3v1h-3v1H9v5H7v-2H5v-2H3z" />
      <path
        fill="#9263ed"
        d="M3 9h2V7h3V6h3V5h3V4h5v2h2v2h2v2h2v1h-3v1h-3v1h-3v1h-3v1H9v-1H7v-2H5v-2H3z"
      />
      <path fill="#cba5ff" d="M5 7h3V6h3V5h3V4h5v1h-4v1h-3v1H9v1H6v2h2v2h2v2h3v1H9v-1H7v-2H5z" />
      <path fill="#512d96" d="M8 8h2v2H8zM10 10h2v2h-2zM12 12h2v2h-2zM18 6h1v2h-1z" />
      <path
        fill="#ffcb6a"
        d="M3 11h2v2H3zM7 15h2v2H7zM15 6h1v2h2v1h2v1h-3v1h-1v1h-1v-2h-2V9h-2V8h3V7h1z"
      />
      <path fill="#fff5b1" d="M15 8h2v2h-2z" />
    </>
  ),
  crystal: (
    <>
      <path
        fill="#164779"
        d="M9 4h2V2h6v2h2v2h2v2h2v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v2h-4v-2H9v-2H7v-2H5v-2H3v-8h2V8h2V6h2z"
      />
      <path
        fill="#43d3e1"
        d="M10 5h2V3h4v2h2v2h2v2h2v2h2v4h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2h-2v-2H8v-2H6v-2H4v-6h2V9h2V7h2z"
      />
      <path
        fill="#1382b6"
        d="M18 9h2v2h2v2h2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2h-2v-2H8v-2H6v-2h7v-2h2v-2h2v-2h1z"
      />
      <path fill="#2462a9" d="M4 15h3v2h2v2h3v2h4v2h-2v2h-2v-2h-2v-2H8v-2H6v-2H4z" />
      <path fill="#9afbf3" d="M4 11h2V9h2V7h2V5h2V3h4v2h2v2h-4v2h-2v2h-2v2H8v2H4z" />
      <path fill="#f1ffff" d="M6 11h2V9h2V7h2v3h-2v2H8v2H6zM13 5h3v2h-3z" />
      <path fill="#46f1df" d="M12 14h2v-2h2v-2h2V8h2v3h-2v2h-2v2h-2v2h-4v-2h2zM18 17h2v2h-2z" />
      <path
        fill="#a5f6ff"
        d="M22 2h1v2h2v1h-2v2h-1V5h-2V4h2zM4 20h1v2h2v1H5v2H4v-2H2v-1h2zM22 21h2v2h-2z"
      />
    </>
  ),
  chest: (
    <>
      <path
        fill="#2e1932"
        d="M2 9h2V7h3V6h3V5h3V4h4v1h3v1h3v1h2v2h1v13h-3v1h-3v1h-3v1h-4v-1h-3v-1H7v-1H4v-1H2z"
      />
      <path fill="#c66738" d="M3 10h13v14h-3v-1h-3v-1H7v-1H4v-1H3z" />
      <path fill="#874040" d="M16 11h9v10h-3v1h-3v1h-3z" />
      <path fill="#f7aa45" d="M3 9h2V8h3V7h3V6h3V5h3v1h3v1h3v1h2v2h-3v1h-3v1h-6v-1h-3v-1H7V9z" />
      <path
        fill="#72363a"
        d="M5 11h3v1h3v1h4v2h-5v-1H7v-1H5zM5 17h2v1h4v1h4v2h-5v-1H7v-1H5zM17 19h3v-1h3v1h-3v1h-3z"
      />
      <path fill="#ffc345" d="M3 9h2v11H3zM14 11h3v12h-3zM23 9h2v12h-2zM6 8h3v1h3v1h3v1h-5v-1H7V9H6z" />
      <path fill="#562636" d="M3 13h4v1h3v1h4v1h3v-1h3v-1h3v-1h2v2h-2v1h-3v1h-3v1h-3v-1h-4v-1H7v-1H3z" />
      <path
        fill="#fff195"
        d="M3 9h2v3H3zM14 12h2v3h-2zM23 9h2v2h-2zM8 7h3v1h3v1h-4V8H8zM13 6h3v1h3v1h3v1h-4V8h-3V7h-2z"
      />
      <path fill="#462646" d="M7 13h5v6H7z" />
      <path fill="#d7c3ba" d="M8 14h3v4H8z" />
      <path fill="#fff5d7" d="M8 14h3v1H8z" />
      <path fill="#442f43" d="M9 15h1v2H9z" />
    </>
  ),
};

export type SpriteName = keyof typeof sprites;

export function Sprite({ name }: { name: SpriteName }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" shapeRendering="crispEdges" className="sprite">
      {sprites[name]}
    </svg>
  );
}
