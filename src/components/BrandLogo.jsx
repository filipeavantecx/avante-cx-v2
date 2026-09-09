export default function BrandLogo({ compact = false, inverse = true, className = '' }) {
  return (
    <div className={`av-brand-logo ${compact ? 'compact' : ''} ${inverse ? 'inverse' : ''} ${className}`.trim()}>
      <svg className="av-brand-symbol" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="2" opacity=".34" />
        <path d="M36.8 13.5c8.7 4.3 13.7 12 14.3 21.3L39.4 46.5c-4.8-1.1-9.2-3.7-12.6-7.5-3.4-3.8-5.5-8.5-6-13.4l11.5-11.5c1.6-.6 3.1-.8 4.5-.6Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="39" cy="25" r="4.2" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M23.7 29.1 13.5 34l7.4 6.8M35.2 43.1l-4.7 10.3-6.8-7.5M25.5 41.3c-7.1 1.1-11.8 5.5-13.2 11.4 5.9-1.5 10.2-6.2 11.4-13.2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="av-brand-copy">
        <strong>AVANTE CX</strong>
        {!compact && <span>CRM DE GESTÃO · 2.0</span>}
      </div>
    </div>
  )
}
