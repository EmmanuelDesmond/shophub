const VITE_API_URL = import.meta.env.VITE_API_URL;
const VITE_STRIPE_KEY = import.meta.env.VITE_STRIPE_KEY;
const VITE_PAYSTACK_KEY = import.meta.env.VITE_PAYSTACK_KEY || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;

export const API_BASE_URL = VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
export const STRIPE_PUBLIC_KEY = VITE_STRIPE_KEY || '';
export const PAYSTACK_PUBLIC_KEY = VITE_PAYSTACK_KEY || '';
export const APP_NAME = 'ShopHub';
export const ITEMS_PER_PAGE = 12;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export const DELIVERY_METHODS = {
    STANDARD: { id: 'standard', name: 'Standard Delivery', days: '3-5 business days', cost: 2500 },
    EXPRESS: { id: 'express', name: 'Express Delivery', days: '1-2 business days', cost: 5000 },
    OVERNIGHT: { id: 'overnight', name: 'Overnight Priority', days: 'Next business day', cost: 10000 },
};

export const SORT_OPTIONS = [
    { value: 'popular', label: 'Most Popular' },
    { value: 'newest', label: 'Newest Arrivals' },
    { value: 'priceAsc', label: 'Price: Low to High' },
    { value: 'priceDesc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Highest Rated' },
];

export const PAYMENT_METHODS = [
    { id: 'paystack', name: 'Pay with Paystack (Card / Bank / USSD)', description: 'Instant verified checkout via Paystack' },
    { id: 'bank_transfer', name: 'Direct Bank Transfer', description: 'Transfer directly to our escrow account' },
    { id: 'cash_on_delivery', name: 'Cash on Delivery', description: 'Pay upon delivery at your doorstep' },
];
