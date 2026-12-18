// Vertical-aware tenant configuration. Everything vertical-specific — review
// sources, field labels, journey stages, departments, benchmark cohort, order/
// product terminology — lives here so components derive from config instead of
// hardcoding. The seeded RESPONSES stay shared; each vertical reframes them.

import {
  RETAIL_SOURCES,
  RETAIL_STORES,
  RETAIL_PRODUCTS,
  RETAIL_ACQUISITION,
  RETAIL_FULFILLMENT,
  RETAIL_LOYALTY,
  type SocialSource,
  type Store,
} from './data';

export type VerticalStage = { key: string; label: string; blurb: string; themes: string[] };

export type VerticalLabels = {
  customer: string; // Customer / Guest / Diner
  location: string; // Store / Property / Restaurant
  detailTitle: string; // Order details / Stay information / Visit details
  orderNumber: string; // Order number / Confirmation no / Reservation no
  orderNoun: string; // Order / Stay / Visit
  item: string; // Item / Room / Order
  units: string; // Units / Nights / Party size
  acquisition: string; // Acquisition / Booking source / Discovery
};

export type Vertical = {
  id: string;
  name: string;
  defaultOrg: string;
  benchmarkCohort: string;
  reviewSources: SocialSource[]; // review sites and social networks it listens on, most-heard-from first
  labels: VerticalLabels;
  orderPrefix: string;
  sizeUnit: string | null;
  products: string[];
  stores: Record<string, Store>;
  acquisition: string[];
  fulfillment: string[];
  loyalty: string[];
  journeyStages: VerticalStage[];
  employeeDepartments: string[];
  segments: string[];
  // Default survey wording: the moment a transactional survey follows, and the
  // usual reasons customers give for their score.
  survey: { moment: string; reasons: string[] };
};

const SEGMENTS = ['West', 'Northeast', 'Midwest', 'South', 'International'];

