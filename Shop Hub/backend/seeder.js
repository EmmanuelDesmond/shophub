const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');
const Product = require('./src/models/Product');
const Category = require('./src/models/Category');
const Coupon = require('./src/models/Coupon');
const StoreSettings = require('./src/models/StoreSettings');

dotenv.config();

const categoriesData = [
    {
        name: 'Electronics',
        slug: 'electronics',
        description: 'Smartphones, laptops, audio gear, and everyday tech',
        icon: '📱',
        image: '/images/SmartPhone.jpeg',
        subcategories: ['Phones', 'Laptops', 'Audio', 'Accessories'],
        sortOrder: 1
    },
    {
        name: 'Fashion',
        slug: 'fashion',
        description: 'Apparel, footwear, watches, and streetwear essentials',
        icon: '👕',
        image: '/images/Hoodie.jpeg',
        subcategories: ['Men', 'Women', 'Watches', 'Footwear'],
        sortOrder: 2
    },
    {
        name: 'Home & Furniture',
        slug: 'home-furniture',
        description: 'Modern furniture, lighting, and living room accents',
        icon: '🏠',
        image: '/images/Furniture.jpeg',
        subcategories: ['Furniture', 'Decor', 'Kitchen', 'Bedding'],
        sortOrder: 3
    },
    {
        name: 'Beauty & Personal Care',
        slug: 'beauty-personal-care',
        description: 'Skincare, grooming, fragrances, and wellness essentials',
        icon: '💄',
        image: '/images/Cream.jpeg',
        subcategories: ['Skincare', 'Makeup', 'Wellness', 'Personal Care'],
        sortOrder: 4
    },
    {
        name: 'Sports & Outdoors',
        slug: 'sports-outdoors',
        description: 'Fitness equipment, training apparel, and outdoor gear',
        icon: '⚽',
        image: '/images/Gym.jpeg',
        subcategories: ['Equipment', 'Apparel', 'Camping', 'Fitness'],
        sortOrder: 5
    },
    {
        name: 'Gaming',
        slug: 'gaming',
        description: 'Consoles, RGB peripherals, controllers, and accessories',
        icon: '🎮',
        image: '/images/Game.jpeg',
        subcategories: ['Consoles', 'Peripherals', 'Controllers', 'Chairs'],
        sortOrder: 6
    }
];

