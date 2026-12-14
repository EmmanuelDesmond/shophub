import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaStar, FaShoppingCart, FaHeart, FaShare, FaTruck, FaShieldAlt, FaArrowLeft, FaBolt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import ProductCard from '@/components/ProductCard';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import { apiCall, useCartStore, useProductStore, useWishlistStore, useUserStore } from '@/store/index';
import Button from '@/components/Button';
import NotFound from '@/components/NotFound';

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2228%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const ProductDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addItem } = useCartStore();
    const { currentUser } = useUserStore();
    const { items, addItem: addToWishlist, removeItem: removeFromWishlist } = useWishlistStore();
    const { fetchProductById, products, fetchProducts } = useProductStore();

    const [product, setProduct] = React.useState<any | null>(null);
    const [quantity, setQuantity] = React.useState(1);
    const [loading, setLoading] = React.useState(true);
    const [imageIndex, setImageIndex] = React.useState(0);

    // Review form state
    const [reviewRating, setReviewRating] = React.useState(5);
    const [reviewTitle, setReviewTitle] = React.useState('');
    const [reviewComment, setReviewComment] = React.useState('');
    const [submittingReview, setSubmittingReview] = React.useState(false);

    React.useEffect(() => {
        if (products.length === 0) fetchProducts();
    }, [products.length, fetchProducts]);

    React.useEffect(() => {
        let mounted = true;
        const loadProduct = async () => {
            if (!id) return;
            setLoading(true);
            setImageIndex(0);
            const fetched = await fetchProductById(id);
            if (mounted) {
                setProduct(fetched);
                setLoading(false);
            }
        };
        loadProduct();
        return () => { mounted = false; };
    }, [id, fetchProductById]);

    if (loading) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center px-4">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-primary" />
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Loading product details...</p>
                </div>
            </main>
        );
    }

    if (!product) {
        return <NotFound />;
    }

    const allImages: string[] = Array.from(
        new Set(
            [product.image, ...(Array.isArray(product.images) ? product.images : [])]
                .filter(Boolean)
                .map((img) => resolveImageUrl(String(img)))
                .filter(Boolean)
        )
    );
    const activeImage = allImages[imageIndex] || placeholderImage;

    const relatedProducts = products
        .filter(p => p.category === product.category && p.id !== product.id)
        .slice(0, 4);

    const productReviews: any[] = Array.isArray(product.reviewsList)
        ? product.reviewsList
        : (Array.isArray(product.reviews) ? product.reviews : []);

    const reviewCount = typeof product.reviewCount === 'number'
        ? product.reviewCount
        : productReviews.length;

    const inWishlist = items.includes(product.id);

    const handleAddToCart = () => {
        addItem(product, quantity);
        toast.success(`Added ${quantity} × "${product.name}" to your cart`);
    };

    const handleBuyNow = () => {
        addItem(product, quantity);
        navigate('/checkout');
    };

    const handleWishlistToggle = async () => {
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
                toast.success('Added to wishlist');
            }
        } catch {
            toast.error('Unable to update wishlist');
        }
    };

    const handleShare = async () => {
        const shareUrl = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: product.name, url: shareUrl });
            } else {
                await navigator.clipboard.writeText(shareUrl);
                toast.success('Product link copied to clipboard!');
            }
        } catch {
            // user cancelled share
        }
    };

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) {
            toast.info('Please sign in to leave a review');
            navigate('/login');
            return;
        }
        setSubmittingReview(true);
        try {
            const res = await apiCall(`/products/${product.id}/reviews`, {
                method: 'POST',
                body: JSON.stringify({
                    rating: reviewRating,
                    title: reviewTitle,
                    comment: reviewComment
                })
            });
            setProduct((prev: any) => ({
                ...prev,
                rating: res.data.rating,
                reviewCount: res.data.reviewCount,
                reviews: res.data.reviewCount,
                reviewsList: res.data.reviews
            }));
            setReviewTitle('');
            setReviewComment('');
            setReviewRating(5);
            toast.success('Thank you! Your review has been published.');
        } catch (err: any) {
            toast.error(err.message || 'Unable to submit review');
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleQuantityChange = (change: number) => {
        const next = quantity + change;
        if (next >= 1 && next <= Math.max(1, product.stock)) {
            setQuantity(next);
        }
    };

    return (
        <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary dark:text-slate-300"
                >
                    <FaArrowLeft size={12} /> Back
                </button>

                <div className="mb-14 grid gap-8 lg:grid-cols-2 lg:gap-12">
                    {/* Product Gallery */}
                    <div className="space-y-4">
                        <div className="aspect-square overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <img
                                src={activeImage}
                                alt={product.name}
                                onError={(event) => {
                                    if (event.currentTarget.src !== placeholderImage) {
                                        event.currentTarget.src = placeholderImage;
                                    }
                                }}
                                className="h-full w-full object-cover"
                            />
                        </div>
                        {allImages.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-1">
                                {allImages.map((img, idx) => (
                                    <button
                                        key={img}
                                        type="button"
                                        onClick={() => setImageIndex(idx)}
                                        className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${idx === imageIndex ? 'border-primary ring-2 ring-primary/20' : 'border-slate-200 opacity-70 hover:opacity-100 dark:border-slate-700'}`}
                                    >
                                        <img src={img} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div className="space-y-6">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    to={`/shop?category=${encodeURIComponent(product.category)}`}
                                    className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary dark:bg-orange-950/40"
                                >
                                    {product.category}
                                </Link>
                                {product.brand && (
                                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                        {product.brand}
                                    </span>
                                )}
                            </div>
                            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 dark:text-white md:text-4xl">
                                {product.name}
                            </h1>
                            <div className="mt-3 flex items-center gap-3">
                                <div className="flex items-center gap-1 text-amber-400">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <FaStar
                                            key={i}
                                            size={16}
                                            className={i < Math.round(product.rating || 0) ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'}
                                        />
                                    ))}
                                </div>
                                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    {(product.rating || 0).toFixed(1)} ({reviewCount} review{reviewCount === 1 ? '' : 's'})
                                </span>
                            </div>
                        </div>

                        {/* Price */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex flex-wrap items-baseline gap-3">
                                <span className="text-3xl font-black text-primary dark:text-primary-dark">
                                    {formatPrice(product.price)}
                                </span>
                                {product.originalPrice && product.originalPrice > product.price && (
                                    <>
                                        <span className="text-lg text-slate-400 line-through">
                                            {formatPrice(product.originalPrice)}
                                        </span>
                                        {product.discount && (
                                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                                Save {Math.round(product.discount)}%
                                            </span>
                                        )}
                                    </>
                                )}
                            </div>
                            <p className="mt-2 text-sm">
                                {product.stock > 0 ? (
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                        ✓ In Stock ({product.stock} available)
                                    </span>
                                ) : (
                                    <span className="font-bold text-danger">Out of Stock</span>
                                )}
                            </p>
                        </div>

                        {/* Description */}
                        <p className="text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                            {product.description}
                        </p>

                        {/* Seller & Protection */}
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Seller</p>
                                <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">{product.seller}</p>
                            </div>
                            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                <FaTruck className="text-xl text-primary" />
                                <div>
                                    <p className="text-[11px] text-slate-400">Delivery</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">1–5 Days</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                <FaShieldAlt className="text-xl text-primary" />
                                <div>
                                    <p className="text-[11px] text-slate-400">Protection</p>
                                    <p className="text-sm font-bold text-slate-900 dark:text-white">Buyer Safe</p>
                                </div>
                            </div>
                        </div>

                        {/* Quantity & Actions */}
                        <div className="space-y-3 pt-2">
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                    <button
                                        type="button"
                                        onClick={() => handleQuantityChange(-1)}
                                        className="px-4 py-2.5 text-lg font-bold text-slate-600 hover:text-primary dark:text-slate-300"
                                        aria-label="Decrease quantity"
                                    >
                                        −
                                    </button>
                                    <span className="min-w-[3rem] text-center text-sm font-bold text-slate-900 dark:text-white">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleQuantityChange(1)}
                                        disabled={quantity >= product.stock}
                                        className="px-4 py-2.5 text-lg font-bold text-slate-600 hover:text-primary disabled:opacity-40 dark:text-slate-300"
                                        aria-label="Increase quantity"
                                    >
                                        +
                                    </button>
                                </div>

                                <Button
                                    variant="primary"
                                    size="lg"
                                    onClick={handleAddToCart}
                                    disabled={product.stock === 0}
                                    icon={<FaShoppingCart />}
                                    className="flex-1"
                                >
                                    Add to Cart
                                </Button>

                                <Button
                                    variant="secondary"
                                    size="lg"
                                    onClick={handleBuyNow}
                                    disabled={product.stock === 0}
                                    icon={<FaBolt className="text-lime-accent" />}
                                    className="text-lime-accent"
                                >
                                    Buy Now
                                </Button>
                            </div>

                            <div className="flex gap-3">
                                <Button variant="outline" size="md" onClick={handleWishlistToggle} className="flex-1">
                                    <FaHeart fill={inWishlist ? 'currentColor' : 'none'} />
                                    {inWishlist ? 'Saved in Wishlist' : 'Save to Wishlist'}
                                </Button>
                                <Button variant="outline" size="md" onClick={handleShare}>
                                    <FaShare /> Share
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Customer Reviews + Review Form */}
                <section className="mb-16 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
                    <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800 md:flex-row md:items-center">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 dark:text-white">Customer Reviews</h2>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Average rating {(product.rating || 0).toFixed(1)} out of 5 ({reviewCount} review{reviewCount === 1 ? '' : 's'})
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                        <div className="space-y-4">
                            {productReviews.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-700">
                                    <p className="font-bold text-slate-700 dark:text-slate-300">No reviews yet</p>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Be the first shopper to review this product.</p>
                                </div>
                            ) : (
                                productReviews.map((review, idx) => (
                                    <div key={review._id || review.id || idx} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/50">
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1 text-amber-400">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <FaStar key={i} size={13} className={i < review.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'} />
                                                ))}
                                            </div>
                                            {review.verified && (
                                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    ✓ Verified Purchase
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{review.title}</h3>
                                        <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-300">{review.comment}</p>
                                        <p className="mt-2 text-xs font-medium text-slate-400">By {review.userName}</p>
                                    </div>
                                ))
                            )}
                        </div>

                        <form onSubmit={handleSubmitReview} className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/60">
                            <h3 className="text-lg font-black text-slate-900 dark:text-white">Write a review</h3>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Share your experience with other shoppers.</p>

                            <div className="mt-4 space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Rating</label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setReviewRating(star)}
                                                className={`rounded-lg p-2 transition ${star <= reviewRating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`}
                                            >
                                                <FaStar size={20} />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Title *</label>
                                    <input
                                        required
                                        value={reviewTitle}
                                        onChange={(e) => setReviewTitle(e.target.value)}
                                        placeholder="Great build quality"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Review *</label>
                                    <textarea
                                        required
                                        rows={3}
                                        value={reviewComment}
                                        onChange={(e) => setReviewComment(e.target.value)}
                                        placeholder="What did you like or dislike?"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                    />
                                </div>

                                <Button type="submit" isLoading={submittingReview} className="w-full">
                                    {currentUser ? 'Submit Review' : 'Sign in to Review'}
                                </Button>
                            </div>
                        </form>
                    </div>
                </section>

                {/* Related Products */}
                {relatedProducts.length > 0 && (
                    <section>
                        <h2 className="mb-6 text-2xl font-black text-slate-900 dark:text-white">Related Products</h2>
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            {relatedProducts.map(relatedProduct => (
                                <ProductCard key={relatedProduct.id} product={relatedProduct} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
};

export default ProductDetail;
