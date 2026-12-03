// Orqiva diamond mark on a yellow tile.
function Logo({ size = 36, className = "" }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center border-2 border-ink bg-accent ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" fill="none" style={{ width: size * 0.64, height: size * 0.64 }}>
        <path d="M20 3L37 20L20 37L3 20L20 3Z" stroke="#171717" strokeWidth="3.5" />
        <path d="M20 11L29 20L20 29L11 20L20 11Z" fill="#171717" />
      </svg>
    </div>
  )
}

export default Logo
