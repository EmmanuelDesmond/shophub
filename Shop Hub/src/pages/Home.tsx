import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FaArrowLeft, FaArrowRight, FaCheck, FaChevronRight, FaShieldAlt, FaTag, FaTruck, FaUndo } from 'react-icons/fa';
import ProductCard from '@/components/ProductCard';
import Button from '@/components/Button';
import { apiCall, useProductStore, useUserStore } from '@/store/index';
import { toast } from 'react-toastify';

const Home: React.FC = () => {
    const { currentUser, isAuthenticated } = useUserStore();
    const { products, categories, fetchProducts, fetchCategories } = useProductStore();
    const shouldReduceMotion = useReducedMotion();
    const [heroProductIndex, setHeroProductIndex] = React.useState(0);
    const [heroSlideDirection, setHeroSlideDirection] = React.useState<1 | -1>(1);
    const [isHeroPaused, setIsHeroPaused] = React.useState(false);
    const [promos, setPromos] = React.useState<any[]>([]);

    React.useEffect(() => {
        fetchProducts();
        fetchCategories();
        apiCall('/coupons/featured')
            .then((res) => setPromos(res.data || []))
            .catch(() => {});
    }, [currentUser?.id, fetchProducts, fetchCategories]);

    const featuredProducts = products.slice(0, 8);

    const heroCopyVariants = {
        hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 18 },
        visible: { opacity: 1, y: 0, transition: { duration: shouldReduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.1 } },
    };
    const heroItemVariants = {
        hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 18 },
        visible: { opacity: 1, y: 0, transition: { duration: shouldReduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] } },
    };
    const heroProduct = featuredProducts[heroProductIndex] || featuredProducts[0];

    React.useEffect(() => {
        if (featuredProducts.length < 2 || shouldReduceMotion || isHeroPaused) return;

        const sliderTimer = window.setInterval(() => {
            setHeroSlideDirection(1);
            setHeroProductIndex((currentIndex) => (currentIndex + 1) % featuredProducts.length);
        }, 5000);

        return () => window.clearInterval(sliderTimer);
    }, [featuredProducts.length, shouldReduceMotion, isHeroPaused]);

    React.useEffect(() => {
        if (heroProductIndex >= featuredProducts.length && featuredProducts.length > 0) {
            setHeroProductIndex(0);
        }
    }, [featuredProducts.length, heroProductIndex]);

    const moveHeroProduct = (direction: 1 | -1) => {
        if (featuredProducts.length < 2) return;
        setHeroSlideDirection(direction);
        setHeroProductIndex((currentIndex) => (
            (currentIndex + direction + featuredProducts.length) % featuredProducts.length
        ));
    };

    const heroSlideVariants = {
        enter: (direction: 1 | -1) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
        center: { x: 0, opacity: 1 },
        exit: (direction: 1 | -1) => ({ x: direction > 0 ? '-100%' : '100%', opacity: 0 }),
    };

    const copyPromoCode = (code: string) => {
        navigator.clipboard?.writeText(code);
        toast.success(`Promo code ${code} copied!`);
    };

    return (
        <div className="min-h-screen overflow-hidden bg-background text-slate-900 dark:bg-background-dark dark:text-slate-100">
            {/* Hero */}
            <section className="relative bg-secondary text-white">
                <motion.div
                    animate={shouldReduceMotion ? undefined : { opacity: [0.75, 1, 0.75], scale: [1, 1.04, 1] }}
                    transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(193,255,85,0.22),transparent_28%),radial-gradient(circle_at_10%_80%,rgba(229,107,69,0.16),transparent_25%)]"
                />
                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:py-20 lg:px-8 lg:py-24">
                    <motion.div variants={heroCopyVariants} initial="hidden" animate="visible">
                        <motion.p variants={heroItemVariants} className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-lime-accent sm:text-sm">
                            <span className="h-2 w-2 rounded-full bg-lime-accent shadow-[0_0_18px_rgba(193,255,85,0.9)]" />
                            The new everyday edit
                        </motion.p>
                        <motion.h1 variants={heroItemVariants} className="max-w-2xl text-4xl font-black leading-[0.98] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                            Find your next <span className="text-lime-accent">favorite</span> thing.
                        </motion.h1>
                        <motion.p variants={heroItemVariants} className="mt-6 max-w-lg text-base leading-7 text-white/75 sm:text-lg">
                            A curated marketplace of tech, fashion, home living, and everyday essentials from independent sellers you can trust.
                        </motion.p>
                        <motion.div variants={heroItemVariants} className="mt-8 flex flex-wrap gap-3">
                            <Link
                                to="/shop"
                                className="inline-flex items-center gap-2 rounded-full bg-lime-accent px-7 py-3.5 text-base font-bold text-secondary shadow-[0_12px_30px_rgba(193,255,85,0.22)] transition-transform hover:-translate-y-0.5 hover:bg-white"
                            >
                                Shop the collection <FaArrowRight />
                            </Link>
                            {!isAuthenticated && (
                                <Link
                                    to="/register"
                                    className="inline-flex items-center gap-2 rounded-full border-2 border-white/30 px-7 py-3.5 text-base font-bold text-white transition hover:border-white hover:bg-white hover:text-secondary"
                                >
                                    Join Baya
                                </Link>
                            )}
                        </motion.div>
                        <motion.div variants={heroItemVariants} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/70 sm:text-sm">
                            <span><FaCheck className="mr-1.5 inline text-lime-accent" />Curated quality</span>
                            <span><FaCheck className="mr-1.5 inline text-lime-accent" />Paystack & COD</span>
                            <span><FaCheck className="mr-1.5 inline text-lime-accent" />30-day returns</span>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 26 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.9, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        className="relative mx-auto w-full max-w-md"
                    >
                        <div className="absolute -inset-8 rounded-full bg-lime-accent/10 blur-3xl" />
                        <div
                            className="relative aspect-[0.92] overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl shadow-black/40"
                            onMouseEnter={() => setIsHeroPaused(true)}
                            onMouseLeave={() => setIsHeroPaused(false)}
                        >
                            <AnimatePresence initial={false} custom={heroSlideDirection} mode="wait">
                                <motion.img
                                    key={heroProduct?.id || heroProductIndex}
                                    custom={heroSlideDirection}
                                    variants={heroSlideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                                    src={heroProduct?.image}
                                    alt={heroProduct?.name || 'Featured Baya product'}
                                    className="absolute inset-0 h-full w-full object-cover will-change-transform"
                                />
                            </AnimatePresence>

                            <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-between px-4">
                                <button type="button" onClick={() => moveHeroProduct(-1)} aria-label="Previous featured product" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-lg transition hover:scale-105 hover:bg-white">
                                    <FaArrowLeft size={14} />
                                </button>
                                <div className="flex items-center gap-1.5 rounded-full bg-slate-950/60 px-3 py-2 backdrop-blur-sm">
                                    {featuredProducts.slice(0, 8).map((product, index) => (
                                        <button
                                            key={product.id}
                                            type="button"
                                            onClick={() => { setHeroSlideDirection(index >= heroProductIndex ? 1 : -1); setHeroProductIndex(index); }}
                                            aria-label={`Show ${product.name}`}
                                            className={`h-1.5 rounded-full transition-all ${index === heroProductIndex ? 'w-6 bg-lime-accent' : 'w-1.5 bg-white/60 hover:bg-white'}`}
                                        />
                                    ))}
                                </div>
                                <button type="button" onClick={() => moveHeroProduct(1)} aria-label="Next featured product" className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-accent text-secondary shadow-lg transition hover:scale-105 hover:bg-white">
                                    <FaArrowRight size={14} />
                                </button>
                            </div>
                        </div>

                        {heroProduct && (
                            <Link
                                to={`/product/${heroProduct.id}`}
                                className="mt-4 flex items-center justify-between rounded-2xl border border-white/15 bg-white/95 p-4 text-slate-900 shadow-xl backdrop-blur-sm transition hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                            >
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Trending now</p>
                                    <p className="mt-0.5 truncate text-sm font-bold">{heroProduct.name}</p>
                                </div>
                                <span className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs text-primary dark:bg-orange-950/50">
                                    <FaArrowRight />
                                </span>
                            </Link>
                        )}
                    </motion.div>
                </div>
            </section>

            {/* Active Promo Codes Strip */}
            {promos.length > 0 && (
                <section className="border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3 sm:justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                            <FaTag /> Active Marketplace Offers
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            {promos.map((promo) => (
                                <button
                                    key={promo._id || promo.code}
                                    type="button"
                                    onClick={() => copyPromoCode(promo.code)}
                                    className="inline-flex items-center gap-2 rounded-full border border-dashed border-primary/50 bg-orange-50/70 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-orange-100 dark:bg-orange-950/30 dark:text-slate-200"
                                >
                                    <span className="font-black text-primary">{promo.code}</span>
                                    <span className="text-slate-500 dark:text-slate-400">· {promo.description || 'Tap to copy'}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Categories */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="mb-8 flex items-end justify-between gap-4">
                    <div>
                        <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.22em] text-primary">Browse by category</p>
                        <h2 className="text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">Shop by mood</h2>
                    </div>
                    <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 transition hover:text-primary dark:text-slate-300">
                        View all <FaChevronRight size={11} />
                    </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {categories.map((category, idx) => (
                        <motion.div
                            key={category.id || category.name}
                            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 'some' }}
                            transition={{
                                duration: shouldReduceMotion ? 0 : 0.4,
                                delay: shouldReduceMotion ? 0 : Math.min(idx, 5) * 0.05,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            whileHover={shouldReduceMotion ? undefined : { y: -5 }}
                        >
                            <Link
                                to={`/shop?category=${encodeURIComponent(category.name)}`}
                                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-slate-200 shadow-sm transition-shadow duration-300 hover:shadow-xl dark:bg-slate-800"
                            >
                                {category.image && (
                                    <img
                                        src={category.image}
                                        alt={`${category.name} products`}
                                        loading="lazy"
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-4 text-left">
                                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-lime-accent">Explore</p>
                                    <h3 className="text-sm font-bold leading-tight text-white transition-colors group-hover:text-lime-accent sm:text-base">
                                        {category.name}
                                    </h3>
                                </div>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Featured Products */}
            <section className="border-y border-slate-200 bg-white px-4 py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-10 flex items-end justify-between gap-4">
                        <div>
                            <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.22em] text-primary">Handpicked for you</p>
                            <h2 className="text-2xl font-black tracking-tight sm:text-3xl md:text-4xl">The current favorites</h2>
                        </div>
                        <Link to="/shop">
                            <Button variant="outline" size="sm" className="rounded-full">
                                View all <FaArrowRight />
                            </Button>
                        </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                        {featuredProducts.map((product, idx) => (
                            <ProductCard key={product.id} product={product} index={idx} />
                        ))}
                    </div>
                </div>
            </section>

            {/* Trust Highlights */}
            <section className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-14 sm:grid-cols-3 sm:px-6 lg:px-8">
                {[
                    { icon: FaTruck, title: 'Delivery that keeps up', text: 'Fast, trackable shipping from verified sellers across Nigeria and beyond.' },
                    { icon: FaShieldAlt, title: 'Shop with confidence', text: 'Protected payments via Paystack, direct bank transfer, or cash on delivery.' },
                    { icon: FaUndo, title: 'Easy, human returns', text: 'Simple 30-day return requests straight from your customer account.' },
                ].map(({ icon: Icon, title, text }, idx) => (
                    <motion.div
                        key={title}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 'some' }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.4, delay: shouldReduceMotion ? 0 : idx * 0.08 }}
                        whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                        className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                    >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-xl text-primary dark:bg-orange-950/40">
                            <Icon />
                        </span>
                        <div>
                            <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
                            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{text}</p>
                        </div>
                    </motion.div>
                ))}
            </section>

            {/* CTA Banner */}
            <motion.section
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mx-4 mb-16 overflow-hidden rounded-[2rem] bg-primary px-6 py-14 text-center text-white shadow-xl sm:mx-6 md:mx-auto md:max-w-7xl md:px-10"
            >
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/80">Your next find is waiting</p>
                <h2 className="mx-auto mt-3 max-w-xl text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
                    Good things look better in your cart.
                </h2>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-primary transition hover:bg-secondary hover:text-lime-accent"
                    >
                        Explore the shop <FaArrowRight />
                    </Link>
                    <Link
                        to="/vendor/register"
                        className="inline-flex items-center gap-2 rounded-full border border-white/40 px-7 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                    >
                        Sell on Baya
                    </Link>
                </div>
            </motion.section>
        </div>
    );
};

export default Home;
