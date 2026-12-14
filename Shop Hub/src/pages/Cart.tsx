import React from 'react';
import { useCartStore, useProductStore, useUserStore } from '@/store/index';
import { useSettings } from '@/contexts/SettingsContext';
import { Link, useNavigate } from 'react-router-dom';
import { FaTrash, FaArrowLeft, FaArrowRight, FaShoppingBag } from 'react-icons/fa';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import Button from '@/components/Button';

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2228%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const Cart: React.FC = () => {
    const { items, removeItem, updateQuantity, getTotalPrice } = useCartStore();
    const { products, fetchProducts, loading } = useProductStore();
    const { currentUser } = useUserStore();
    const { storeConfig } = useSettings();
    const navigate = useNavigate();

    React.useEffect(() => {
        if (products.length === 0) {
            fetchProducts();
        }
    }, [products.length, fetchProducts]);

    const cartItems = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return { ...item, product };
    }).filter(item => item.product);

    const subtotal = getTotalPrice();
    const shipping = subtotal >= storeConfig.freeShippingThreshold ? 0 : storeConfig.standardShippingCost;
    const tax = Math.round(subtotal * storeConfig.taxRate * 100) / 100;
    const total = subtotal + shipping + tax;
    const cartHasOutOfStock = cartItems.some(item => item.product?.stock === 0);
    const cartHasInvalidQty = cartItems.some(item => item.quantity > (item.product?.stock || 0));
    const checkoutDisabled = cartHasOutOfStock || cartHasInvalidQty;
    const isLoadingProducts = items.length > 0 && products.length === 0 && loading;

    const handleUpdateQuantity = (productId: string, quantity: number) => {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        if (quantity <= 0) {
            removeItem(productId);
        } else if (quantity > product.stock) {
            updateQuantity(productId, product.stock);
        } else {
            updateQuantity(productId, quantity);
        }
    };

    if (isLoadingProducts) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center px-4">
                <p className="text-slate-500 dark:text-slate-400">Loading your cart...</p>
            </main>
        );
    }

    if (cartItems.length === 0) {
        return (
            <main className="min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-3xl text-primary dark:bg-orange-950/40">
                        <FaShoppingBag />
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white">Your cart is empty</h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Explore the ShopHub catalog and add items to your cart.
                    </p>
                    <Link
                        to="/shop"
                        className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-bold text-white transition hover:bg-primary-hover"
                    >
                        Start Shopping <FaArrowRight />
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary dark:text-slate-300"
                >
                    <FaArrowLeft size={12} /> Continue browsing
                </button>

                <h1 className="mb-8 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                    Shopping Cart ({cartItems.reduce((sum, i) => sum + i.quantity, 0)})
                </h1>

                <div className="grid gap-8 lg:grid-cols-3">
                    {/* Cart Items */}
                    <div className="space-y-4 lg:col-span-2">
                        {cartItems.map(item => (
                            <div
                                key={item.productId}
                                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
                            >
                                <div className="flex flex-1 items-center gap-4 min-w-0">
                                    <Link to={`/product/${item.productId}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                                        <img
                                            src={resolveImageUrl(item.product!.image || item.product!.images?.[0] || '') || placeholderImage}
                                            alt={item.product!.name}
                                            onError={(event) => {
                                                if (event.currentTarget.src !== placeholderImage) {
                                                    event.currentTarget.src = placeholderImage;
                                                }
                                            }}
                                            className="h-full w-full object-cover"
                                        />
                                    </Link>
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            to={`/product/${item.productId}`}
                                            className="block truncate font-bold text-slate-900 transition hover:text-primary dark:text-white"
                                        >
                                            {item.product!.name}
                                        </Link>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Sold by {item.product!.seller}</p>
                                        <p className="mt-1 text-sm font-black text-primary dark:text-primary-dark">{formatPrice(item.price)}</p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 dark:border-slate-800 sm:border-0 sm:pt-0">
                                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                                        <button
                                            type="button"
                                            onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                                            className="px-3 py-1.5 font-bold text-slate-600 hover:text-primary dark:text-slate-300"
                                            aria-label="Decrease quantity"
                                        >
                                            −
                                        </button>
                                        <span className="w-10 text-center text-sm font-bold text-slate-900 dark:text-white">
                                            {item.quantity}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                                            className="px-3 py-1.5 font-bold text-slate-600 hover:text-primary disabled:opacity-40 dark:text-slate-300"
                                            disabled={item.product!.stock <= item.quantity}
                                            aria-label="Increase quantity"
                                        >
                                            +
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <p className="font-black text-slate-900 dark:text-white">{formatPrice(item.price * item.quantity)}</p>
                                        <button
                                            type="button"
                                            onClick={() => removeItem(item.productId)}
                                            aria-label={`Remove ${item.product!.name}`}
                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-danger dark:hover:bg-red-950/40"
                                        >
                                            <FaTrash size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Order Summary */}
                    <div className="h-fit">
                        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-28">
                            <h2 className="text-xl font-black text-slate-900 dark:text-white">Order Summary</h2>

                            <div className="space-y-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                                <div className="flex justify-between">
                                    <span className="text-slate-500 dark:text-slate-400">Subtotal</span>
                                    <span className="font-semibold">{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500 dark:text-slate-400">Standard Shipping</span>
                                    <span>
                                        {shipping === 0 ? (
                                            <span className="font-bold text-emerald-600 dark:text-emerald-400">FREE</span>
                                        ) : (
                                            formatPrice(shipping)
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500 dark:text-slate-400">Estimated Tax ({Math.round(storeConfig.taxRate * 100)}%)</span>
                                    <span className="font-semibold">{formatPrice(tax)}</span>
                                </div>
                            </div>

                            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                                <div className="mb-4 flex justify-between text-lg font-black">
                                    <span>Total</span>
                                    <span className="text-primary dark:text-primary-dark">{formatPrice(total)}</span>
                                </div>
                            </div>

                            {checkoutDisabled && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                                    Please remove out-of-stock items or adjust quantities before proceeding.
                                </div>
                            )}

                            <Button
                                variant="primary"
                                size="lg"
                                onClick={() => navigate(currentUser ? '/checkout' : '/login')}
                                className="w-full"
                                disabled={checkoutDisabled}
                            >
                                {currentUser ? 'Proceed to Checkout' : 'Sign in to Checkout'}
                            </Button>

                            <Button
                                variant="outline"
                                size="md"
                                onClick={() => navigate('/shop')}
                                className="w-full"
                            >
                                Continue Shopping
                            </Button>

                            {shipping === 0 ? (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                                    ✓ You unlocked FREE standard shipping!
                                </div>
                            ) : (
                                <p className="text-center text-xs text-slate-400">
                                    Add {formatPrice(storeConfig.freeShippingThreshold - subtotal)} more for free standard shipping.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Cart;
