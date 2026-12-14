const mongoose = require('mongoose');

const storeSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        unique: true,
        default: 'default'
    },
    storeName: {
        type: String,
        default: 'ShopHub',
        trim: true
    },
    tagline: {
        type: String,
        default: 'Your global marketplace for quality products'
    },
    supportEmail: {
        type: String,
        default: 'shophub2006@gmail.com'
    },
    supportPhone: {
        type: String,
        default: '+234 912-093-5154'
    },
    address: {
        type: String,
        default: 'Abia State, Nigeria'
    },
    currency: {
        type: String,
        default: 'NGN'
    },
    taxRate: {
        type: Number,
        default: 0.08,
        min: 0,
        max: 1
    },
    freeShippingThreshold: {
        type: Number,
        default: 50000,
        min: 0
    },
    standardShippingCost: {
        type: Number,
        default: 2500,
        min: 0
    },
    expressShippingCost: {
        type: Number,
        default: 5000,
        min: 0
    },
    overnightShippingCost: {
        type: Number,
        default: 10000,
        min: 0
    },
    platformCommissionRate: {
        type: Number,
        default: 0.05,
        min: 0,
        max: 0.5
    },
    allowVendorRegistration: {
        type: Boolean,
        default: true
    },
    maintenanceMode: {
        type: Boolean,
        default: false
    },
    maintenanceMessage: {
        type: String,
        default: 'We are currently performing scheduled upgrades to improve your shopping experience. We will be back shortly!'
    },
    announcementEnabled: {
        type: Boolean,
        default: true
    },
    announcementText: {
        type: String,
        default: 'Free standard shipping on orders over ₦50,000'
    },
    enablePaystack: {
        type: Boolean,
        default: true
    },
    enableBankTransfer: {
        type: Boolean,
        default: true
    },
    enableCashOnDelivery: {
        type: Boolean,
        default: true
    },
    bankDetails: {
        bankName: { type: String, default: 'ShopHub Escrow Bank (Zenith Bank)' },
        accountName: { type: String, default: 'ShopHub Marketplace Ltd' },
        accountNumber: { type: String, default: '1012345678' },
        instructions: { type: String, default: 'Include your order reference in the transfer narration.' }
    }
}, {
    timestamps: true
});

storeSettingsSchema.statics.getSettings = async function () {
    let settings = await this.findOne({ key: 'default' });
    if (!settings) {
        settings = await this.create({ key: 'default' });
    }
    return settings;
};

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);
