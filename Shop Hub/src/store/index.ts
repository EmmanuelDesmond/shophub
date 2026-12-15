import { create } from 'zustand';
import { Product, CartItem, User, Category } from '@/types/index';
import { resolveImageUrl } from '@/utils/helpers';
import { API_BASE_URL } from '@/utils/constants';
import { mockProducts, mockCategories } from '@/mock/data';

export const normalizeUserRole = (role: string | undefined): 'CUSTOMER' | 'VENDOR' | 'ADMIN' => {
    const normalizedRole = String(role || 'CUSTOMER').toUpperCase();
    if (normalizedRole === 'ADMIN') return 'ADMIN';
    if (normalizedRole === 'VENDOR') return 'VENDOR';
    return 'CUSTOMER';
};

export const normalizeProduct = (product: any): Product => {
    const firstImage = Array.isArray(product.images) && product.images.length > 0
        ? product.images[0]
        : product.image || '';
    const reviewsArray = Array.isArray(product.reviews) ? product.reviews : undefined;
    const reviewTotal = typeof product.reviewCount === 'number'
        ? product.reviewCount
        : (reviewsArray ? reviewsArray.length : Number(product.reviews || 0));

    return {
        ...product,
        id: product.id || product._id,
        images: Array.isArray(product.images)
            ? product.images.map((img: string) => resolveImageUrl(img))
            : (firstImage ? [resolveImageUrl(firstImage)] : []),
        image: resolveImageUrl(firstImage),
        reviews: reviewTotal,
        reviewCount: reviewTotal,
        reviewsList: reviewsArray,
    };
};

// Helper function for API calls
export const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('shopHub_token');
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers: HeadersInit = {
        ...(!isFormData && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });
    } catch {
        throw new Error(
            'Unable to reach the server right now. Please make sure the backend API is running and try again.'
        );
    }

    const rawBody = await response.text();
    let data: any;

    try {
        data = rawBody ? JSON.parse(rawBody) : {};
    } catch {
        data = { message: rawBody };
    }

    if (!response.ok) {
        const errorMessage = data?.message || rawBody || 'API call failed';
        throw new Error(errorMessage);
    }

    return data;
};

interface CartStore {
    items: CartItem[];
    loading: boolean;
    error: string | null;
    addItem: (product: Product, quantity: number) => void;
    removeItem: (productId: string) => void;
    updateQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    getTotalPrice: () => number;
    getTotalItems: () => number;
    loadCartFromStorage: (userId?: string) => void;
    saveCartToStorage: (userId?: string) => void;
    mergeGuestCartIntoUser: (userId: string) => void;
    syncCartWithBackend: () => Promise<void>;
    clearError: () => void;
}

const GUEST_CART_KEY = 'shopHub_guest_cart';

