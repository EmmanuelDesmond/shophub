const VITE_API_URL = import.meta.env.VITE_API_URL;
const VITE_STRIPE_KEY = import.meta.env.VITE_STRIPE_KEY;
const VITE_PAYSTACK_KEY = import.meta.env.VITE_PAYSTACK_KEY || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;

export const API_BASE_URL = VITE_API_URL || 'http://localhost:5000/api';
export const STRIPE_PUBLIC_KEY = VITE_STRIPE_KEY || '';
export const PAYSTACK_PUBLIC_KEY = VITE_PAYSTACK_KEY || 'pk_live_2926080627683c65650708ac972aa5d18b0a7715';
export const APP_NAME = 'ShopHub';
export const ITEMS_PER_PAGE = 12;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export const DELIVERY_METHODS = {
    STANDARD: { id: 'standard', name: 'Standard Delivery', days: 5, cost: 0 },
    EXPRESS: { id: 'express', name: 'Express Delivery', days: 2, cost: 50 },
    OVERNIGHT: { id: 'overnight', name: 'Overnight Delivery', days: 1, cost: 100 },
};

export const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest' },
    { value: 'popular', label: 'Most Popular' },
    { value: 'priceAsc', label: 'Price: Low to High' },
    { value: 'priceDesc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Highest Rated' },
];

export const PAYMENT_METHODS = [
    { id: 'card', name: 'Credit/Debit Card', icon: 'FaCreditCard' },
    { id: 'paypal', name: 'PayPal', icon: 'FaPaypal' },
    { id: 'bank_transfer', name: 'Bank Transfer', icon: 'FaUniversity' },
];
