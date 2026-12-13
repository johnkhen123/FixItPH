import { ExternalLink, MapPin } from 'lucide-react';
import { mapsSearchUrl } from '../../utils/maps';

/**
 * "View on Google Maps" link so staff can open directions on their phone.
 * Renders nothing when the report has no location text.
 */
export default function GoogleMapsLink({ location, compact = false, className = '' }) {
  const href = mapsSearchUrl(location);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      title={`Open “${location.trim()}” in Google Maps`}
      className={`inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-blue-700 hover:bg-blue-50 hover:text-blue-800 ${className}`}
    >
      <MapPin className="w-3.5 h-3.5 shrink-0" />
      {compact ? 'Map' : 'View on Google Maps'}
      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
    </a>
  );
}