const loadInitialGuestCart = (): CartItem[] => {
    try {
        const stored = localStorage.getItem(GUEST_CART_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

export const useCartStore = create<CartStore>((set, get) => ({
    items: loadInitialGuestCart(),
    loading: false,
    error: null,

    addItem: (product: Product, quantity: number) => {
        set((state) => {
            const existingItem = state.items.find(item => item.productId === product.id);

            if (existingItem) {
                const nextQty = Math.min(product.stock || 999, existingItem.quantity + quantity);
                const updatedItems = state.items.map(item =>
                    item.productId === product.id
                        ? { ...item, quantity: nextQty, price: product.price }
                        : item
                );
                return { items: updatedItems };
            }

            const newItems = [...state.items, { productId: product.id, quantity: Math.min(product.stock || 999, quantity), price: product.price }];
            return { items: newItems };
        });

        const { currentUser } = useUserStore.getState();
        get().saveCartToStorage(currentUser?.id);
    },

    removeItem: (productId: string) => {
        set((state) => ({
            items: state.items.filter(item => item.productId !== productId)
        }));

        const { currentUser } = useUserStore.getState();
        get().saveCartToStorage(currentUser?.id);
    },

    updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
            get().removeItem(productId);
        } else {
            set((state) => ({
                items: state.items.map(item =>
                    item.productId === productId ? { ...item, quantity } : item
                )
            }));

            const { currentUser } = useUserStore.getState();
            get().saveCartToStorage(currentUser?.id);
        }
    },

    clearCart: () => {
        set({ items: [] });
        const { currentUser } = useUserStore.getState();
        if (currentUser) {
            localStorage.removeItem(`shopHub_cart_${currentUser.id}`);
        } else {
            localStorage.removeItem(GUEST_CART_KEY);
        }
    },

    getTotalPrice: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
    },

    getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
    },

    loadCartFromStorage: (userId?: string) => {
        const cartKey = userId ? `shopHub_cart_${userId}` : GUEST_CART_KEY;
        try {
            const storedCart = localStorage.getItem(cartKey);
            set({ items: storedCart ? JSON.parse(storedCart) : [] });
        } catch {
            set({ items: [] });
        }
    },

    saveCartToStorage: (userId?: string) => {
        const { items } = get();
        const cartKey = userId ? `shopHub_cart_${userId}` : GUEST_CART_KEY;
        localStorage.setItem(cartKey, JSON.stringify(items));
    },

    mergeGuestCartIntoUser: (userId: string) => {
        try {
            const guestRaw = localStorage.getItem(GUEST_CART_KEY);
            const guestItems: CartItem[] = guestRaw ? JSON.parse(guestRaw) : [];
            const userRaw = localStorage.getItem(`shopHub_cart_${userId}`);
            const userItems: CartItem[] = userRaw ? JSON.parse(userRaw) : [];

            const mergedMap = new Map<string, CartItem>();
            userItems.forEach((item) => mergedMap.set(item.productId, { ...item }));
            guestItems.forEach((item) => {
                const existing = mergedMap.get(item.productId);
                if (existing) {
                    existing.quantity += item.quantity;
                } else {
                    mergedMap.set(item.productId, { ...item });
                }
            });

            const merged = Array.from(mergedMap.values());
            localStorage.setItem(`shopHub_cart_${userId}`, JSON.stringify(merged));
            localStorage.removeItem(GUEST_CART_KEY);
            set({ items: merged });
        } catch {
            get().loadCartFromStorage(userId);
        }
    },

    syncCartWithBackend: async () => {
        const { currentUser } = useUserStore.getState();
        get().saveCartToStorage(currentUser?.id);
    },

    clearError: () => set({ error: null }),
}));

interface UserStore {
    currentUser: User | null;
    isAuthenticated: boolean;
    authInitialized: boolean;
    loading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<boolean>;
    googleLogin: (credential: string) => Promise<boolean>;
    register: (userData: { name: string; email: string; password: string; phone?: string; role?: string }) => Promise<boolean>;
    registerVendor: (userData: { name: string; email: string; password: string; phone?: string }) => Promise<boolean>;
    logout: () => void;
    updateProfile: (updates: Partial<User>) => Promise<void>;
    changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
    forgotPassword: (email: string) => Promise<void>;
    resetPassword: (token: string, newPassword: string) => Promise<void>;
    loadUserFromStorage: () => Promise<void>;
    clearError: () => void;
}

