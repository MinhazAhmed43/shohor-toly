// FILE: frontend/src/pages/CityInfoPage.jsx (NEW)
import { Link } from 'react-router-dom';
import DirectoryList from '../components/civic/DirectoryList';
import { CITY_CATEGORIES } from '../utils/civicLabels';

export default function CityInfoPage() {
  return (
    <DirectoryList
      resource="city-information" title="City Information" breadcrumb="City Information"
      subtitle="Places, offices and public services in Narayanganj."
      categories={CITY_CATEGORIES}
      renderCard={(item) => (
        <Link key={item._id} to={`/city-information/${item._id}`}
          className="block bg-white rounded-xl border border-slate-200 overflow-hidden">
          {item.image && <img src={item.image} alt="" className="w-full h-40 object-cover" />}
          <div className="p-4 space-y-1 text-sm text-slate-600">
            <h2 className="font-bold text-base text-[#1E293B]">{item.title}</h2>
            <p>{CITY_CATEGORIES[item.category]}</p>
            <p>{item.area}</p>
          </div>
        </Link>
      )}
    />
  );
}