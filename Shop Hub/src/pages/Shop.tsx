import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaFilter, FaTimes } from 'react-icons/fa';
import { useProductStore, useFilterStore } from '@/store/index';
import ProductCard from '@/components/ProductCard';
import ProductFilters from '@/components/ProductFilters';
import { sortProducts } from '@/utils/helpers';
import { SORT_OPTIONS } from '@/utils/constants';

const Shop: React.FC = () => {
    const [searchParams] = useSearchParams();
    const { filteredProducts, products, fetchProducts, fetchCategories, searchTerm, setSearchTerm } = useProductStore();
    const {
        priceRange,
        selectedCategories,
        sortBy,
        rating,
        inStockOnly,
        onSaleOnly,
        setPriceRange,
        setSelectedCategories,
        setSortBy,
        setOnSaleOnly,
        resetFilters
    } = useFilterStore();

    const [currentPage, setCurrentPage] = React.useState(1);
    const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
    const itemsPerPage = 12;

    React.useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, [fetchProducts, fetchCategories]);

    // Sync URL query parameters (?category=..., ?sort=..., ?sale=true)
    React.useEffect(() => {
        const categoryParam = searchParams.get('category');
        const sortParam = searchParams.get('sort');
        const saleParam = searchParams.get('sale');

        if (categoryParam) {
            setSelectedCategories([categoryParam]);
        }
        if (sortParam) {
            setSortBy(sortParam);
        }
        if (saleParam === 'true') {
            setOnSaleOnly(true);
        }
    }, [searchParams, setSelectedCategories, setSortBy, setOnSaleOnly]);

    React.useEffect(() => {
        if (!products || products.length === 0) return;

        const maxPrice = products.reduce((max, product) => {
            const price = typeof product.price === 'number' ? product.price : 0;
            return Math.max(max, price);
        }, 0);

        if (maxPrice > 0 && (priceRange[1] === 10000000 || priceRange[0] > maxPrice)) {
            setPriceRange([0, maxPrice]);
        }
    }, [products, priceRange, setPriceRange]);

    // Reset to page 1 when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [selectedCategories, priceRange, sortBy, rating, inStockOnly, onSaleOnly, searchTerm]);

    let filtered = filteredProducts.filter(product => {
        const priceMatch = product.price >= priceRange[0] && product.price <= priceRange[1];
        const categoryMatch =
            selectedCategories.length === 0 ||
            selectedCategories.some(cat => cat.toLowerCase() === String(product.category || '').toLowerCase());
        const ratingMatch = rating === 0 || (product.rating || 0) >= rating;
        const stockMatch = !inStockOnly || product.stock > 0;
        const saleMatch = !onSaleOnly || (product.discount && product.discount > 0);
        return priceMatch && categoryMatch && ratingMatch && stockMatch && saleMatch;
    });

    filtered = sortProducts(filtered, sortBy);

    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIdx = (currentPage - 1) * itemsPerPage;
    const displayedProducts = filtered.slice(startIdx, startIdx + itemsPerPage);

    const activeFilterCount =
        selectedCategories.length +
        (rating > 0 ? 1 : 0) +
        (inStockOnly ? 1 : 0) +
        (onSaleOnly ? 1 : 0);

    return (
        <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Curated catalog</p>
                        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                            Shop All Products
                        </h1>
                    </div>
                    {(activeFilterCount > 0 || searchTerm) && (
                        <button
                            type="button"
                            onClick={() => {
                                resetFilters();
                                setSearchTerm('');
                            }}
                            className="self-start rounded-full border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 transition hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-300"
                        >
                            Reset all filters
                        </button>
                    )}
                </div>

                <div className="grid gap-8 lg:grid-cols-4">
                    {/* Desktop Sidebar Filters */}
                    <aside className="hidden lg:block lg:col-span-1">
                        <ProductFilters />
                    </aside>

                    {/* Mobile Filter Drawer */}
                    {mobileFiltersOpen && (
                        <div className="fixed inset-0 z-[70] flex lg:hidden">
                            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileFiltersOpen(false)} />
                            <div className="relative z-10 h-full w-[85vw] max-w-xs overflow-y-auto bg-white p-4 shadow-2xl dark:bg-slate-950">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-sm font-black uppercase tracking-wider text-primary">Filter Catalog</span>
                                    <button
                                        type="button"
                                        onClick={() => setMobileFiltersOpen(false)}
                                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                        aria-label="Close filters"
                                    >
                                        <FaTimes />
                                    </button>
                                </div>
                                <ProductFilters />
                            </div>
                        </div>
                    )}

                    {/* Products Grid */}
                    <div className="lg:col-span-3">
                        {/* Toolbar */}
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setMobileFiltersOpen(true)}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
                                >
                                    <FaFilter className="text-primary" />
                                    Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                                </button>
                                <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                                    Showing <span className="font-bold text-slate-900 dark:text-white">{displayedProducts.length}</span> of{' '}
                                    <span className="font-bold text-slate-900 dark:text-white">{filtered.length}</span> products
                                </p>
                            </div>

                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                aria-label="Sort products"
                                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
                            >
                                {SORT_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Grid */}
                        {displayedProducts.length > 0 ? (
                            <>
                                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
                                    {displayedProducts.map((product, idx) => (
                                        <ProductCard key={product.id} product={product} index={idx} />
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="mt-10 flex flex-wrap justify-center gap-2">
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                            <button
                                                key={page}
                                                type="button"
                                                onClick={() => {
                                                    setCurrentPage(page);
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }}
                                                className={`h-10 min-w-[40px] rounded-xl px-3.5 text-sm font-bold transition ${currentPage === page
                                                    ? 'bg-primary text-white shadow'
                                                    : 'border border-slate-200 bg-white text-slate-700 hover:border-primary dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                                                    }`}
                                            >
                                                {page}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
                                <p className="text-xl font-black text-slate-800 dark:text-white">No matching products</p>
                                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                    Try clearing a filter or searching for another item.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => { resetFilters(); setSearchTerm(''); }}
                                    className="mt-6 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-hover"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Shop;
