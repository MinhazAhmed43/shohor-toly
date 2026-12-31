// FILE: frontend/src/utils/civicLabels.js (NEW)
export const EVENT_CATEGORIES = {
  cultural: 'Cultural', sports: 'Sports', education: 'Educational', community: 'Community program',
  public_meeting: 'Public meeting', festival: 'Festival', religious_social: 'Religious or social gathering',
  volunteer: 'Volunteer activity', other: 'Other'
};
export const EMERGENCY_CATEGORIES = {
  hospital: 'Hospital', ambulance: 'Ambulance', police: 'Police', fire_service: 'Fire service',
  pharmacy: 'Pharmacy', blood_donation: 'Blood donation', helpline: 'Helpline', other: 'Other'
};
export const CITY_CATEGORIES = {
  public_place: 'Public place', government_office: 'Government office', public_facility: 'Public facility',
  tourist_historical: 'Tourist and historical', public_service: 'Public service', city_guide: 'City guide', other: 'Other'
};
export const formatDate = (value) => new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium' });
export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
export const REPORT_CATEGORIES = {
  road_damage: 'Road damage', waterlogging: 'Waterlogging', garbage: 'Garbage / waste', drainage: 'Drainage',
  streetlight: 'Street light', water_supply: 'Water supply', traffic: 'Traffic', safety: 'Public safety', other: 'Other'
};
export const REPORT_STATUSES = {
  pending: 'Pending', under_review: 'Under review', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected'
};
export const errorText = (err) =>
  err.errors?.[0]?.message || err.errors?.[0]?.msg || err.message || 'Request failed. Try again.';