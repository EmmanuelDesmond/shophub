import React from 'react';
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaCreditCard, FaTruck, FaLock, FaPhone, FaEnvelope, FaMapMarkerAlt, FaCcVisa, FaCcMastercard, FaShieldAlt } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useSettings } from '@/contexts/SettingsContext';
import { formatPrice } from '@/utils/helpers';

const Footer: React.FC = () => {
    const currentYear = new Date().getFullYear();
    const { storeConfig } = useSettings();

    return (
        <footer className="mt-16 bg-secondary text-white dark:bg-slate-950 dark:border-t dark:border-slate-800">
            {/* Features Bar */}
            <div className="border-b border-white/10 py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                        <div className="flex items-center gap-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lime-accent">
                                <FaTruck className="text-xl" />
                            </span>
                            <div>
                                <h3 className="font-bold">Free Shipping</h3>
                                <p className="text-sm text-white/65">On orders over {formatPrice(storeConfig.freeShippingThreshold)}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lime-accent">
                                <FaCreditCard className="text-xl" />
                            </span>
                            <div>
                                <h3 className="font-bold">Secure Payment</h3>
                                <p className="text-sm text-white/65">Paystack, transfer & pay on delivery</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lime-accent">
                                <FaLock className="text-xl" />
                            </span>
                            <div>
                                <h3 className="font-bold">Money Back Guarantee</h3>
                                <p className="text-sm text-white/65">30-day verified buyer protection</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Footer */}
            <div className="px-4 py-12 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-6">
                        {/* About & Contact */}
                        <div className="lg:col-span-2">
                            <div className="mb-4 flex items-center gap-2.5">
                                <img src="/logo.png" alt="ShopHub" className="h-9 w-auto" />
                                <h3 className="text-xl font-black tracking-tight">{storeConfig.storeName}</h3>
                            </div>
                            <p className="mb-5 text-sm leading-6 text-white/65">
                                {storeConfig.tagline}. Shop curated essentials from verified vendors with protected payments and tracked nationwide delivery.
                            </p>

                            <div className="mb-5 space-y-2.5">
                                <div className="flex items-center gap-2.5 text-sm text-white/75">
                                    <FaPhone className="text-lime-accent" />
                                    <span>{storeConfig.supportPhone}</span>
                                </div>
                                <div className="flex items-center gap-2.5 text-sm text-white/75">
                                    <FaEnvelope className="text-lime-accent" />
                                    <span>{storeConfig.supportEmail}</span>
                                </div>
                                <div className="flex items-center gap-2.5 text-sm text-white/75">
                                    <FaMapMarkerAlt className="text-lime-accent" />
                                    <span>{storeConfig.address}</span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <a href="https://www.facebook.com/profile.php?id=61590489761513" target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lime-accent transition hover:bg-primary hover:text-white" aria-label="Facebook">
                                    <FaFacebook size={16} />
                                </a>
                                <a href="https://x.com/SHOPHUB001" target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lime-accent transition hover:bg-primary hover:text-white" aria-label="Twitter">
                                    <FaTwitter size={16} />
                                </a>
                                <a href="https://www.instagram.com/shophub620?igsh=MXQ2N3MydR1Y21ubQ==" target="_blank" rel="noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lime-accent transition hover:bg-primary hover:text-white" aria-label="Instagram">
                                    <FaInstagram size={16} />
                                </a>
                                <a href="#top" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lime-accent transition hover:bg-primary hover:text-white" aria-label="LinkedIn">
                                    <FaLinkedin size={16} />
                                </a>
                            </div>
                        </div>

                        {/* Shop */}
                        <div>
                            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Shop</h3>
                            <ul className="space-y-2.5 text-sm text-white/65">
                                <li><Link to="/shop" className="transition hover:text-lime-accent">All Products</Link></li>
                                <li><Link to="/shop?sort=popular" className="transition hover:text-lime-accent">Best Sellers</Link></li>
                                <li><Link to="/shop?sort=newest" className="transition hover:text-lime-accent">New Arrivals</Link></li>
                                <li><Link to="/shop?sale=true" className="transition hover:text-lime-accent">Sale Deals</Link></li>
                                <li><Link to="/wishlist" className="transition hover:text-lime-accent">Saved Wishlist</Link></li>
                            </ul>
                        </div>

                        {/* Customer Service */}
                        <div>
                            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Customer Care</h3>
                            <ul className="space-y-2.5 text-sm text-white/65">
                                <li><Link to="/support" className="transition hover:text-lime-accent">Contact & Support</Link></li>
                                <li><Link to="/account" className="transition hover:text-lime-accent">Track Orders</Link></li>
                                <li><Link to="/account" className="transition hover:text-lime-accent">Returns & Refunds</Link></li>
                                <li><Link to="/cart" className="transition hover:text-lime-accent">Shopping Cart</Link></li>
                            </ul>
                        </div>

                        {/* Sell & Business */}
                        <div>
                            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Sell on ShopHub</h3>
                            <ul className="space-y-2.5 text-sm text-white/65">
                                <li><Link to="/vendor/register" className="transition hover:text-lime-accent">Become a Vendor</Link></li>
                                <li><Link to="/vendor/dashboard" className="transition hover:text-lime-accent">Vendor Portal</Link></li>
                                <li><Link to="/login" className="transition hover:text-lime-accent">Merchant Sign In</Link></li>
                            </ul>
                        </div>

                        {/* Legal */}
                        <div>
                            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Policies</h3>
                            <ul className="space-y-2.5 text-sm text-white/65">
                                <li><Link to="/privacy-policy" className="transition hover:text-lime-accent">Privacy Policy</Link></li>
                                <li><Link to="/terms-of-service" className="transition hover:text-lime-accent">Terms of Service</Link></li>
                                <li><Link to="/cookie-policy" className="transition hover:text-lime-accent">Cookie Policy</Link></li>
                                <li><Link to="/accessibility" className="transition hover:text-lime-accent">Accessibility</Link></li>
                            </ul>
                        </div>
                    </div>

                    <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
                        <p className="text-center text-xs text-white/60 sm:text-left">
                            &copy; {currentYear} {storeConfig.storeName}. All rights reserved.
                        </p>
                        <div className="flex items-center gap-3 text-white/75">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-lime-accent">
                                <FaShieldAlt /> Paystack Secured
                            </span>
                            <FaCcVisa className="text-2xl" />
                            <FaCcMastercard className="text-2xl" />
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
