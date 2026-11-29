// FeatureCard.jsx — a rounded card with an icon, a title and a short text.
// Reused on the Home page (features) and the How It Works page.
import Icon from './Icon'

function FeatureCard({ icon, title, text }) {
  return (
    <article className="owl-card h-100 feature-card">
      <div className="icon-badge mb-3">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="h5">{title}</h3>
      <p className="mb-0 text-muted-owl">{text}</p>
    </article>
  )
}

export default FeatureCard
