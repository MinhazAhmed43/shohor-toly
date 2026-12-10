import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import {
  Category,
  Area,
  Business,
  Offer,
  Place,
  TransportRoute,
  TransportStop,
  TransportSchedule,
  TransportFare,
  CommunityReport,
  Event,
  EmergencyContact
} from '../models/index.js';

const SEED_CATEGORIES = [
  { name: 'Food & Dining', slug: 'food-dining', icon: 'Utensils', subcategories: ['Restaurant', 'Fast Food', 'Cafe', 'Bakery', 'Sweets', 'Street Food'] },
  { name: 'Fashion & Clothing', slug: 'fashion-clothing', icon: 'Shirt', subcategories: ["Men's Clothing", "Women's Clothing", "Kids' Clothing", 'Shoes', 'Accessories'] },
  { name: 'Electronics', slug: 'electronics', icon: 'Smartphone', subcategories: ['Mobile & Gadgets', 'Computers & Laptops', 'Home Appliances', 'Repair Center'] },
  { name: 'Health & Pharmacy', slug: 'health-pharmacy', icon: 'HeartPulse', subcategories: ['Pharmacy', 'Diagnostic Centre', 'Hospital', 'Clinic'] },
  { name: 'Beauty & Salon', slug: 'beauty-salon', icon: 'Scissors', subcategories: ["Men's Grooming", 'Beauty Parlour', 'Skincare & Spa'] },
  { name: 'Grocery & Supermarket', slug: 'grocery-supermarket', icon: 'ShoppingBasket', subcategories: ['Supermarket', 'Daily Grocery', 'Organic & Fresh'] },
  { name: 'Education', slug: 'education', icon: 'GraduationCap', subcategories: ['Coaching & Tuition', 'IT & Skill Training', 'Language Center', 'Bookstore'] },
  { name: 'Home Services', slug: 'home-services', icon: 'Wrench', subcategories: ['AC & Appliance Repair', 'Electrician & Plumbing', 'Cleaning & Shifting'] },
  { name: 'Professional Services', slug: 'professional-services', icon: 'Briefcase', subcategories: ['Legal & Tax', 'Printing & Design', 'Photography Studio', 'Travel Agency'] },
  { name: 'Shopping', slug: 'shopping', icon: 'ShoppingBag', subcategories: ['Department Store', 'Gift & Lifestyle', 'Home Decor'] },
  { name: 'Other Local Businesses', slug: 'other-local', icon: 'Store', subcategories: ['Hardware & Paint', 'Auto Workshop', 'General Service'] }
];

const SEED_AREAS = [
  { name: 'Chashara', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6226, longitude: 90.4998 } },
  { name: 'Khanpur', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6285, longitude: 90.5032 } },
  { name: 'Fatullah', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6485, longitude: 90.4832 } },
  { name: 'Siddhirganj', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6815, longitude: 90.5175 } },
  { name: 'Bandar', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6145, longitude: 90.5160 } },
  { name: 'Signboard', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6942, longitude: 90.4848 } },
  { name: 'Cultivation / Missionpara', city: 'Narayanganj', district: 'Narayanganj', coordinates: { latitude: 23.6205, longitude: 90.4955 } }
];

