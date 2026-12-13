import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Info, Loader2, LocateFixed, MapPin, PencilLine } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FormField, { inputClassLarge } from '../ui/FormField';
import ImagePicker, { emptyImageValue } from '../ui/ImagePicker';
import SimilarReportsNotice from './SimilarReportsNotice';
import LocationPickerMap from '../location/LocationPickerMap';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { fetchCategories } from '../../services/categories';
import { createReport, fetchActiveReports } from '../../services/reports';
import { logAudit } from '../../services/audit';
import { isValidPhotoUrl, resolvePhotoSource } from '../../utils/storage';
import {
  formatCoords,
  geolocationErrorMessage,
  getCurrentCoordinates,
  parseCoordinates,
  reverseGeocode,
  searchPlace,
  stripCoordinates,
} from '../../utils/maps';
import { isValidPhMobile } from '../../utils/contact';
import { findSimilarActiveReports } from '../../utils/similarActiveReports';
import { PRIORITIES, PRIORITY_HELP, PRIORITY_STYLES } from '../../utils/constants';
import { estimateRepair } from '../../utils/estimator';

// Common problems per FixItPH category: one tap fills the title.
// Keys match the category names in the database. People can always type their own.
const ISSUES_BY_CATEGORY = {
  Plumbing: [
    'Leaking pipe / faucet',
    'No running water',
    'Clogged sink or toilet',
    'Broken water meter',
    'Overflowing septic tank',
  ],
  Electrical: [
    'Broken streetlight',
    'Flickering or dead light',
    'Exposed / dangling wires',
    'No power in the area',
    'Damaged electrical post',
  ],
  'Structural / Building': [
    'Cracked wall or ceiling',
    'Leaking roof',
    'Broken door or window',
    'Damaged stairs or railing',
    'Collapsed structure',
  ],
  'Roads & Sidewalks': [
    'Damaged road / pothole',
    'Broken sidewalk',
    'Missing manhole cover',
    'Flooded street',
    'Faded road markings',
  ],
  'Sanitation & Waste': [
    'Uncollected garbage',
    'Overflowing trash bin',
    'Illegal dumping',
    'Foul smell / stagnant water',
    'Clogged drainage',
  ],
  'Safety Hazards': [
    'Open excavation / pit',
    'Fallen tree or branch',
    'Broken playground equipment',
    'Missing safety barrier',
    'Slippery or unsafe floor',
  ],
  'Parks & Public Spaces': [
    'Broken bench',
    'Damaged fence or gate',
    'Overgrown plants / grass',
    'Broken fountain or water feature',
    'Vandalism or graffiti',
  ],
  Other: [
    'Noise complaint',
    'Stray animals',
    'Abandoned vehicle',
    'Public disturbance',
    'Other concern',
  ],
};

// Shown when no category is chosen yet, so the title area is never empty of help.
const GENERAL_ISSUES = [
  'Broken streetlight',
  'Leaking pipe / faucet',
  'Damaged road / pothole',
  'Uncollected garbage',
  'Clogged drainage',
];

// Common landmarks: one tap adds the place to the location field.
const COMMON_LANDMARKS = ['Public Market', 'Barangay Hall', 'Covered Court', 'Main Street'];

