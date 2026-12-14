import React from 'react';
import { useFilterStore, useProductStore } from '@/store/index';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';

const ProductFilters: React.FC = () => {
    const { categories } = useProductStore();
    const {
        priceRange,
        selectedCategories,
        rating,
        inStockOnly,
        onSaleOnly,
        setPriceRange,
        setSelectedCategories,
        setRating,
        setInStockOnly,
        setOnSaleOnly,
        resetFilters
    } = useFilterStore();

    const [expandedSections, setExpandedSections] = React.useState({
        category: true,
        price: true,
        rating: true,
        availability: true,
    });

    const toggleSection = (section: keyof typeof expandedSections) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section],
        }));
    };

    const handleCategoryChange = (categoryName: string) => {
        setSelectedCategories(
            selectedCategories.includes(categoryName)
                ? selectedCategories.filter(c => c !== categoryName)
                : [...selectedCategories, categoryName]
        );
    };

    return (
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-28">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Filters</h3>
                <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                >
                    Clear All
                </button>
            </div>

            {/* Categories */}
            <div className="mb-5 border-b border-slate-100 pb-4 dark:border-slate-800">
                <button
                    type="button"
                    onClick={() => toggleSection('category')}
                    className="mb-3 flex w-full items-center justify-between text-sm font-bold text-slate-800 hover:text-primary dark:text-slate-200"
                >
                    <span>Categories</span>
                    {expandedSections.category ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                </button>
                {expandedSections.category && (
                    <div className="space-y-2">
                        {categories.map(category => (
                            <label key={category.id || category.name} className="group flex cursor-pointer items-center gap-2.5">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(category.name)}
                                    onChange={() => handleCategoryChange(category.name)}
                                    className="h-4 w-4 rounded accent-primary"
                                />
                                <span className="text-sm text-slate-600 transition group-hover:text-primary dark:text-slate-300">
                                    {category.name}
                                </span>
                            </label>
                        ))}
                    </div>
                )}
            </div>

            {/* Availability & Deals */}
            <div className="mb-5 border-b border-slate-100 pb-4 dark:border-slate-800">
                <button
                    type="button"
                    onClick={() => toggleSection('availability')}
                    className="mb-3 flex w-full items-center justify-between text-sm font-bold text-slate-800 hover:text-primary dark:text-slate-200"
                >
                    <span>Deals & Stock</span>
                    {expandedSections.availability ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                </button>
                {expandedSections.availability && (
                    <div className="space-y-2.5">
                        <label className="flex cursor-pointer items-center gap-2.5">
                            <input
                                type="checkbox"
                                checked={inStockOnly}
                                onChange={(e) => setInStockOnly(e.target.checked)}
                                className="h-4 w-4 rounded accent-primary"
                            />
                            <span className="text-sm text-slate-600 dark:text-slate-300">In Stock Only</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5">
                            <input
                                type="checkbox"
                                checked={onSaleOnly}
                                onChange={(e) => setOnSaleOnly(e.target.checked)}
                                className="h-4 w-4 rounded accent-primary"
                            />
                            <span className="text-sm text-slate-600 dark:text-slate-300">On Sale / Discounted</span>
                        </label>
                    </div>
                )}
            </div>

            {/* Price Range */}
            <div className="mb-5 border-b border-slate-100 pb-4 dark:border-slate-800">
                <button
                    type="button"
                    onClick={() => toggleSection('price')}
                    className="mb-3 flex w-full items-center justify-between text-sm font-bold text-slate-800 hover:text-primary dark:text-slate-200"
                >
                    <span>Price Range</span>
                    {expandedSections.price ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                </button>
                {expandedSections.price && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Min (₦)
                                <input
                                    type="number"
                                    min={0}
                                    value={priceRange[0]}
                                    onChange={(e) => setPriceRange([Math.max(0, Number(e.target.value)), priceRange[1]])}
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </label>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Max (₦)
                                <input
                                    type="number"
                                    min={0}
                                    value={priceRange[1]}
                                    onChange={(e) => {
                                        const nextMax = Math.max(priceRange[0], Number(e.target.value));
                                        setPriceRange([priceRange[0], nextMax]);
                                    }}
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </label>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            ₦{priceRange[0].toLocaleString()} – ₦{priceRange[1].toLocaleString()}
                        </p>
                    </div>
                )}
            </div>

            {/* Rating */}
            <div>
                <button
                    type="button"
                    onClick={() => toggleSection('rating')}
                    className="mb-3 flex w-full items-center justify-between text-sm font-bold text-slate-800 hover:text-primary dark:text-slate-200"
                >
                    <span>Minimum Rating</span>
                    {expandedSections.rating ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                </button>
                {expandedSections.rating && (
                    <div className="space-y-2">
                        {[4, 3, 2, 1].map(r => (
                            <label key={r} className="group flex cursor-pointer items-center gap-2">
                                <input
                                    type="radio"
                                    name="rating"
                                    checked={rating === r}
                                    onChange={() => setRating(r)}
                                    className="h-4 w-4 accent-primary"
                                />
                                <span className="text-sm text-slate-600 transition group-hover:text-primary dark:text-slate-300">
                                    {'★'.repeat(r)}{'☆'.repeat(5 - r)} & up
                                </span>
                            </label>
                        ))}
                        {rating > 0 && (
                            <button
                                type="button"
                                onClick={() => setRating(0)}
                                className="text-xs font-semibold text-primary hover:underline"
                            >
                                Clear Rating
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProductFilters;
