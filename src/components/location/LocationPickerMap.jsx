import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// Imported so Vite rewrites the marker icon paths; the default Leaflet icon
// lookup breaks after a bundle and shows a broken image.
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Crosshair, ExternalLink, MapPin } from 'lucide-react';
import { SILAY_CENTER, formatCoords, mapsSearchUrl } from '../../utils/maps';
import { usePreference } from '../../hooks/usePreference';
import { useI18n } from '../../i18n/LanguageContext';

const PIN_ICON = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Google hybrid tiles: clear satellite photos with street, building and place
// labels drawn on top. No cloud cover and no API key.
const GOOGLE_HYBRID_TILES = 'https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
const GOOGLE_SUBDOMAINS = ['mt0', 'mt1', 'mt2', 'mt3'];

// Street map, and the fallback when Google tiles cannot load.
const STREET_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const FALLBACK_TILES = STREET_TILES;

/**
 * Map where the reporter marks the exact spot of the issue.
 * Tap or click anywhere, drag the pin, or pan and tap "Pin center".
 * The layer (satellite hybrid or street map) comes from Settings.
 * `value` is { lat, lng } or null.
 */
export default function LocationPickerMap({ value, onPick, searching = false }) {
  const { t } = useI18n();
  const [layer] = usePreference('fixitph_map_layer', 'hybrid');
  const holderRef = useRef(null);
  const mapRef = useRef(null);
  const pinRef = useRef(null);
  const layersRef = useRef({ hybrid: null, street: null, fallback: null });
  const layerRef = useRef(layer);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);
  useEffect(() => {
    layerRef.current = layer;
  }, [layer]);

  // Build the map once. It opens centered on Silay City.
  useEffect(() => {
    if (!holderRef.current || mapRef.current) return undefined;

    const map = L.map(holderRef.current, {
      center: [SILAY_CENTER.lat, SILAY_CENTER.lng],
      zoom: 17,
      // Placed below so the layer badge never covers the + button.
      zoomControl: false,
      // Mouse, trackpad and touchscreen all pan and zoom freely.
      dragging: true,
      touchZoom: true,
      tap: true,
      scrollWheelZoom: false,
      doubleClickZoom: false,
    });

    const hybrid = L.tileLayer(GOOGLE_HYBRID_TILES, {
      subdomains: GOOGLE_SUBDOMAINS,
      maxZoom: 20,
      maxNativeZoom: 20,
      attribution: 'Imagery &copy; Google',
    });

    const street = L.tileLayer(STREET_TILES, {
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    });

    layersRef.current = { hybrid, street, fallback: null };

    if (layerRef.current === 'street') street.addTo(map);
    else hybrid.addTo(map);

    // If Google refuses the tiles, swap in OpenStreetMap instead of a grey box.
    let ready = false;
    let failures = 0;
    hybrid.on('tileload', () => {
      ready = true;
    });
    hybrid.on('tileerror', () => {
      failures += 1;
      if (ready || failures < 3) return;
      hybrid.remove();
      const fallback = L.tileLayer(FALLBACK_TILES, {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      layersRef.current.fallback = fallback;
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    map.on('click', (event) => onPickRef.current?.({ lat: event.latlng.lat, lng: event.latlng.lng }));

    mapRef.current = map;
    // The modal animates open, so the tiles need one size recalculation.
    const resize = setTimeout(() => map.invalidateSize(), 200);

    return () => {
      clearTimeout(resize);
      map.remove();
      mapRef.current = null;
      pinRef.current = null;
      layersRef.current = { hybrid: null, street: null, fallback: null };
    };
  }, []);

  // Switch the layer when the reporter changes it in Settings.
  useEffect(() => {
    const map = mapRef.current;
    const { hybrid, street, fallback } = layersRef.current;
    if (!map || !hybrid || !street) return;

    if (layer === 'street') {
      if (map.hasLayer(hybrid)) map.removeLayer(hybrid);
      if (fallback && map.hasLayer(fallback)) map.removeLayer(fallback);
      if (!map.hasLayer(street)) street.addTo(map);
    } else {
      if (map.hasLayer(street)) map.removeLayer(street);
      const target = fallback || hybrid;
      if (!map.hasLayer(target)) target.addTo(map);
    }
  }, [layer]);

  // Follow the chosen spot: GPS, a typed place or a search result can move the pin.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const usable = value && Number.isFinite(value.lat) && Number.isFinite(value.lng);

    if (!usable) {
      pinRef.current?.remove();
      pinRef.current = null;
      return undefined;
    }

    const target = L.latLng(value.lat, value.lng);
    if (!pinRef.current) {
      pinRef.current = L.marker(target, {
        icon: PIN_ICON,
        draggable: true,
        keyboard: true,
        title: 'Issue spot',
      }).addTo(map);
      pinRef.current.on('dragend', () => {
        const spot = pinRef.current?.getLatLng();
        if (spot) onPickRef.current?.({ lat: spot.lat, lng: spot.lng });
      });
    } else if (pinRef.current.getLatLng().distanceTo(target) > 0.5) {
      pinRef.current.setLatLng(target);
    }

    // A searched place or GPS point can sit outside the view: bring it into view.
    // A tap is on screen already, so the map does not jump. No animation: a phone
    // that leaves the app mid-move would freeze a CSS transition.
    if (!map.getBounds().contains(target)) {
      map.setView(target, Math.max(map.getZoom(), 17), { animate: false });
    }
    return undefined;
  }, [value]);

  // Drop the pin where the map is looking, so a trackpad or finger only has to pan.
  const pinCenter = () => {
    const map = mapRef.current;
    if (!map) return;
    const spot = map.getCenter();
    onPickRef.current?.({ lat: spot.lat, lng: spot.lng });
  };

  const coordsText = value && Number.isFinite(value.lat) && Number.isFinite(value.lng)
    ? formatCoords(value.lat, value.lng)
    : '';
  const href = mapsSearchUrl(coordsText);

  return (
    <figure className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="relative">
        <div
          ref={holderRef}
          role="application"
          aria-label={t('map.aria')}
          className="isolate h-56 w-full sm:h-64"
          style={{ touchAction: 'none' }}
        />
        <span className="pointer-events-none absolute left-2 top-2 z-[1000] inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
          <MapPin className="h-3 w-3 shrink-0" /> {layer === 'street' ? t('map.badgeStreet') : t('map.badgeSatellite')}
        </span>

        <button
          type="button"
          onClick={pinCenter}
          aria-label={t('map.pinCenterAria')}
          className="absolute bottom-2 left-2 z-[1000] inline-flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-[12px] font-semibold text-white shadow-md ring-1 ring-white/30 transition-colors hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <Crosshair className="h-3.5 w-3.5 shrink-0" /> {t('map.pinCenter')}
        </button>
      </div>

      <figcaption className="flex flex-col gap-2 border-t border-slate-200 px-3 py-2.5">
        <p className="flex items-start gap-1.5 text-[13px] leading-relaxed text-slate-600">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            <span className="font-medium text-slate-800">{t('map.helpStrong')}</span>
            {' '}{t('map.helpRest')} <span className="font-semibold">{t('map.pinCenter')}</span>.
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <span className="min-w-0 text-[13px] text-slate-500">
            {searching && <span aria-live="polite">{t('map.searching')}</span>}
            {!searching && coordsText && (
              <span aria-live="polite">
                {t('map.pinAt')} <span className="font-semibold text-slate-700">{coordsText}</span>
              </span>
            )}
            {!searching && !coordsText && t('map.noPin')}
          </span>

          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              {t('map.openMaps')}
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
