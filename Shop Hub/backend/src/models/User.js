const bcrypt = require('bcryptjs');
const { createModel } = require('../db/documentModel');

module.exports = createModel({
    collection: 'users',
    defaults: {
        addresses: [],
        wishlist: [],
        role: 'CUSTOMER',
        status: 'ACTIVE',
        isActive: true,
        emailVerified: false
    },
    subdocumentArrays: ['addresses'],
    relations: { wishlist: 'products' },
    beforeSave(user) {
        if (user.email) user.email = String(user.email).trim().toLowerCase();
        if (user.username) user.username = String(user.username).trim().toLowerCase();
        if (!user.name && (user.firstName || user.lastName)) {
            user.name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
        }
        if (!user.firstName && user.name) {
            const nameParts = user.name.trim().split(/\s+/);
            user.firstName = nameParts.shift();
            user.lastName = nameParts.join(' ');
        }
        const role = String(user.role || 'CUSTOMER').toUpperCase();
        user.role = role === 'USER' ? 'CUSTOMER' : role;
        if (!user.status) user.status = user.isActive === false ? 'DISABLED' : 'ACTIVE';
        if (!user.password && user.passwordHash) user.password = user.passwordHash;
        if (!user.passwordHash && user.password) user.passwordHash = user.password;
    },
    methods: {
        comparePassword(candidatePassword) {
            const passwordHash = this.passwordHash || this.password;
            if (!passwordHash || typeof candidatePassword !== 'string') return false;
            return bcrypt.compare(candidatePassword, passwordHash);
        }
    }
});
