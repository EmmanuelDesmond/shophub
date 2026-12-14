const express = require('express');
const StoreSettings = require('../models/StoreSettings');

const router = express.Router();

router.get('/public', async (req, res, next) => {
    try {
        const settings = await StoreSettings.getSettings();
        res.json({
            success: true,
            data: {
                storeName: settings.storeName,
                tagline: settings.tagline,
                supportEmail: settings.supportEmail,
                supportPhone: settings.supportPhone,
                address: settings.address,
                currency: settings.currency,
                taxRate: settings.taxRate,
                freeShippingThreshold: settings.freeShippingThreshold,
                standardShippingCost: settings.standardShippingCost,
                expressShippingCost: settings.expressShippingCost,
                overnightShippingCost: settings.overnightShippingCost,
                allowVendorRegistration: settings.allowVendorRegistration,
                maintenanceMode: settings.maintenanceMode,
                maintenanceMessage: settings.maintenanceMessage,
                announcementEnabled: settings.announcementEnabled,
                announcementText: settings.announcementText,
                enablePaystack: settings.enablePaystack,
                enableBankTransfer: settings.enableBankTransfer,
                enableCashOnDelivery: settings.enableCashOnDelivery,
                bankDetails: settings.bankDetails
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
