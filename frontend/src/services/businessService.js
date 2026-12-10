import apiClient from '../api/apiClient';

export const BUSINESS_CATEGORIES = [
  {
    id: 'food-dining',
    name: 'Food & Dining',
    subcategories: ['Restaurant', 'Fast Food', 'Cafe', 'Bakery', 'Sweets', 'Street Food']
  },
  {
    id: 'fashion-clothing',
    name: 'Fashion & Clothing',
    subcategories: ["Men's Clothing", "Women's Clothing", "Kids' Clothing", 'Shoes', 'Accessories']
  },
  {
    id: 'electronics',
    name: 'Electronics',
    subcategories: ['Mobile & Gadgets', 'Computers & Laptops', 'Home Appliances', 'Repair Center']
  },
  {
    id: 'health-pharmacy',
    name: 'Health & Pharmacy',
    subcategories: ['Pharmacy', 'Diagnostic Centre', 'Hospital', 'Clinic']
  },
  {
    id: 'beauty-salon',
    name: 'Beauty & Salon',
    subcategories: ["Men's Grooming", 'Beauty Parlour', 'Skincare & Spa']
  },
  {
    id: 'grocery-supermarket',
    name: 'Grocery & Supermarket',
    subcategories: ['Supermarket', 'Daily Grocery', 'Organic & Fresh']
  },
  {
    id: 'education',
    name: 'Education',
    subcategories: ['Coaching & Tuition', 'IT & Skill Training', 'Language Center', 'Bookstore']
  },
  {
    id: 'home-services',
    name: 'Home Services',
    subcategories: ['AC & Appliance Repair', 'Electrician & Plumbing', 'Cleaning & Shifting']
  },
  {
    id: 'professional-services',
    name: 'Professional Services',
    subcategories: ['Legal & Tax', 'Printing & Design', 'Photography Studio', 'Travel Agency']
  },
  {
    id: 'shopping',
    name: 'Shopping',
    subcategories: ['Department Store', 'Gift & Lifestyle', 'Home Decor']
  },
  {
    id: 'other-local',
    name: 'Other Local Businesses',
    subcategories: ['Hardware & Paint', 'Auto Workshop', 'General Service']
  }
];

export const CATEGORY_TO_MAP_ID = {
  'food-dining': 'restaurants',
  'health-pharmacy': 'hospitals',
  'grocery-supermarket': 'shopping',
  'fashion-clothing': 'shopping',
  electronics: 'shopping',
  shopping: 'shopping',
  education: 'education',
  'beauty-salon': 'services',
  'home-services': 'services',
  'professional-services': 'services',
  'other-local': 'services'
};

export function getAllBusinesses() {
  return [];
}

export function filterBusinesses(
  businesses,
  {
    search = '',
    categoryId = 'all',
    subcategory = 'all',
    area = 'All Narayanganj',
    activeOffersOnly = false,
    offerBusinessIds = new Set(),
    sortBy = 'newest'
  }
) {
  let result = [...businesses];

  if (categoryId && categoryId !== 'all') {
    result = result.filter((b) => b.categoryId === categoryId);
  }

  if (subcategory && subcategory !== 'all') {
    result = result.filter(
      (b) => (b.subcategory || '').toLowerCase() === subcategory.toLowerCase()
    );
  }

  if (area && area !== 'All Narayanganj') {
    result = result.filter((b) => (b.area || '').toLowerCase() === area.toLowerCase());
  }

  if (activeOffersOnly) {
    result = result.filter((b) => offerBusinessIds.has(b.id));
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (b) =>
        (b.name || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q) ||
        (b.subcategory || '').toLowerCase().includes(q) ||
        (b.area || '').toLowerCase().includes(q) ||
        (b.address || '').toLowerCase().includes(q)
    );
  }

  if (sortBy === 'name-asc') {
    result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  } else if (sortBy === 'name-desc') {
    result.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
  } else if (sortBy === 'offers') {
    result.sort(
      (a, b) => Number(offerBusinessIds.has(b.id)) - Number(offerBusinessIds.has(a.id))
    );
  } else {
    result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  return result;
}

export function normalizeApiBusiness(doc) {
  const matchedCat = BUSINESS_CATEGORIES.find(
    (c) => c.name.toLowerCase() === (doc.category || '').toLowerCase()
  );

  return {
    id: doc._id,
    name: doc.name,
    slug: doc.slug,
    category: doc.category,
    categoryId: matchedCat ? matchedCat.id : 'other-local',
    subcategory: doc.subCategory || null,
    description: doc.description,
    logo:
      doc.logo ||
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&q=80',
    coverImage:
      doc.images?.[0] ||
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&q=80',
    gallery: doc.images || [],
    address: doc.address,
    area: doc.area,
    city: doc.city || 'Narayanganj',
    latitude: doc.location?.latitude ?? null,
    longitude: doc.location?.longitude ?? null,
    phone: doc.phone || null,
    email: doc.email || null,
    website: doc.website || null,
    openingHours: doc.openingHours || [],
    amenities: doc.amenities || [],
    rating: doc.rating ?? null,
    reviewCount: doc.reviewCount || 0,
    verificationStatus: doc.verificationStatus
      ? doc.verificationStatus.charAt(0).toUpperCase() + doc.verificationStatus.slice(1)
      : 'Demo',
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

export async function fetchBusinessesFromApi(params = {}) {
  const res = await apiClient.get('/businesses', { params });
  return {
    items: (res.data || []).map(normalizeApiBusiness),
    pagination: res.pagination || { page: 1, total: res.data?.length || 0, totalPages: 1 }
  };
}

export async function fetchBusinessBySlugFromApi(slug) {
  const res = await apiClient.get(`/businesses/${slug}`);
  return normalizeApiBusiness(res.data);
}