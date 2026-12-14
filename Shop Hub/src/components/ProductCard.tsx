import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FaStar, FaShoppingCart, FaHeart } from 'react-icons/fa';
import { Product } from '@/types/index';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import { useCartStore, useWishlistStore, useUserStore } from '@/store/index';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

interface ProductCardProps {
    product: Product;
    index?: number;
}

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2228%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const ProductCard: React.FC<ProductCardProps> = ({ product, index = 0 }) => {
    const prefersReduced = useReducedMotion();
    const navigate = useNavigate();
    const { addItem } = useCartStore();
    const { currentUser } = useUserStore();
    const { items, addItem: addToWishlist, removeItem: removeFromWishlist } = useWishlistStore();

    const inWishlist = items.includes(product.id);

    const getProductImageSource = (): string => {
        const candidates: any[] = [];
        if (product.image) candidates.push(product.image);
        if (Array.isArray(product.images)) candidates.push(...product.images);

        const firstValid = candidates.find((item) => {
            if (typeof item === 'string') return item.trim().length > 0;
            if (item && typeof item === 'object') {
                return (typeof item.url === 'string' && item.url.trim().length > 0)
                    || (typeof item.secure_url === 'string' && item.secure_url.trim().length > 0)
                    || (typeof item.secureUrl === 'string' && item.secureUrl.trim().length > 0);
            }
            return false;
        });

        if (!firstValid) return placeholderImage;

        if (typeof firstValid === 'string') {
            return resolveImageUrl(firstValid.trim());
        }

        const imageUrl = firstValid.secure_url || firstValid.secureUrl || firstValid.url || '';
        return resolveImageUrl(String(imageUrl).trim()) || placeholderImage;
    };

    const imageSrc = getProductImageSource();

    const handleAddToCart = () => {
        addItem(product, 1);
        toast.success(`Added "${product.name}" to cart`);
    };

    const handleWishlist = async () => {
        if (!currentUser) {
            toast.info('Please sign in to save items to your wishlist');
            navigate('/login');
            return;
        }

        try {
            if (inWishlist) {
                await removeFromWishlist(product.id);
                toast.info('Removed from wishlist');
            } else {
                await addToWishlist(product.id);
                toast.success('Saved to wishlist');
            }
        } catch {
            toast.error('Unable to update wishlist. Please try again.');
        }
    };

    const reviewCount = typeof product.reviewCount === 'number'
        ? product.reviewCount
        : (Array.isArray(product.reviews) ? product.reviews.length : Number(product.reviews || 0));

    return (
        <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{
                duration: prefersReduced ? 0 : 0.38,
                delay: prefersReduced ? 0 : Math.min(index, 7) * 0.045,
                ease: [0.22, 1, 0.36, 1],
            }}
            whileHover={prefersReduced ? undefined : { y: -4 }}
            className="group flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
            {/* Image */}
            <Link
                to={`/product/${product.id}`}
                className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800"
            >
                <img
                    src={imageSrc}
                    alt={product.name}
                    loading="lazy"
                    onError={(event) => {
                        if (event.currentTarget.src !== placeholderImage) {
                            event.currentTarget.src = placeholderImage;
                        }
                    }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />

                {product.discount && product.discount > 0 ? (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white shadow">
                        -{Math.round(product.discount)}%
                    </span>
                ) : null}

                {product.badge && !product.discount && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-lime-accent shadow">
                        {product.badge}
                    </span>
                )}

                {product.stock === 0 && (
                    <div className="absolute inset-x-3 bottom-3 rounded-xl bg-slate-950/80 px-3 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                        Out of Stock
                    </div>
                )}
            </Link>

            {/* Content */}
            <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                <p className="mb-1 truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {product.category}
                </p>

                <Link to={`/product/${product.id}`}>
                    <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-bold text-slate-900 transition group-hover:text-primary dark:text-slate-100">
                        {product.name}
                    </h3>
                </Link>

                {/* Rating */}
                <div className="my-2 flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <FaStar
                            key={i}
                            size={11}
                            className={i < Math.round(product.rating || 0) ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'}
                        />
                    ))}
                    <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">({reviewCount})</span>
                </div>

                {/* Price */}
                <div className="mb-3 flex flex-wrap items-baseline gap-2">
                    <p className="text-base font-black text-primary dark:text-primary-dark">
                        {formatPrice(product.price)}
                    </p>
                    {product.originalPrice && product.originalPrice > product.price && (
                        <p className="text-xs text-slate-400 line-through">
                            {formatPrice(product.originalPrice)}
                        </p>
                    )}
                </div>

                <div className="flex-1" />

                {/* Actions */}
                <div className="mt-1 flex gap-2">
                    <motion.button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={product.stock === 0}
                        whileTap={prefersReduced || product.stock === 0 ? undefined : { scale: 0.96 }}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors ${product.stock === 0
                            ? 'cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
                            : 'bg-primary text-white shadow-sm hover:bg-primary-hover'
                            }`}
                    >
                        <FaShoppingCart size={13} />
                        {product.stock === 0 ? 'Sold Out' : 'Add to Cart'}
                    </motion.button>

                    <motion.button
                        type="button"
                        onClick={handleWishlist}
                        whileTap={prefersReduced ? undefined : { scale: 0.86 }}
                        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                        className={`flex items-center justify-center rounded-xl border px-3 py-2.5 transition-colors ${inWishlist
                            ? 'border-red-500 bg-red-50 text-red-500 dark:bg-red-950/40'
                            : 'border-slate-200 text-slate-500 hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-400'
                            }`}
                    >
                        <motion.span
                            animate={inWishlist && !prefersReduced ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                            transition={{ duration: 0.25 }}
                            className="inline-flex"
                        >
                            <FaHeart size={14} fill={inWishlist ? 'currentColor' : 'none'} />
                        </motion.span>
                    </motion.button>
                </div>
            </div>
        </motion.div>
    );
};

export default ProductCard;
