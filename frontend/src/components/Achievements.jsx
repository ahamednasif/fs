import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import './Achievements.css'

const milestones = [
  ['2024', 'NVQ Level 4 Cake Decorator', 'National Certificate, Sri Lanka'],
  ['2023', 'Sri Lanka Talent Awards', 'Talent Hub recognised Flour Shower in the Rising Stars – Women Entrepreneurs category.'],
  ['2021', 'Diploma in Confectionary Art with Merit', 'Nest Academy Sri Lanka and Dec-O-Cake'],
  ['2020', 'Level 3 Certificate in Sugarcraft', 'City & Guilds, through Nest Academy'],
  ['2020', 'Sri Lanka Cake Awards', 'Shahma received a plaque of recognition for her cupcake entry at the Galadari Hotel in Colombo.'],
]

const photos = [
  ['plaque', 'Cupcake category plaque presentation, Sri Lanka Cake Awards 2020'],
  ['ceremony', 'Certificate presentation at the Finest Bakes Institute ceremony, 2020'],
  ['cupcake', 'Certificate of participation in the Cupcake Award, 2020'],
  ['medals', 'Sri Lanka Cake Award and Exhibition 2020 and Sri Lanka Talent Awards 2023 medals'],
  ['rising-stars', 'Rising Stars – Women Entrepreneurs certificate for Flour Shower'],
  ['nvq', 'National Certificate in Cake Decorating, NVQ Level 4, 2024'],
  ['diploma', 'Diploma in Confectionary Art with Merit, Nest Academy and Dec-O-Cake, 2021'],
  ['sugarcraft', 'City & Guilds Level 3 Certificate in Sugarcraft, 2020'],
  ['chocolate', 'Chocolate Techniques and Sugar Art certificate from The Culinary Academy by Chef DK'],
]

export default function Achievements() {
  const viewer = useRef(null)
  const [index, setIndex] = useState(0)
  const step = delta => setIndex(i => (i + delta + photos.length) % photos.length)
  const [file, caption] = photos[index]

  return (
    <section className="section honours" id="achievements" aria-labelledby="honours-title">
      <div className="container honours-layout">
        <div className="honours-intro">
          <span>Achievements &amp; qualifications</span>
          <h2 id="honours-title">Shahma Nazar</h2>
          <p>Shahma designs custom cakes and teaches at Flour Shower Studio in Kattankudy. The Homepreneur Awards recognised her as an NRI winner.</p>
        </div>
        <div className="honours-portrait">
          <img src="/achievements/shahma.jpg" width="900" height="1200" alt="Shahma Nazar at Flour Shower Studio" loading="lazy" />
          <button onClick={() => { setIndex(0); viewer.current.showModal() }}>
            <Images size={19} /> View awards &amp; certificates
          </button>
        </div>
        <div>
          <ul>
            {milestones.map(([year, title, detail]) => (
              <li key={title}>
                <time>{year}</time>
                <div><h3>{title}</h3><p>{detail}</p></div>
              </li>
            ))}
          </ul>
          <p className="honours-course">At The Culinary Academy by Chef DK, Shahma also trained in chocolate techniques, pulled sugar and blown sugar.</p>
        </div>
      </div>
      <dialog ref={viewer} aria-label="Awards and certificates" onKeyDown={event => {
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
          <img loading="lazy" src={'/achievements/' + file + '.jpg?v=3'} alt={caption} />
          <figcaption>{caption}</figcaption>
        </figure>
      </dialog>
    </section>
  )
}