const buildProductsData = (vendorId) => [
    {
        name: 'Studio Wireless Headphones',
        description: 'Active noise-cancelling over-ear wireless headphones with 40-hour battery life and spatial studio audio.',
        price: 129900,
        originalPrice: 179900,
        discount: 28,
        category: 'Electronics',
        subcategory: 'Audio',
        image: '/images/Headset.jpeg',
        images: ['/images/Headset.jpeg'],
        stock: 22,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'SoundCore',
        badge: 'bestseller',
        tags: ['wireless', 'audio', 'noise-cancelling'],
        rating: 4.8,
        reviewCount: 2,
        soldCount: 1250
    },
    {
        name: 'Smartphone Pro Max 256GB',
        description: 'Flagship AMOLED smartphone featuring triple pro-grade camera array, 5G connectivity, and all-day battery.',
        price: 899000,
        originalPrice: 1050000,
        discount: 14,
        category: 'Electronics',
        subcategory: 'Phones',
        image: '/images/SmartPhone.jpeg',
        images: ['/images/SmartPhone.jpeg', '/images/SmartPhone2.jpeg'],
        stock: 12,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'NovaTech',
        badge: 'top-rated',
        tags: ['phone', '5g', 'camera'],
        rating: 4.9,
        reviewCount: 0,
        soldCount: 840
    },
    {
        name: 'ProBook Creator Laptop 15"',
        description: 'Ultra-thin aluminum creator laptop with 16GB RAM, 1TB NVMe SSD, and color-accurate Retina display.',
        price: 1450000,
        originalPrice: 1680000,
        discount: 14,
        category: 'Electronics',
        subcategory: 'Laptops',
        image: '/images/Laptop.jpeg',
        images: ['/images/Laptop.jpeg'],
        stock: 7,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'ProBook',
        badge: 'premium',
        tags: ['laptop', 'workstation', 'creator'],
        rating: 4.9,
        reviewCount: 0,
        soldCount: 520
    },
    {
        name: 'Pulse Fitness Smartwatch',
        description: 'Water-resistant fitness tracker with heart rate monitor, sleep analytics, GPS, and 14-day battery.',
        price: 89900,
        originalPrice: 119900,
        discount: 25,
        category: 'Electronics',
        subcategory: 'Accessories',
        image: '/images/WristWatch.jpeg',
        images: ['/images/WristWatch.jpeg'],
        stock: 28,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'PulseFit',
        badge: 'featured',
        tags: ['wearable', 'fitness', 'smartwatch'],
        rating: 4.6,
        reviewCount: 0,
        soldCount: 690
    },
    {
        name: 'TrueSound Wireless EarPods',
        description: 'Pocket-sized wireless earbuds with crisp vocals, touch controls, and USB-C fast charging case.',
        price: 49500,
        originalPrice: 65000,
        discount: 24,
        category: 'Electronics',
        subcategory: 'Audio',
        image: '/images/EarPods.jpeg',
        images: ['/images/EarPods.jpeg'],
        stock: 40,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'TrueSound',
        badge: 'sale',
        tags: ['earbuds', 'wireless', 'audio'],
        rating: 4.7,
        reviewCount: 0,
        soldCount: 910
    },
    {
        name: 'JBL Boom Portable Speaker',
        description: 'IPX7 waterproof portable Bluetooth speaker with deep punchy bass and 24-hour party playtime.',
        price: 95000,
        originalPrice: 135000,
        discount: 30,
        category: 'Electronics',
        subcategory: 'Audio',
        image: '/images/JBL.jpeg',
        images: ['/images/JBL.jpeg', '/images/JBL2.jpeg'],
        stock: 19,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'JBL',
        badge: 'bestseller',
        tags: ['speaker', 'bluetooth', 'waterproof'],
        rating: 4.8,
        reviewCount: 0,
        soldCount: 730
    },
    {
        name: '20000mAh Fast Power Bank',
        description: 'Dual-USB-C 65W PD power bank capable of charging laptops, tablets, and smartphones rapidly.',
        price: 42000,
        originalPrice: 55000,
        discount: 24,
        category: 'Electronics',
        subcategory: 'Accessories',
        image: '/images/PowerBank.jpeg',
        images: ['/images/PowerBank.jpeg'],
        stock: 55,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'VoltPack',
        tags: ['charging', 'powerbank', 'travel'],
        rating: 4.5,
        reviewCount: 0,
        soldCount: 1120
    },
    {
        name: '4K Creator Mirrorless Camera',
        description: 'Compact 4K60 mirrorless camera kit with fast autofocus lens for vlogging, travel, and studio work.',
        price: 685000,
        originalPrice: 790000,
        discount: 13,
        category: 'Electronics',
        subcategory: 'Accessories',
        image: '/images/Camera.jpeg',
        images: ['/images/Camera.jpeg'],
        stock: 6,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'Lumina',
        badge: 'limited',
        tags: ['camera', '4k', 'photography'],
        rating: 4.8,
        reviewCount: 0,
        soldCount: 215
    },
    {
        name: 'Heavyweight Essential Hoodie',
        description: '420gsm organic brushed fleece hoodie tailored for a relaxed modern silhouette and lasting comfort.',
        price: 48000,
        originalPrice: 65000,
        discount: 26,
        category: 'Fashion',
        subcategory: 'Men',
        image: '/images/Hoodie.jpeg',
        images: ['/images/Hoodie.jpeg'],
        stock: 45,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'Atelier Loom',
        badge: 'bestseller',
        tags: ['hoodie', 'streetwear', 'cotton'],
        rating: 4.8,
        reviewCount: 0,
        soldCount: 640
    },
    {
        name: 'Tailored Oxford Cotton Shirt',
        description: 'Breathable 100% combed cotton button-down shirt crafted for effortless smart-casual versatility.',
        price: 32000,
        originalPrice: 42000,
        discount: 24,
        category: 'Fashion',
        subcategory: 'Men',
        image: '/images/Shirt.jpeg',
        images: ['/images/Shirt.jpeg'],
        stock: 50,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'Atelier Loom',
        tags: ['shirt', 'casual', 'office'],
        rating: 4.6,
        reviewCount: 0,
        soldCount: 410
    },
    {
        name: 'Chronograph Luxury Dress Watch',
        description: 'Sapphire-crystal automatic chronograph watch with Italian leather strap and 5ATM water resistance.',
        price: 245000,
        originalPrice: 320000,
        discount: 23,
        category: 'Fashion',
        subcategory: 'Watches',
        image: '/images/Luxury.jpeg',
        images: ['/images/Luxury.jpeg'],
        stock: 9,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'Vespera',
        badge: 'premium',
        tags: ['watch', 'luxury', 'leather'],
        rating: 4.9,
        reviewCount: 0,
        soldCount: 195
    },
    {
        name: 'Urban Runner Knit Sneakers',
        description: 'Lightweight cushioned running sneakers with breathable knit upper and responsive shock-absorbing sole.',
        price: 68000,
        originalPrice: 88000,
        discount: 23,
        category: 'Fashion',
        subcategory: 'Footwear',
        image: '/images/Shoes.jpeg',
        images: ['/images/Shoes.jpeg'],
        stock: 30,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'StrideLab',
        badge: 'new',
        tags: ['sneakers', 'shoes', 'running'],
        rating: 4.7,
        reviewCount: 0,
        soldCount: 380
    },
    {
        name: 'Heritage Twill Baseball Cap',
        description: 'Structured six-panel cotton twill cap with adjustable brass buckle strap.',
        price: 18500,
        originalPrice: 24000,
        discount: 23,
        category: 'Fashion',
        subcategory: 'Women',
        image: '/images/Cap.jpeg',
        images: ['/images/Cap.jpeg'],
        stock: 65,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'Atelier Loom',
        tags: ['cap', 'hat', 'streetwear'],
        rating: 4.5,
        reviewCount: 0,
        soldCount: 290
    },
    {
        name: 'Nordic Lounge Accent Chair',
        description: 'Sculpted boucle armchair with solid oak legs designed to anchor minimalist living spaces.',
        price: 285000,
        originalPrice: 340000,
        discount: 16,
        category: 'Home & Furniture',
        subcategory: 'Furniture',
        image: '/images/Furniture.jpeg',
        images: ['/images/Furniture.jpeg'],
        stock: 10,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'NordicLiving',
        badge: 'featured',
        tags: ['chair', 'furniture', 'living-room'],
        rating: 4.8,
        reviewCount: 0,
        soldCount: 145
    },
    {
        name: 'Botanical Barrier Repair Cream',
        description: 'Ceramide and hyaluronic acid daily moisturizer that deeply hydrates and restores skin radiance.',
        price: 26500,
        originalPrice: 34000,
        discount: 22,
        category: 'Beauty & Personal Care',
        subcategory: 'Skincare',
        image: '/images/Cream.jpeg',
        images: ['/images/Cream.jpeg'],
        stock: 48,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'PureGlow',
        badge: 'bestseller',
        tags: ['skincare', 'moisturizer', 'beauty'],
        rating: 4.8,
        reviewCount: 0,
        soldCount: 510
    },
    {
        name: 'Pro Home Gym Dumbbell Set',
        description: 'Adjustable rubber-coated dumbbell and kettlebell kit engineered for versatile full-body workouts.',
        price: 115000,
        originalPrice: 145000,
        discount: 21,
        category: 'Sports & Outdoors',
        subcategory: 'Fitness',
        image: '/images/Gym.jpeg',
        images: ['/images/Gym.jpeg'],
        stock: 16,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'IronPeak',
        badge: 'featured',
        tags: ['gym', 'fitness', 'weights'],
        rating: 4.7,
        reviewCount: 0,
        soldCount: 310
    },
    {
        name: 'Next-Gen Wireless Gamepad & Console Kit',
        description: 'Ultra-low-latency wireless gaming controller bundle with haptic triggers and ergonomic grip.',
        price: 145000,
        originalPrice: 185000,
        discount: 22,
        category: 'Gaming',
        subcategory: 'Controllers',
        image: '/images/Game.jpeg',
        images: ['/images/Game.jpeg'],
        stock: 20,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'ApexPlay',
        badge: 'top-rated',
        tags: ['gaming', 'controller', 'console'],
        rating: 4.9,
        reviewCount: 0,
        soldCount: 620
    },
    {
        name: 'Precision Pro Wireless Mouse',
        description: '26,000 DPI ultra-lightweight wireless gaming and productivity mouse with magnetic charging dock.',
        price: 38000,
        originalPrice: 52000,
        discount: 27,
        category: 'Gaming',
        subcategory: 'Peripherals',
        image: '/images/Mouse.jpeg',
        images: ['/images/Mouse.jpeg'],
        stock: 42,
        seller: 'TechHub Store',
        vendor: vendorId,
        brand: 'ApexPlay',
        tags: ['mouse', 'gaming', 'wireless'],
        rating: 4.6,
        reviewCount: 0,
        soldCount: 475
    }
];

