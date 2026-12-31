// Shared form pieces for the transport admin forms

export const inputClass =
  'w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#2563EB]';

export const inputErrorClass = 'border-red-400 focus:border-red-500';

export default function FormField({ label, htmlFor, error, hint, required = false, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-slate-600 block mb-1">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}