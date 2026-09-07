import React from 'react';
import { useProductStore, useFilterStore } from '@/store/index';
import ProductCard from '@/components/ProductCard';
import ProductFilters from '@/components/ProductFilters';
import { sortProducts } from '@/utils/helpers';
import { SORT_OPTIONS } from '@/utils/constants';

const Shop: React.FC = () => {
    const { filteredProducts, products, fetchProducts } = useProductStore();
    const { priceRange, selectedCategories, sortBy, setPriceRange } = useFilterStore();
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 12;

    React.useEffect(() => {
        // Fetch fresh products when component mounts or user ID changes
        // This ensures newly uploaded products appear immediately
        fetchProducts();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    React.useEffect(() => {
        if (!products || products.length === 0) return;

        const maxPrice = products.reduce((max, product) => {
            const price = typeof product.price === 'number' ? product.price : 0;
            return Math.max(max, price);
        }, 0);

        if (maxPrice > 0 && (priceRange[1] === 10000000 || priceRange[1] > maxPrice || priceRange[0] > maxPrice)) {
            setPriceRange([0, maxPrice]);
        }
    }, [products, priceRange, setPriceRange]);

    // Filter products
    let filtered = filteredProducts.filter(product => {
        const priceMatch = product.price >= priceRange[0] && product.price <= priceRange[1];
        const categoryMatch = selectedCategories.length === 0 || selectedCategories.includes(product.category);
        return priceMatch && categoryMatch;
    });

    // Sort products
    filtered = sortProducts(filtered, sortBy);

    // Pagination
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const startIdx = (currentPage - 1) * itemsPerPage;
    const displayedProducts = filtered.slice(startIdx, startIdx + itemsPerPage);

    return (
        <main className="min-h-screen py-8 px-4">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-4xl font-bold mb-8">Shop All Products</h1>

                <div className="flex flex-col lg:grid lg:grid-cols-4 gap-8">
                    {/* Sidebar Filters */}
                    <div className="lg:col-span-1">
                        <ProductFilters />
                    </div>

                    {/* Products Grid */}
                    <div className="lg:col-span-3">
                        {/* Toolbar */}
                        <div className="mb-8 flex justify-between items-center flex-wrap gap-4">
                            <p className="text-gray-600">
                                Showing <span className="font-bold">{displayedProducts.length}</span> of{' '}
                                <span className="font-bold">{filtered.length}</span> products
                            </p>
                            <select
                                value={sortBy}
                                className="px-4 py-2 border rounded-lg focus:outline-none focus:border-primary"
                            >
                                {SORT_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Products Grid */}
                        {displayedProducts.length > 0 ? (
                            <>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {displayedProducts.map((product) => (
                                        <ProductCard key={product.id} product={product} />
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex justify-center gap-2 flex-wrap">
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                            <button
                                                key={page}
                                                onClick={() => {
                                                    setCurrentPage(page);
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }}
                                                className={`px-4 py-2 rounded-lg transition ${currentPage === page
                                                    ? 'bg-primary text-white'
                                                    : 'border border-gray-300 hover:border-primary'
                                                    }`}
                                            >
                                                {page}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-12">
                                <p className="text-xl text-gray-600 mb-4">No products found</p>
                                <p className="text-gray-500">Try adjusting your filters or search terms</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Shop;
