import React from 'react';
import { useCartStore, useProductStore, useUserStore } from '@/store/index';
import { Link, useNavigate } from 'react-router-dom';
import { FaTrash, FaArrowLeft } from 'react-icons/fa';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import Button from '@/components/Button';

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2236%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const Cart: React.FC = () => {
    const { items, removeItem, updateQuantity, getTotalPrice, saveCartToStorage } = useCartStore();
    const { products, fetchProducts, loading } = useProductStore();
    const { currentUser } = useUserStore();
    const navigate = useNavigate();

    React.useEffect(() => {
        if (products.length === 0) {
            fetchProducts();
        }
    }, [products.length, fetchProducts]);

    // If user is not logged in, show login prompt
    if (!currentUser) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-3xl font-bold mb-4">Your Shopping Cart</h1>
                    <p className="text-gray-600 mb-8">
                        Please log in to view and manage your cart.
                    </p>
                    <div className="space-y-4">
                        <a
                            href="/login"
                            className="block w-full bg-primary text-white py-3 px-6 rounded-lg hover:bg-primary/90 transition"
                        >
                            Log In
                        </a>
                        <a
                            href="/register"
                            className="block w-full border border-primary text-primary py-3 px-6 rounded-lg hover:bg-primary hover:text-white transition"
                        >
                            Create Account
                        </a>
                    </div>
                </div>
            </main>
        );
    }

    const cartItems = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return { ...item, product };
    }).filter(item => item.product);

    const subtotal = getTotalPrice();
    const shipping = subtotal > 50 ? 0 : 10;
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;
    const cartHasOutOfStock = cartItems.some(item => item.product?.stock === 0);
    const cartHasInvalidQty = cartItems.some(item => item.quantity > (item.product?.stock || 0));
    const checkoutDisabled = cartHasOutOfStock || cartHasInvalidQty;
    const isLoadingProducts = items.length > 0 && products.length === 0 && loading;

    const handleRemoveItem = (productId: string) => {
        removeItem(productId);
        if (currentUser) {
            saveCartToStorage(currentUser.id);
        }
    };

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

        if (currentUser) {
            saveCartToStorage(currentUser.id);
        }
    };

    if (isLoadingProducts) {
        return (
            <main className="min-h-screen py-12 px-4">
                <div className="max-w-4xl mx-auto text-center">
                    <h1 className="text-4xl font-bold mb-4">Shopping Cart</h1>
                    <p className="text-gray-600">Loading your cart items...</p>
                </div>
            </main>
        );
    }

    if (cartItems.length === 0) {
        return (
            <main className="min-h-screen py-12 px-4">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-4xl font-bold mb-8">Shopping Cart</h1>
                    <div className="bg-light rounded-lg p-12 text-center">
                        <div className="text-6xl mb-4">🛒</div>
                        <p className="text-xl text-gray-600 mb-4">Your cart is empty</p>
                        <p className="text-gray-500 mb-6">Start shopping to add items to your cart</p>
                        <Link
                            to="/shop"
                            className="inline-block bg-primary text-white px-8 py-3 rounded-lg hover:bg-opacity-90 transition"
                        >
                            Continue Shopping
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen py-12 px-4">
            <div className="max-w-6xl mx-auto">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-primary hover:text-secondary transition mb-8"
                >
                    <FaArrowLeft /> Back
                </button>

                <h1 className="text-4xl font-bold mb-8">Shopping Cart</h1>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Cart Items */}
                    <div className="lg:col-span-2 space-y-4">
                        {cartItems.map(item => (
                            <div key={item.productId} className="bg-white p-4 rounded-lg shadow flex gap-4">
                                {/* Image */}
                                <img
                                    src={resolveImageUrl(item.product!.image || item.product!.images?.[0] || '') || placeholderImage}
                                    alt={item.product!.name}
                                    onError={(event) => {
                                        if (event.currentTarget.src !== placeholderImage) {
                                            event.currentTarget.src = placeholderImage;
                                        }
                                    }}
                                    className="w-24 h-24 object-cover rounded"
                                />

                                {/* Details */}
                                <div className="flex-1 min-w-0">
                                    <Link
                                        to={`/product/${item.productId}`}
                                        className="font-semibold hover:text-primary transition block truncate"
                                    >
                                        {item.product!.name}
                                    </Link>
                                    <p className="text-sm text-gray-600">By {item.product!.seller}</p>
                                    <p className="text-primary font-bold mt-2">{formatPrice(item.price)}</p>
                                </div>

                                {/* Quantity */}
                                <div className="flex items-center border rounded">
                                    <button
                                        onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                                        className="px-3 py-1 text-gray-600 hover:bg-light"
                                        aria-label="Decrease quantity"
                                    >
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={item.quantity}
                                        readOnly
                                        className="w-12 text-center py-1 border-l border-r"
                                    />
                                    <button
                                        onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                                        className="px-3 py-1 text-gray-600 hover:bg-light"
                                        disabled={item.product!.stock <= item.quantity}
                                        aria-label="Increase quantity"
                                    >
                                        +
                                    </button>
                                </div>

                                {/* Total */}
                                <div className="text-right min-w-fit">
                                    <p className="font-bold">{formatPrice(item.price * item.quantity)}</p>
                                    <button
                                        onClick={() => handleRemoveItem(item.productId)}
                                        className="text-danger text-sm hover:underline mt-2"
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Order Summary */}
                    <div className="h-fit">
                        <div className="bg-white p-6 rounded-lg shadow space-y-4 sticky top-20">
                            <h2 className="text-2xl font-bold">Order Summary</h2>

                            <div className="space-y-3 border-t pt-4">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Subtotal</span>
                                    <span>{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Shipping</span>
                                    <span>
                                        {shipping === 0 ? (
                                            <span className="text-success font-semibold">FREE</span>
                                        ) : (
                                            formatPrice(shipping)
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Tax (8%)</span>
                                    <span>{formatPrice(tax)}</span>
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <div className="flex justify-between text-lg font-bold mb-4">
                                    <span>Total:</span>
                                    <span className="text-primary">{formatPrice(total)}</span>
                                </div>
                            </div>

                            {checkoutDisabled && (
                                <div className="mb-4 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-800">
                                    Please remove out-of-stock items or update quantities to available stock before checkout.
                                </div>
                            )}

                            <Button
                                variant="primary"
                                size="lg"
                                onClick={() => navigate('/checkout')}
                                className="w-full"
                                disabled={checkoutDisabled}
                            >
                                Proceed to Checkout
                            </Button>

                            <Button
                                variant="outline"
                                size="lg"
                                onClick={() => navigate('/shop')}
                                className="w-full"
                            >
                                Continue Shopping
                            </Button>

                            {shipping === 0 && (
                                <div className="bg-green-50 border border-success p-3 rounded text-sm text-success">
                                    ✓ You get FREE shipping on this order!
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Cart;
