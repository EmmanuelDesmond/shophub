const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'support_tickets',
    defaults: {
        category: 'general',
        priority: 'medium',
        status: 'open',
        replies: []
    },
    subdocumentArrays: ['replies'],
    relations: { user: 'users' },
    beforeSave(ticket) {
        for (const reply of ticket.replies) {
            if (!reply.createdAt) reply.createdAt = new Date();
            if (!reply.senderRole) reply.senderRole = 'CUSTOMER';
        }
    }
});