export const VERTICALS: Record<string, Vertical> = {
  'clothing-retail': {
    id: 'clothing-retail',
    name: 'Clothing & retail',
    defaultOrg: 'SoleStripe',
    benchmarkCohort: 'Footwear & apparel retail',
    reviewSources: RETAIL_SOURCES,
    labels: {
      customer: 'Customer',
      location: 'Store',
      detailTitle: 'Order details',
      orderNumber: 'Order number',
      orderNoun: 'Order',
      item: 'Item',
      units: 'Units',
      acquisition: 'Acquisition',
    },
    orderPrefix: 'SS-',
    sizeUnit: 'US',
    products: RETAIL_PRODUCTS,
    stores: RETAIL_STORES,
    acquisition: RETAIL_ACQUISITION,
    fulfillment: RETAIL_FULFILLMENT,
    loyalty: RETAIL_LOYALTY,
    journeyStages: [
      { key: 'discover', label: 'Discover', blurb: 'Finding the right pair', themes: ['Value for money'] },
      { key: 'browse', label: 'Browse & app', blurb: 'Site, app, and product browsing', themes: ['Ease of use', 'App performance'] },
      { key: 'purchase', label: 'Checkout', blurb: 'Cart and checkout', themes: ['Checkout flow'] },
      { key: 'product', label: 'Product', blurb: 'The shoes themselves', themes: ['Product quality'] },
      { key: 'delivery', label: 'Delivery', blurb: 'Shipping and arrival', themes: ['Delivery speed'] },
      { key: 'support', label: 'Support & returns', blurb: 'Help, staff, and returns', themes: ['Staff friendliness', 'Wait times', 'Communication', 'Returns process'] },
    ],
    employeeDepartments: ['Retail — Stores', 'Fulfillment & Warehouse', 'Customer Support', 'E-commerce', 'Merchandising', 'Marketing'],
    segments: SEGMENTS,
    survey: { moment: 'purchase', reasons: ['Product quality', 'Delivery', 'Value for money', 'Checkout & site'] },
  },

  hotel: {
    id: 'hotel',
    name: 'Hotels & hospitality',
    defaultOrg: 'Aster Hotels',
    benchmarkCohort: 'Hotels & hospitality',
    reviewSources: ['Google', 'Booking.com', 'Tripadvisor', 'Expedia', 'Airbnb', 'Instagram', 'Facebook', 'TikTok'],
    labels: {
      customer: 'Guest',
      location: 'Property',
      detailTitle: 'Stay information',
      orderNumber: 'Confirmation no',
      orderNoun: 'Stay',
      item: 'Room',
      units: 'Nights',
      acquisition: 'Booking source',
    },
    orderPrefix: 'BW-',
    sizeUnit: null,
    products: ['Deluxe King', 'Standard Queen', 'Executive Suite', 'Twin Room', 'Junior Suite', 'Family Room', 'Ocean-view King', 'Studio'],
    stores: {
      West: { id: 'BW-SD', name: 'Harborview Hotel', city: 'San Diego, USA' },
      Northeast: { id: 'BW-NY', name: 'The Midtown', city: 'New York, USA' },
      Midwest: { id: 'BW-CHI', name: 'Lakeside Suites', city: 'Chicago, USA' },
      South: { id: 'BW-ATX', name: 'Congress House', city: 'Austin, USA' },
      International: { id: 'BW-STR', name: 'Hôtel Métropole', city: 'Strasbourg, FR' },
    },
    acquisition: ['Direct', 'Expedia', 'Booking.com', 'Corporate', 'Travel agent', 'Loyalty'],
    fulfillment: ['Room service', 'Front desk', 'Concierge', 'Housekeeping'],
    loyalty: ['New', 'Silver', 'Gold', 'Platinum', 'Elite'],
    journeyStages: [
      { key: 'prestay', label: 'Pre-stay', blurb: 'Booking and expectations', themes: ['Value for money', 'Ease of use'] },
      { key: 'checkin', label: 'Check-in', blurb: 'Arrival and front desk', themes: ['Staff friendliness', 'Wait times'] },
      { key: 'stay', label: 'The stay', blurb: 'Room and amenities', themes: ['Product quality', 'App performance'] },
      { key: 'checkout', label: 'Departure', blurb: 'Checkout and billing', themes: ['Checkout flow'] },
      { key: 'support', label: 'Support', blurb: 'Requests and communication', themes: ['Communication'] },
      { key: 'poststay', label: 'Post-stay', blurb: 'Follow-up and loyalty', themes: ['Delivery speed', 'Returns process'] },
    ],
    employeeDepartments: ['Front Desk', 'Housekeeping', 'Food & Beverage', 'Guest Services', 'Maintenance', 'Sales & Events'],
    segments: SEGMENTS,
    survey: { moment: 'stay', reasons: ['Staff & service', 'Room & facilities', 'Value for money', 'Check-in / out'] },
  },

  restaurant: {
    id: 'restaurant',
    name: 'Restaurants & dining',
    defaultOrg: 'Marisol',
    benchmarkCohort: 'Restaurants & dining',
    reviewSources: ['Google', 'Yelp', 'OpenTable', 'Tripadvisor', 'DoorDash', 'Instagram', 'TikTok', 'Facebook'],
    labels: {
      customer: 'Diner',
      location: 'Restaurant',
      detailTitle: 'Visit details',
      orderNumber: 'Reservation no',
      orderNoun: 'Visit',
      item: 'Order',
      units: 'Party size',
      acquisition: 'Discovery',
    },
    orderPrefix: 'RES-',
    sizeUnit: null,
    products: ['Dinner service', 'Weekend brunch', 'Tasting menu', 'Delivery order', 'Private dining', 'Bar seating', 'Lunch special', 'Happy hour'],
    stores: {
      West: { id: 'R-SD', name: 'Marisol — Gaslamp', city: 'San Diego, USA' },
      Northeast: { id: 'R-NY', name: 'Marisol — SoHo', city: 'New York, USA' },
      Midwest: { id: 'R-CHI', name: 'Marisol — River North', city: 'Chicago, USA' },
      South: { id: 'R-ATX', name: 'Marisol — South Congress', city: 'Austin, USA' },
      International: { id: 'R-PAR', name: 'Marisol — Le Marais', city: 'Paris, FR' },
    },
    acquisition: ['Walk-in', 'OpenTable', 'Google', 'Instagram', 'Referral', 'Loyalty app'],
    fulfillment: ['Dine-in', 'Takeout', 'Delivery', 'Curbside'],
    loyalty: ['New', 'Regular', 'VIP', 'Member'],
    journeyStages: [
      { key: 'discover', label: 'Discover', blurb: 'Finding the restaurant', themes: ['Value for money'] },
      { key: 'reserve', label: 'Reserve', blurb: 'Booking a table', themes: ['Checkout flow', 'Ease of use'] },
      { key: 'food', label: 'Food', blurb: 'The meal itself', themes: ['Product quality'] },
      { key: 'service', label: 'Service', blurb: 'Staff and timing', themes: ['Staff friendliness', 'Wait times', 'Communication'] },
      { key: 'delivery', label: 'Delivery', blurb: 'Takeout and delivery', themes: ['Delivery speed', 'App performance'] },
      { key: 'followup', label: 'Follow-up', blurb: 'Issues and loyalty', themes: ['Returns process'] },
    ],
    employeeDepartments: ['Kitchen', 'Front of House', 'Delivery', 'Bar', 'Host', 'Management'],
    segments: SEGMENTS,
    survey: { moment: 'visit', reasons: ['Food & drink', 'Service', 'Value for money', 'Wait time'] },
  },
};

export const VERTICAL_IDS = Object.keys(VERTICALS);
export const DEFAULT_VERTICAL_ID = 'clothing-retail';
