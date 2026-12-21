// HowItWorks.jsx — detailed explanation of the Night Owl process.
// Sections: step timeline → matching rules table → "during the walk" safety features
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import FeatureCard from '../../components/FeatureCard'
import Icon from '../../components/Icon'
import { STEPS } from '../../data/siteContent'

// The matching rules used by the app (shown as a table)
const MATCH_RULES = [
  { rule: 'Gender', value: 'Same gender only', why: 'Detected from the last CNIC digit: odd = male, even = female.' },
  { rule: 'Start point', value: 'Within 1 km', why: 'So you can meet up quickly at a nearby point.' },
  { rule: 'Destination', value: 'Within 1.5 km', why: 'So you walk most of the route together.' },
  { rule: 'Departure time', value: 'Within 30 minutes', why: 'So nobody waits long for a partner.' },
]

// What protects you while walking
const DURING_WALK = [
  { icon: 'chat', title: 'Chat to meet', text: 'Matched users chat in the app to agree on a safe, public meeting point.' },
  { icon: 'mapPin', title: 'Live location', text: 'Both walkers share live location with each other and with their trusted circles.' },
  { icon: 'alert', title: 'SOS button', text: 'One tap sends an alert with your live location to everyone in your trusted circle.' },
  { icon: 'clock', title: 'Arrival check', text: 'If you don\'t press "Arrived safely" before your deadline, your contacts are alerted.' },
]

function HowItWorks() {
  return (
    <>
      <PageHeader
        title="How It Works"
        subtitle="From verifying your identity to arriving home — here is every step."
      />

      {/* ---------- Step timeline ---------- */}
      <section className="container py-5" aria-labelledby="timeline-title">
        <div className="row justify-content-center">
          <div className="col-12 col-lg-9">
            <h2 id="timeline-title" className="mb-4">The four steps</h2>
            <ol className="timeline">
              {STEPS.map((step, index) => (
                <li key={step.title} className="timeline-item">
                  <div className="icon-badge">
                    <Icon name={step.icon} size={24} />
                  </div>
                  <div className="owl-card">
                    <p className="timeline-step mb-1">Step {index + 1}</p>
                    <h3 className="h4">{step.title}</h3>
                    <p className="mb-0">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------- Matching rules ---------- */}
      <section className="section-tint py-5" aria-labelledby="rules-title">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-12 col-lg-9">
              <h2 id="rules-title">How matching works</h2>
              <p className="text-muted-owl">
                Two walkers are matched only when <strong>all four</strong> rules are true.
              </p>
              <div className="owl-card p-0 overflow-hidden">
                <div className="table-responsive" tabIndex={0} role="region" aria-label="Scrollable table">
                  <table className="table rule-table mb-0 align-middle">
                    <caption className="visually-hidden">Night Owl matching rules</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="ps-4">Rule</th>
                        <th scope="col">Limit</th>
                        <th scope="col" className="pe-4">Why</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MATCH_RULES.map((r) => (
                        <tr key={r.rule}>
                          <th scope="row" className="ps-4">{r.rule}</th>
                          <td><strong>{r.value}</strong></td>
                          <td className="pe-4">{r.why}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- During the walk ---------- */}
      <section className="container py-5" aria-labelledby="during-title">
        <h2 id="during-title" className="text-center mb-4">Protected during the whole walk</h2>
        <div className="row g-4">
          {DURING_WALK.map((f) => (
            <div key={f.title} className="col-12 col-sm-6 col-lg-3">
              <FeatureCard icon={f.icon} title={f.title} text={f.text} />
            </div>
          ))}
        </div>
        <div className="text-center mt-5">
          <Link to="/safety" className="btn btn-primary btn-lg px-4">
            Read our safety tips
          </Link>
        </div>
      </section>
    </>
  )
}

export default HowItWorks
