const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'return_requests',
    defaults: { status: 'requested' },
    relations: {
        order: 'orders',
        user: 'users',
        resolvedBy: 'users'
    }
});