const SEED_BUSINESSES = [
  {
    name: 'Chashara Spice Kitchen (Demo)',
    slug: 'chashara-spice-kitchen',
    description: 'Demonstration restaurant profile showcasing family dining platters and traditional biryani in central Chashara.',
    category: 'Food & Dining',
    subCategory: 'Restaurant',
    address: 'Plot 14, Bangabandhu Road, Chashara',
    area: 'Chashara',
    city: 'Narayanganj',
    location: { latitude: 23.6229, longitude: 90.4995 },
    phone: null,
    email: 'demo.spice@shohortoly.example',
    openingHours: [
      { day: 'Saturday – Thursday', open: '11:00 AM', close: '11:00 PM', isClosed: false },
      { day: 'Friday', open: '01:30 PM', close: '11:30 PM', isClosed: false }
    ],
    amenities: ['Family Seating', 'Takeaway', 'Air Conditioned'],
    images: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&q=80'],
    logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&q=80',
    rating: null,
    reviewCount: 0,
    verificationStatus: 'demo',
    isActive: true
  },
  {
    name: 'Urban Thread Menswear (Demo)',
    slug: 'monayem-fashion-hub',
    description: 'Demonstration menswear storefront featuring casual cotton polos and seasonal clothing collections.',
    category: 'Fashion & Clothing',
    subCategory: "Men's Clothing",
    address: '2nd Floor, City Plaza, Khanpur Main Road',
    area: 'Khanpur',
    city: 'Narayanganj',
    location: { latitude: 23.6282, longitude: 90.5028 },
    phone: null,
    openingHours: [
      { day: 'Saturday – Thursday', open: '10:00 AM', close: '09:30 PM', isClosed: false },
      { day: 'Friday', open: 'Closed', close: 'Closed', isClosed: true }
    ],
    amenities: ['Trial Room', 'Exchange Policy'],
    images: ['https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=900&q=80'],
    logo: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&q=80',
    rating: null,
    reviewCount: 0,
    verificationStatus: 'demo',
    isActive: true
  },
  {
    name: 'Shitalakshya Diagnostic & Care (Demo)',
    slug: 'shitalakshya-diagnostic-care',
    description: 'Demonstration diagnostic center profile showing preventive health checkup packages.',
    category: 'Health & Pharmacy',
    subCategory: 'Diagnostic Centre',
    address: '45 College Road, Chashara',
    area: 'Chashara',
    city: 'Narayanganj',
    location: { latitude: 23.6212, longitude: 90.4981 },
    phone: null,
    openingHours: [],
    amenities: ['Pathology Lab', 'Digital Reports'],
    images: ['https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=900&q=80'],
    logo: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=200&q=80',
    rating: null,
    reviewCount: 0,
    verificationStatus: 'demo',
    isActive: true
  },
  {
    name: 'CoolBreeze AC & Home Care (Demo)',
    slug: 'coolbreeze-ac-engineering',
    description: 'Demonstration home maintenance and split/window AC servicing provider.',
    category: 'Home Services',
    subCategory: 'AC & Appliance Repair',
    address: 'Sadar Upazila Road, Fatullah',
    area: 'Fatullah',
    city: 'Narayanganj',
    location: { latitude: 23.6478, longitude: 90.4841 },
    phone: null,
    openingHours: [
      { day: 'Saturday – Thursday', open: '09:00 AM', close: '09:00 PM', isClosed: false }
    ],
    amenities: ['On-Site Service', 'Warranty Support'],
    images: ['https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=900&q=80'],
    logo: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=200&q=80',
    rating: null,
    reviewCount: 0,
    verificationStatus: 'demo',
    isActive: true
  },
  {
    name: 'GreenLeaf Model Pharmacy (Demo)',
    slug: 'greenleaf-model-pharmacy',
    description: 'Demonstration neighborhood pharmacy listing near Bandar Bazar.',
    category: 'Health & Pharmacy',
    subCategory: 'Pharmacy',
    address: 'Bandar Bazar Main Gate, Bandar',
    area: 'Bandar',
    city: 'Narayanganj',
    location: { latitude: 23.6152, longitude: 90.5152 },
    phone: null,
    openingHours: [{ day: 'Every Day', open: '08:00 AM', close: '12:00 AM', isClosed: false }],
    amenities: ['Cold-Chain Storage'],
    images: ['https://images.unsplash.com/photo-1576602976047-174e57a47881?w=900&q=80'],
    logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=200&q=80',
    rating: null,
    reviewCount: 0,
    verificationStatus: 'pending',
    isActive: true
  }
];

