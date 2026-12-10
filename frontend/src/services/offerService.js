import apiClient from '../api/apiClient';

export const OFFER_TYPES = [
  'Percentage Discount',
  'Flat Discount',
  'Buy 1 Get 1',
  'Combo Offer',
  'Festival Offer',
  'Limited-Time Offer'
];

const OFFER_TYPE_LABELS = {
  percentage: 'Percentage Discount',
  flat: 'Flat Discount',
  buy_one_get_one: 'Buy 1 Get 1',
  combo: 'Combo Offer',
  festival: 'Festival Offer',
  limited_time: 'Limited-Time Offer'
};

export function isOfferExpiringSoon(offer) {
  if (!offer?.expiryDate) return false;
  const now = new Date();
  const expiry = new Date(offer.expiryDate);
  const diffDays = (expiry - now) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}

export function filterOffers(
  offers,
  { search = '', area = 'All Narayanganj', offerType = 'all', section = 'all', sortBy = 'featured' }
) {
  let result = [...offers];

  if (area && area !== 'All Narayanganj') {
    result = result.filter((o) => (o.area || '').toLowerCase() === area.toLowerCase());
  }

  if (offerType && offerType !== 'all') {
    result = result.filter((o) => (o.offerType || '').toLowerCase() === offerType.toLowerCase());
  }

  if (section === 'featured') {
    result = result.filter((o) => o.isFeatured);
  } else if (section === 'expiring') {
    result = result.filter((o) => o.isExpiringSoon);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (o) =>
        (o.title || '').toLowerCase().includes(q) ||
        (o.description || '').toLowerCase().includes(q) ||
        (o.businessName || '').toLowerCase().includes(q) ||
        (o.couponCode || '').toLowerCase().includes(q)
    );
  }

  if (sortBy === 'featured') {
    result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  } else if (sortBy === 'expiry') {
    result.sort((a, b) => new Date(a.expiryDate || '2099-12-31') - new Date(b.expiryDate || '2099-12-31'));
  } else if (sortBy === 'price-low') {
    result.sort((a, b) => (a.discountedPrice ?? 999999) - (b.discountedPrice ?? 999999));
  }

  return result;
}

export function normalizeApiOffer(doc) {
  const biz = doc.business && typeof doc.business === 'object' ? doc.business : null;
  const expiryStr = doc.validUntil ? new Date(doc.validUntil).toISOString().split('T')[0] : '';
  const startStr = doc.validFrom ? new Date(doc.validFrom).toISOString().split('T')[0] : '';

  const normalized = {
    id: doc._id,
    businessId: biz ? biz._id : doc.business,
    businessName: biz ? biz.name : 'Local Merchant (Demo)',
    businessSlug: biz ? biz.slug : '',
    area: biz ? biz.area : 'Narayanganj',
    category: biz ? biz.category : 'General',
    address: biz ? biz.address : 'Narayanganj',
    title: doc.title,
    description: doc.description,
    offerType: OFFER_TYPE_LABELS[doc.offerType] || doc.offerType,
    discountValue: doc.discountValue || 'SPECIAL OFFER',
    originalPrice: doc.originalPrice ?? null,
    discountedPrice: doc.discountedPrice ?? null,
    couponCode: doc.couponCode || null,
    applicableProducts: doc.applicableProducts || [],
    startDate: startStr,
    expiryDate: expiryStr,
    termsAndConditions: doc.termsAndConditions,
    image:
      doc.image ||
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=700&q=80',
    status: doc.status || 'active',
    isFeatured: Boolean(doc.isFeatured)
  };

  return {
    ...normalized,
    isExpiringSoon: isOfferExpiringSoon(normalized)
  };
}

export async function fetchOffersFromApi(params = {}) {
  const res = await apiClient.get('/offers', { params });
  return {
    items: (res.data || []).map(normalizeApiOffer),
    pagination: res.pagination || { page: 1, total: res.data?.length || 0, totalPages: 1 }
  };
}

export async function fetchOfferByIdFromApi(id) {
  const res = await apiClient.get(`/offers/${id}`);
  return normalizeApiOffer(res.data);
}