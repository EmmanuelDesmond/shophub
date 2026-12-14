const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Category name is required'],
        unique: true,
        trim: true,
        maxlength: [50, 'Name cannot be more than 50 characters']
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true,
        trim: true
    },
    description: {
        type: String,
        maxlength: [200, 'Description cannot be more than 200 characters']
    },
    icon: {
        type: String,
        default: '📦'
    },
    image: {
        type: String
    },
    subcategories: [{
        type: String
    }],
    parentCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    sortOrder: {
        type: Number,
        default: 0
    },
    productCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes
// Note: name and slug already have unique indexes from schema
categorySchema.index({ parentCategory: 1 });
categorySchema.index({ sortOrder: 1 });

// Pre-save middleware to generate slug
categorySchema.pre('save', function() {
    if (this.isModified('name') && !this.slug) {
        this.slug = this.name
            .toLowerCase()
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }
});

// Virtual for full path (for nested categories)
categorySchema.virtual('path').get(async function() {
    if (!this.parentCategory) return `/${this.slug}`;

    const parent = await this.constructor.findById(this.parentCategory);
    return parent ? `${parent.path}/${this.slug}` : `/${this.slug}`;
});

// Static method to get active categories
categorySchema.statics.getActive = function() {
    return this.find({ isActive: true })
        .sort({ sortOrder: 1, name: 1 })
        .select('name slug icon image subcategories productCount');
};

// Static method to get category with subcategories
categorySchema.statics.getWithSubcategories = function() {
    return this.find({ isActive: true, parentCategory: null })
        .populate({
            path: 'subcategories',
            match: { isActive: true },
            select: 'name slug image'
        })
        .sort({ sortOrder: 1, name: 1 });
};

// Static method to update product count
categorySchema.statics.updateProductCount = async function(categoryId) {
    const Product = mongoose.model('Product');
    const count = await Product.countDocuments({
        category: categoryId,
        isActive: true
    });

    return this.findByIdAndUpdate(categoryId, { productCount: count });
};

module.exports = mongoose.model('Category', categorySchema);