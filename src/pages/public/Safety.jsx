// Safety.jsx — emergency helplines (tap to call) and safety tips.
import PageHeader from '../../components/PageHeader'
import Icon from '../../components/Icon'
import { HELPLINES, SAFETY_TIPS } from '../../data/siteContent'

function Safety() {
  return (
    <>
      <PageHeader
        title="Safety Tips & Helplines"
        subtitle="Save these numbers. In danger, call first — then press SOS in the app."
      />

      {/* ---------- Helpline cards ---------- */}
      <section className="container py-5" aria-labelledby="helplines-title">
        <h2 id="helplines-title" className="mb-4">Emergency helplines (Pakistan)</h2>
        <div className="row g-4">
          {HELPLINES.map((h) => (
            <div key={h.number} className="col-12 col-md-4">
              <article className="owl-card helpline-card h-100">
                <h3 className="h5 mb-2">{h.name}</h3>
                <p className="helpline-number mb-2">{h.number}</p>
                <p className="text-muted-owl">{h.text}</p>
                {/* tel: opens the phone dialer on mobile devices */}
                <a
                  href={`tel:${h.number}`}
                  className="btn btn-danger d-inline-flex align-items-center gap-2"
                  aria-label={`Call ${h.name} on ${h.number}`}
                >
                  <Icon name="phone" size={18} />
                  Call {h.number}
                </a>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Tips ---------- */}
      <section className="section-tint py-5" aria-labelledby="tips-title">
        <div className="container">
          <h2 id="tips-title" className="mb-4">Safety tips</h2>
          <div className="row g-4">
            {SAFETY_TIPS.map((group) => (
              <div key={group.title} className="col-12 col-lg-4">
                <article className="owl-card h-100">
                  <h3 className="h5 mb-3">{group.title}</h3>
                  <ul className="list-unstyled tip-list mb-0">
                    {group.tips.map((tip) => (
                      <li key={tip}>
                        <Icon name="check" size={20} />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default Safety
