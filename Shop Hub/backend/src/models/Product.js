const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'products',
    defaults: {
        images: [],
        stock: 0,
        tags: [],
        specifications: {},
        isActive: true,
        reviews: [],
        rating: 0,
        reviewCount: 0,
        soldCount: 0,
        viewCount: 0
    },
    subdocumentArrays: ['reviews'],
    relations: {
        vendor: 'users',
        'reviews.user': 'users'
    },
    beforeSave(product) {
        if (product.reviews.length > 0) {
            product.rating = product.reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / product.reviews.length;
            product.reviewCount = product.reviews.length;
        }
    },
    virtuals(product) {
        return {
            discountPercentage: product.originalPrice && product.originalPrice > product.price
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0,
            isAvailable: Boolean(product.isActive && product.stock > 0)
        };
    },
    statics: {
        getByCategory(category, limit = 10) {
            return this.find({ category, isActive: true }).sort({ rating: -1, soldCount: -1 }).limit(limit);
        },
        search(query, filters = {}) {
            const searchQuery = { isActive: true, $text: { $search: query } };
            if (filters.category) searchQuery.category = filters.category;
            if (filters.minPrice || filters.maxPrice) {
                searchQuery.price = {};
                if (filters.minPrice) searchQuery.price.$gte = filters.minPrice;
                if (filters.maxPrice) searchQuery.price.$lte = filters.maxPrice;
            }
            if (filters.rating) searchQuery.rating = { $gte: filters.rating };
            return this.find(searchQuery).sort({ soldCount: -1, rating: -1 });
        }
    }
});
