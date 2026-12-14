const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Coupon code is required'],
        unique: true,
        uppercase: true,
        trim: true,
        maxlength: [32, 'Coupon code cannot exceed 32 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [200, 'Description cannot exceed 200 characters']
    },
    discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        default: 'percentage'
    },
    discountValue: {
        type: Number,
        required: [true, 'Discount value is required'],
        min: [0, 'Discount value cannot be negative']
    },
    minOrderAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    maxDiscount: {
        type: Number,
        min: 0
    },
    usageLimit: {
        type: Number,
        min: 1
    },
    usedCount: {
        type: Number,
        default: 0,
        min: 0
    },
    expiresAt: {
        type: Date
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isFeaturedPromo: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

couponSchema.methods.calculateDiscount = function (subtotal) {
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

    let discount = 0;
    if (this.discountType === 'percentage') {
        discount = (subtotal * this.discountValue) / 100;
        if (this.maxDiscount && discount > this.maxDiscount) {
            discount = this.maxDiscount;
        }
    } else {
        discount = Math.min(subtotal, this.discountValue);
    }

    return {
        valid: true,
        discount: Math.round(discount * 100) / 100
    };
};

module.exports = mongoose.model('Coupon', couponSchema);
