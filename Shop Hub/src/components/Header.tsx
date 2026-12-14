import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FaSearch, FaShoppingCart, FaUser, FaHeart, FaSignOutAlt, FaBars, FaTimes, FaSun, FaMoon, FaStore, FaShieldAlt, FaHeadset } from 'react-icons/fa';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useProductStore, useCartStore, useUserStore, useWishlistStore, useFilterStore } from '@/store/index';
import { useTheme } from '@/contexts/ThemeContext';
import SettingsBar from '@/components/SettingsBar';
import BrandLogo from '@/components/BrandLogo';

const Header: React.FC = () => {
    const { searchTerm, setSearchTerm, categories, fetchCategories } = useProductStore();
    const { setSelectedCategories } = useFilterStore();
    const { getTotalItems } = useCartStore();
    const { items: wishlistItems } = useWishlistStore();
    const { currentUser, logout } = useUserStore();
    const { theme, toggleTheme } = useTheme();
    const cartCount = getTotalItems();
    const wishlistCount = wishlistItems.length;
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
    const [activeMobileTab, setActiveMobileTab] = React.useState<'menu' | 'categories'>('menu');
    const navigate = useNavigate();
    const location = useLocation();

    React.useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    React.useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isMobileMenuOpen]);

    const handleLogout = () => {
        logout();
        setIsMobileMenuOpen(false);
        navigate('/');
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
        setActiveMobileTab('menu');
    };

    const handleSearchSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        closeMobileMenu();
        navigate('/shop');
    };

    const handleCategorySelect = (categoryName: string) => {
        setSelectedCategories([categoryName]);
        closeMobileMenu();
        navigate(`/shop?category=${encodeURIComponent(categoryName)}`);
    };

    const role = String(currentUser?.role || '').toUpperCase();
    const isActiveLink = (path: string) => location.pathname === path;

    return (
        <>
            <header className="fixed top-0 left-0 right-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-sm transition-colors duration-300 dark:border-slate-800/80 dark:bg-slate-950/95">
                <SettingsBar />

                {/* Main Header */}
                <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between gap-3 md:gap-6">
                        {/* Brand Logo */}
                        <Link
                            to="/"
                            className="flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
                            onClick={closeMobileMenu}
                            aria-label="Baya Home"
                        >
                            <BrandLogo size="md" />
                        </Link>

                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
                            {[
                                { to: '/', label: 'Home' },
                                { to: '/shop', label: 'Shop' },
                                { to: '/wishlist', label: 'Wishlist' },
                                { to: '/support', label: 'Support' },
                            ].map((link) => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    className={`relative py-1 text-sm font-semibold transition-colors ${isActiveLink(link.to)
                                        ? 'text-primary'
                                        : 'text-slate-600 hover:text-primary dark:text-slate-300 dark:hover:text-primary-dark'
                                        }`}
                                >
                                    {link.label}
                                    {isActiveLink(link.to) && (
                                        <motion.span
                                            layoutId="header-active-pill"
                                            className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-primary"
                                        />
                                    )}
                                </Link>
                            ))}
                        </nav>

                        {/* Desktop Search Bar */}
                        <form onSubmit={handleSearchSubmit} className="hidden md:block flex-1 max-w-md">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search electronics, fashion, gear..."
                                    aria-label="Search products"
                                    className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 pr-11 text-sm text-slate-900 placeholder-slate-400 transition focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                <button
                                    type="submit"
                                    aria-label="Submit search"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-primary"
                                >
                                    <FaSearch size={16} />
                                </button>
                            </div>
                        </form>

                        {/* Desktop Actions */}
                        <div className="hidden md:flex items-center gap-3 lg:gap-4">
                            <Link
                                to="/wishlist"
                                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800"
                                title="Wishlist"
                                aria-label="Wishlist"
                            >
                                <FaHeart size={18} />
                                {wishlistCount > 0 && (
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white"
                                    >
                                        {wishlistCount}
                                    </motion.span>
                                )}
                            </Link>

                            <motion.button
                                whileTap={{ scale: 0.9, rotate: 15 }}
                                type="button"
                                onClick={toggleTheme}
                                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800"
                                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                                aria-label="Toggle color theme"
                            >
                                {theme === 'light' ? <FaMoon size={17} /> : <FaSun size={18} className="text-amber-400" />}
                            </motion.button>

                            <Link
                                to="/cart"
                                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800"
                                title="Cart"
                                aria-label="Shopping cart"
                            >
                                <FaShoppingCart size={18} />
                                {cartCount > 0 && (
                                    <motion.span
                                        key={cartCount}
                                        initial={{ scale: 0.7 }}
                                        animate={{ scale: 1 }}
                                        className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white shadow"
                                    >
                                        {cartCount}
                                    </motion.span>
                                )}
                            </Link>

                            {currentUser ? (
                                <div className="flex items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-800">
                                    {role === 'ADMIN' && (
                                        <Link
                                            to="/admin/dashboard"
                                            className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-lime-accent transition hover:opacity-90"
                                        >
                                            <FaShieldAlt size={12} /> Admin
                                        </Link>
                                    )}
                                    {role === 'VENDOR' && (
                                        <Link
                                            to="/vendor/dashboard"
                                            className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-lime-accent transition hover:opacity-90"
                                        >
                                            <FaStore size={12} /> Store
                                        </Link>
                                    )}
                                    {role === 'CUSTOMER' && (
                                        <Link
                                            to="/account"
                                            className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-orange-50 hover:text-primary dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                                        >
                                            <FaUser size={11} className="text-primary" />
                                            <span className="max-w-[90px] truncate">{currentUser.firstName || currentUser.name.split(' ')[0]}</span>
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-danger dark:text-slate-400 dark:hover:bg-red-950/40"
                                        title="Logout"
                                        aria-label="Logout"
                                    >
                                        <FaSignOutAlt size={15} />
                                    </button>
                                </div>
                            ) : (
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-primary-hover"
                                >
                                    <FaUser size={12} /> Sign In
                                </Link>
                            )}
                        </div>

                        {/* Mobile Quick Actions */}
                        <div className="flex items-center gap-1.5 md:hidden">
                            <button
                                type="button"
                                onClick={toggleTheme}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 dark:text-slate-300"
                                aria-label="Toggle theme"
                            >
                                {theme === 'light' ? <FaMoon size={16} /> : <FaSun size={17} className="text-amber-400" />}
                            </button>
                            <Link
                                to="/cart"
                                className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-700 dark:text-slate-200"
                                aria-label="Cart"
                            >
                                <FaShoppingCart size={18} />
                                {cartCount > 0 && (
                                    <span className="absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                            <button
                                type="button"
                                onClick={() => setIsMobileMenuOpen(true)}
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
                                aria-label="Open mobile menu"
                            >
                                <FaBars size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Mobile Compact Search Bar */}
                    <form onSubmit={handleSearchSubmit} className="mt-2 md:hidden">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search products on Baya..."
                                aria-label="Search products"
                                className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:border-primary focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button
                                type="submit"
                                aria-label="Search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                            >
                                <FaSearch size={15} />
                            </button>
                        </div>
                    </form>
                </div>
            </header>

            {/* Mobile Slide-Over Drawer (Rendered outside <header> so it is ALWAYS above SettingsBar & AI button) */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <div className="fixed inset-0 z-[120] md:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
                            onClick={closeMobileMenu}
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
                            className="fixed top-0 right-0 z-[130] flex h-[100dvh] w-[88vw] max-w-sm flex-col bg-white shadow-2xl dark:bg-slate-950"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <BrandLogo size="sm" />
                                </div>
                                <button
                                    type="button"
                                    onClick={closeMobileMenu}
                                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                    aria-label="Close mobile menu"
                                >
                                    <FaTimes size={18} />
                                </button>
                            </div>

                            <div className="px-4 pt-4">
                                <div className="grid grid-cols-2 gap-1.5 rounded-full bg-slate-100 p-1 dark:bg-slate-900">
                                    <button
                                        type="button"
                                        className={`rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${activeMobileTab === 'menu' ? 'bg-white text-primary shadow-sm dark:bg-slate-800' : 'text-slate-600 dark:text-slate-400'}`}
                                        onClick={() => setActiveMobileTab('menu')}
                                    >
                                        Menu
                                    </button>
                                    <button
                                        type="button"
                                        className={`rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${activeMobileTab === 'categories' ? 'bg-white text-primary shadow-sm dark:bg-slate-800' : 'text-slate-600 dark:text-slate-400'}`}
                                        onClick={() => setActiveMobileTab('categories')}
                                    >
                                        Categories
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto px-4 py-4">
                                {activeMobileTab === 'menu' ? (
                                    <nav className="space-y-2">
                                        {[
                                            { to: '/', label: 'Home' },
                                            { to: '/shop', label: 'Shop All Products' },
                                        ].map((item, idx) => (
                                            <motion.div
                                                key={item.to}
                                                initial={{ opacity: 0, x: 16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.04 }}
                                            >
                                                <Link to={item.to} onClick={closeMobileMenu} className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-orange-50 hover:text-primary dark:bg-slate-900 dark:text-slate-200">
                                                    {item.label}
                                                </Link>
                                            </motion.div>
                                        ))}

                                        <Link to="/wishlist" onClick={closeMobileMenu} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-orange-50 hover:text-primary dark:bg-slate-900 dark:text-slate-200">
                                            <span>Wishlist</span>
                                            {wishlistCount > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">{wishlistCount}</span>}
                                        </Link>
                                        <Link to="/support" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-orange-50 hover:text-primary dark:bg-slate-900 dark:text-slate-200">
                                            <FaHeadset className="text-primary" /> Help &amp; Support
                                        </Link>

                                        {currentUser ? (
                                            <>
                                                {role === 'ADMIN' && (
                                                    <Link to="/admin/dashboard" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-bold text-lime-accent">
                                                        <FaShieldAlt /> Admin Dashboard
                                                    </Link>
                                                )}
                                                {role === 'VENDOR' && (
                                                    <Link to="/vendor/dashboard" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-bold text-lime-accent">
                                                        <FaStore /> Vendor Dashboard
                                                    </Link>
                                                )}
                                                {role === 'CUSTOMER' && (
                                                    <Link to="/account" onClick={closeMobileMenu} className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                                        <FaUser className="text-primary" /> My Account &amp; Orders
                                                    </Link>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={handleLogout}
                                                    className="w-full rounded-2xl bg-red-50 px-4 py-3 text-left text-sm font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400"
                                                >
                                                    Sign Out ({currentUser.name})
                                                </button>
                                            </>
                                        ) : (
                                            <div className="space-y-2 pt-2">
                                                <Link to="/login" onClick={closeMobileMenu} className="block rounded-2xl bg-primary px-4 py-3 text-center text-sm font-bold text-white shadow-sm">
                                                    Sign In
                                                </Link>
                                                <Link to="/register" onClick={closeMobileMenu} className="block rounded-2xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-200">
                                                    Create Account
                                                </Link>
                                            </div>
                                        )}
                                    </nav>
                                ) : (
                                    <div className="space-y-2">
                                        {categories.map((category) => (
                                            <button
                                                key={category.id || category.name}
                                                type="button"
                                                onClick={() => handleCategorySelect(category.name)}
                                                className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-orange-50 hover:text-primary dark:bg-slate-900 dark:text-slate-200"
                                            >
                                                <span>{category.icon} {category.name}</span>
                                                <span className="text-xs text-slate-400">Browse →</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-slate-200 p-4 dark:border-slate-800">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <Link
                                        to="/cart"
                                        onClick={closeMobileMenu}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-800 dark:text-slate-200"
                                    >
                                        <FaShoppingCart /> Cart ({cartCount})
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={toggleTheme}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-800 dark:text-slate-200"
                                    >
                                        {theme === 'light' ? <FaMoon /> : <FaSun className="text-amber-400" />}
                                        {theme === 'light' ? 'Dark' : 'Light'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
};

export default Header;
