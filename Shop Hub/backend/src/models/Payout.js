const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'payouts',
    defaults: {
        commissionAmount: 0,
        status: 'pending'
    },
    relations: {
        vendor: 'users',
        processedBy: 'users'
    }
});
