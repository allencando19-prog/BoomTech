import { QRCodeCanvas } from 'qrcode.react'

function MobileOnlyNotice({ game }) {
  const path = game.viewerType === 'image' ? 'image-tracker' : game.viewerType === 'world' ? 'world-tracker' : 'viewer'
  const url = new URL(`/${path}/${game.slug}`, window.location.origin).href
  const localUrl = ['localhost', '127.0.0.1'].includes(window.location.hostname)

  return (
    <main className="flex min-h-dvh flex-col bg-[#111216] px-5 py-6 text-white sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 border-b border-white/10 pb-5">
        <a className="text-sm font-bold tracking-[0.14em]" href="/"><span className="text-[#ffd447]">BOOM</span>TECH</a>
        <a className="text-sm text-slate-300 hover:text-[#ffd447]" href="/">Back to collections</a>
      </header>
      <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center py-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ffd447]">Mobile experience</p>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{game.title}</h1>
        <p className="mt-4 max-w-md text-base leading-7 text-slate-300">This demo can only be opened on a mobile phone. Scan the QR code with your phone to start the experience.</p>
        <div className="mt-8 rounded-2xl bg-white p-4" aria-label={`QR code for ${game.title}`} role="img">
          <QRCodeCanvas bgColor="#ffffff" fgColor="#111216" level="M" marginSize={4} size={220} value={url} />
        </div>
        <p className="mt-5 text-sm text-slate-400">Point your phone camera at the code, then open the link it shows.</p>
        {localUrl && <p className="mt-4 max-w-md text-sm text-amber-200">This local link works only on this computer. Use the deployed site to scan the code from your phone.</p>}
      </section>
    </main>
  )
}

export default MobileOnlyNotice
