export default function Badge({ children, variant = 'blue', className = '' }) {
  const styles = {
    blue: 'bg-blue-50 text-[#2563EB] border-blue-200',
    orange: 'bg-amber-50 text-amber-700 border-amber-200',
    green: 'bg-green-50 text-[#16A34A] border-green-200',
    red: 'bg-red-50 text-red-600 border-red-200',
    gray: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}