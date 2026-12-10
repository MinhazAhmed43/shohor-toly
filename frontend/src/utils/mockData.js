// ⚠️ DEMO DATA ONLY — Clearly labelled placeholder records for Phase 2 UI development.

export const NARAYANGANJ_AREAS = [
  'All Narayanganj',
  'Chashara',
  'Khanpur',
  'Fatullah',
  'Siddhirganj',
  'Bandar',
  'Signboard',
  'Cultivation / Missionpara'
];

export const CATEGORIES = [
  { id: 'food', name: 'Food & Dining', nameBn: 'খাবার ও রেস্তোরাঁ', icon: 'Utensils', count: 42 },
  { id: 'fashion', name: 'Fashion & Clothing', nameBn: 'ফ্যাশন ও পোশাক', icon: 'Shirt', count: 28 },
  { id: 'health', name: 'Hospitals & Health', nameBn: 'হাসপাতাল ও স্বাস্থ্য', icon: 'HeartPulse', count: 19 },
  { id: 'pharmacy', name: 'Pharmacies', nameBn: 'ফার্মেসি', icon: 'Pill', count: 35 },
  { id: 'shopping', name: 'Shopping & Grocery', nameBn: 'শপিং ও গ্রোসারি', icon: 'ShoppingBag', count: 31 },
  { id: 'education', name: 'Education', nameBn: 'শিক্ষা প্রতিষ্ঠান', icon: 'GraduationCap', count: 24 },
  { id: 'parks', name: 'Parks & Hangouts', nameBn: 'পার্ক ও বিনোদন', icon: 'Trees', count: 12 },
  { id: 'services', name: 'Home & AC Services', nameBn: 'সার্ভিস ও মেরামত', icon: 'Wrench', count: 16 }
];

export const MOCK_BUSINESSES = [
  {
    id: 'biz-1',
    slug: 'chashara-spice-kitchen',
    name: 'Chashara Spice Kitchen (Demo)',
    category: 'Food & Dining',
    categoryId: 'food',
    area: 'Chashara',
    address: 'Plot 14, Bangabandhu Road, Chashara, Narayanganj',
    phone: '+880 1700-000101 (Demo)',
    hours: '11:00 AM – 11:00 PM',
    rating: 4.8,
    reviewsCount: 124,
    isVerified: true,
    isFeatured: true,
    logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    description: 'Family dining restaurant serving authentic Bangladeshi platters, biryani, and grilled specialties in the heart of Chashara.'
  },
  {
    id: 'biz-2',
    slug: 'monayem-fashion-hub',
    name: 'Urban Thread Menswear (Demo)',
    category: 'Fashion & Clothing',
    categoryId: 'fashion',
    area: 'Khanpur',
    address: '2nd Floor, City Plaza, Khanpur Main Road, Narayanganj',
    phone: '+880 1700-000102 (Demo)',
    hours: '10:00 AM – 9:30 PM',
    rating: 4.6,
    reviewsCount: 68,
    isVerified: true,
    isFeatured: true,
    logo: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&q=80',
    description: 'Modern men’s casual shirts, cotton t-shirts, and festive panjabi collections at local-friendly prices.'
  },
  {
    id: 'biz-3',
    slug: 'shitalakshya-diagnostic-care',
    name: 'Shitalakshya Diagnostic & Care (Demo)',
    category: 'Hospitals & Health',
    categoryId: 'health',
    area: 'Chashara',
    address: '45 College Road, Chashara, Narayanganj',
    phone: '+880 1700-000103 (Demo)',
    hours: '24 Hours Open',
    rating: 4.7,
    reviewsCount: 95,
    isVerified: true,
    isFeatured: true,
    logo: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&q=80',
    description: 'Modern pathology lab, specialist doctor chambers, and 24/7 emergency primary care center.'
  },
  {
    id: 'biz-4',
    slug: 'coolbreeze-ac-engineering',
    name: 'CoolBreeze AC & Home Care (Demo)',
    category: 'Home & AC Services',
    categoryId: 'services',
    area: 'Fatullah',
    address: 'Sadar Upazila Road, Fatullah, Narayanganj',
    phone: '+880 1700-000104 (Demo)',
    hours: '9:00 AM – 9:00 PM',
    rating: 4.9,
    reviewsCount: 81,
    isVerified: true,
    isFeatured: false,
    logo: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&q=80',
    description: 'Professional split & window AC servicing, gas refilling, and home appliance repair across Narayanganj.'
  },
  {
    id: 'biz-5',
    slug: 'greenleaf-model-pharmacy',
    name: 'GreenLeaf Model Pharmacy (Demo)',
    category: 'Pharmacies',
    categoryId: 'pharmacy',
    area: 'Bandar',
    address: 'Bandar Bazar Main Gate, Narayanganj',
    phone: '+880 1700-000105 (Demo)',
    hours: '8:00 AM – 12:00 AM',
    rating: 4.5,
    reviewsCount: 52,
    isVerified: true,
    isFeatured: false,
    logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=800&q=80',
    description: 'Authentic medicines, diabetic care supplies, and temperature-controlled vaccines.'
  },
  {
    id: 'biz-6',
    slug: 'riverview-eco-park',
    name: 'Shitalakshya Riverfront Park (Demo)',
    category: 'Parks & Hangouts',
    categoryId: 'parks',
    area: 'Bandar',
    address: 'Eastern Bank Walkway, Bandar, Narayanganj',
    phone: '+880 1700-000106 (Demo)',
    hours: '6:00 AM – 9:00 PM',
    rating: 4.4,
    reviewsCount: 140,
    isVerified: true,
    isFeatured: false,
    logo: 'https://images.unsplash.com/photo-1496016943515-7d33598c11e6?w=200&q=80',
    cover: 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=800&q=80',
    description: 'Clean riverside walking trail, family seating zone, and evening street-food corner.'
  }
];

