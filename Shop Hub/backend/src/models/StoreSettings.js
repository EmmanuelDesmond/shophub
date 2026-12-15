const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'store_settings',
    defaults: {
        key: 'default',
        storeName: 'Baya',
        tagline: 'Shop Smart. Live Better.',
        supportEmail: 'bayastores1@gmail.com',
        supportPhone: '+234 912-093-5154',
        address: 'Abia State, Nigeria',
        currency: 'NGN',
        taxRate: 0.08,
        freeShippingThreshold: 50000,
        standardShippingCost: 2500,
        expressShippingCost: 5000,
        overnightShippingCost: 10000,
        platformCommissionRate: 0.05,
        allowVendorRegistration: true,
        maintenanceMode: false,
        maintenanceMessage: 'We are currently performing scheduled upgrades to improve your shopping experience. We will be back shortly!',
        announcementEnabled: true,
        announcementText: 'Free standard shipping on orders over ₦50,000',
        enablePaystack: true,
        enableBankTransfer: true,
        enableCashOnDelivery: true,
        bankDetails: {
            bankName: 'Baya Escrow Bank (Zenith Bank)',
            accountName: 'Baya Marketplace Ltd',
            accountNumber: '1012345678',
            instructions: 'Include your order reference in the transfer narration.'
        }
    },
    statics: {
        async getSettings() {
            let settings = await this.findOne({ key: 'default' });
            if (!settings) settings = await this.create({ key: 'default' });
            return settings;
        }
    }
});