export const useUserStore = create<UserStore>((set, get) => ({
    currentUser: null,
    isAuthenticated: false,
    authInitialized: false,
    loading: false,
    error: null,

    login: async (email: string, password: string) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });

            const { user, token } = response.data;
            const normalizedUser = { ...user, role: normalizeUserRole(user.role) };

            localStorage.setItem('shopHub_token', token);
            localStorage.setItem('shopHub_currentUser', JSON.stringify(normalizedUser));

            set({
                currentUser: normalizedUser,
                isAuthenticated: true,
                authInitialized: true,
                loading: false
            });

            useCartStore.getState().mergeGuestCartIntoUser(normalizedUser.id);
            useWishlistStore.getState().loadWishlistFromUser(normalizedUser);

            return true;
        } catch (error: any) {
            set({ error: error.message, loading: false });
            return false;
        }
    },

    googleLogin: async (credential: string) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/google', {
                method: 'POST',
                body: JSON.stringify({ credential }),
            });

            const { user, token } = response.data;
            const normalizedUser = { ...user, role: normalizeUserRole(user.role) };
            localStorage.setItem('shopHub_token', token);
            localStorage.setItem('shopHub_currentUser', JSON.stringify(normalizedUser));
            set({
                currentUser: normalizedUser,
                isAuthenticated: true,
                authInitialized: true,
                loading: false
            });

            useCartStore.getState().mergeGuestCartIntoUser(normalizedUser.id);
            useWishlistStore.getState().loadWishlistFromUser(normalizedUser);
            return true;
        } catch (error: any) {
            set({ error: error?.message || 'Google sign-in failed. Please try again.', loading: false });
            return false;
        }
    },

    register: async (userData) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/register', {
                method: 'POST',
                body: JSON.stringify(userData),
            });

            const { user, token } = response.data;
            const normalizedUser = { ...user, role: normalizeUserRole(user.role) };

            localStorage.setItem('shopHub_token', token);
            localStorage.setItem('shopHub_currentUser', JSON.stringify(normalizedUser));

            set({
                currentUser: normalizedUser,
                isAuthenticated: true,
                authInitialized: true,
                loading: false
            });

            useCartStore.getState().mergeGuestCartIntoUser(normalizedUser.id);
            return true;
        } catch (error: any) {
            const message = error?.message || 'Registration failed. Please try again.';
            set({ error: message, loading: false });
            return false;
        }
    },

    registerVendor: async (userData) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/vendor/register', {
                method: 'POST',
                body: JSON.stringify({ ...userData, role: undefined }),
            });
            const { user, token } = response.data;
            const normalizedUser = { ...user, role: normalizeUserRole(user.role) };
            localStorage.setItem('shopHub_token', token);
            localStorage.setItem('shopHub_currentUser', JSON.stringify(normalizedUser));
            set({ currentUser: normalizedUser, isAuthenticated: true, authInitialized: true, loading: false });
            return true;
        } catch (error: any) {
            set({ error: error?.message || 'Vendor registration failed.', loading: false });
            return false;
        }
    },

    logout: () => {
        const { currentUser } = get();
        if (currentUser) {
            useCartStore.getState().saveCartToStorage(currentUser.id);
        }

        localStorage.removeItem('shopHub_token');
        localStorage.removeItem('shopHub_currentUser');

        set({
            currentUser: null,
            isAuthenticated: false,
            error: null
        });

        useCartStore.setState({ items: [] });
        useWishlistStore.getState().clearWishlist();
    },

    updateProfile: async (updates) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify(updates),
            });

            const updatedUser = { ...response.data, role: normalizeUserRole(response.data.role) };
            localStorage.setItem('shopHub_currentUser', JSON.stringify(updatedUser));

            set({
                currentUser: updatedUser,
                loading: false
            });
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    changePassword: async (currentPassword: string, newPassword: string) => {
        set({ loading: true, error: null });
        try {
            await apiCall('/auth/change-password', {
                method: 'PUT',
                body: JSON.stringify({ currentPassword, newPassword }),
            });
            set({ loading: false });
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    forgotPassword: async (email: string) => {
        set({ loading: true, error: null });
        try {
            await apiCall('/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify({ email }),
            });
            set({ loading: false });
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    resetPassword: async (token: string, newPassword: string) => {
        set({ loading: true, error: null });
        try {
            await apiCall('/auth/reset-password', {
                method: 'POST',
                body: JSON.stringify({ token, newPassword }),
            });
            set({ loading: false });
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    loadUserFromStorage: async () => {
        const token = localStorage.getItem('shopHub_token');
        const storedUser = localStorage.getItem('shopHub_currentUser');

        if (token && storedUser) {
            try {
                const response = await apiCall('/auth/me');
                const user = { ...response.data, role: normalizeUserRole(response.data.role) };
                localStorage.setItem('shopHub_currentUser', JSON.stringify(user));

                set({
                    currentUser: user,
                    isAuthenticated: true,
                    authInitialized: true
                });

                useCartStore.getState().loadCartFromStorage(user.id);
                useWishlistStore.getState().loadWishlistFromUser(user);
            } catch {
                localStorage.removeItem('shopHub_token');
                localStorage.removeItem('shopHub_currentUser');
                set({
                    currentUser: null,
                    isAuthenticated: false,
                    authInitialized: true
                });
            }
        } else {
            set({ authInitialized: true });
        }
    },

    clearError: () => set({ error: null }),
}));

interface ProductStore {
    products: Product[];
    filteredProducts: Product[];
    categories: Category[];
    searchTerm: string;
    loading: boolean;
    error: string | null;
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    } | null;
    setProducts: (products: Product[]) => void;
    setFilteredProducts: (products: Product[]) => void;
    setSearchTerm: (term: string) => void;
    searchProducts: (term: string) => Promise<void>;
    fetchProducts: (filters?: any) => Promise<void>;
    fetchCategories: () => Promise<void>;
    fetchProductById: (id: string) => Promise<Product | null>;
    clearError: () => void;
}

export const useProductStore = create<ProductStore>((set, get) => ({
    products: mockProducts,
    filteredProducts: mockProducts,
    categories: mockCategories,
    searchTerm: '',
    loading: false,
    error: null,
    pagination: null,

    setProducts: (products: Product[]) => {
        set({ products });
    },

    setFilteredProducts: (products: Product[]) => {
        set({ filteredProducts: products });
    },

    setSearchTerm: (term: string) => {
        const normalizedTerm = term.trim().toLowerCase();
        const products = get().products;
        const filteredProducts = normalizedTerm
            ? products.filter((product) => [
                product.name,
                product.description,
                product.category,
                product.seller,
                ...(product.tags || []),
            ].some((value) => (value || '').toLowerCase().includes(normalizedTerm)))
            : products;

        set({ searchTerm: term, filteredProducts, loading: false, error: null });
    },

    searchProducts: async (term: string) => {
        if (!term.trim()) {
            set({ filteredProducts: get().products || [] });
            return;
        }

        set({ loading: true, error: null });
        try {
            const response = await apiCall(`/products/search?q=${encodeURIComponent(term)}`);
            const normalizedProducts = (response.data || []).map(normalizeProduct);
            set({
                filteredProducts: normalizedProducts,
                loading: false
            });
        } catch {
            const currentProducts = get().products.length > 0 ? get().products : mockProducts;
            const searchResults = currentProducts.filter((product: Product) =>
                product.name.toLowerCase().includes(term.toLowerCase()) ||
                product.description.toLowerCase().includes(term.toLowerCase()) ||
                product.category.toLowerCase().includes(term.toLowerCase())
            );
            set({
                filteredProducts: searchResults,
                loading: false,
                error: null
            });
        }
    },

    fetchCategories: async () => {
        try {
            const response = await apiCall('/categories');
            if (Array.isArray(response.data) && response.data.length > 0) {
                const normalized: Category[] = response.data.map((cat: any) => ({
                    ...cat,
                    id: cat.id || cat._id,
                    image: resolveImageUrl(cat.image || '') || mockCategories.find(m => m.name.toLowerCase() === String(cat.name).toLowerCase())?.image
                }));
                set({ categories: normalized });
            }
        } catch {
            // Keep mockCategories fallback
        }
    },

    fetchProducts: async (filters = {}) => {
        set({ loading: true, error: null });
        try {
            const queryParams = new URLSearchParams({ limit: '100' });

            Object.entries(filters).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.set(key, value.toString());
                }
            });

            const response = await apiCall(`/products?${queryParams.toString()}`);
            const normalizedProducts = (response.data || []).map(normalizeProduct);
            const availableProducts = normalizedProducts.length > 0 ? normalizedProducts : mockProducts;
            const activeSearch = get().searchTerm.trim().toLowerCase();
            const visibleProducts = activeSearch
                ? availableProducts.filter((product: Product) => [
                    product.name,
                    product.description,
                    product.category,
                    product.seller,
                    ...(product.tags || []),
                ].some((value) => (value || '').toLowerCase().includes(activeSearch)))
                : availableProducts;

            set({
                products: availableProducts,
                filteredProducts: visibleProducts,
                pagination: response.pagination,
                loading: false
            });
        } catch {
            const activeSearch = get().searchTerm.trim().toLowerCase();
            const visibleProducts = activeSearch
                ? mockProducts.filter((product) => [
                    product.name,
                    product.description,
                    product.category,
                    product.seller,
                    ...(product.tags || []),
                ].some((value) => (value || '').toLowerCase().includes(activeSearch)))
                : mockProducts;
            set({
                products: mockProducts,
                filteredProducts: visibleProducts,
                pagination: null,
                error: null,
                loading: false
            });
        }
    },

    fetchProductById: async (id: string) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall(`/products/${id}`);
            const normalizedProduct = normalizeProduct(response.data);
            set({ loading: false });
            return normalizedProduct;
        } catch (error: any) {
            const localProduct = get().products.find((product) => product.id === id)
                || mockProducts.find((product) => product.id === id);

            if (localProduct) {
                set({ loading: false, error: null });
                return localProduct;
            }

            set({ error: error.message, loading: false });
            return null;
        }
    },

    clearError: () => set({ error: null }),
}));