export const MOCK_OFFERS = [
  {
    id: 'off-1',
    businessId: 'biz-1',
    businessName: 'Chashara Spice Kitchen (Demo)',
    area: 'Chashara',
    category: 'Food & Dining',
    categoryId: 'food',
    title: '25% Off Family Biryani Platter',
    offerType: 'Percentage',
    discountBadge: '25% OFF',
    originalPrice: 1200,
    discountedPrice: 900,
    couponCode: 'SPICE25',
    validUntil: '2026-12-25',
    isFeatured: true,
    isExpiringSoon: false,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',
    terms: 'Valid for dine-in and takeaway. Show coupon code at the counter before billing.'
  },
  {
    id: 'off-2',
    businessId: 'biz-2',
    businessName: 'Urban Thread Menswear (Demo)',
    area: 'Khanpur',
    category: 'Fashion & Clothing',
    categoryId: 'fashion',
    title: 'Buy 1 Get 1 on Cotton Polo T-Shirts',
    offerType: 'Buy 1 Get 1',
    discountBadge: 'BOGO',
    originalPrice: 1400,
    discountedPrice: 700,
    couponCode: 'URBANBOGO',
    validUntil: '2026-12-12',
    isFeatured: true,
    isExpiringSoon: true,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80',
    terms: 'Applicable on selected summer & winter cotton polo collection while stocks last.'
  },
  {
    id: 'off-3',
    businessId: 'biz-3',
    businessName: 'Shitalakshya Diagnostic & Care (Demo)',
    area: 'Chashara',
    category: 'Hospitals & Health',
    categoryId: 'health',
    title: 'Flat ৳500 Off Full Body Checkup',
    offerType: 'Flat Discount',
    discountBadge: '৳500 OFF',
    originalPrice: 2500,
    discountedPrice: 2000,
    couponCode: 'HEALTH500',
    validUntil: '2026-12-30',
    isFeatured: true,
    isExpiringSoon: false,
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=600&q=80',
    terms: 'Includes CBC, Lipid Profile, Blood Sugar & ECG. Prior serial booking recommended.'
  },
  {
    id: 'off-4',
    businessId: 'biz-4',
    businessName: 'CoolBreeze AC & Home Care (Demo)',
    area: 'Fatullah',
    category: 'Home & AC Services',
    categoryId: 'services',
    title: '30% Off Master AC Jet Wash Service',
    offerType: 'Limited Offer',
    discountBadge: '30% OFF',
    originalPrice: 1000,
    discountedPrice: 700,
    couponCode: 'COOL30',
    validUntil: '2026-12-10',
    isFeatured: false,
    isExpiringSoon: true,
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=600&q=80',
    terms: 'Available across Chashara, Fatullah, and Khanpur areas.'
  }
];

export const MOCK_TRANSPORT = [
  {
    id: 'tr-1',
    name: 'Bandhan Express (Sample Route)',
    type: 'Bus',
    from: 'Chashara, Narayanganj',
    to: 'Gulistan, Dhaka',
    departure: '08:00 AM',
    arrival: '08:55 AM',
    duration: '55 mins',
    fare: 55,
    stops: ['Chashara', 'Signboard', 'Jatrabari', 'Gulistan'],
    status: 'VERIFIED UPDATE',
    lastUpdated: 'Sample update • 5 mins ago',
    operator: 'Demo Transport Operator'
  },
  {
    id: 'tr-2',
    name: 'Narayanganj Commuter 04 (Sample)',
    type: 'Train',
    from: 'Narayanganj Station',
    to: 'Kamalapur, Dhaka',
    departure: '08:30 AM',
    arrival: '09:15 AM',
    duration: '45 mins',
    fare: 20,
    stops: ['Narayanganj', 'Chashara', 'Fatullah', 'Pagla', 'Gandaria', 'Kamalapur'],
    status: 'SCHEDULED',
    lastUpdated: 'Demo timetable structure',
    operator: 'Demo Railway Schedule'
  },
  {
    id: 'tr-3',
    name: 'MV Shitalakshya Queen (Sample)',
    type: 'Launch',
    from: 'Narayanganj Launch Terminal',
    to: 'Munshiganj Ghat',
    departure: '09:00 AM',
    arrival: '09:50 AM',
    duration: '50 mins',
    fare: 40,
    stops: ['Narayanganj Ghat', 'Kachpur Point', 'Munshiganj Ghat'],
    status: 'ESTIMATED',
    lastUpdated: 'Calculated from demo schedule',
    operator: 'Demo River Transport'
  },
  {
    id: 'tr-4',
    name: 'Utsab AC Shuttle (Sample Route)',
    type: 'Bus',
    from: 'Chashara, Narayanganj',
    to: 'Motijheel, Dhaka',
    departure: '08:15 AM',
    arrival: '09:15 AM',
    duration: '60 mins',
    fare: 75,
    stops: ['Chashara', 'Link Road', 'Signboard', 'Sayedabad', 'Motijheel'],
    status: 'LIVE GPS',
    lastUpdated: 'UI Preview Badge Only',
    operator: 'Demo Transport Operator'
  }
];

