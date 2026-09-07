import { create } from 'zustand';
import { Product, CartItem, User, Order } from '@/types/index';
import { resolveImageUrl } from '@/utils/helpers';
import { mockProducts } from '@/mock/data';

// API base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const normalizeUserRole = (role: string | undefined): 'CUSTOMER' | 'VENDOR' | 'ADMIN' => {
    const normalizedRole = String(role || 'CUSTOMER').toUpperCase();
    if (normalizedRole === 'ADMIN') return 'ADMIN';
    if (normalizedRole === 'VENDOR') return 'VENDOR';
    return 'CUSTOMER';
};

// Helper function for API calls
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('shopHub_token');
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });
    } catch (error: any) {
        throw new Error(
            'Unable to reach the backend API. Make sure the backend server is running on http://localhost:5000 and try again.'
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
    loadCartFromStorage: (userId: string) => void;
    saveCartToStorage: (userId: string) => void;
    syncCartWithBackend: () => Promise<void>;
    clearError: () => void;
}

export const useCartStore = create<CartStore>((set, get) => ({
    items: [],
    loading: false,
    error: null,

    addItem: (product: Product, quantity: number) => {
        set((state) => {
            const existingItem = state.items.find(item => item.productId === product.id);

            if (existingItem) {
                const updatedItems = state.items.map(item =>
                    item.productId === product.id
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                );
                return { items: updatedItems };
            }

            const newItems = [...state.items, { productId: product.id, quantity, price: product.price }];
            return { items: newItems };
        });

        // Auto-sync with backend if user is logged in
        const { currentUser } = useUserStore.getState();
        if (currentUser) {
            get().syncCartWithBackend();
        }
    },

    removeItem: (productId: string) => {
        set((state) => {
            const newItems = state.items.filter(item => item.productId !== productId);
            return { items: newItems };
        });

        // Auto-sync with backend if user is logged in
        const { currentUser } = useUserStore.getState();
        if (currentUser) {
            get().syncCartWithBackend();
        }
    },

    updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
            get().removeItem(productId);
        } else {
            set((state) => {
                const newItems = state.items.map(item =>
                    item.productId === productId ? { ...item, quantity } : item
                );
                return { items: newItems };
            });

            // Auto-sync with backend if user is logged in
            const { currentUser } = useUserStore.getState();
            if (currentUser) {
                get().syncCartWithBackend();
            }
        }
    },

    clearCart: () => {
        set({ items: [] });
    },

    getTotalPrice: () => {
        return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
    },

    getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
    },

    loadCartFromStorage: (userId: string) => {
        const cartKey = `shopHub_cart_${userId}`;
        const storedCart = localStorage.getItem(cartKey);
        if (storedCart) {
            set({ items: JSON.parse(storedCart) });
        } else {
            set({ items: [] });
        }
    },

    saveCartToStorage: (userId: string) => {
        const { items } = get();
        const cartKey = `shopHub_cart_${userId}`;
        localStorage.setItem(cartKey, JSON.stringify(items));
    },

    syncCartWithBackend: async () => {
        // For now, just save to localStorage
        // In a full implementation, you might want to save cart to backend
        const { currentUser } = useUserStore.getState();
        if (currentUser) {
            get().saveCartToStorage(currentUser.id);
        }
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
    register: (userData: { name: string; email: string; password: string; phone?: string; role?: string }) => Promise<boolean>;
    registerVendor: (userData: { name: string; email: string; password: string; phone?: string }) => Promise<boolean>;
    logout: () => void;
    updateProfile: (updates: Partial<User>) => Promise<void>;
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
                loading: false
            });

            // Load user's cart
            useCartStore.getState().loadCartFromStorage(normalizedUser.id);

            // Load user's wishlist
            useWishlistStore.getState().loadWishlistFromUser(normalizedUser);

            return true;
        } catch (error: any) {
            set({ error: error.message, loading: false });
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
                loading: false
            });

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
            set({ currentUser: normalizedUser, isAuthenticated: true, loading: false });
            return true;
        } catch (error: any) {
            set({ error: error?.message || 'Vendor registration failed.', loading: false });
            return false;
        }
    },

    logout: () => {
        // Save current cart before logout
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

        // Clear cart
        useCartStore.getState().clearCart();

        // Clear wishlist
        useWishlistStore.getState().clearWishlist();
    },

    updateProfile: async (updates) => {
        set({ loading: true, error: null });
        try {
            const response = await apiCall('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify(updates),
            });

            const updatedUser = response.data;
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
                // Verify token is still valid by calling /auth/me
                const response = await apiCall('/auth/me');
                const user = { ...response.data, role: normalizeUserRole(response.data.role) };

                set({
                    currentUser: user,
                    isAuthenticated: true,
                    authInitialized: true
                });

                // Load user's cart
                useCartStore.getState().loadCartFromStorage(user.id);

                // Load user's wishlist
                useWishlistStore.getState().loadWishlistFromUser(user);
            } catch (error) {
                // Token is invalid, clear storage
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
    fetchProductById: (id: string) => Promise<Product | null>;
    clearError: () => void;
}

