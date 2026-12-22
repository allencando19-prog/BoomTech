import { useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import EditorDialog from './EditorDialog.jsx'

function GameQRCode({ game, onClose }) {
  const codeRef = useRef(null)
  const path = game.viewerType === 'assets3d' ? '3d' : game.viewerType === 'image' ? 'image-tracker' : game.viewerType === 'world' ? 'world-tracker' : 'viewer'
  const url = new URL(`/${path}/${game.slug}`, window.location.origin).href

  function download() {
    const canvas = codeRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `${game.slug}-qr.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <EditorDialog onClose={onClose} title={`${game.title} QR code`}>
      <div className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Game QR code</p>
            <h2 className="mt-2 text-xl font-semibold text-white">{game.title}</h2>
          </div>
          <button aria-label="Close QR code" className="dismiss-action-button rounded-lg px-3 py-1 text-xl text-slate-400 hover:text-white" onClick={onClose} type="button">×</button>
        </div>
        <div className="flex justify-center">
          <div aria-label={`QR code for ${game.title}`} className="rounded-xl bg-white p-3" ref={codeRef} role="img">
            <QRCodeCanvas bgColor="#ffffff" fgColor="#111216" level="M" marginSize={4} size={240} value={url} />
          </div>
        </div>
        <a className="block break-all text-center text-sm text-[#ffe58a] hover:underline" href={url} rel="noreferrer" target="_blank">{url}</a>
        {game.status !== 'published' && <p className="text-center text-sm text-slate-400">This link will open once the game is published with a ready build.</p>}
        <div className="flex justify-center">
          <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={download} type="button">Download PNG</button>
        </div>
      </div>
    </EditorDialog>
  )
}

export default GameQRCode