interface WishlistStore {
    items: string[];
    loading: boolean;
    error: string | null;
    addItem: (productId: string) => Promise<void>;
    removeItem: (productId: string) => Promise<void>;
    isInWishlist: (productId: string) => boolean;
    getWishlistProducts: () => Product[];
    loadWishlistFromUser: (user: User) => void;
    clearWishlist: () => void;
    clearError: () => void;
}

export const useWishlistStore = create<WishlistStore>((set, get) => ({
    items: [],
    loading: false,
    error: null,

    addItem: async (productId: string) => {
        set({ loading: true, error: null });
        try {
            await apiCall(`/users/wishlist/${productId}`, {
                method: 'POST',
            });
            set((state) => {
                if (!state.items.includes(productId)) {
                    return { items: [...state.items, productId], loading: false };
                }
                return { loading: false };
            });

            const { currentUser } = useUserStore.getState();
            if (currentUser) {
                try {
                    const response = await apiCall('/auth/me');
                    const updatedUser = { ...response.data, role: normalizeUserRole(response.data.role) };
                    useUserStore.setState({ currentUser: updatedUser });
                } catch {
                    // ignore
                }
            }
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    removeItem: async (productId: string) => {
        set({ loading: true, error: null });
        try {
            await apiCall(`/users/wishlist/${productId}`, {
                method: 'DELETE',
            });
            set((state) => ({
                items: state.items.filter(id => id !== productId),
                loading: false
            }));

            const { currentUser } = useUserStore.getState();
            if (currentUser) {
                try {
                    const response = await apiCall('/auth/me');
                    const updatedUser = { ...response.data, role: normalizeUserRole(response.data.role) };
                    useUserStore.setState({ currentUser: updatedUser });
                } catch {
                    // ignore
                }
            }
        } catch (error: any) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    isInWishlist: (productId: string) => {
        return get().items.includes(productId);
    },

    getWishlistProducts: (): Product[] => {
        const { currentUser } = useUserStore.getState();
        const allProducts = useProductStore.getState().products;
        const { items } = get();
        if (currentUser && currentUser.wishlist) {
            if (currentUser.wishlist.length > 0 && typeof currentUser.wishlist[0] === 'object') {
                return (currentUser.wishlist as any[]).map(normalizeProduct);
            }
            const ids = currentUser.wishlist as string[];
            return allProducts.filter((p: Product) => ids.includes(p.id));
        }
        return allProducts.filter((p: Product) => items.includes(p.id));
    },

    loadWishlistFromUser: (user: User) => {
        if (user.wishlist && Array.isArray(user.wishlist)) {
            const wishlistIds = user.wishlist.map((product: any) =>
                typeof product === 'string' ? product : product._id || product.id
            );
            set({ items: wishlistIds });
        }
    },

    clearWishlist: () => {
        set({ items: [], error: null });
    },

    clearError: () => set({ error: null }),
}));

interface FilterStore {
    priceRange: [number, number];
    selectedCategories: string[];
    sortBy: string;
    rating: number;
    inStockOnly: boolean;
    onSaleOnly: boolean;
    setPriceRange: (range: [number, number]) => void;
    setSelectedCategories: (categories: string[]) => void;
    setSortBy: (sortBy: string) => void;
    setRating: (rating: number) => void;
    setInStockOnly: (inStockOnly: boolean) => void;
    setOnSaleOnly: (onSaleOnly: boolean) => void;
    resetFilters: () => void;
}

export const useFilterStore = create<FilterStore>((set) => ({
    priceRange: [0, 10000000],
    selectedCategories: [],
    sortBy: 'popular',
    rating: 0,
    inStockOnly: false,
    onSaleOnly: false,

    setPriceRange: (range: [number, number]) => set({ priceRange: range }),
    setSelectedCategories: (categories: string[]) => set({ selectedCategories: categories }),
    setSortBy: (sortBy: string) => set({ sortBy }),
    setRating: (rating: number) => set({ rating }),
    setInStockOnly: (inStockOnly: boolean) => set({ inStockOnly }),
    setOnSaleOnly: (onSaleOnly: boolean) => set({ onSaleOnly }),

    resetFilters: () => set({
        priceRange: [0, 10000000],
        selectedCategories: [],
        sortBy: 'popular',
        rating: 0,
        inStockOnly: false,
        onSaleOnly: false,
    }),
}));
