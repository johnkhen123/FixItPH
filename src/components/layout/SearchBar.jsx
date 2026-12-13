import { Search } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search reports, locations, IDs...' }) {
  return (
    <div className="relative w-full">
      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-11 bg-slate-100/70 text-base sm:text-sm text-slate-700 pl-10 pr-4 py-2 rounded-xl border border-transparent focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
      />
    </div>
  );
}
