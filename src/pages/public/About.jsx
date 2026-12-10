// About.jsx — project purpose, problem statement, team and course info.
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import Icon from '../../components/Icon'

const TEAM = [
  {
    name: 'Fatima Asghar',
    regNo: 'FA24-BCS-091',
    role: 'Website (Night Owl Web)',
    work: 'Public site, guardian dashboard with live map, admin panel — React, Bootstrap, Leaflet, Chart.js.',
  },
  {
    name: 'Saher Irfan',
    regNo: 'FA24-BCS-189',
    role: 'Mobile App',
    work: 'Verification, walk posting, matching, chat, live location, SOS and arrival check — Flutter.',
  },
]

const PROBLEMS = [
  'Many students and working women walk home alone after evening classes or late shifts.',
  'People on the same route usually don\'t know each other, so they can\'t plan to walk together.',
  'Families have no simple way to know that a loved one has reached home safely.',
  'In an emergency, reaching family and helplines takes precious time.',
]

// Turn "Fatima Asghar" into "FA" for the avatar circle
function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function About() {
  return (
    <>
      <PageHeader title="About Us" subtitle="Why we built Night Owl, and who we are." />

      {/* ---------- Purpose + problem ---------- */}
      <section className="container py-5">
        <div className="row g-4">
          <article className="col-12 col-lg-6">
            <div className="owl-card h-100">
              <div className="icon-badge mb-3"><Icon name="moon" size={26} /></div>
              <h2 className="h3">Our purpose</h2>
              <p>
                Night Owl is a safety system that matches people walking similar routes at night, so no one
                walks home alone. Women are matched only with women and men only with men, and every user is
                verified.
              </p>
              <p className="mb-0">
                The system has two parts: a <strong>mobile app</strong> and this <strong>website</strong>.
                On both, walkers can plan walks and get matched; families (guardians) follow walks live;
                and administrators keep the community safe.
              </p>
            </div>
          </article>

          <article className="col-12 col-lg-6">
            <div className="owl-card h-100">
              <div className="icon-badge mb-3"><Icon name="alert" size={26} /></div>
              <h2 className="h3">The problem</h2>
              <ul className="mb-0">
                {PROBLEMS.map((p) => (
                  <li key={p} className="mb-2">{p}</li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      </section>

      {/* ---------- Team ---------- */}
      <section className="section-tint py-5" aria-labelledby="team-title">
        <div className="container">
          <h2 id="team-title" className="text-center mb-4">Our team</h2>
          <div className="row g-4 justify-content-center">
            {TEAM.map((member) => (
              <article key={member.regNo} className="col-12 col-md-6 col-lg-5">
                <div className="owl-card h-100 text-center">
                  <div className="team-avatar" aria-hidden="true">{initials(member.name)}</div>
                  <h3 className="h4 mb-1">{member.name}</h3>
                  <p className="text-muted-owl mb-2">{member.regNo}</p>
                  <p className="badge bg-primary fs-6 mb-3">{member.role}</p>
                  <p className="mb-0">{member.work}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Course info ---------- */}
      <section className="container py-5" aria-labelledby="course-title">
        <div className="owl-card">
          <div className="d-flex align-items-center gap-3 mb-3">
            <div className="icon-badge"><Icon name="graduation" size={26} /></div>
            <h2 id="course-title" className="h3 mb-0">Course information</h2>
          </div>
          <dl className="row mb-0">
            <dt className="col-sm-4">University</dt>
            <dd className="col-sm-8">COMSATS University Islamabad, Wah Campus</dd>
            <dt className="col-sm-4">Programme</dt>
            <dd className="col-sm-8">BS Computer Science</dd>
            <dt className="col-sm-4">Courses</dt>
            <dd className="col-sm-8">Web Development (website) · Mobile App Development (app)</dd>
            <dt className="col-sm-4">Built with</dt>
            <dd className="col-sm-8 mb-0">React, Bootstrap 5, React Router, Leaflet, Chart.js</dd>
          </dl>
        </div>
        <div className="text-center mt-4">
          <Link to="/contact" className="btn btn-primary px-4">Send us feedback</Link>
        </div>
      </section>
    </>
  )
}

export default About