const importData = async () => {
    try {
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopHub';
        await mongoose.connect(uri);

        await Category.deleteMany();
        await Product.deleteMany();

        await Category.insertMany(categoriesData);
        console.log('Categories seeded');

        // Ensure default Admin, Vendor, and Customer demo accounts exist
        const adminEmail = (process.env.ADMIN_EMAIL || 'admin@shophub.com').toLowerCase();
        const adminPass = process.env.ADMIN_PASSWORD || 'Admin@ShopHub2026!';
        let adminUser = await User.findOne({ email: adminEmail });
        if (!adminUser) {
            const hash = await bcrypt.hash(adminPass, 12);
            adminUser = await User.create({
                name: 'Platform Admin',
                email: adminEmail,
                password: hash,
                passwordHash: hash,
                role: 'ADMIN',
                status: 'ACTIVE',
                emailVerified: true
            });
            console.log(`Admin account created: ${adminEmail}`);
        }

        let vendorUser = await User.findOne({ email: 'vendor@shophub.com' });
        if (!vendorUser) {
            const hash = await bcrypt.hash('Vendor@ShopHub2026!', 12);
            vendorUser = await User.create({
                name: 'TechHub Store',
                email: 'vendor@shophub.com',
                phone: '+2348012345678',
                password: hash,
                passwordHash: hash,
                role: 'VENDOR',
                status: 'ACTIVE',
                bankName: 'GTBank',
                accountName: 'TechHub Store Ltd',
                accountNumber: '0123456789',
                emailVerified: true
            });
            console.log('Vendor account created: vendor@shophub.com');
        }

        let customerUser = await User.findOne({ email: 'customer@shophub.com' });
        if (!customerUser) {
            const hash = await bcrypt.hash('Customer@ShopHub2026!', 12);
            customerUser = await User.create({
                name: 'Ada Okafor',
                email: 'customer@shophub.com',
                phone: '+2348098765432',
                password: hash,
                passwordHash: hash,
                role: 'CUSTOMER',
                status: 'ACTIVE',
                addresses: [{
                    type: 'home',
                    street: '14 Admiralty Way, Lekki Phase 1',
                    city: 'Lagos',
                    state: 'Lagos',
                    postcode: '105102',
                    country: 'Nigeria',
                    isDefault: true
                }],
                emailVerified: true
            });
            console.log('Customer account created: customer@shophub.com');
        }

        const productsData = buildProductsData(vendorUser._id);
        productsData[0].reviews = [
            {
                user: customerUser._id,
                userName: customerUser.name,
                rating: 5,
                title: 'Crystal clear sound & comfort',
                comment: 'Battery easily lasts all week and active noise cancellation blocks out traffic.',
                verified: true,
                helpful: 18
            },
            {
                user: vendorUser._id,
                userName: 'Tunde Bello',
                rating: 5,
                title: 'Worth every Naira',
                comment: 'Build quality feels truly premium. Fast delivery to Lagos too.',
                verified: true,
                helpful: 9
            }
        ];

        await Product.insertMany(productsData);
        console.log(`Seeded ${productsData.length} products`);

        await Coupon.deleteMany({ code: { $in: ['WELCOME10', 'SAVE5000'] } });
        await Coupon.insertMany([
            {
                code: 'WELCOME10',
                description: '10% off your order (up to ₦15,000)',
                discountType: 'percentage',
                discountValue: 10,
                minOrderAmount: 20000,
                maxDiscount: 15000,
                isActive: true,
                isFeaturedPromo: true
            },
            {
                code: 'SAVE5000',
                description: '₦5,000 off orders above ₦60,000',
                discountType: 'fixed',
                discountValue: 5000,
                minOrderAmount: 60000,
                isActive: true,
                isFeaturedPromo: true
            }
        ]);
        console.log('Coupons seeded (WELCOME10, SAVE5000)');

        await StoreSettings.getSettings();
        console.log('Store settings initialized');

        console.log('Database Seed Success!');
        process.exit(0);
    } catch (error) {
        console.error('Data Import Error:', error);
        process.exit(1);
    }
};

const destroyData = async () => {
    try {
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/shopHub';
        await mongoose.connect(uri);

        await Product.deleteMany();
        await Category.deleteMany();
        await Coupon.deleteMany();

        console.log('Catalog Data Destroyed!');
        process.exit(0);
    } catch (error) {
        console.error('Data Destroy Error:', error);
        process.exit(1);
    }
};

if (process.argv[2] === '-d') {
    destroyData();
} else {
    importData();
}
