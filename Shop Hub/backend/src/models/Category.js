const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'categories',
    defaults: {
        icon: '📦',
        subcategories: [],
        isActive: true,
        sortOrder: 0,
        productCount: 0
    },
    beforeSave(category) {
        if (!category.slug && category.name) {
            category.slug = category.name.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        }
    },
    statics: {
        getActive() {
            return this.find({ isActive: true })
                .sort({ sortOrder: 1, name: 1 })
                .select('name slug icon image subcategories productCount');
        },
        getWithSubcategories() {
            return this.find({ isActive: true, parentCategory: null })
                .sort({ sortOrder: 1, name: 1 });
        },
        async updateProductCount(categoryId) {
            const Product = require('./Product');
            const category = await this.findById(categoryId);
            if (!category) return null;
            category.productCount = await Product.countDocuments({ category: category.name, isActive: true });
            await category.save();
            return category;
        }
    }
});
