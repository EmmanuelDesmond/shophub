import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FaArrowLeft, FaArrowRight, FaCheck, FaChevronRight, FaShieldAlt, FaTruck, FaUndo } from 'react-icons/fa';
import { mockCategories } from '@/mock/data';
import ProductCard from '@/components/ProductCard';
import Button from '@/components/Button';
import { useProductStore, useUserStore } from '@/store/index';

const Home: React.FC = () => {
    const { currentUser, isAuthenticated } = useUserStore();
    const { products, fetchProducts } = useProductStore();
    const shouldReduceMotion = useReducedMotion();
    const [heroProductIndex, setHeroProductIndex] = React.useState(0);
    const [heroSlideDirection, setHeroSlideDirection] = React.useState<1 | -1>(1);
    const [isHeroPaused, setIsHeroPaused] = React.useState(false);

    React.useEffect(() => {
        fetchProducts();
    }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const featuredProducts = products.slice(0, 8);
    const reveal = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };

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

    return (
        <div className="min-h-screen overflow-hidden bg-[#f7f7f3] text-slate-900">
            <section className="relative bg-[#10231f] text-white">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_30%,rgba(193,255,85,0.22),transparent_28%),radial-gradient(circle_at_10%_80%,rgba(255,143,86,0.12),transparent_25%)]" />
                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-24 lg:py-28">
                    <motion.div variants={heroCopyVariants} initial="hidden" animate="visible">
                        <motion.p variants={heroItemVariants} className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.25em] text-[#c1ff55]"><span className="h-2 w-2 rounded-full bg-[#c1ff55] shadow-[0_0_18px_rgba(193,255,85,0.9)]" /> The new everyday edit</motion.p>
                        <motion.h1 variants={heroItemVariants} className="max-w-2xl text-5xl font-black leading-[0.96] tracking-tight md:text-7xl">Find your next <span className="text-[#c1ff55]">favorite</span> thing.</motion.h1>
                        <motion.p variants={heroItemVariants} className="mt-7 max-w-lg text-lg leading-8 text-white/70">A considered collection of tech, style, and essentials from independent sellers you can trust.</motion.p>
                        <motion.div variants={heroItemVariants} className="mt-9 flex flex-wrap gap-3">
                            <Link to="/shop"><Button variant="secondary" size="lg" className="rounded-full bg-[#c1ff55] px-7 font-bold text-[#10231f] shadow-[0_12px_30px_rgba(193,255,85,0.18)] transition-transform hover:-translate-y-1 hover:bg-white">Shop the collection <FaArrowRight className="ml-2" /></Button></Link>
                            {!isAuthenticated && <Link to="/register"><Button variant="outline" size="lg" className="rounded-full border-white/30 px-7 text-white transition-transform hover:-translate-y-1 hover:bg-white hover:text-[#10231f]">Join ShopHub</Button></Link>}
                        </motion.div>
                        <motion.div variants={heroItemVariants} className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/60"><span><FaCheck className="mr-2 inline text-[#c1ff55]" />Curated products</span><span><FaCheck className="mr-2 inline text-[#c1ff55]" />Secure checkout</span><span><FaCheck className="mr-2 inline text-[#c1ff55]" />Real people selling</span></motion.div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.9, delay: 0.16, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto w-full max-w-md">
                        <div className="absolute -inset-8 rounded-full bg-[#c1ff55]/10 blur-3xl" />
                        <div className="absolute -right-5 top-10 h-24 w-24 rounded-full border border-[#c1ff55]/20 md:-right-10 md:h-32 md:w-32" />
                        <div className="relative aspect-[0.9] overflow-hidden rounded-[2rem] shadow-2xl shadow-black/30" onMouseEnter={() => setIsHeroPaused(true)} onMouseLeave={() => setIsHeroPaused(false)} onFocus={() => setIsHeroPaused(true)} onBlur={() => setIsHeroPaused(false)}>
                            <AnimatePresence initial={false} custom={heroSlideDirection} mode="wait">
                                <motion.img
                                    key={heroProduct?.id || heroProductIndex}
                                    custom={heroSlideDirection}
                                    variants={heroSlideVariants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] }}
                                    src={heroProduct?.image}
                                    alt={heroProduct?.name || 'Featured ShopHub product'}
                                    className="absolute inset-0 h-full w-full object-cover will-change-transform"
                                />
                            </AnimatePresence>
                        </div>
                        <div className="absolute inset-x-0 bottom-4 flex items-center justify-between px-4">
                            <button type="button" onClick={() => moveHeroProduct(-1)} aria-label="Previous featured product" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg transition hover:scale-105 hover:bg-white"><FaArrowLeft size={14} /></button>
                            <div className="flex items-center gap-1.5 rounded-full bg-slate-950/50 px-3 py-2 backdrop-blur-sm" aria-label="Featured product slides">
                                {featuredProducts.slice(0, 8).map((product, index) => <button key={product.id} type="button" onClick={() => { setHeroSlideDirection(index >= heroProductIndex ? 1 : -1); setHeroProductIndex(index); }} aria-label={`Show ${product.name}`} className={`h-1.5 rounded-full transition-all ${index === heroProductIndex ? 'w-6 bg-[#c1ff55]' : 'w-1.5 bg-white/60 hover:bg-white'}`} />)}
                            </div>
                            <button type="button" onClick={() => moveHeroProduct(1)} aria-label="Next featured product" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c1ff55] text-[#10231f] shadow-lg transition hover:scale-105 hover:bg-white"><FaArrowRight size={14} /></button>
                        </div>
                        <motion.div key={`badge-${heroProduct?.id || heroProductIndex}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="absolute -bottom-5 -left-5 rounded-2xl bg-white p-4 text-slate-900 shadow-xl"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Trending now</p><p className="mt-1 max-w-[170px] font-bold">{heroProduct?.name || 'Discover something new'}</p></motion.div>
                    </motion.div>
                </div>
            </section>

            <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={reveal} transition={{ duration: 0.6 }} className="mx-auto max-w-7xl px-5 py-20 md:px-8">
                <div className="mb-9 flex items-end justify-between gap-5"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Browse by mood</p><h2 className="text-3xl font-black tracking-tight md:text-4xl">Shop by category</h2></div><Link to="/shop" className="hidden items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#e56b45] sm:flex">View all <FaChevronRight size={12} /></Link></div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                            {mockCategories.map((category) => (
                                <Link
                                    key={category.id}
                                    to={`/shop?category=${category.name}`}
                                    className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-slate-200 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#e56b45] focus:ring-offset-2"
                                >
                                    <img
                                        src={category.image}
                                        alt={`${category.name} products`}
                                        loading="lazy"
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                                    <div className="absolute inset-x-0 bottom-0 p-4 text-left">
                                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">Explore</p>
                                        <h3 className="font-semibold leading-tight text-white transition-colors group-hover:text-primary">
                                            {category.name}
                                        </h3>
                                    </div>
                                </Link>
                            ))}
                </div>
            </motion.section>

            <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} variants={reveal} transition={{ duration: 0.6 }} className="border-y border-slate-200 bg-white px-5 py-20 md:px-8">
                <div className="mx-auto max-w-7xl"><div className="mb-10 flex items-end justify-between gap-5"><div><p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Handpicked for you</p><h2 className="text-3xl font-black tracking-tight md:text-4xl">The current favorites</h2></div><Link to="/shop"><Button variant="outline" className="hidden rounded-full sm:inline-flex">View all products <FaArrowRight className="ml-2" /></Button></Link></div>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {featuredProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                    </div>
                </div>
            </motion.section>

            <section className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-16 sm:grid-cols-3 md:px-8">
                {[{ icon: FaTruck, title: 'Delivery that keeps up', text: 'Fast, trackable shipping from trusted sellers.' }, { icon: FaShieldAlt, title: 'Shop with confidence', text: 'Secure payments and verified product details.' }, { icon: FaUndo, title: 'Easy, human returns', text: 'A simple 30-day return promise on eligible items.' }].map(({ icon: Icon, title, text }) => (
                    <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6"><Icon className="mt-1 shrink-0 text-2xl text-[#e56b45]" /><div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div></div>
                ))}
            </section>
            <section className="mx-5 mb-20 overflow-hidden rounded-[2rem] bg-[#e56b45] px-6 py-14 text-center text-white md:mx-auto md:max-w-7xl md:px-10"><p className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">Your next find is waiting</p><h2 className="mx-auto mt-3 max-w-xl text-4xl font-black tracking-tight md:text-5xl">Good things look better in your cart.</h2><Link to="/shop" className="mt-8 inline-flex items-center rounded-full bg-white px-7 py-3 font-bold text-[#e56b45] transition hover:bg-[#10231f] hover:text-white">Explore the shop <FaArrowRight className="ml-2" /></Link></section>
        </div>
    );
};

export default Home;
