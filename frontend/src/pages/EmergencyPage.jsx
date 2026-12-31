// FILE: frontend/src/pages/EmergencyPage.jsx (REPLACE)
import DirectoryList from '../components/civic/DirectoryList';
import PointMap from '../components/map/PointMap';
import Badge from '../components/common/Badge';
import { EMERGENCY_CATEGORIES, formatDate } from '../utils/civicLabels';

export default function EmergencyPage() {
  return (
    <DirectoryList
      resource="emergency" title="Emergency Directory (Narayanganj)" breadcrumb="Emergency"
      subtitle="Check the verification label before you rely on a number."
      categories={EMERGENCY_CATEGORIES}
      renderCard={(item) => {
        const verified = item.verificationStatus === 'verified';
        return (
          <article key={item._id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm text-slate-600">
            <Badge variant={verified ? 'green' : 'orange'}>{verified ? 'Verified' : 'Not verified'}</Badge>
            <h2 className="font-bold text-base text-[#1E293B]">{item.name}</h2>
            <p>{EMERGENCY_CATEGORIES[item.category] || item.category}</p>
            {(item.address || item.area) && <p>{[item.address, item.area].filter(Boolean).join(', ')}</p>}
            {item.services && <p>{item.services}</p>}
            {item.openingHours && <p>Hours: {item.openingHours}</p>}
            {verified && item.is24x7 && <p>Open 24 hours</p>}
            {verified && item.lastVerifiedAt && <p>Last verified: {formatDate(item.lastVerifiedAt)}</p>}
            <div className="flex flex-wrap gap-2">
              {[item.phone, item.altPhone].filter(Boolean).map((phone) => (
                <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold">
                  Call {phone}
                </a>
              ))}
            </div>
            <PointMap location={item.location} />
          </article>
        );
      }}
    />
  );
}