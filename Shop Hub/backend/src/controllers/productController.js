const Product = require('../models/Product');
const cloudinary = require('../config/cloudinary');

const uploadImageToCloudinary = (buffer, filename) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'shop_hub/products',
                public_id: `product-${Date.now()}-${filename}`,
                resource_type: 'image',
                timeout: 60000 // 60 second timeout
            },
            (error, result) => {
                if (error) {
                    console.error('Cloudinary upload error:', error);
                    return reject(new Error(`Cloudinary upload failed: ${error.message}`));
                }
                if (!result || !result.secure_url) {
                    console.error('Cloudinary upload returned invalid result:', result);
                    return reject(new Error('Cloudinary upload returned no secure_url'));
                }
                console.log('Image uploaded successfully to Cloudinary:', result.secure_url);
                resolve(result);
            }
        );

        uploadStream.on('error', (error) => {
            console.error('Upload stream error:', error);
            reject(new Error(`Upload stream failed: ${error.message}`));
        });

        uploadStream.end(buffer);
    });
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // Build query
        let query = {
            isActive: true
        };

        // Search
        if (req.query.search) {
            query.$text = { $search: req.query.search };
        }

        // Category filter
        if (req.query.category) {
            query.category = req.query.category;
        }

        // Price range filter
        if (req.query.minPrice || req.query.maxPrice) {
            query.price = {};
            if (req.query.minPrice) query.price.$gte = parseFloat(req.query.minPrice);
            if (req.query.maxPrice) query.price.$lte = parseFloat(req.query.maxPrice);
        }

        // Rating filter
        if (req.query.rating) {
            query.rating = { $gte: parseFloat(req.query.rating) };
        }

        // Stock filter
        if (req.query.inStock === 'true') {
            query.stock = { $gt: 0 };
        }

        // Sort options
        let sort = {};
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

        if (!product || !product.isActive) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Increment view count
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
        const limit = parseInt(req.query.limit) || 8;

        const products = await Product.find({
            isActive: true,
            badge: { $in: ['featured', 'bestseller'] }
        })
            .sort({ soldCount: -1, rating: -1 })
            .limit(limit)
            .select('name images price originalPrice discount rating reviewCount badge');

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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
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
        if (!query) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const products = await Product.find(
            {
                $text: { $search: query },
                isActive: true
            },
            { score: { $meta: 'textScore' } }
        )
            .sort({ score: { $meta: 'textScore' } })
            .limit(20)
            .select('name images price rating category');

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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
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

        const reviews = product.reviews.slice(skip, skip + limit);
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

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if user already reviewed this product
        const existingReview = product.reviews.find(
            review => review.user.toString() === req.user._id.toString()
        );

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this product'
            });
        }

        const review = {
            user: req.user._id,
            userName: req.user.name,
            rating: parseInt(rating),
            title,
            comment,
            images: images || [],
            verified: true // Assuming verified purchase for now
        };

        product.reviews.push(review);
        await product.save();

        res.status(201).json({
            success: true,
            message: 'Review added successfully',
            data: review
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Vendors only)
const createProduct = async (req, res, next) => {
    let cloudinaryPublicIds = [];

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
            badge
        } = req.body;

        // Check if user is vendor or admin
        if (req.user.role !== 'VENDOR' && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                message: 'Only vendors can create products'
            });
        }

        // Get uploaded image secure URLs from Cloudinary
        const images = [];

        if (req.file) {
            try {
                console.log('Starting image upload to Cloudinary...', {
                    filename: req.file.originalname,
                    size: req.file.size
                });
                const result = await uploadImageToCloudinary(
                    req.file.buffer, 
                    req.file.originalname.replace(/\.[^/.]+$/, '')
                );
                images.push(result.secure_url);
                cloudinaryPublicIds.push(result.public_id);
                console.log('Image upload successful');
            } catch (uploadError) {
                console.error('Image upload failed:', uploadError.message);
                return res.status(400).json({
                    success: false,
                    message: `Image upload failed: ${uploadError.message}`,
                    error: process.env.NODE_ENV === 'development' ? uploadError.message : undefined
                });
            }
        }

        if (images.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'A product image is required'
            });
        }

        // Create product
        console.log('Creating product with image:', images[0]);
        const product = await Product.create({
            name,
            description,
            price: parseFloat(price),
            originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
            discount: discount ? parseFloat(discount) : undefined,
            category,
            subcategory,
            image: images[0],
            images,
            stock: parseInt(stock) || 0,
            seller: seller || req.user.name,
            vendor: req.user._id,
            brand,
            tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim())) : [],
            specifications: specifications ? JSON.parse(specifications) : {},
            weight: weight ? parseFloat(weight) : undefined,
            dimensions: dimensions ? JSON.parse(dimensions) : undefined,
            badge
        });

        console.log('Product created successfully:', {
            id: product._id,
            name: product.name,
            image: product.image,
            isActive: product.isActive
        });

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        });
    } catch (error) {
        console.error('Create product error:', error);
        if (cloudinaryPublicIds && cloudinaryPublicIds.length > 0) {
            try {
                await cloudinary.api.delete_resources(cloudinaryPublicIds);
            } catch (cleanupError) {
                console.error('Cloudinary cleanup failed:', cleanupError);
            }
        }
        next(error);
    }
};

// @desc    Get vendor products
// @route   GET /api/products/vendor
// @access  Private (Vendor/Admin)
const getVendorProducts = async (req, res, next) => {
    try {
        const products = await Product.find({
            vendor: req.user._id,
            isActive: true
        }).select('-__v');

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

        if (product.vendor.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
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
            message: 'Product and uploaded images deleted successfully'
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
    getVendorProducts,
    updateProductStock,
    deleteProduct
};