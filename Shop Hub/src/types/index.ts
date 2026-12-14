export interface Product {
    id: string;
    _id?: string;
    name: string;
    description: string;
    price: number;
    originalPrice?: number;
    discount?: number;
    category: string;
    subcategory?: string;
    rating: number;
    reviews: number;
    reviewCount?: number;
    reviewsList?: Review[];
    image: string;
    images?: string[];
    stock: number;
    seller: string;
    brand?: string;
    badge?: string;
    tags?: string[];
    soldCount?: number;
    isActive?: boolean;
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
    _id?: string;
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
    _id?: string;
    orderNumber?: string;
    userId: string;
    items: OrderItem[];
    status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
    paymentStatus?: 'pending' | 'paid' | 'failed' | 'refunded';
    totalPrice?: number;
    totalAmount?: number;
    subtotal?: number;
    taxAmount?: number;
    shippingAmount?: number;
    discountAmount?: number;
    shippingAddress: Address;
    paymentMethod: 'card' | 'paypal' | 'bank_transfer' | 'cash_on_delivery' | 'paystack';
    paymentId?: string;
    couponCode?: string;
    createdAt: Date;
    estimatedDelivery?: Date;
    trackingNumber?: string;
}

export interface OrderItem {
    productId?: string;
    product?: any;
    productName: string;
    productImage?: string;
    quantity: number;
    price: number;
    total?: number;
    image?: string;
}

export interface Category {
    id: string;
    _id?: string;
    name: string;
    slug?: string;
    icon: string;
    image?: string;
    description?: string;
    subcategories?: string[];
    productCount?: number;
}

export interface Review {
    id?: string;
    _id?: string;
    productId?: string;
    userId?: string;
    userName: string;
    rating: number;
    title: string;
    comment: string;
    images?: string[];
    verified: boolean;
    helpful?: number;
    createdAt: Date | string;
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

export interface StorePublicConfig {
    storeName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    address: string;
    currency: string;
    taxRate: number;
    freeShippingThreshold: number;
    standardShippingCost: number;
    expressShippingCost: number;
    overnightShippingCost: number;
    allowVendorRegistration: boolean;
    maintenanceMode: boolean;
    maintenanceMessage?: string;
    announcementEnabled: boolean;
    announcementText: string;
    enablePaystack: boolean;
    enableBankTransfer: boolean;
    enableCashOnDelivery: boolean;
    bankDetails: {
        bankName: string;
        accountName: string;
        accountNumber: string;
        instructions: string;
    };
}
