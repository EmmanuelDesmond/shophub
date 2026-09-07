import React from 'react';
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaCreditCard, FaTruck, FaLock, FaPhone, FaEnvelope, FaMapMarkerAlt, FaCcVisa, FaCcMastercard, FaCcPaypal, FaCcAmex } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-dark dark:bg-dark-dark text-white mt-16">
            {/* Features Bar */}
            <div className="border-b border-gray-700 dark:border-gray-600 py-8">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="flex items-center gap-4 text-center md:text-left">
                            <FaTruck className="text-primary text-3xl" />
                            <div>
                                <h3 className="font-semibold">Free Shipping</h3>
                                <p className="text-gray-400 text-sm">On orders over ₦1000</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 text-center md:text-left">
                            <FaCreditCard className="text-primary text-3xl" />
                            <div>
                                <h3 className="font-semibold">Secure Payment</h3>
                                <p className="text-gray-400 text-sm">100% secure transactions</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 text-center md:text-left">
                            <FaLock className="text-primary text-3xl" />
                            <div>
                                <h3 className="font-semibold">Money Back Guarantee</h3>
                                <p className="text-gray-400 text-sm">30-day return policy</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Footer */}
            <div className="py-12 px-4">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 mb-8">
                        {/* About & Contact */}
                        <div className="lg:col-span-2">
                            <h3 className="text-xl font-bold mb-4">About ShopHub</h3>
                            <p className="text-gray-400 text-sm mb-4">
                                Your global marketplace for quality products at unbeatable prices. Shop from millions of sellers and enjoy secure payment options.
                            </p>

                            {/* Contact Info */}
                            <div className="space-y-2 mb-4">
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <FaPhone className="text-primary" />
                                    <span>+234 912-093-5154</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <FaEnvelope className="text-primary" />
                                    <span>shophub2006@gmail.com</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-400">
                                    <FaMapMarkerAlt className="text-primary" />
                                    <span>Abia State, Nigeria</span>
                                </div>
                            </div>

                            {/* Social Media */}
                            <div className="flex gap-4">
                                <a href="https://www.facebook.com/profile.php?id=61590489761513" className="text-primary hover:text-accent transition" aria-label="Facebook">
                                    <FaFacebook size={20} />
                                </a>
                                <a href="https://x.com/SHOPHUB001" className="text-primary hover:text-accent transition" aria-label="Twitter">
                                    <FaTwitter size={20} />
                                </a>
                                <a href="https://www.instagram.com/shophub620?igsh=MXQ2N3MydR1Y21ubQ==" className="text-primary hover:text-accent transition" aria-label="Instagram">
                                    <FaInstagram size={20} />
                                </a>
                                <a href="#" className="text-primary hover:text-accent transition" aria-label="LinkedIn">
                                    <FaLinkedin size={20} />
                                </a>
                            </div>
                        </div>

                        {/* Shop */}
                        <div>
                            <h3 className="font-semibold mb-4">Shop</h3>
                            <ul className="space-y-2 text-sm text-gray-400">
                                <li>
                                    <Link to="/shop" className="hover:text-white transition">
                                        All Products
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/shop?sort=best-sellers" className="hover:text-white transition">
                                        Best Sellers
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/shop?sort=new-arrivals" className="hover:text-white transition">
                                        New Arrivals
                                    </Link>
                                </li>
                                <li>
                                    <Link to="/shop?sort=sale" className="hover:text-white transition">
                                        Sale Items
                                    </Link>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Gift Cards
                                    </a>
                                </li>
                            </ul>
                        </div>

                        {/* Customer Service */}
                        <div>
                            <h3 className="font-semibold mb-4">Customer Service</h3>
                            <ul className="space-y-2 text-sm text-gray-400">
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Contact Us
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        FAQ
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Track Order
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Shipping Info
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Returns & Exchanges
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Size Guide
                                    </a>
                                </li>
                            </ul>
                        </div>

                        {/* Sell & Business */}
                        <div>
                            <h3 className="font-semibold mb-4">Sell & Business</h3>
                            <ul className="space-y-2 text-sm text-gray-400">
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Sell on ShopHub
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Become a Vendor
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Business Solutions
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Dropshipping
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Affiliate Program
                                    </a>
                                </li>
                            </ul>
                        </div>

                        {/* Legal & Company */}
                        <div>
                            <h3 className="font-semibold mb-4">Company</h3>
                            <ul className="space-y-2 text-sm text-gray-400">
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        About Us
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Careers
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Press Center
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Investor Relations
                                    </a>
                                </li>
                                <li>
                                    <a href="#" className="hover:text-white transition">
                                        Sustainability
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="border-t border-gray-700 dark:border-gray-600 pt-8 mb-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div>
                                <h3 className="font-semibold mb-4">We Accept</h3>
                                <p className="text-gray-400 text-sm mb-4">
                                    Secure payment with all major credit cards and digital wallets.
                                </p>
                                <div className="flex gap-2">
                                    <FaCcVisa className="text-2xl text-blue-400" />
                                    <FaCcMastercard className="text-2xl text-red-400" />
                                    <FaCcPaypal className="text-2xl text-blue-500" />
                                    <FaCcAmex className="text-2xl text-blue-600" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Legal Links */}
                    <div className="border-t border-gray-700 dark:border-gray-600 pt-8 mb-8">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <Link to="/privacy-policy" className="text-gray-400 hover:text-white transition text-sm">
                                Privacy Policy
                            </Link>
                            <Link to="/terms-of-service" className="text-gray-400 hover:text-white transition text-sm">
                                Terms of Service
                            </Link>
                            <Link to="/cookie-policy" className="text-gray-400 hover:text-white transition text-sm">
                                Cookie Policy
                            </Link>
                            <Link to="/accessibility" className="text-gray-400 hover:text-white transition text-sm">
                                Accessibility
                            </Link>
                        </div>
                    </div>

                    {/* Copyright */}
                    <div className="text-center">
                        <p className="text-gray-400 text-sm">
                            &copy; {currentYear} ShopHub. All rights reserved. | Made with ❤️ for Global Shoppers
                        </p>
                        <p className="text-gray-500 text-xs mt-2">
                            Prices and availability subject to change. See terms and conditions.
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
