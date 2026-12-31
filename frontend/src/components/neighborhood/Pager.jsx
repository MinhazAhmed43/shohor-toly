import Button from '../common/Button';

export default function Pager({ pagination, onChange }) {
  if (!pagination || pagination.pages < 2) return null;
  const { page, pages } = pagination;
  return (
    <div className="flex items-center justify-center gap-3 text-sm">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <span>{page} / {pages}</span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
    </div>
  );
}