async function runSeed() {
  await connectDB();
  console.log('Seeding Shohor Toly demonstration data...');

  // 1. Categories
  for (const cat of SEED_CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true, new: true });
  }

  // 2. Areas
  for (const area of SEED_AREAS) {
    await Area.findOneAndUpdate({ name: area.name, city: area.city }, area, { upsert: true, new: true });
  }

  // 3. Businesses
  const bizMap = {};
  for (const biz of SEED_BUSINESSES) {
    const doc = await Business.findOneAndUpdate({ slug: biz.slug }, biz, { upsert: true, new: true });
    bizMap[biz.slug] = doc._id;
  }

  // 4. Offers (referencing actual Business ObjectIds)
  const SEED_OFFERS = [
    {
      title: '25% Off Family Biryani Platter (Demo)',
      description: 'Enjoy a 25% demonstration discount on our signature 4-person family biryani platter.',
      business: bizMap['chashara-spice-kitchen'],
      offerType: 'percentage',
      discountValue: '25% OFF',
      originalPrice: 1200,
      discountedPrice: 900,
      couponCode: 'SPICE25',
      applicableProducts: ['Family Mutton Biryani Platter', 'Family Chicken Roast Platter'],
      termsAndConditions: 'In-store demonstration offer. Present coupon code before billing.',
      validFrom: new Date('2026-12-01'),
      validUntil: new Date('2026-12-30'),
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=700&q=80',
      isFeatured: true,
      status: 'active'
    },
    {
      title: 'Buy 1 Get 1 on Cotton Polo T-Shirts (Demo)',
      description: 'Purchase any regular-priced cotton polo t-shirt in-store and pick a second polo free.',
      business: bizMap['monayem-fashion-hub'],
      offerType: 'buy_one_get_one',
      discountValue: 'BUY 1 GET 1',
      originalPrice: null,
      discountedPrice: null,
      couponCode: 'URBANBOGO',
      applicableProducts: ['Men’s Solid Cotton Polo'],
      termsAndConditions: 'Applicable on selected rack items while stock lasts. Demo offer only.',
      validFrom: new Date('2026-12-02'),
      validUntil: new Date('2026-12-20'),
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80',
      isFeatured: true,
      status: 'active'
    },
    {
      title: 'Flat ৳500 Off Executive Health Checkup (Demo)',
      description: 'Get a flat ৳500 reduction on the comprehensive preventive health screening package.',
      business: bizMap['shitalakshya-diagnostic-care'],
      offerType: 'flat',
      discountValue: '৳500 OFF',
      originalPrice: 2500,
      discountedPrice: 2000,
      couponCode: 'HEALTH500',
      applicableProducts: ['CBC', 'Lipid Profile', 'Fasting Blood Sugar'],
      termsAndConditions: 'Show coupon code at reception desk during registration. Demo offer only.',
      validFrom: new Date('2026-12-01'),
      validUntil: new Date('2026-12-31'),
      image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=700&q=80',
      isFeatured: true,
      status: 'active'
    },
    {
      title: 'AC Master Jet Wash + Gas Check Combo (Demo)',
      description: 'Complete split AC jet servicing bundled with refrigerant pressure check.',
      business: bizMap['coolbreeze-ac-engineering'],
      offerType: 'combo',
      discountValue: 'COMBO DEAL',
      originalPrice: 1100,
      discountedPrice: 750,
      couponCode: 'COOLCOMBO',
      applicableProducts: ['Split AC Servicing', 'Pressure Inspection'],
      termsAndConditions: 'Available across Fatullah, Chashara, and Khanpur. Demo offer only.',
      validFrom: new Date('2026-12-03'),
      validUntil: new Date('2026-12-15'),
      image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=700&q=80',
      isFeatured: false,
      status: 'active'
    }
  ];

  for (const offer of SEED_OFFERS) {
    await Offer.findOneAndUpdate({ title: offer.title }, offer, { upsert: true, new: true });
  }

  // 5. Places (Civic & Landmark demo records)
  const SEED_PLACES = [
    {
      name: 'Narayanganj Central Bus & Rail Hub (Demo)',
      description: 'Major public transport interchange connecting Narayanganj with Dhaka.',
      category: 'transport',
      address: 'Chashara Crossing, Narayanganj',
      area: 'Chashara',
      location: { latitude: 23.6244, longitude: 90.5008 },
      source: 'demo',
      isVerified: false
    },
    {
      name: 'Hajiganj Historic Fort Area (Demo Landmark)',
      description: 'Historic river fort landmark location in Narayanganj.',
      category: 'attractions',
      address: 'Hajiganj, Narayanganj',
      area: 'Fatullah',
      location: { latitude: 23.6336, longitude: 90.5122 },
      source: 'demo',
      isVerified: false
    }
  ];
  for (const place of SEED_PLACES) {
    await Place.findOneAndUpdate({ name: place.name }, place, { upsert: true, new: true });
  }

  // 6. Transport Routes, Stops, Schedules & Fares (Explicitly labelled unverified/estimated demo)
  const routeDoc = await TransportRoute.findOneAndUpdate(
    { name: 'Chashara – Gulistan Express (Demo Route)' },
    {
      name: 'Chashara – Gulistan Express (Demo Route)',
      transportType: 'bus',
      departureLocation: 'Chashara, Narayanganj',
      arrivalLocation: 'Gulistan, Dhaka',
      stops: ['Chashara', 'Signboard', 'Shonir Akhra', 'Jatrabari', 'Gulistan'],
      operator: 'Demo Commuter Service',
      routeDescription: 'Sample commuter bus corridor representation (unverified demo data).',
      isActive: true,
      source: 'Shohor Toly Demo Dataset',
      lastVerifiedAt: null,
      dataStatus: 'unverified'
    },
    { upsert: true, new: true }
  );

  await TransportStop.findOneAndUpdate(
    { name: 'Chashara Bus Stand (Demo Stop)' },
    {
      name: 'Chashara Bus Stand (Demo Stop)',
      location: { latitude: 23.6238, longitude: 90.5002 },
      address: 'Chashara Crossing, Narayanganj',
      area: 'Chashara',
      transportType: 'bus',
      source: 'Shohor Toly Demo Dataset',
      dataStatus: 'unverified'
    },
    { upsert: true, new: true }
  );

  await TransportSchedule.findOneAndUpdate(
    { route: routeDoc._id, departureTime: '08:00 AM (Sample)' },
    {
      route: routeDoc._id,
      departureTime: '08:00 AM (Sample)',
      arrivalTime: '09:15 AM (Estimated)',
      operatingDays: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
      status: 'demo',
      source: 'Shohor Toly Demo Dataset',
      dataStatus: 'estimated'
    },
    { upsert: true, new: true }
  );

  await TransportFare.findOneAndUpdate(
    { route: routeDoc._id, fromStop: 'Chashara', toStop: 'Gulistan' },
    {
      route: routeDoc._id,
      fromStop: 'Chashara',
      toStop: 'Gulistan',
      fare: 55,
      currency: 'BDT',
      status: 'demo',
      source: 'Shohor Toly Demo Dataset',
      dataStatus: 'unverified'
    },
    { upsert: true, new: true }
  );

  // 7. Community Reports
  await CommunityReport.findOneAndUpdate(
    { title: 'Broken Drainage Cover Near Khanpur Main Road (Demo)' },
    {
      title: 'Broken Drainage Cover Near Khanpur Main Road (Demo)',
      description: 'Sample civic report entry demonstrating issue tracking across Narayanganj neighborhoods.',
      category: 'drainage',
      location: { latitude: 23.6285, longitude: 90.5032 },
      area: 'Khanpur',
      images: ['https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80'],
      status: 'under_review',
      source: 'Shohor Toly Demo Dataset'
    },
    { upsert: true, new: true }
  );

  // 8. Events
  await Event.findOneAndUpdate(
    { title: 'Narayanganj Winter Book & Handicraft Fair (Demo)' },
    {
      title: 'Narayanganj Winter Book & Handicraft Fair (Demo)',
      description: 'Demonstration community cultural fair listing.',
      category: 'Fair',
      venue: 'Chashara Central Shaheed Minar Ground, Narayanganj',
      startDate: new Date('2026-12-18'),
      endDate: new Date('2026-12-22'),
      images: ['https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=700&q=80'],
      organizer: 'Demo Cultural Committee',
      status: 'demo',
      source: 'Shohor Toly Demo Dataset'
    },
    { upsert: true, new: true }
  );

  // 9. Emergency Contacts
  await EmergencyContact.findOneAndUpdate(
    { name: 'Narayanganj General Hospital Desk (Demo Placeholder)' },
    {
      name: 'Narayanganj General Hospital Desk (Demo Placeholder)',
      category: 'hospital',
      phone: '000-0000-000 (Demo Placeholder)',
      address: 'Hospital Road, Narayanganj',
      area: 'Chashara',
      is24x7: true,
      verificationStatus: 'demo_placeholder',
      source: 'Phase 5 Demo Placeholder'
    },
    { upsert: true, new: true }
  );

  console.log('Database seeding completed successfully without duplicates!');
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});