/** Shown only on paper / the browser print preview. */
export default function PrintHeader({ title, subtitle }) {
  return (
    <div className="hidden print:block border-b border-slate-400 pb-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">FixItPH</p>
      <h2 className="text-lg font-bold text-slate-900 leading-tight">{title}</h2>
      <p className="text-xs text-slate-600">{subtitle}</p>
    </div>
  );
}
