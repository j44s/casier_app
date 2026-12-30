/** Icône de document : feuille au coin plié, de la couleur du type de fichier, avec son extension. */
export function DocGlyph({ color, label, className }: { color: string; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 60" className={className} aria-hidden="true">
      <path d="M4 4a4 4 0 0 1 4-4h24l16 16v40a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill={color} />
      <path d="M32 0v12a4 4 0 0 0 4 4h12z" fill="#fff" opacity=".45" />
      {label ? (
        <text
          x="24"
          y="44"
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="#fff"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}
