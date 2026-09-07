import React from 'react';
import { FaSearch, FaShoppingCart, FaUser, FaHeart, FaSignOutAlt, FaBars, FaTimes, FaSun, FaMoon } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import { useProductStore, useCartStore, useUserStore } from '@/store/index';
import { useTheme } from '@/contexts/ThemeContext';
import { mockCategories } from '@/mock/data';
import SettingsBar from '@/components/SettingsBar';

const Header: React.FC = () => {
    const { searchTerm, setSearchTerm } = useProductStore();
    const { getTotalItems } = useCartStore();
    const { currentUser, logout } = useUserStore();
    const { theme, toggleTheme } = useTheme();
    const cartCount = getTotalItems();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
    const [activeMobileTab, setActiveMobileTab] = React.useState<'menu' | 'categories'>('menu');
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        setIsMobileMenuOpen(false);
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
        setActiveMobileTab('menu');
    };

    const handleSearch = () => {
        navigate('/shop');
    };

    return (
        <header className="fixed top-0 left-0 right-0 bg-white dark:bg-slate-950 backdrop-blur-xl border-b border-gray-200/90 dark:border-gray-800/90 shadow-lg z-50">
            <div className="hidden md:block">
                <SettingsBar />
            </div>

            {/* Main Header */}
            <div className="max-w-7xl mx-auto px-4 py-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    {/* Logo */}
                    <Link
                        to="/"
                        className="flex items-center gap-2 -ml-8"
                        onClick={closeMobileMenu}
                    >
                        <img
                            src="/logo.png"
                            alt="ShopHub Logo"
                            className="h-12 w-auto md:h-16"
                        />
                        <span className="text-2xl md:text-3xl font-bold text-primary">ShopHub</span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-8">
                        <Link
                            to="/"
                            className="text-gray-700 hover:text-primary transition-colors font-medium"
                        >
                            Home
                        </Link>
                        <Link
                            to="/shop"
                            className="text-gray-700 hover:text-primary transition-colors font-medium"
                        >
                            Shop
                        </Link>
                        <Link
                            to="/wishlist"
                            className="text-gray-700 hover:text-primary transition-colors font-medium"
                        >
                            Wishlist
                        </Link>
                    </nav>

                    {/* Search Bar */}
                    <div className="flex-1 min-w-xs md:min-w-96 max-w-md">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search products..."
                                className="w-full px-4 py-3 pr-12 rounded-full border border-gray-300 bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:border-primary shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-400"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button
                                onClick={handleSearch}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-primary"
                            >
                                <FaSearch size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Desktop Actions */}
                    <div className="hidden md:flex items-center gap-6">
                        <Link
                            to="/wishlist"
                            className="flex flex-col items-center gap-1 hover:text-primary transition"
                            title="Wishlist"
                        >
                            <FaHeart size={24} />
                            <span className="text-xs">Wishlist</span>
                        </Link>

                        {currentUser ? (
                            <div className="flex items-center gap-4">
                                <div className="flex flex-col items-center gap-1">
                                    <FaUser size={24} className="text-primary" />
                                    <span className="text-xs text-primary font-medium">
                                        {currentUser.name}
                                    </span>
                                </div>
                                {String(currentUser.role).toUpperCase() === 'ADMIN' && (
                                    <Link
                                        to="/admin/dashboard"
                                        className="flex flex-col items-center gap-1 hover:text-primary transition"
                                        title="Admin Dashboard"
                                    >
                                        <FaUser size={20} />
                                        <span className="text-xs">Admin</span>
                                    </Link>
                                )}
                                {String(currentUser.role).toUpperCase() === 'VENDOR' && (
                                    <Link
                                        to="/vendor/dashboard"
                                        className="flex flex-col items-center gap-1 hover:text-primary transition"
                                        title="Vendor Dashboard"
                                    >
                                        <FaUser size={20} />
                                        <span className="text-xs">Dashboard</span>
                                    </Link>
                                )}
                                <button
                                    onClick={handleLogout}
                                    className="flex flex-col items-center gap-1 hover:text-danger transition text-gray-600"
                                    title="Logout"
                                >
                                    <FaSignOutAlt size={20} />
                                    <span className="text-xs">Logout</span>
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="flex flex-col items-center gap-1 hover:text-primary transition"
                                title="Login"
                            >
                                <FaUser size={24} />
                                <span className="text-xs">Login</span>
                            </Link>
                        )}

                        <button
                            onClick={toggleTheme}
                            className="flex flex-col items-center gap-1 hover:text-primary transition"
                            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                        >
                            {theme === 'light' ? <FaMoon size={24} /> : <FaSun size={24} />}
                            <span className="text-xs">{theme === 'light' ? 'Dark' : 'Light'}</span>
                        </button>

                        <Link
                            to="/cart"
                            className="flex flex-col items-center gap-1 relative hover:text-primary transition"
                            title="Cart"
                        >
                            <FaShoppingCart size={24} />
                            {cartCount > 0 && (
                                <span className="absolute -top-2 -right-2 bg-danger text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                    {cartCount}
                                </span>
                            )}
                            <span className="text-xs">Cart</span>
                        </Link>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="md:hidden p-2 text-gray-700 hover:text-primary transition-colors"
                        aria-label="Toggle mobile menu"
                    >
                        {isMobileMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
                    </button>
                </div>

                <div className="relative">
                    <div
                        className={`fixed inset-0 bg-black bg-opacity-85 transition-opacity duration-300 z-40 md:hidden ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                        onClick={closeMobileMenu}
                    />
                    <div
                        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-gray-950 shadow-2xl z-50 transform transition-transform duration-300 md:hidden ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
                    >
                        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-800">
                            <div>
                                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Menu</p>
                                <h2 className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">ShopHub</h2>
                            </div>
                            <button
                                onClick={closeMobileMenu}
                                className="p-2 rounded-full bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-800 transition"
                                aria-label="Close mobile menu"
                            >
                                <FaTimes size={20} />
                            </button>
                        </div>

                        <div className="px-4 pt-4">
                            <div className="grid grid-cols-2 gap-2 rounded-full bg-gray-100 dark:bg-gray-900 p-1">
                                <button
                                    className={`rounded-full py-2 text-sm font-semibold transition ${activeMobileTab === 'menu' ? 'bg-white dark:bg-gray-950 text-primary shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:text-primary'}`}
                                    onClick={() => setActiveMobileTab('menu')}
                                >
                                    MAIN MENU
                                </button>
                                <button
                                    className={`rounded-full py-2 text-sm font-semibold transition ${activeMobileTab === 'categories' ? 'bg-white dark:bg-gray-950 text-primary shadow-sm' : 'text-gray-600 dark:text-gray-300 hover:text-primary'}`}
                                    onClick={() => setActiveMobileTab('categories')}
                                >
                                    CATEGORIES
                                </button>
                            </div>
                        </div>

                        <div className="px-4 py-4">
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search products..."
                                    className="w-full px-4 py-3 pr-12 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-primary transition"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                <button
                                    onClick={handleSearch}
                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-300 hover:text-primary transition"
                                >
                                    <FaSearch size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="px-4">
                            <SettingsBar className="-mx-4" />
                        </div>

                        <div className="px-4 pb-6">
                            {activeMobileTab === 'menu' ? (
                                <nav className="space-y-2">
                                    <Link
                                        to="/"
                                        onClick={closeMobileMenu}
                                        className="block rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary transition"
                                    >
                                        Home
                                    </Link>
                                    <Link
                                        to="/shop"
                                        onClick={closeMobileMenu}
                                        className="block rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary transition"
                                    >
                                        Shop
                                    </Link>
                                    <Link
                                        to="/wishlist"
                                        onClick={closeMobileMenu}
                                        className="block rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary transition"
                                    >
                                        Wishlist
                                    </Link>
                                    {currentUser ? (
                                        <button
                                            onClick={handleLogout}
                                            className="w-full text-left rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-danger transition"
                                        >
                                            Logout
                                        </button>
                                    ) : (
                                        <Link
                                            to="/login"
                                            onClick={closeMobileMenu}
                                            className="block rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary transition"
                                        >
                                            Login
                                        </Link>
                                    )}
                                </nav>
                            ) : (
                                <div className="space-y-2">
                                    {mockCategories.map((category) => (
                                        <button
                                            key={category.name}
                                            type="button"
                                            className="w-full text-left rounded-2xl px-4 py-3 text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary transition"
                                        >
                                            {category.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="px-4 pb-6 border-t border-gray-200 dark:border-gray-800">
                            <div className="grid grid-cols-2 gap-3">
                                <Link
                                    to="/cart"
                                    onClick={closeMobileMenu}
                                    className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 dark:border-gray-800 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-900 transition"
                                >
                                    <FaShoppingCart size={18} /> Cart
                                </Link>
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 dark:border-gray-800 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-900 transition"
                                >
                                    {theme === 'light' ? <FaMoon size={18} /> : <FaSun size={18} />}
                                    {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
