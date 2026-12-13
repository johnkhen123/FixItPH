import { Download, Printer } from 'lucide-react';
import Button from '../ui/Button';
import { useToast } from '../../context/ToastContext';
import { csvFilename, downloadCsv, toCsv } from '../../utils/csv';

/**
 * CSV download + browser print for admin tables.
 * `rows` should already be the filtered list, so the file matches what is on screen.
 */
export default function ExportActions({ columns, rows = [], filename = 'reports', noun = 'reports' }) {
  const toast = useToast();

  const exportCsv = () => {
    if (!rows.length) {
      toast.error(`Nothing to export — no ${noun} match the current filters.`);
      return;
    }
    downloadCsv(csvFilename(filename), toCsv(columns, rows));
    toast.success(`Exported ${rows.length} ${noun} to CSV.`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <Button size="sm" variant="secondary" onClick={exportCsv} disabled={!rows.length}>
        <Download className="w-4 h-4" /> Export CSV
      </Button>
      <Button size="sm" variant="secondary" onClick={() => window.print()}>
        <Printer className="w-4 h-4" /> Print
      </Button>
    </div>
  );
}
