import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import './Achievements.css'

export default function Achievements({items}) {
  const milestones=items.filter(i=>!i.galleryOnly).sort((a,b)=>Number(b.year)-Number(a.year))
  const photos=items.filter(i=>i.image)
  const viewer = useRef(null)
  const [index, setIndex] = useState(0)
  const step = delta => setIndex(i => (i + delta + photos.length) % photos.length)
  const current=photos[index] || photos[0]
  const caption=current?.caption || current?.name

  return (
    <section className="section honours" id="achievements" aria-labelledby="honours-title">
      <div className="container honours-layout">
        <div className="honours-intro">
          <span>Achievements &amp; qualifications</span>
          <h2 id="honours-title">Shahma Nazar</h2>
          <p>Shahma designs custom cakes and teaches at Flour Shower Studio in Kattankudy.</p>
        </div>
        <div className="honours-portrait">
          <img src="/achievements/shahma.jpg" width="900" height="1200" alt="Shahma Nazar at Flour Shower Studio" loading="lazy" />
          {photos.length>0 && <button onClick={() => { setIndex(0); viewer.current.showModal() }}>
            <Images size={19} /> View awards &amp; certificates
          </button>}
        </div>
        <div>
          <ul>
            {milestones.map(({year,name:title,detail}) => (
              <li key={title}>
                <time>{year}</time>
                <div><h3>{title}</h3><p>{detail}</p></div>
              </li>
            ))}
          </ul>

        </div>
      </div>
      {current && <dialog ref={viewer} aria-label="Awards and certificates" onKeyDown={event => {
        if (event.key === 'ArrowLeft') step(-1)
        if (event.key === 'ArrowRight') step(1)
      }}>
        <div className="honours-controls">
          <button aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></button>
          <span>{index + 1} / {photos.length}</span>
          <button aria-label="Next photo" onClick={() => step(1)}><ChevronRight /></button>
          <button aria-label="Close gallery" onClick={() => viewer.current.close()}><X /></button>
        </div>
        <figure aria-live="polite">
          <img loading="lazy" src={current.image} alt={caption} />
          <figcaption>{caption}</figcaption>
        </figure>
      </dialog>}
    </section>
  )
}
