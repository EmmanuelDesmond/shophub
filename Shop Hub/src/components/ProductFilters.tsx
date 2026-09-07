import React from 'react';
import { useFilterStore } from '@/store/index';
import { mockCategories } from '@/mock/data';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';

const ProductFilters: React.FC = () => {
    const { priceRange, selectedCategories, rating, setPriceRange, setSelectedCategories, setRating, resetFilters } = useFilterStore();
    const [expandedSections, setExpandedSections] = React.useState({
        category: true,
        price: true,
        rating: true,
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
        <div className="bg-white rounded-lg shadow p-4 h-fit sticky top-24">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Filters</h3>
                <button
                    onClick={resetFilters}
                    className="text-primary text-sm hover:underline transition"
                >
                    Clear All
                </button>
            </div>

            {/* Categories */}
            <div className="mb-6 border-b pb-4">
                <button
                    onClick={() => toggleSection('category')}
                    className="w-full flex justify-between items-center font-semibold mb-3 hover:text-primary transition"
                >
                    <span>Categories</span>
                    {expandedSections.category ? <FaChevronUp /> : <FaChevronDown />}
                </button>
                {expandedSections.category && (
                    <div className="space-y-2">
                        {mockCategories.map(category => (
                            <label key={category.id} className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(category.name)}
                                    onChange={() => handleCategoryChange(category.name)}
                                    className="w-4 h-4 accent-primary"
                                />
                                <span className="text-sm text-gray-700 group-hover:text-primary transition">
                                    {category.name}
                                </span>
                            </label>
                        ))}
                    </div>
                )}
            </div>


            {/* Price Range */}
            <div className="mb-6 border-b pb-4">
                <button
                    onClick={() => toggleSection('price')}
                    className="w-full flex justify-between items-center font-semibold mb-3 hover:text-primary transition"
                >
                    <span>Price</span>
                    {expandedSections.price ? <FaChevronUp /> : <FaChevronDown />}
                </button>
                {expandedSections.price && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-sm text-gray-700">
                                Min
                                <input
                                    type="number"
                                    min={0}
                                    value={priceRange[0]}
                                    onChange={(e) => setPriceRange([Math.max(0, Number(e.target.value)), priceRange[1]])}
                                    className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-primary focus:ring-primary"
                                />
                            </label>
                            <label className="block text-sm text-gray-700">
                                Max
                                <input
                                    type="number"
                                    min={0}
                                    value={priceRange[1]}
                                    onChange={(e) => {
                                        const nextMax = Math.max(priceRange[0], Number(e.target.value));
                                        setPriceRange([priceRange[0], nextMax]);
                                    }}
                                    className="mt-1 w-full rounded-lg border-gray-300 shadow-sm focus:border-primary focus:ring-primary"
                                />
                            </label>
                        </div>
                        <p className="text-xs text-gray-500">
                            Showing products priced between ₦{priceRange[0].toLocaleString()} and ₦{priceRange[1].toLocaleString()}.
                        </p>
                    </div>
                )}
            </div>

            {/* Rating */}
            <div className="mb-6">
                <button
                    onClick={() => toggleSection('rating')}
                    className="w-full flex justify-between items-center font-semibold mb-3 hover:text-primary transition"
                >
                    <span>Rating</span>
                    {expandedSections.rating ? <FaChevronUp /> : <FaChevronDown />}
                </button>
                {expandedSections.rating && (
                    <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map(r => (
                            <label key={r} className="flex items-center gap-2 cursor-pointer group">
                                <input
                                    type="radio"
                                    name="rating"
                                    checked={rating === r}
                                    onChange={() => setRating(r)}
                                    className="w-4 h-4 accent-primary"
                                />
                                <span className="text-sm text-gray-700 group-hover:text-primary transition">
                                    {'⭐'.repeat(r)} ({r} Stars)
                                </span>
                            </label>
                        ))}
                        {rating > 0 && (
                            <button
                                onClick={() => setRating(0)}
                                className="text-sm text-primary hover:underline"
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
