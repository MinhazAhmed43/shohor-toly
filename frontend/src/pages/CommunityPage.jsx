import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, MapPin, Calendar, UploadCloud, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { MOCK_REPORTS, NARAYANGANJ_AREAS } from '../utils/mockData';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';

const REPORT_CATEGORIES = [
  'All',
  'Road damage',
  'Waterlogging',
  'Garbage',
  'Drainage',
  'Streetlight',
  'Unsafe locations'
];

export default function CommunityPage() {
  const [reports, setReports] = useState(MOCK_REPORTS);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [repCategory, setRepCategory] = useState('Road damage');
  const [area, setArea] = useState('Chashara');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      return toast.error('Please enter both title and description.');
    }
    const newReport = {
      id: `rep-${Date.now()}`,
      title: `${title.trim()} (Demo Preview)`,
      category: repCategory,
      area,
      status: 'Pending',
      date: 'Today',
      author: 'Monayem Islam (Demo)',
      image:
        photoPreview ||
        'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80',
      description: description.trim()
    };
    setReports([newReport, ...reports]);
    setTitle('');
    setDescription('');
    setPhotoPreview(null);
    setIsModalOpen(false);
    toast.success('Demo report added to UI list (not sent to authorities).');
  };

  const filtered = reports.filter((r) => {
    const matchCat = category === 'All' || r.category === category;
    const matchSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.area.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div>
      <PageHeader
        title="Community Civic Reports"
        subtitle="Report local road, drainage, garbage & streetlight issues in Narayanganj (Frontend Prototype)."
        breadcrumb="Community"
        action={
          <Button onClick={() => setIsModalOpen(true)}>
            <PlusCircle className="w-4 h-4" /> Report a Problem
          </Button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 mb-6 flex items-start gap-2.5 text-xs sm:text-sm text-blue-900">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <p>
            <strong>Prototype Notice:</strong> Reports submitted here update the local UI preview only and are not forwarded to municipal or government authorities.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reported issues or area..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {REPORT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                  category === cat ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Reports Grid */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No community reports found"
            description="No demo reports match your selected category."
            actionLabel="Reset Filter"
            onAction={() => {
              setCategory('All');
              setSearch('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((rep) => (
              <div
                key={rep.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
              >
                <img src={rep.image} alt={rep.title} className="h-44 w-full object-cover" />
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="gray">{rep.category}</Badge>
                      <Badge
                        variant={
                          rep.status === 'Resolved'
                            ? 'green'
                            : rep.status === 'Under Review'
                            ? 'orange'
                            : 'blue'
                        }
                      >
                        {rep.status}
                      </Badge>
                    </div>
                    <Link
                      to={`/community/${rep.id}`}
                      className="font-bold text-base text-[#1E293B] hover:text-[#2563EB] line-clamp-2"
                    >
                      {rep.title}
                    </Link>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{rep.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#2563EB]" /> {rep.area}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {rep.date}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Report Submission Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Report a Local Problem (Demo Form)"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Issue Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Broken drainage cover near Khanpur"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Category</label>
              <select
                value={repCategory}
                onChange={(e) => setRepCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {REPORT_CATEGORIES.slice(1).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Area</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {NARAYANGANJ_AREAS.slice(1).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Description *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the location and problem clearly..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              Photo Upload Preview (Optional)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 cursor-pointer hover:bg-slate-50">
              <UploadCloud className="w-6 h-6 text-[#2563EB] mb-1" />
              <span className="text-xs text-slate-500">Click to preview an image locally</span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </label>
            {photoPreview && (
              <img
                src={photoPreview}
                alt="Preview"
                className="mt-2 h-28 w-full object-cover rounded-lg border border-slate-200"
              />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Demo Report</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}