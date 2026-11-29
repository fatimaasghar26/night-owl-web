// Home.jsx — the landing page.
// Sections: hero → how it works (4 steps) → features → stats → testimonials → call to action
import { Link } from 'react-router-dom'
import { Carousel } from 'react-bootstrap'
import Icon from '../../components/Icon'
import FeatureCard from '../../components/FeatureCard'
import { IMAGES } from '../../data/images'
import { STEPS, FEATURES, STATS, TESTIMONIALS } from '../../data/siteContent'

function Home() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="container py-5">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-12 col-lg-6 text-center text-lg-start">
              <p className="hero-kicker mb-2">Night Owl · Safe walks for students and working women</p>
              <h1 id="hero-title" className="hero-title">No one walks home alone</h1>
              <p className="lead hero-lead">
                Night Owl matches you with a verified walker of the same gender going your way, and keeps
                your family updated until you arrive.
              </p>
              <div className="d-flex flex-wrap gap-3 justify-content-center justify-content-lg-start mt-4">
                {/* The app isn't on the store yet, so this link goes to the How It Works page */}
                <Link to="/how-it-works" className="btn btn-cream btn-lg px-4">
                  Download App
                </Link>
                <a href="#how-it-works" className="btn btn-outline-cream btn-lg px-4">
                  Learn More
                </a>
              </div>
            </div>
            <div className="col-12 col-lg-6">
              <img
                src={IMAGES.nightWalk}
                alt="Two women walking home together at night under street lamps"
                className="img-fluid hero-image"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- How it works (4 steps) ---------- */}
      <section id="how-it-works" className="container py-5" aria-labelledby="steps-title">
        <div className="text-center mb-4">
          <h2 id="steps-title">How it works</h2>
          <p className="text-muted-owl">Four simple steps from leaving to arriving safely.</p>
        </div>
        <ol className="row g-4 list-unstyled steps-row">
          {STEPS.map((step, index) => (
            <li key={step.title} className="col-12 col-sm-6 col-lg-3">
              <div className="owl-card h-100 text-center step-card">
                <span className="step-number" aria-hidden="true">{index + 1}</span>
                <div className="icon-badge mx-auto mb-3">
                  <Icon name={step.icon} size={26} />
                </div>
                <h3 className="h5">
                  <span className="visually-hidden">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mb-0 text-muted-owl">{step.short}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="text-center mt-4">
          <Link to="/how-it-works" className="btn btn-outline-primary">
            See the full process
          </Link>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="section-tint py-5" aria-labelledby="features-title">
        <div className="container">
          <div className="text-center mb-4">
            <h2 id="features-title">Built for safety</h2>
            <p className="text-muted-owl">Everything you and your family need for a safe walk home.</p>
          </div>
          <div className="row g-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="col-12 col-md-6 col-lg-4">
                <FeatureCard icon={f.icon} title={f.title} text={f.text} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Statistics strip ---------- */}
      <section className="stats-strip py-5" aria-labelledby="stats-title">
        <div className="container">
          <h2 id="stats-title" className="visually-hidden">Night Owl in numbers</h2>
          <dl className="row g-4 text-center mb-0">
            {STATS.map((s) => (
              // HTML needs <dt> (label) before <dd> (value); flex-column-reverse shows the number on top
              <div key={s.label} className="col-6 col-md-3 d-flex flex-column-reverse">
                <dt className="stat-label">{s.label}</dt>
                <dd className="stat-value mb-1">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Testimonials carousel ---------- */}
      <section className="container py-5" aria-labelledby="testimonials-title">
        <h2 id="testimonials-title" className="text-center mb-4">What people say</h2>
        <Carousel
          className="testimonial-carousel owl-card mx-auto"
          indicators
          interval={6000}
          variant="dark"
          aria-label="Testimonials"
        >
          {TESTIMONIALS.map((t) => (
            <Carousel.Item key={t.name}>
              <figure className="text-center px-4 px-md-5 py-4 mb-0">
                <blockquote className="blockquote">
                  <p>“{t.quote}”</p>
                </blockquote>
                <figcaption className="text-muted-owl">
                  <strong className="text-body">{t.name}</strong> — {t.role}
                </figcaption>
              </figure>
            </Carousel.Item>
          ))}
        </Carousel>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="container pb-4" aria-labelledby="cta-title">
        <div className="cta-box text-center">
          <h2 id="cta-title" className="text-white">Are you a parent or guardian?</h2>
          <p className="mb-4">
            Follow your loved one's walk live and get alerted the moment they need help.
          </p>
          <Link to="/register" className="btn btn-cream btn-lg px-4">
            Create a guardian account
          </Link>
        </div>
      </section>
    </>
  )
}

export default Home
