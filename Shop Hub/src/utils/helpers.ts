export const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
    }).format(price);
};

export const resolveImageUrl = (image: string): string => {
    if (!image || typeof image !== 'string') return '';
    if (image.startsWith('http://') || image.startsWith('https://')) {
        return image;
    }
    if (image.startsWith('//')) {
        return `https:${image}`;
    }

    // Vite-imported assets and files in the frontend public folder are already browser-resolvable.
    if (image.startsWith('/') || image.startsWith('data:') || image.startsWith('blob:')) {
        return image;
    }

    // Backend uploads may be returned as a relative path.
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const backendOrigin = apiUrl.replace(/\/api\/?$/, '');
    return `${backendOrigin}/${image.replace(/^\/+/, '')}`;
};

export const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).format(new Date(date));
};

export const calculateDiscount = (originalPrice: number, price: number): number => {
    return Math.round(((originalPrice - price) / originalPrice) * 100);
};

export const truncateText = (text: string, maxLength: number): string => {
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
};

export const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
};

export const validatePhone = (phone: string): boolean => {
    const re = /^\+?[\d\s\-()]{10,}$/;
    return re.test(phone);
};

export const validatePassword = (password: string): boolean => {
    return password.length >= 8;
};

export const slugify = (text: string): string => {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_]+/g, '-')
        .replace(/^-+|-+$/g, '');
};

export const getInitials = (name: string): string => {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
};

export const isValidPostcode = (postcode: string, country: string): boolean => {
    const postcodePatterns: Record<string, RegExp> = {
        'US': /^\d{5}(-\d{4})?$/,
        'UK': /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i,
        'CA': /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
        'DE': /^\d{5}$/,
        'FR': /^\d{5}$/,
        'AU': /^\d{4}$/,
    };

    const pattern = postcodePatterns[country];
    return pattern ? pattern.test(postcode) : /^\d{4,6}$/.test(postcode);
};

export const sortProducts = (products: any[], sortBy: string) => {
    const sorted = [...products];

    switch (sortBy) {
        case 'priceAsc':
            return sorted.sort((a, b) => a.price - b.price);
        case 'priceDesc':
            return sorted.sort((a, b) => b.price - a.price);
        case 'rating':
            return sorted.sort((a, b) => b.rating - a.rating);
        case 'newest':
            return sorted.reverse();
        case 'popular':
        default:
            return sorted.sort((a, b) => b.reviews - a.reviews);
    }
};

export const generateOrderId = (): string => {
    return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
};

export const getShippingCost = (address: any): number => {
    // Simplified shipping calculation
    return Math.random() * 20 + 5;
};
