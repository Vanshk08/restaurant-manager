import React from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  showButton = false,
  onSubmit,
}) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form onSubmit={handleFormSubmit} className={`relative flex items-center ${className}`}>
      <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-white border border-stone-200 rounded-full py-2.5 pl-10 ${
          showButton ? 'pr-24' : value ? 'pr-9' : 'pr-4'
        } text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#FC8019] focus:ring-2 focus:ring-orange-500/15 transition-all`}
      />
      {value && !showButton && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-3 text-stone-400 hover:text-stone-600 p-0.5"
          aria-label="Clear search"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      {showButton && (
        <button
          type="submit"
          className="absolute right-1.5 bg-[#F5B731] hover:bg-[#e5a822] text-stone-900 font-semibold text-xs px-4 py-1.5 rounded-full transition-colors cursor-pointer"
        >
          Search
        </button>
      )}
    </form>
  );
}
