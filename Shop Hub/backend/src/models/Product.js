const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    title: {
        type: String,
        required: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    comment: {
        type: String,
        required: true,
        maxlength: [500, 'Comment cannot be more than 500 characters']
    },
    images: [{
        type: String
    }],
    verified: {
        type: Boolean,
        default: false
    },
    helpful: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        maxlength: [100, 'Name cannot be more than 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Description is required'],
        maxlength: [1000, 'Description cannot be more than 1000 characters']
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    originalPrice: {
        type: Number,
        min: [0, 'Original price cannot be negative']
    },
    discount: {
        type: Number,
        min: [0, 'Discount cannot be negative'],
        max: [100, 'Discount cannot be more than 100%']
    },
    category: {
        type: String,
        required: [true, 'Category is required']
    },
    subcategory: {
        type: String
    },
    image: {
        type: String
    },
    images: [{
        type: String
    }],
    stock: {
        type: Number,
        required: [true, 'Stock quantity is required'],
        min: [0, 'Stock cannot be negative'],
        default: 0
    },
    seller: {
        type: String,
        required: [true, 'Seller is required']
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    brand: {
        type: String
    },
    tags: [{
        type: String
    }],
    specifications: {
        type: Map,
        of: String
    },
    weight: {
        type: Number,
        min: [0, 'Weight cannot be negative']
    },
    dimensions: {
        length: Number,
        width: Number,
        height: Number
    },
    badge: {
        type: String,
        enum: ['new', 'bestseller', 'featured', 'sale', 'limited', 'top-rated', 'premium']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    reviews: [reviewSchema],
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    },
    reviewCount: {
        type: Number,
        default: 0
    },
    soldCount: {
        type: Number,
        default: 0,
        min: 0
    },
    viewCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better query performance
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, subcategory: 1 });
productSchema.index({ price: 1 });
productSchema.index({ rating: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ seller: 1 });

// Virtual for discount percentage
productSchema.virtual('discountPercentage').get(function () {
    if (this.originalPrice && this.originalPrice > this.price) {
        return Math.round(((this.originalPrice - this.price) / this.originalPrice) * 100);
    }
    return 0;
});

// Virtual for availability
productSchema.virtual('isAvailable').get(function () {
    return this.isActive && this.stock > 0;
});

// Pre-save middleware to calculate rating
productSchema.pre('save', function () {
    if (this.reviews && this.reviews.length > 0) {
        const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
        this.rating = totalRating / this.reviews.length;
        this.reviewCount = this.reviews.length;
    }
});

// Static method to get products by category
productSchema.statics.getByCategory = function (category, limit = 10) {
    return this.find({ category, isActive: true })
        .sort({ rating: -1, soldCount: -1 })
        .limit(limit);
};

// Static method to search products
productSchema.statics.search = function (query, filters = {}) {
    const searchQuery = {
        isActive: true,
        $text: { $search: query }
    };

    if (filters.category) {
        searchQuery.category = filters.category;
    }

    if (filters.minPrice || filters.maxPrice) {
        searchQuery.price = {};
        if (filters.minPrice) searchQuery.price.$gte = filters.minPrice;
        if (filters.maxPrice) searchQuery.price.$lte = filters.maxPrice;
    }

    if (filters.rating) {
        searchQuery.rating = { $gte: filters.rating };
    }

    return this.find(searchQuery, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } });
};

module.exports = mongoose.model('Product', productSchema);