const types = {
  basic: { label: 'Basic Viewer', color: '#dca522', background: 'rgba(220,165,34,0.13)' },
  assets3d: { label: '3D Assets', color: '#37c7a0', background: 'rgba(55,199,160,0.13)' },
  image: { label: 'Image Tracker', color: '#429de0', background: 'rgba(66,157,224,0.13)' },
  world: { label: 'World Tracker', color: '#9872e8', background: 'rgba(152,114,232,0.13)' },
}

function GameTypeIcon({ type }) {
  const style = types[type] || types.basic
  return (
    <div className="grid size-14 shrink-0 place-items-center rounded-xl border" style={{ color: style.color, borderColor: style.color + '55', backgroundColor: style.background }} title={style.label}>
      <svg aria-label={style.label} role="img" className="size-8" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 32 32">
        {type === 'assets3d' ? <>
          <path d="m16 3 11 6.5v13L16 29 5 22.5v-13L16 3Z" />
          <path d="m5 9.5 11 6.5 11-6.5M16 16v13M10 13l12-7M10 22l5 3m7-12-4 2" />
        </> : type === 'image' ? <>
          <path d="M8 3H3v7m21-7h5v7M3 23v6h7m19-6v6h-7" />
          <rect x="8" y="8" width="16" height="16" rx="2" />
          <circle cx="13" cy="13" r="2" />
          <path d="m9 21 5-5 4 4 3-3 3 3" />
        </> : type === 'world' ? <>
          <path d="M8 3H3v7m21-7h5v7M3 24v5h7m19-5v5h-7M16 23V6m-4 4 4-4 4 4M16 23l-9-5m9 5 9-5" />
          <path d="m4 22 12-7 12 7-12 7-12-7Zm6-3 12 7m-12 0 12-7" />
        </> : <>
          <path d="m16 3 12 7v14l-12 7-12-7V10l12-7Zm-12 7 12 7 12-7M16 17v14M10 6l12 7" />
        </>}
      </svg>
    </div>
  )
}

export default GameTypeIcon