export const MOCK_REPORTS = [
  {
    id: 'rep-1',
    title: 'Waterlogging near Chashara Rail Gate (Demo)',
    category: 'Waterlogging',
    area: 'Chashara',
    status: 'Under Review',
    date: '2026-12-06',
    author: 'Tanvir Ahmed',
    image: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80',
    description: 'Drainage blockage causing knee-deep water accumulation during heavy rain near the main intersection.'
  },
  {
    id: 'rep-2',
    title: 'Broken Streetlights on Khanpur Hospital Road (Demo)',
    category: 'Streetlight',
    area: 'Khanpur',
    status: 'Pending',
    date: '2026-12-05',
    author: 'Nusrat Jahan',
    image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&q=80',
    description: 'Four consecutive street lamps are non-functional, making night commuting unsafe for patients and pedestrians.'
  },
  {
    id: 'rep-3',
    title: 'Garbage Overflow Cleared at Fatullah Bazar (Demo)',
    category: 'Garbage',
    area: 'Fatullah',
    status: 'Resolved',
    date: '2026-12-02',
    author: 'Sabbir Hossain',
    image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&q=80',
    description: 'Community reported waste pileup; local volunteers and cleaners cleared the roadside container.'
  }
];

export const MOCK_EVENTS = [
  {
    id: 'ev-1',
    title: 'Narayanganj Winter Book & Craft Fair (Demo)',
    category: 'Fair',
    date: '2026-12-18',
    time: '10:00 AM – 8:00 PM',
    venue: 'Osmani Poura Stadium Ground, Narayanganj',
    area: 'Fatullah',
    image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=700&q=80',
    description: 'A 3-day local fair featuring local publishers, Jamdani weavers, handmade crafts, and cultural evening shows.'
  },
  {
    id: 'ev-2',
    title: 'Inter-College Football Cup Final (Demo)',
    category: 'Sports',
    date: '2026-12-22',
    time: '3:30 PM',
    venue: 'Shamsuzzoha Sports Complex, Narayanganj',
    area: 'Chashara',
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=700&q=80',
    description: 'Championship match between top youth football clubs of Narayanganj district.'
  },
  {
    id: 'ev-3',
    title: 'Shitalakshya Folk Music Evening (Demo)',
    category: 'Cultural',
    date: '2026-12-28',
    time: '6:00 PM – 9:30 PM',
    venue: 'Narayanganj Shilpakala Academy Auditorium',
    area: 'Chashara',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=700&q=80',
    description: 'Open cultural concert celebrating Bengali folk songs and local artists.'
  }
];

export const MOCK_EMERGENCY = [
  {
    id: 'em-1',
    name: 'Narayanganj General Hospital (Demo Entry)',
    category: 'Hospitals',
    area: 'Chashara',
    address: 'Hospital Road, Narayanganj Sadar',
    phone: '+880 1700-000901 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  },
  {
    id: 'em-2',
    name: 'Rapid Care 24/7 Ambulance Service (Demo Entry)',
    category: 'Ambulance',
    area: 'Khanpur',
    address: 'Khanpur Main Point, Narayanganj',
    phone: '+880 1700-000902 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  },
  {
    id: 'em-3',
    name: 'Narayanganj Central Fire Station (Demo Entry)',
    category: 'Fire Service',
    area: 'Fatullah',
    address: 'Hajiganj Road, Narayanganj',
    phone: '+880 1700-000903 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  },
  {
    id: 'em-4',
    name: 'Sadar Model Police Station (Demo Entry)',
    category: 'Police',
    area: 'Chashara',
    address: 'Sadar Thana Road, Narayanganj',
    phone: '+880 1700-000904 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  },
  {
    id: 'em-5',
    name: 'Shitalakshya Voluntary Blood Donors (Demo Entry)',
    category: 'Blood Donation',
    area: 'Bandar',
    address: 'Bandar Central Square, Narayanganj',
    phone: '+880 1700-000905 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  },
  {
    id: 'em-6',
    name: '24-Hour LifeLine Pharmacy (Demo Entry)',
    category: 'Pharmacies',
    area: 'Chashara',
    address: 'Opposite Victoria Hospital, Narayanganj',
    phone: '+880 1700-000906 (Placeholder)',
    verifiedDate: 'Demo Record',
    is24x7: true
  }
];