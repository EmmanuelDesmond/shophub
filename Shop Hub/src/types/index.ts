export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    originalPrice?: number;
    discount?: number;
    category: string;
    rating: number;
    reviews: number;
    image: string;
    images?: string[];
    stock: number;
    seller: string;
    badge?: string;
    tags?: string[];
    specifications?: Record<string, string>;
}

export interface User {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    addresses: Address[];
    orders: Order[];
    wishlist: string[] | Product[];
    createdAt: Date;
    accountNumber?: string;
    bankName?: string;
    accountName?: string;
    role?: 'CUSTOMER' | 'VENDOR' | 'ADMIN' | string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'DISABLED' | string;
    firstName?: string;
    lastName?: string;
    username?: string;
    lastLoginAt?: Date;
}

export interface Address {
    id: string;
    type: 'home' | 'office' | 'other';
    street: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
    isDefault: boolean;
}

export interface CartItem {
    productId: string;
    quantity: number;
    price: number;
}

export interface Order {
    id: string;
    userId: string;
    items: OrderItem[];
    status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
    totalPrice: number;
    shippingAddress: Address;
    paymentMethod: 'card' | 'paypal' | 'bank_transfer';
    createdAt: Date;
    estimatedDelivery?: Date;
    trackingNumber?: string;
}

export interface OrderItem {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    image: string;
}

export interface Category {
    id: string;
    name: string;
    icon: string;
    image?: string;
    description?: string;
    subcategories?: string[];
}

export interface Review {
    id: string;
    productId: string;
    userId: string;
    userName: string;
    rating: number;
    title: string;
    comment: string;
    images?: string[];
    verified: boolean;
    helpful: number;
    createdAt: Date;
}

export interface FilterOptions {
    categories?: string[];
    priceRange?: [number, number];
    rating?: number;
    inStock?: boolean;
    sortBy?: 'newest' | 'popular' | 'priceAsc' | 'priceDesc' | 'rating';
    sellers?: string[];
}

export interface SearchResult {
    products: Product[];
    total: number;
    page: number;
    limit: number;
}