export const useProductStore = create<ProductStore>((set, get) => ({
    products: mockProducts,
    filteredProducts: mockProducts,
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
            ].some((value) => value.toLowerCase().includes(normalizedTerm)))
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
            const normalizedProducts = response.data.map((product: any) => {
                const firstImage = Array.isArray(product.images) && product.images.length > 0
                    ? product.images[0]
                    : product.image || '';
                return {
                    ...product,
                    id: product.id || product._id,
                    images: Array.isArray(product.images)
                        ? product.images.map((img: string) => resolveImageUrl(img))
                        : [],
                    image: resolveImageUrl(firstImage)
                };
            });
            set({
                filteredProducts: normalizedProducts,
                loading: false
            });
        } catch (error: any) {
            // Fallback to searching through loaded backend products only
            const currentProducts = get().products.length > 0 ? get().products : [];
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

    fetchProducts: async (filters = {}) => {
        set({ loading: true, error: null });
        try {
            const queryParams = new URLSearchParams();

            Object.entries(filters).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, value.toString());
                }
            });

            const response = await apiCall(`/products?${queryParams.toString()}`);
            const normalizedProducts = response.data.map((product: any) => {
                const firstImage = Array.isArray(product.images) && product.images.length > 0
                    ? product.images[0]
                    : product.image || '';
                return {
                    ...product,
                    id: product.id || product._id,
                    images: Array.isArray(product.images)
                        ? product.images.map((img: string) => resolveImageUrl(img))
                        : [],
                    image: resolveImageUrl(firstImage)
                };
            });
            const availableProducts = normalizedProducts.length > 0 ? normalizedProducts : mockProducts;
            const activeSearch = get().searchTerm.trim().toLowerCase();
            const visibleProducts = activeSearch
                ? availableProducts.filter((product: Product) => [
                    product.name,
                    product.description,
                    product.category,
                    product.seller,
                    ...(product.tags || []),
                ].some((value) => value.toLowerCase().includes(activeSearch)))
                : availableProducts;
            set({
                products: availableProducts,
                filteredProducts: visibleProducts,
                pagination: response.pagination,
                loading: false
            });
        } catch (error: any) {
            const activeSearch = get().searchTerm.trim().toLowerCase();
            const visibleProducts = activeSearch
                ? mockProducts.filter((product) => [
                    product.name,
                    product.description,
                    product.category,
                    product.seller,
                    ...(product.tags || []),
                ].some((value) => value.toLowerCase().includes(activeSearch)))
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
            const product = response.data;
            const firstImage = Array.isArray(product.images) && product.images.length > 0
                ? product.images[0]
                : product.image || '';
            const normalizedProduct = {
                ...product,
                id: product.id || product._id,
                images: Array.isArray(product.images)
                    ? product.images.map((img: string) => resolveImageUrl(img))
                    : [],
                image: resolveImageUrl(firstImage)
            };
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

            // Update user state if user is logged in
            const { currentUser } = useUserStore.getState();
            if (currentUser) {
                // Reload user data to get updated wishlist
                try {
                    const response = await apiCall('/auth/me');
                    const updatedUser = response.data;
                    useUserStore.setState({ currentUser: updatedUser });
                } catch (error) {
                    console.error('Failed to reload user data:', error);
                }
            }
        } catch (error: any) {
            set({ error: error.message, loading: false });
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

            // Update user state if user is logged in
            const { currentUser } = useUserStore.getState();
            if (currentUser) {
                // Reload user data to get updated wishlist
                try {
                    const response = await apiCall('/auth/me');
                    const updatedUser = response.data;
                    useUserStore.setState({ currentUser: updatedUser });
                } catch (error) {
                    console.error('Failed to reload user data:', error);
                }
            }
        } catch (error: any) {
            set({ error: error.message, loading: false });
        }
    },

    isInWishlist: (productId: string) => {
        return get().items.includes(productId);
    },

    getWishlistProducts: (): Product[] => {
        const { currentUser } = useUserStore.getState();
        const allProducts = useProductStore.getState().products;
        if (currentUser && currentUser.wishlist) {
            // If wishlist is populated with Product objects
            if (currentUser.wishlist.length > 0 && typeof currentUser.wishlist[0] === 'object') {
                return currentUser.wishlist as Product[];
            }
            // If wishlist is just IDs, filter from loaded backend products
            const ids = currentUser.wishlist as string[];
            return allProducts.filter((p: Product) => ids.includes(p.id));
        }
        // Fallback to loaded backend products only
        const { items } = get();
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
    setPriceRange: (range: [number, number]) => void;
    setSelectedCategories: (categories: string[]) => void;
    setSortBy: (sortBy: string) => void;
    setRating: (rating: number) => void;
    resetFilters: () => void;
}

export const useFilterStore = create<FilterStore>((set) => ({
    priceRange: [0, 10000000],
    selectedCategories: [],
    sortBy: 'popular',
    rating: 0,

    setPriceRange: (range: [number, number]) => {
        set({ priceRange: range });
    },

    setSelectedCategories: (categories: string[]) => {
        set({ selectedCategories: categories });
    },

    setSortBy: (sortBy: string) => {
        set({ sortBy });
    },

    setRating: (rating: number) => {
        set({ rating });
    },

    resetFilters: () => {
        set({
            priceRange: [0, 10000000],
            selectedCategories: [],
            sortBy: 'popular',
            rating: 0,
        });
    },

}));
