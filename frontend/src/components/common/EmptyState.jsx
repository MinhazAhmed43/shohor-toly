import { SearchX } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  title = 'No results found',
  description = 'Try adjusting your search or filter criteria.',
  actionLabel,
  onAction
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-10 text-center my-6">
      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
        <SearchX className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#1E293B]">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-4">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}