// FILE: frontend/src/pages/CityInfoDetailsPage.jsx (NEW)
import DetailsPage from '../components/civic/DetailsPage';
import { CITY_CATEGORIES } from '../utils/civicLabels';

export default function CityInfoDetailsPage() {
  return (
    <DetailsPage
      resource="city-information" backTo="/city-information" breadcrumb="City Information"
      rows={(item) => [
        ['Category', CITY_CATEGORIES[item.category]],
        ['Address', item.address],
        ['Area', item.area],
        ['Contact', item.contactInfo]
      ]}
    />
  );
}