const Coupon = require('../models/Coupon');

const validateCoupon = async (req, res, next) => {
    try {
        const { code, subtotal = 0 } = req.body;
        if (!code || !String(code).trim()) {
            return res.status(400).json({ success: false, message: 'Coupon code is required' });
        }

        const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Coupon code not found' });
        }

        const result = coupon.calculateDiscount(Number(subtotal) || 0);
        if (!result.valid) {
            return res.status(400).json({ success: false, message: result.message });
        }

        res.json({
            success: true,
            data: {
                code: coupon.code,
                description: coupon.description,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                discountAmount: result.discount
            }
        });
    } catch (error) {
        next(error);
    }
};

const getFeaturedPromos = async (req, res, next) => {
    try {
        const now = new Date();
        const promos = await Coupon.find({
            isActive: true,
            isFeaturedPromo: true,
            $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
        })
            .sort({ createdAt: -1 })
            .limit(5)
            .select('code description discountType discountValue minOrderAmount expiresAt');

        res.json({ success: true, data: promos });
    } catch (error) {
        next(error);
    }
};

const listCoupons = async (req, res, next) => {
    try {
        const coupons = await Coupon.find().sort({ createdAt: -1 });
        res.json({ success: true, data: coupons });
    } catch (error) {
        next(error);
    }
};

const createCoupon = async (req, res, next) => {
    try {
        const {
            code,
            description,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscount,
            usageLimit,
            expiresAt,
            isActive,
            isFeaturedPromo
        } = req.body;

        if (!code || discountValue === undefined) {
            return res.status(400).json({ success: false, message: 'Code and discount value are required' });
        }

        const coupon = await Coupon.create({
            code: String(code).trim().toUpperCase(),
            description,
            discountType: discountType || 'percentage',
            discountValue: Number(discountValue),
            minOrderAmount: Number(minOrderAmount) || 0,
            maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
            usageLimit: usageLimit ? Number(usageLimit) : undefined,
            expiresAt: expiresAt ? new Date(expiresAt) : undefined,
            isActive: isActive !== false,
            isFeaturedPromo: Boolean(isFeaturedPromo)
        });

        res.status(201).json({ success: true, message: 'Coupon created', data: coupon });
    } catch (error) {
        next(error);
    }
};

const updateCoupon = async (req, res, next) => {
    try {
        const updates = { ...req.body };
        if (updates.code) updates.code = String(updates.code).trim().toUpperCase();
        const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
        res.json({ success: true, data: coupon });
    } catch (error) {
        next(error);
    }
};

const deleteCoupon = async (req, res, next) => {
    try {
        const coupon = await Coupon.findByIdAndDelete(req.params.id);
        if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
        res.json({ success: true, message: 'Coupon deleted' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    validateCoupon,
    getFeaturedPromos,
    listCoupons,
    createCoupon,
    updateCoupon,
    deleteCoupon
};
