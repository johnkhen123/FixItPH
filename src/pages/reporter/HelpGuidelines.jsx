import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Camera, ClipboardCheck, MapPin, Phone, Send, Wrench } from 'lucide-react';
import { EMERGENCY_CONTACTS, PRIORITY_GUIDE, PRIORITY_STYLES } from '../../utils/constants';

const STEPS = [
  { icon: Send, title: 'Submit a report', text: 'Tap "Start a report", pick a category and describe the problem.' },
  { icon: MapPin, title: 'Add a clear location', text: 'Name the landmark, street or building so crews can find it fast.' },
  { icon: ClipboardCheck, title: 'Admin review & assignment', text: 'The admin team checks your report and assigns it to maintenance staff.' },
  { icon: Wrench, title: 'Repair & resolution', text: 'Staff start work and post resolution notes. You see every update live.' },
];

const FAQ = [
  ['Can I edit or delete a report?', 'Reports cannot be edited or deleted from the community portal. Ask the admin team if one must be removed — they can delete it together with any work order. Repairs that are already recorded stay in the history so everyone can see what was fixed.'],
  ['How long does a repair take?', 'It depends on priority and the type of work. Critical and High items are handled first; you can watch the status change from Pending to In Progress to Resolved.'],
  ['Who can see my report?', 'The admin team and the maintenance staff assigned to it. Reports are used to fix community facilities, so avoid including private information in the description.'],
  ['What if it is an emergency?', 'Call your local emergency number first (see the contacts above), then file a Critical report so maintenance can follow up.'],
];

export default function HelpGuidelines() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const card = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6';

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Community Portal</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Help & guidelines</h2>
        <p className="text-sm text-slate-500 mt-1">How reporting works for everyone in our community — homes, streets, markets and public spaces.</p>
      </div>

      <section id="emergency" className="bg-red-50/60 border border-red-100 rounded-2xl p-5 sm:p-6 scroll-mt-24">
        <h3 className="font-bold text-red-800 text-lg flex items-center gap-2"><Phone className="w-5 h-5" /> Emergency contacts</h3>
        <p className="text-xs text-red-700/80 mt-1">If anyone is in danger, call first. Then file a report so repairs can follow.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {EMERGENCY_CONTACTS.map((c) => (
            <div key={c.name} className="bg-white rounded-xl border border-red-100 p-4">
              <p className="text-sm font-semibold text-slate-800">{c.name}</p>
              {c.number ? (
                <a href={`tel:${c.number}`} className="text-2xl font-bold text-red-600 block mt-1">{c.number}</a>
              ) : (
                <p className="text-sm font-medium text-slate-400 mt-1">Number not set</p>
              )}
              <p className="text-xs text-slate-500 mt-1">{c.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-4">How it works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="space-y-2">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><Icon className="w-5 h-5" /></div>
              <p className="text-sm font-semibold text-slate-800">{i + 1}. {title}</p>
              <p className="text-xs text-slate-500 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-4">Choosing a priority</h3>
        <div className="space-y-3">
          {PRIORITY_GUIDE.map((p) => (
            <div key={p.level} className="flex items-start gap-3">
              <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase w-16 text-center shrink-0 ${PRIORITY_STYLES[p.level].badge}`}>{p.level}</span>
              <p className="text-sm text-slate-600">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-3 flex items-center gap-2"><Camera className="w-5 h-5 text-blue-600" /> Tips for a good report</h3>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
          <li>Use a specific title — "Burst pipe at Market Street washroom" beats "Water problem".</li>
          <li>Add a landmark or building name; mention floor or room if relevant.</li>
          <li>Attach a clear photo when you can. It helps staff bring the right tools.</li>
          <li>Say who is affected and whether it is getting worse.</li>
          <li>Avoid duplicate reports — check "My reports" first.</li>
        </ul>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-3">Frequently asked questions</h3>
        <div className="divide-y divide-slate-100">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-3 group">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800 list-none flex justify-between gap-4">
                {q}<span className="text-slate-400 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-sm text-slate-500 mt-2">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
