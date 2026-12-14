const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'audit_logs',
    defaults: { targetType: 'System' },
    relations: { actor: 'users' }
});
