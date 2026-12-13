export const inputClass =
  'w-full px-3 py-2 min-h-11 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400';

/** Bigger, easier-to-read inputs for forms aimed at first-time / older users. */
export const inputClassLarge =
  'w-full px-3.5 py-3 text-base bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-400';

/**
 * Use `plain` for composite inputs (image picker, button groups) that contain their own controls.
 * Use `large` for roomier labels, helper text and spacing.
 */
export default function FormField({ label, error, hint, required, plain = false, large = false, children }) {
  const Wrapper = plain ? 'div' : 'label';
  return (
    <div>
      <Wrapper className={`block font-semibold ${large ? 'text-sm text-slate-700' : 'text-xs text-slate-600'}`}>
        <span className={`block ${large ? 'mb-2' : 'mb-1'}`}>
          {label}
          {required && <span className="text-red-500"> *</span>}
        </span>
        <div className="font-normal">{children}</div>
      </Wrapper>
      {hint && !error && (
        <p className={`mt-1.5 leading-relaxed text-slate-500 ${large ? 'text-[13px]' : 'text-xs text-slate-400'}`}>{hint}</p>
      )}
      {error && <p className={`mt-1.5 font-medium text-red-600 ${large ? 'text-[13px]' : 'text-xs'}`}>{error}</p>}
    </div>
  );
}
