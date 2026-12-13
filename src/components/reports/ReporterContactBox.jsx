import { useState } from 'react';
import { Check, Copy, Phone, UserRound } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { formatPhMobile, telHref } from '../../utils/contact';

/**
 * Contact details the reporter chose to share. Admin / Maintenance Staff only:
 * the reporter portal and public cards never render this box.
 */
export default function ReporterContactBox({ report }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const name = (report.reporter_name || '').trim();
  const phone = (report.contact_number || '').trim();

  if (!name && !phone) return null;

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      toast.success('Contact number copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Press and hold the number to copy it instead.');
    }
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 sm:p-4 space-y-2.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 uppercase tracking-wider">
        <Phone className="w-3.5 h-3.5" /> Reporter contact
      </p>

      {name && (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
          <UserRound className="w-4 h-4 text-slate-400 shrink-0" /> {name}
        </p>
      )}

      {phone ? (
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={telHref(phone)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-blue-200 text-sm font-bold text-blue-700 hover:border-blue-400 hover:bg-blue-50 transition-colors"
          >
            <Phone className="w-4 h-4" /> Call {formatPhMobile(phone)}
          </a>
          <button
            type="button"
            onClick={copyNumber}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy number'}
          </button>
        </div>
      ) : (
        <p className="text-xs text-slate-500">No contact number provided — the reporter chose to stay anonymous.</p>
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Visible only to admin and maintenance staff. Use it only to ask about this report.
      </p>
    </div>
  );
}
