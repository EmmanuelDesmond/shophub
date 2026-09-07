const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const addressSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['home', 'office', 'other'],
        default: 'home'
    },
    street: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true
    },
    postcode: {
        type: String,
        required: true
    },
    country: {
        type: String,
        required: true
    },
    isDefault: {
        type: Boolean,
        default: false
    }
});

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        trim: true,
        maxlength: [50, 'First name cannot be more than 50 characters']
    },
    lastName: {
        type: String,
        trim: true,
        maxlength: [50, 'Last name cannot be more than 50 characters']
    },
    username: {
        type: String,
        trim: true,
        lowercase: true,
        sparse: true,
        unique: true,
        maxlength: [40, 'Username cannot be more than 40 characters']
    },
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxlength: [50, 'Name cannot be more than 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        validate: {
            validator: function (email) {
                return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email);
            },
            message: 'Please enter a valid email'
        }
    },
    password: {
        type: String,
        minlength: [6, 'Password must be at least 6 characters'],
        select: false // Don't include password in queries by default
    },
    passwordHash: {
        type: String,
        minlength: [6, 'Password must be at least 6 characters'],
        select: false
    },
    phone: {
        type: String,
        trim: true
    },
    avatar: {
        type: String
    },
    accountNumber: {
        type: String,
        trim: true
    },
    bankName: {
        type: String,
        trim: true
    },
    accountName: {
        type: String,
        trim: true
    },
    addresses: [addressSchema],
    wishlist: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],
    role: {
        type: String,
        enum: ['CUSTOMER', 'VENDOR', 'ADMIN'],
        default: 'CUSTOMER'
    },
    status: {
        type: String,
        enum: ['ACTIVE', 'SUSPENDED', 'DISABLED'],
        default: 'ACTIVE'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    emailVerified: {
        type: Boolean,
        default: false
    },
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpiry: {
        type: Date
    },
    lastLogin: {
        type: Date
    },
    lastLoginAt: {
        type: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index for better query performance
// Note: email already has unique index from schema

// Virtual for orders count
userSchema.virtual('ordersCount', {
    ref: 'Order',
    localField: '_id',
    foreignField: 'user',
    count: true
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.passwordHash || this.password);
};

// Remove password from JSON output
userSchema.methods.toJSON = function () {
    const userObject = this.toObject();
    delete userObject.password;
    delete userObject.passwordHash;
    return userObject;
};

userSchema.pre('validate', function () {
    if (!this.name && (this.firstName || this.lastName)) {
        this.name = [this.firstName, this.lastName].filter(Boolean).join(' ').trim();
    }
    if (!this.firstName && this.name) {
        const nameParts = this.name.trim().split(/\s+/);
        this.firstName = nameParts.shift();
        this.lastName = nameParts.join(' ');
    }
    if (this.role === 'user') this.role = 'CUSTOMER';
    if (this.role === 'vendor') this.role = 'VENDOR';
    if (this.role === 'admin') this.role = 'ADMIN';
    if (!this.status) this.status = this.isActive === false ? 'DISABLED' : 'ACTIVE';
    if (!this.password && this.passwordHash) this.password = this.passwordHash;
    if (!this.passwordHash && this.password) this.passwordHash = this.password;
});

module.exports = mongoose.model('User', userSchema);