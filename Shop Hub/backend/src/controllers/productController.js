const Product = require('../models/Product');
const Order = require('../models/Order');
const cloudinary = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'products');

const saveImageLocally = async (buffer, filename) => {
    await fs.promises.mkdir(uploadDir, { recursive: true });
    const safeName = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const targetPath = path.join(uploadDir, safeName);
    await fs.promises.writeFile(targetPath, buffer);
    return `/uploads/products/${safeName}`;
};

const uploadImageToCloudinary = (buffer, filename) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'shop_hub/products',
                public_id: `product-${Date.now()}-${filename}`,
                resource_type: 'image',
                timeout: 30000
            },
            (error, result) => {
                if (error) {
                    return reject(new Error(`Cloudinary upload failed: ${error.message}`));
                }
                if (!result || !result.secure_url) {
                    return reject(new Error('Cloudinary upload returned no secure_url'));
                }
                resolve(result);
            }
        );

        uploadStream.on('error', (error) => {
            reject(new Error(`Upload stream failed: ${error.message}`));
        });

        uploadStream.end(buffer);
    });
};

const handleImageUpload = async (file) => {
    const cleanName = (file.originalname || 'image.jpg').replace(/\.[^/.]+$/, '');
    const ext = path.extname(file.originalname || '') || '.jpg';
    if (!cloudinary.isConfigured && process.env.NODE_ENV === 'production') {
        throw new Error('Image uploads require Cloudinary credentials in production');
    }
    if (!cloudinary.isConfigured) {
        const localUrl = await saveImageLocally(file.buffer, `${cleanName}${ext}`);
        return { url: localUrl, publicId: null };
    }
    try {
        const result = await uploadImageToCloudinary(file.buffer, cleanName);
        return { url: result.secure_url, publicId: result.public_id };
    } catch (cloudErr) {
        console.warn('Cloudinary unavailable, falling back to local upload storage:', cloudErr.message);
        const localUrl = await saveImageLocally(file.buffer, `${cleanName}${ext}`);
        return { url: localUrl, publicId: null };
    }
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 48));
        const skip = (page - 1) * limit;

        const query = { isActive: true };

        if (req.query.search) {
            const safeSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(safeSearch, 'i');
            query.$or = [
                { name: regex },
                { description: regex },
                { category: regex },
                { brand: regex },
                { seller: regex },
                { tags: regex }
            ];
        }

        if (req.query.category) {
            const safeCat = req.query.category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            query.category = { $regex: `^${safeCat}$`, $options: 'i' };
        }

        if (req.query.badge) {
            query.badge = req.query.badge;
        }

        if (req.query.onSale === 'true') {
            query.discount = { $gt: 0 };
        }

        if (req.query.minPrice || req.query.maxPrice) {
            query.price = {};
            if (req.query.minPrice) query.price.$gte = parseFloat(req.query.minPrice);
            if (req.query.maxPrice) query.price.$lte = parseFloat(req.query.maxPrice);
        }

        if (req.query.rating) {
            query.rating = { $gte: parseFloat(req.query.rating) };
        }

        if (req.query.inStock === 'true') {
            query.stock = { $gt: 0 };
        }

        const sort = {};
        switch (req.query.sortBy) {
            case 'priceAsc':
                sort.price = 1;
                break;
            case 'priceDesc':
                sort.price = -1;
                break;
            case 'rating':
                sort.rating = -1;
                break;
            case 'newest':
                sort.createdAt = -1;
                break;
            case 'popular':
            default:
                sort.soldCount = -1;
                sort.rating = -1;
                sort.createdAt = -1;
                break;
        }

        const products = await Product.find(query)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .select('-__v');

        const total = await Product.countDocuments(query);

        res.json({
            success: true,
            data: products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('reviews.user', 'name avatar');

        const isPrivileged = req.user && (
            req.user.role === 'ADMIN' ||
            (product?.vendor && product.vendor.toString() === req.user._id.toString())
        );

        if (!product || (!product.isActive && !isPrivileged)) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        product.viewCount += 1;
        await product.save();

        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
const getFeaturedProducts = async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit, 10) || 8;

        const products = await Product.find({
            isActive: true,
            badge: { $in: ['featured', 'bestseller', 'top-rated', 'premium'] }
        })
            .sort({ soldCount: -1, rating: -1 })
            .limit(limit)
            .select('name image images price originalPrice discount rating reviewCount badge category seller stock');

        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Public
const getProductsByCategory = async (req, res, next) => {
    try {
        const { category } = req.params;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 12;
        const skip = (page - 1) * limit;

        const products = await Product.find({
            category: { $regex: category, $options: 'i' },
            isActive: true
        })
            .sort({ soldCount: -1, rating: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Product.countDocuments({
            category: { $regex: category, $options: 'i' },
            isActive: true
        });

        res.json({
            success: true,
            data: products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Search products
// @route   GET /api/products/search
// @access  Public
const searchProducts = async (req, res, next) => {
    try {
        const { q: query } = req.query;
        if (!query || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const safeQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(safeQuery, 'i');

        const products = await Product.find({
            isActive: true,
            $or: [
                { name: regex },
                { description: regex },
                { category: regex },
                { tags: regex },
                { brand: regex }
            ]
        })
            .sort({ soldCount: -1, rating: -1 })
            .limit(24)
            .select('name image images price originalPrice discount rating reviewCount category stock seller');

        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get product reviews
// @route   GET /api/products/:id/reviews
// @access  Public
const getProductReviews = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const skip = (page - 1) * limit;

        const product = await Product.findById(req.params.id)
            .select('reviews')
            .populate('reviews.user', 'name avatar');

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const reviews = product.reviews.slice().reverse().slice(skip, skip + limit);
        const total = product.reviews.length;

        res.json({
            success: true,
            data: reviews,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
const addProductReview = async (req, res, next) => {
    try {
        const { rating, title, comment, images } = req.body;
        const parsedRating = parseInt(rating, 10);

        if (!parsedRating || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
        }
        if (!title || !comment) {
            return res.status(400).json({ success: false, message: 'Review title and comment are required' });
        }

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const existingReview = product.reviews.find(
            review => review.user.toString() === req.user._id.toString()
        );

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this product'
            });
        }

        const hasPurchased = await Order.exists({
            user: req.user._id,
            'items.product': product._id,
            status: { $ne: 'cancelled' }
        });

        const review = {
            user: req.user._id,
            userName: req.user.name,
            rating: parsedRating,
            title: title.trim(),
            comment: comment.trim(),
            images: images || [],
            verified: Boolean(hasPurchased)
        };

        product.reviews.push(review);
        await product.save();

        res.status(201).json({
            success: true,
            message: 'Review added successfully',
            data: {
                review: product.reviews[product.reviews.length - 1],
                rating: product.rating,
                reviewCount: product.reviewCount,
                reviews: product.reviews
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Vendors & Admins)
const createProduct = async (req, res, next) => {
    const cloudinaryPublicIds = [];

    try {
        const {
            name,
            description,
            price,
            originalPrice,
            discount,
            category,
            subcategory,
            stock,
            seller,
            brand,
            tags,
            specifications,
            weight,
            dimensions,
            badge,
            imageUrl
        } = req.body;

        if (req.user.role !== 'VENDOR' && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Only vendors and administrators can create products'
            });
        }

        const images = [];

        if (req.file) {
            const uploaded = await handleImageUpload(req.file);
            images.push(uploaded.url);
            if (uploaded.publicId) cloudinaryPublicIds.push(uploaded.publicId);
        } else if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim()) {
            images.push(imageUrl.trim());
        }

        if (images.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'A product image is required'
            });
        }

        const parsedPrice = parseFloat(price);
        const parsedOriginalPrice = originalPrice ? parseFloat(originalPrice) : undefined;
        let computedDiscount = discount ? parseFloat(discount) : undefined;
        if (!computedDiscount && parsedOriginalPrice && parsedOriginalPrice > parsedPrice) {
            computedDiscount = Math.round(((parsedOriginalPrice - parsedPrice) / parsedOriginalPrice) * 100);
        }

        const product = await Product.create({
            name,
            description,
            price: parsedPrice,
            originalPrice: parsedOriginalPrice,
            discount: computedDiscount,
            category,
            subcategory,
            image: images[0],
            images,
            stock: parseInt(stock, 10) || 0,
            seller: seller || req.user.name,
            vendor: req.user._id,
            brand,
            tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim()).filter(Boolean)) : [],
            specifications: specifications ? (typeof specifications === 'string' ? JSON.parse(specifications) : specifications) : {},
            weight: weight ? parseFloat(weight) : undefined,
            dimensions: dimensions ? (typeof dimensions === 'string' ? JSON.parse(dimensions) : dimensions) : undefined,
            badge: badge || undefined
        });

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        });
    } catch (error) {
        if (cloudinaryPublicIds.length > 0) {
            try {
                await cloudinary.api.delete_resources(cloudinaryPublicIds);
            } catch (cleanupError) {
                console.error('Cloudinary cleanup failed:', cleanupError);
            }
        }
        next(error);
    }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Product owner or Admin)
const updateProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        const isOwner = product.vendor && product.vendor.toString() === req.user._id.toString();
        if (!isOwner && req.user.role !== 'ADMIN') {
            return res.status(403).json({ success: false, message: 'Not authorized to update this product' });
        }

        const {
            name,
            description,
            price,
            originalPrice,
            discount,
            category,
            subcategory,
            stock,
            seller,
            brand,
            tags,
            badge,
            isActive,
            imageUrl
        } = req.body;

        if (name !== undefined) product.name = name;
        if (description !== undefined) product.description = description;
        if (price !== undefined) product.price = parseFloat(price);
        if (originalPrice !== undefined) product.originalPrice = originalPrice ? parseFloat(originalPrice) : undefined;
        if (discount !== undefined) product.discount = discount ? parseFloat(discount) : undefined;
        if (category !== undefined) product.category = category;
        if (subcategory !== undefined) product.subcategory = subcategory;
        if (stock !== undefined) product.stock = Math.max(0, parseInt(stock, 10) || 0);
        if (seller !== undefined) product.seller = seller;
        if (brand !== undefined) product.brand = brand;
        if (badge !== undefined) product.badge = badge || undefined;
        if (isActive !== undefined) product.isActive = Boolean(isActive === true || isActive === 'true');
        if (tags !== undefined) {
            product.tags = Array.isArray(tags)
                ? tags
                : String(tags).split(',').map(tag => tag.trim()).filter(Boolean);
        }

        if (product.originalPrice && product.originalPrice > product.price && !discount) {
            product.discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
        }

        if (req.file) {
            const uploaded = await handleImageUpload(req.file);
            product.image = uploaded.url;
            product.images = [uploaded.url, ...(product.images || []).filter(img => img !== uploaded.url)];
        } else if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim()) {
            product.image = imageUrl.trim();
            if (!product.images.includes(imageUrl.trim())) {
                product.images = [imageUrl.trim(), ...(product.images || [])];
            }
        }

        await product.save();

        res.json({
            success: true,
            message: 'Product updated successfully',
            data: product
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get vendor products
// @route   GET /api/products/vendor
// @access  Private (Vendor/Admin)
const getVendorProducts = async (req, res, next) => {
    try {
        const products = await Product.find({
            vendor: req.user._id
        })
            .sort({ createdAt: -1 })
            .select('-__v');

        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update product stock
// @route   PUT /api/products/:id/stock
// @access  Private (Vendor/Admin)
const updateProductStock = async (req, res, next) => {
    try {
        const { stock } = req.body;

        if (stock === undefined || stock === null) {
            return res.status(400).json({
                success: false,
                message: 'Stock value is required'
            });
        }

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const isOwner = product.vendor && product.vendor.toString() === req.user._id.toString();
        if (!isOwner && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to update this product'
            });
        }

        const parsedStock = parseInt(stock, 10);
        if (isNaN(parsedStock) || parsedStock < 0) {
            return res.status(400).json({
                success: false,
                message: 'Stock must be a non-negative integer'
            });
        }

        product.stock = parsedStock;
        await product.save();

        res.json({
            success: true,
            message: 'Product stock updated successfully',
            data: product
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a vendor product and its uploaded images
// @route   DELETE /api/products/:id
// @access  Private (Product owner/Admin)
const deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        const isOwner = product.vendor && product.vendor.toString() === req.user._id.toString();
        if (!isOwner && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to delete this product'
            });
        }

        const imageUrls = [product.image, ...(product.images || [])].filter(Boolean);
        const publicIds = [...new Set(imageUrls.map((url) => {
            const uploadMarker = '/upload/';
            const uploadIndex = url.indexOf(uploadMarker);
            if (uploadIndex < 0) return null;
            return url.slice(uploadIndex + uploadMarker.length)
                .replace(/^v\d+\//, '')
                .replace(/\.[^/.]+$/, '');
        }).filter(Boolean))];

        if (publicIds.length > 0) {
            try {
                await cloudinary.api.delete_resources(publicIds);
            } catch (cloudinaryError) {
                console.error('Cloudinary image deletion failed:', cloudinaryError);
            }
        }

        await Product.deleteOne({ _id: product._id });

        res.json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    getProduct,
    getFeaturedProducts,
    getProductsByCategory,
    searchProducts,
    getProductReviews,
    addProductReview,
    createProduct,
    updateProduct,
    getVendorProducts,
    updateProductStock,
    deleteProduct
};
