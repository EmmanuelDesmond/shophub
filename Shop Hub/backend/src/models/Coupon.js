const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'coupons',
    defaults: {
        discountType: 'percentage',
        minOrderAmount: 0,
        usedCount: 0,
        isActive: true,
        isFeaturedPromo: false
    },
    beforeSave(coupon) {
        if (coupon.code) coupon.code = String(coupon.code).trim().toUpperCase();
    },
    methods: {
        calculateDiscount(subtotal) {
            if (!this.isActive) return { valid: false, message: 'This coupon is inactive' };
            if (this.expiresAt && new Date(this.expiresAt) < new Date()) {
                return { valid: false, message: 'This coupon has expired' };
            }
            if (this.usageLimit && this.usedCount >= this.usageLimit) {
                return { valid: false, message: 'This coupon has reached its usage limit' };
            }
            if (subtotal < (this.minOrderAmount || 0)) {
                return {
                    valid: false,
                    message: `Minimum order of ₦${Number(this.minOrderAmount).toLocaleString()} required`
                };
            }

            let discount = this.discountType === 'percentage'
                ? (subtotal * this.discountValue) / 100
                : Math.min(subtotal, this.discountValue);
            if (this.discountType === 'percentage' && this.maxDiscount && discount > this.maxDiscount) {
                discount = this.maxDiscount;
            }

            return { valid: true, discount: Math.round(discount * 100) / 100 };
        }
    }
});
