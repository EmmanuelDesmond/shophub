const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');
const Product = require('./src/models/Product');
const Category = require('./src/models/Category');

dotenv.config();

const categoriesData = [
    {
        name: 'Electronics',
        slug: 'electronics',
        icon: '📱',
        subcategories: ['Phones', 'Laptops', 'Tablets', 'Accessories']
    },
    {
        name: 'Fashion',
        slug: 'fashion',
        icon: '👕',
        subcategories: ['Men', 'Women', 'Kids', 'Sports']
    },
    {
        name: 'Home & Garden',
        slug: 'home-garden',
        icon: '🏠',
        subcategories: ['Furniture', 'Decor', 'Kitchen', 'Bedding']
    },
    {
        name: 'Beauty & Health',
        slug: 'beauty-health',
        icon: '💄',
        subcategories: ['Skincare', 'Makeup', 'Health', 'Personal Care']
    },
    {
        name: 'Sports & Outdoors',
        slug: 'sports-outdoors',
        icon: '⚽',
        subcategories: ['Equipment', 'Apparel', 'Camping', 'Fitness']
    },
    {
        name: 'Toys & Gaming',
        slug: 'toys-gaming',
        icon: '🎮',
        subcategories: ['Games', 'Consoles', 'Toys', 'Hobbies']
    }
];

const productsData = [
    {
        name: 'Premium Wireless Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        price: 129900,
        originalPrice: 179900,
        discount: 33,
        category: 'Electronics',
        image: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
        images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
        stock: 15,
        seller: 'TechHub Store',
        badge: 'bestseller',
        tags: ['wireless', 'audio', 'sports'],
        rating: 4.8,
        reviewCount: 342,
        soldCount: 1250
    },
    {
        name: 'Smartphone Pro Max',
        description: 'Latest generation smartphone with advanced camera',
        price: 1299900,
        originalPrice: 1499900,
        discount: 10,
        category: 'Electronics',
        image: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
        images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
        stock: 8,
        seller: 'Official Store',
        badge: 'top-rated',
        tags: ['phone', 'android', 'new'],
        rating: 4.7,
        reviewCount: 856,
        soldCount: 2340
    },
    {
        name: 'Fitness Tracker Watch',
        description: 'Smart watch with heart rate monitor and GPS',
        price: 89900,
        originalPrice: 119900,
        discount: 20,
        category: 'Electronics',
        image: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
        images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
        stock: 25,
        seller: 'Fitness Plus',
        tags: ['wearable', 'fitness', 'health'],
        rating: 4.6,
        reviewCount: 521,
        soldCount: 890
    },
    {
        name: 'Premium Cotton T-Shirt',
        description: 'Comfortable 100% organic cotton t-shirt',
        price: 35000,
        originalPrice: 45000,
        discount: 22,
        category: 'Fashion',
        image: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
        images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
        stock: 50,
        seller: 'Fashion World',
        tags: ['clothing', 'casual', 'comfortable'],
        rating: 4.5,
        reviewCount: 234,
        soldCount: 567
    },
    {
        name: 'Laptop Gaming Beast',
        description: 'High-performance gaming laptop with RTX 3080',
        price: 1899900,
        originalPrice: 2199900,
        discount: 12,
        category: 'Electronics',
        image: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg',
        images: ['https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg'],
        stock: 5,
        seller: 'ComputerWorld',
        badge: 'premium',
        tags: ['gaming', 'laptop', 'performance'],
        rating: 4.9,
        reviewCount: 675,
        soldCount: 1450
    }
];

const importData = async () => {
    try {
        // Connect to DB
        await mongoose.connect(process.env.MONGODB_URI);

        // Clear existing data
        await User.deleteMany();
        await Product.deleteMany();
        await Category.deleteMany();

        // Create categories
        const categories = await Category.insertMany(categoriesData);
        console.log('Categories imported');

        // Create products
        await Product.insertMany(productsData);
        console.log('Products imported');

        // Create admin user
        // const adminUser = await User.create({
        //     name: 'Admin User',
        //     email: 'admin@shophub.com',
        //     password: 'admin123',
        //     role: 'admin'
        // });
        // console.log('Admin user created');

        console.log('Data Import Success!');
        process.exit();
    } catch (error) {
        console.error('Data Import Error:', error);
        process.exit(1);
    }
};

const destroyData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        await User.deleteMany();
        await Product.deleteMany();
        await Category.deleteMany();

        console.log('Data Destroyed!');
        process.exit();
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