/** Large, easy-to-tap suggestion buttons. */
function SuggestionChips({ label, items, onPick }) {
  return (
    <div className="mt-2">
      <p className="text-[13px] font-medium text-slate-500 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPick(item)}
            className="min-h-11 px-3.5 py-2 rounded-full border border-slate-200 bg-white text-sm sm:text-[13px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
          >
            + {item}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One-tap issue suggestions, including an always-available "type my own" choice. */
function IssueChips({ issues, value, onPick, onCustom }) {
  return (
    <div className="flex flex-wrap gap-2">
      {issues.map((issue) => {
        const active = value.trim().toLowerCase() === issue.toLowerCase();
        return (
          <button
            key={issue}
            type="button"
            onClick={() => onPick(issue)}
            aria-pressed={active}
            className={`min-h-11 px-3.5 py-2 rounded-full border text-sm sm:text-[13px] font-medium transition-colors inline-flex items-center gap-1.5 ${
              active
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
            }`}
          >
            {active ? <Check className="w-3.5 h-3.5" /> : '+'} {issue}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onCustom}
        className="min-h-11 px-3.5 py-2 rounded-full border border-dashed border-blue-300 bg-blue-50 text-sm sm:text-[13px] font-semibold text-blue-700 hover:border-blue-400 hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5"
      >
        <PencilLine className="w-3.5 h-3.5" /> Other / Type my own
      </button>
    </div>
  );
}

export default function ReportFormModal({ onClose, onCreated }) {
  const { user } = useAuth();
  const toast = useToast();
  const cats = useAsyncData(() => fetchCategories({ activeOnly: true }), []);
  // Community-wide active reports, used only to warn about possible duplicates.
  const activeQ = useAsyncData(fetchActiveReports, []);

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    location: '',
    priority: 'Medium',
    description: '',
    reporter_name: '',
    contact_number: '',
  });
  const [image, setImage] = useState(emptyImageValue);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [typingOwn, setTypingOwn] = useState(false);
  // Location helpers: GPS button, its message, the map pin, and place lookups.
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [coords, setCoords] = useState(null);
  const [searching, setSearching] = useState(false);
  const titleRef = useRef(null);
  const searchToken = useRef(0);
  const pinToken = useRef(0);
  const pinTimer = useRef(null);
  // Text we wrote ourselves from a pin, so the map does not search it back.
  const pinWrite = useRef('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Issues shown for the chosen category, or a short general list before one is chosen.
  const selectedCategory = (cats.data || []).find((c) => String(c.id) === String(form.category_id));
  const issueOptions = selectedCategory ? ISSUES_BY_CATEGORY[selectedCategory.name] || GENERAL_ISSUES : GENERAL_ISSUES;

  // Silent estimate: saved with the report for Admin / Maintenance Staff. Never shown here,
  // because community reporters must not think they have to pay for the repair.
  const estimate = useMemo(
    () => estimateRepair({ category: selectedCategory, title: form.title, priority: form.priority }),
    [selectedCategory, form.title, form.priority]
  );

  const similarReports = useMemo(
    () => findSimilarActiveReports(activeQ.data, {
      categoryId: form.category_id,
      title: form.title,
      location: form.location,
    }),
    [activeQ.data, form.category_id, form.title, form.location]
  );

  // Coordinates the reporter typed themselves win over the last pin.
  const typedCoords = parseCoordinates(form.location);
  const coordKey = (spot) => (spot ? `${spot.lat},${spot.lng}` : '');
  const pin = typedCoords && coordKey(typedCoords) !== coordKey(coords) ? typedCoords : coords;

  // Typing a place name moves the satellite map and drops the pin there.
  // Text we wrote from the pin itself is skipped, so it cannot bounce around.
  useEffect(() => {
    const text = form.location.trim();
    if (!text || text === pinWrite.current) return undefined;
    const name = stripCoordinates(text);
    if (name.length < 3) return undefined;

    const token = ++searchToken.current;
    // Wait a moment after the last letter so we do not call Nominatim on every key.
    const timer = setTimeout(async () => {
      if (token !== searchToken.current) return;
      setSearching(true);
      const place = await searchPlace(name);
      setSearching(false);
      if (token !== searchToken.current) return;
      if (place) setCoords({ lat: place.lat, lng: place.lng });
    }, 700);
    return () => clearTimeout(timer);
  }, [form.location]);

  // Clear a pending place-name lookup when the form closes.
  useEffect(() => () => clearTimeout(pinTimer.current), []);

  /**
   * A tap or pin drag on the map. Save the exact spot at once, then name it with
   * free Nominatim so the location reads like a place and holds the coordinates.
   */
  const pickSpot = ({ lat, lng }) => {
    const label = formatCoords(lat, lng);
    setCoords({ lat, lng });
    pinWrite.current = label;
    set('location', label);
    setGeoError('');
    setErrors((e) => ({ ...e, location: undefined }));

    // A slow drag fires many pin moves, so only the last one is named.
    clearTimeout(pinTimer.current);
    const token = ++pinToken.current;
    pinTimer.current = setTimeout(async () => {
      const place = await reverseGeocode(lat, lng);
      if (token !== pinToken.current) return;
      const text = place && place !== label ? `${place} (${label})` : label;
      pinWrite.current = text;
      set('location', text);
    }, 700);
  };

  // Leaving the box keeps the pin readable: typed words plus the exact coordinates.
  const syncPinToText = () => {
    if (!pin) return;
    const label = formatCoords(pin.lat, pin.lng);
    if (!label) return;
    const text = stripCoordinates(form.location);
    if (text.includes(label)) return;
    const next = text ? `${text} (${label})` : label;
    pinWrite.current = next;
    set('location', next);
  };

  // Move the pin to a searched place without touching what the reporter typed.
  const moveToPlace = async (query) => {
    const place = await searchPlace(query);
    if (place) setCoords({ lat: place.lat, lng: place.lng });
  };

  // Ask the browser for GPS, then turn the coordinates into a readable place name.
  // reverseGeocode never throws: without a network it falls back to "lat, lng".
  const useMyLocation = async () => {
    setGeoError('');
    setErrors((e) => ({ ...e, location: undefined }));
    setLocating(true);
    try {
      const { latitude, longitude } = await getCurrentCoordinates();
      const label = formatCoords(latitude, longitude);
      const place = await reverseGeocode(latitude, longitude);
      const text = place && place !== label ? `${place} (${label})` : label;
      pinWrite.current = text;
      set('location', text);
      setCoords({ lat: latitude, lng: longitude });
      toast.success('Location added. Check the map below and edit it if the pin is not exact.');
    } catch (err) {
      setGeoError(geolocationErrorMessage(err));
    } finally {
      setLocating(false);
    }
  };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = 'Please type a short title, at least 3 letters.';
    if (!form.category_id) e.category_id = 'Please choose a category.';
    if (!form.location.trim()) e.location = 'Please tell us where the issue is.';
    if (form.description.trim().length < 10) e.description = 'Please add a few details, at least 10 letters.';
    if (!isValidPhMobile(form.contact_number)) {
      e.contact_number = 'Please enter a mobile number like 0917 123 4567 or +63 917 123 4567 — or leave it blank.';
    }
    if (image.mode === 'url' && image.url.trim() && !isValidPhotoUrl(image.url.trim())) {
      e.image = 'Please enter a photo link starting with http:// or https://, or an image data URL.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      // Storage upload, or the pasted link / data URL as-is.
      const image_url = await resolvePhotoSource(image, 'reports');

      const report = await createReport({
        reporter_id: user.id,
        category_id: Number(form.category_id),
        title: form.title.trim(),
        location: form.location.trim(),
        priority: form.priority,
        description: form.description.trim(),
        reporter_name: form.reporter_name.trim() || null,
        contact_number: form.contact_number.trim() || null,
        image_url,
        estimated_cost: estimate.costLabel,
        needed_materials: estimate.materials,
      });
      logAudit({
        userId: user.id,
        action: 'report.created',
        entityType: 'report',
        entityId: report.id,
        details: { code: report.report_code, title: report.title },
      });
      toast.success(`Report ${report.report_code} submitted. We'll keep you updated.`);
      activeQ.reload(true);
      setSubmitted({
        code: report.report_code,
        title: report.title || form.title.trim(),
        location: form.location.trim(),
        priority: form.priority,
      });
      onCreated?.(report);
    } catch (err) {
      toast.error(err.message || 'Could not submit your report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const startAnother = () => {
    setForm({
      title: '',
      category_id: '',
      location: '',
      priority: 'Medium',
      description: '',
      reporter_name: '',
      contact_number: '',
    });
    setImage(emptyImageValue);
    setErrors({});
    setSubmitted(null);
    setTypingOwn(false);
    setCoords(null);
    setSearching(false);
    setGeoError('');
    setLocating(false);
  };

  // "Type my own": clear the box and put the cursor in it so people can start writing.
  const startOwnIssue = () => {
    set('title', '');
    setTypingOwn(true);
    setErrors((e) => ({ ...e, title: undefined }));
    titleRef.current?.focus();
  };

  // Landmark chips add to whatever is already typed, so people can type "near the gate" first.
  // The map then moves to that landmark.
  const addLandmark = (landmark) => {
    const current = stripCoordinates(form.location);
    if (current.toLowerCase().includes(landmark.toLowerCase())) return;
    const next = current ? `${current}, ${landmark}` : landmark;
    pinWrite.current = next;
    set('location', next);
    setErrors((e) => ({ ...e, location: undefined }));
    moveToPlace(`${landmark}, Silay, Negros Occidental`);
  };

  return (
    <Modal
      title={submitted ? 'Report submitted' : 'Report an issue'}
      subtitle={
        submitted
          ? 'Your report was received by the maintenance team.'
          : 'Fill in the form below. It takes about 2 minutes.'
      }
      onClose={submitting ? () => {} : onClose}
      footer={
        submitted ? (
          <>
            <Button variant="secondary" onClick={startAnother}>Submit another report</Button>
            <Button onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
            <Button type="submit" form="report-form" loading={submitting}>Submit report</Button>
          </>
        )
      }
    >
      {submitted ? (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-center sm:text-left">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto sm:mx-0 shrink-0">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h4 className="text-lg sm:text-xl font-bold text-slate-900">Thank you! Your report was received.</h4>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                The maintenance team will review it. You can follow every update on your reports page.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Report code</p>
              <p className="text-2xl sm:text-3xl font-bold tracking-wide text-blue-700 mt-0.5">{submitted.code}</p>
              <p className="text-[13px] text-slate-500 mt-1">Keep this code. Give it to the barangay or admin when you ask about the repair.</p>
            </div>

            <dl className="space-y-3 border-t border-slate-200 pt-3 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Issue</dt>
                <dd className="text-slate-800 font-medium mt-0.5 break-words">{submitted.title}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Location</dt>
                <dd className="text-slate-800 font-medium mt-0.5 break-words">{submitted.location}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">Priority</dt>
                <dd className="mt-1">
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${PRIORITY_STYLES[submitted.priority].badge}`}>
                    {submitted.priority}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <form id="report-form" onSubmit={submit} className="space-y-5" noValidate>
          <FormField
            label="Category"
            required
            large
            error={errors.category_id || (cats.error && 'Could not load categories. Please refresh the page.')}
            hint="Step 1: Choose the type of problem so we can show matching issue options below."
          >
            <select
              className={inputClassLarge}
              value={form.category_id}
              onChange={(e) => set('category_id', e.target.value)}
              disabled={cats.loading}
            >
              <option value="">{cats.loading ? 'Loading…' : 'Select a category'}</option>
              {(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormField>

          <div>
            <FormField
              label="Title"
              required
              large
              error={errors.title}
              hint="A few clear words about the problem. Tap a suggestion below to fill this in quickly, or just type your own."
            >
              <input
                ref={titleRef}
                className={inputClassLarge}
                maxLength={150}
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. Leaking faucet in public washroom"
              />
            </FormField>
            <div className="mt-2">
              <p className="text-[13px] font-medium text-slate-500 mb-2">
                {selectedCategory ? `Common ${selectedCategory.name} issues (optional):` : 'Common issues (optional):'}
              </p>
              <IssueChips
                issues={issueOptions}
                value={form.title}
                onPick={(issue) => { set('title', issue); setTypingOwn(false); }}
                onCustom={startOwnIssue}
              />
              {typingOwn ? (
                <p aria-live="polite" className="mt-2 text-[13px] text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  Go ahead — type your own problem in the Title box above in a few words, for example “Broken bench near the gate” or “Stray dogs at the court”.
                </p>
              ) : (
                !selectedCategory && (
                  <p className="mt-2 text-[13px] text-slate-500 leading-relaxed">
                    Choose a Category above to see common issues for that kind of problem. You can always type your own Title directly.
                  </p>
                )
              )}
            </div>
          </div>

          <div>
            <FormField
              label="Location / landmark"
              required
              large
              error={errors.location}
              hint="Where is it? Name the street, building or nearest landmark. The map below moves to that place — or tap “Use my current location”."
            >
              <input
                className={inputClassLarge}
                value={form.location}
                onChange={(e) => {
                  set('location', e.target.value);
                  setErrors((x) => (x.location ? { ...x, location: undefined } : x));
                }}
                onBlur={syncPinToText}
                placeholder="e.g. Public Market, near the entrance"
              />
            </FormField>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                aria-busy={locating}
                className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-blue-300 bg-blue-50 text-sm font-semibold text-blue-700 hover:border-blue-400 hover:bg-blue-100 disabled:cursor-wait disabled:opacity-70 transition-colors"
              >
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                {locating ? 'Finding your location…' : 'Use my current location'}
              </button>
              {pin && (
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-emerald-700">
                  <MapPin className="w-3.5 h-3.5" /> Spot marked on the map
                </span>
              )}
            </div>
            {geoError && (
              <p role="alert" className="mt-2 text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                {geoError}
              </p>
            )}

            <SuggestionChips
              label="Common places (optional):"
              items={COMMON_LANDMARKS}
              onPick={addLandmark}
            />

            <LocationPickerMap value={pin} onPick={pickSpot} searching={searching} />
          </div>

          <SimilarReportsNotice matches={similarReports} loading={activeQ.loading} />

          <FormField
            label="How urgent is it?"
            plain
            large
            hint="Not sure? Medium is fine — the admin team will review it."
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRIORITIES.map((p) => {
                const active = form.priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set('priority', p)}
                    aria-pressed={active}
                    className={`min-h-12 py-3 px-2 rounded-xl text-sm font-semibold border inline-flex items-center justify-center gap-1.5 transition-all ${
                      active
                        ? `${PRIORITY_STYLES[p].badge} border-transparent ring-2 ring-current font-bold`
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {active && <Check className="w-4 h-4" />}
                    {p}
                  </button>
                );
              })}
            </div>
            <div
              aria-live="polite"
              className={`mt-3 flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm leading-relaxed ${PRIORITY_STYLES[form.priority].badge}`}
            >
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              <p><span className="font-bold">{form.priority}:</span> {PRIORITY_HELP[form.priority]}</p>
            </div>
          </FormField>

          <FormField
            label="Description"
            required
            large
            error={errors.description}
            hint="Tell us what is wrong, since when, and if anyone is in danger."
          >
            <textarea
              rows={5}
              className={inputClassLarge}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="e.g. The faucet has been dripping since Monday and the floor is always wet."
            />
          </FormField>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
            <div>
              <p className="text-sm font-bold text-slate-800">Your contact details (optional)</p>
              <p className="text-[13px] text-slate-500 mt-1 leading-relaxed">
                You can stay anonymous. If you share your details, only our maintenance team can see them.
              </p>
            </div>

            <FormField label="Your Name (optional)" large>
              <input
                className={inputClassLarge}
                maxLength={80}
                autoComplete="name"
                value={form.reporter_name}
                onChange={(e) => set('reporter_name', e.target.value)}
                placeholder="e.g. Juan Dela Cruz (leave blank to stay anonymous)"
              />
            </FormField>

            <FormField
              label="Contact Number (optional)"
              large
              error={errors.contact_number}
              hint="Optional — only used by our maintenance team if they need help finding the location or clarifying details. Accepts 09XX XXX XXXX or +63 9XX XXX XXXX."
            >
              <input
                className={inputClassLarge}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                value={form.contact_number}
                onChange={(e) => {
                  set('contact_number', e.target.value);
                  if (errors.contact_number) setErrors((x) => ({ ...x, contact_number: undefined }));
                }}
                placeholder="e.g. 0917 123 4567"
              />
            </FormField>
          </div>

          <FormField
            label="Photo (optional)"
            plain
            large
            hint="A photo is completely optional — you can still submit this report without one. It just helps the crew bring the right tools."
          >
            <ImagePicker value={image} onChange={setImage} error={errors.image} large />
          </FormField>
        </form>
      )}
    </Modal>
  );
}
