export default function BrandLogo({ className = "" }) {
  return (
    <img
      src="/buildcraft-logo.svg?v=ba-lux"
      alt="BA"
      aria-hidden="true"
      className={className ? `brand-logo-img ${className}` : "brand-logo-img"}
    />
  );
}
