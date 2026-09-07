import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaStar, FaShoppingCart, FaHeart, FaShare, FaTruck, FaShieldAlt } from 'react-icons/fa';
import ProductCard from '@/components/ProductCard';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import { useCartStore, useProductStore, useWishlistStore, useUserStore } from '@/store/index';
import Button from '@/components/Button';
import NotFound from '@/components/NotFound';

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2236%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const getProductImageSource = (product: any): string => {
    if (!product) return '';

    const candidates: any[] = [];
    if (product.image) candidates.push(product.image);
    if (Array.isArray(product.images)) candidates.push(...product.images);

    const firstValid = candidates.find((item) => {
        if (typeof item === 'string') return item.trim().length > 0;
        if (item && typeof item === 'object') {
            return typeof item.url === 'string' && item.url.trim().length > 0
                || typeof item.secure_url === 'string' && item.secure_url.trim().length > 0
                || typeof item.secureUrl === 'string' && item.secureUrl.trim().length > 0;
        }
        return false;
    });

    if (!firstValid) return '';

    if (typeof firstValid === 'string') {
        return resolveImageUrl(firstValid.trim()) || '';
    }

    const imageObject = firstValid as any;
    const imageUrl = imageObject.secure_url || imageObject.secureUrl || imageObject.url || '';
    return resolveImageUrl(String(imageUrl).trim()) || '';
};

const ProductDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addItem, saveCartToStorage } = useCartStore();
    const { currentUser } = useUserStore();
    const { items, addItem: addToWishlist } = useWishlistStore();
    const { fetchProductById, products } = useProductStore();
    const [product, setProduct] = React.useState<any | null>(null);
    const [quantity, setQuantity] = React.useState(1);
    const [loading, setLoading] = React.useState(true);
    const [imageIndex, setImageIndex] = React.useState(0);

    React.useEffect(() => {
        const loadProduct = async () => {
            if (id) {
                const fetched = await fetchProductById(id);
                if (!fetched) {
                    setLoading(false);
                    return;
                }
                setProduct(fetched);
                setLoading(false);
            }
        };
        loadProduct();
    }, [id, fetchProductById]);

    // If user is not logged in, show login prompt
    if (!currentUser) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-3xl font-bold mb-4">Welcome to ShopHub</h1>
                    <p className="text-gray-600 mb-8">
                        Please log in to view product details and start shopping.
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

    if (loading) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-3xl font-bold mb-4">Loading product...</h1>
                </div>
            </main>
        );
    }

    if (!product) {
        return <NotFound />;
    }

    const relatedProducts = products.filter(
        p => p.category === product.category && p.id !== product.id
    ).slice(0, 4);

    const productReviews: any[] = Array.isArray(product.reviews) ? product.reviews : [];
    const inWishlist = items.includes(product.id);

    const handleAddToCart = () => {
        addItem(product, quantity);
        if (currentUser) {
            saveCartToStorage(currentUser.id);
        }
        alert('Product added to cart!');
    };

    const handleQuantityChange = (change: number) => {
        const newQuantity = quantity + change;
        if (newQuantity >= 1 && newQuantity <= product.stock) {
            setQuantity(newQuantity);
        }
    };

    return (
        <main className="min-h-screen py-8 px-4">
            <div className="max-w-7xl mx-auto">
                <div className="grid md:grid-cols-2 gap-8 mb-12">
                    {/* Product Images */}
                    <div>
                        <div className="bg-light rounded-lg overflow-hidden mb-4">
                            <img
                                src={getProductImageSource(product) || placeholderImage}
                                alt={product.name}
                                onError={(event) => {
                                    if (event.currentTarget.src !== placeholderImage) {
                                        event.currentTarget.src = placeholderImage;
                                    }
                                }}
                                className="w-full h-96 md:h-full object-cover"
                            />
                        </div>
                    </div>

                    {/* Product Info */}
                    <div className="space-y-6">
                        <div>
                            <p className="text-sm text-gray-500 uppercase tracking-wider">{product.category}</p>
                            <h1 className="text-3xl md:text-4xl font-bold mb-2">{product.name}</h1>
                            <div className="flex items-center gap-4 mb-4">
                                <div className="flex items-center text-yellow-400">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <FaStar
                                            key={i}
                                            size={18}
                                            fill={i < Math.floor(product.rating) ? 'currentColor' : '#e5e7eb'}
                                        />
                                    ))}
                                </div>
                                <span className="text-gray-600">
                                    {product.rating} ({product.reviews} reviews)
                                </span>
                            </div>
                        </div>

                        {/* Price */}
                        <div className="border-y py-4">
                            <div className="flex items-center gap-4 mb-2">
                                <span className="text-3xl font-bold text-primary">
                                    {formatPrice(product.price)}
                                </span>
                                {product.originalPrice && (
                                    <>
                                        <span className="text-xl line-through text-gray-400">
                                            {formatPrice(product.originalPrice)}
                                        </span>
                                        <span className="bg-danger text-white px-2 py-1 rounded text-sm font-bold">
                                            Save {product.discount}%
                                        </span>
                                    </>
                                )}
                            </div>
                            <p className="text-gray-600">
                                {product.stock > 0 ? (
                                    <span className="text-success font-semibold">✓ In Stock ({product.stock} available)</span>
                                ) : (
                                    <span className="text-danger font-semibold">Out of Stock</span>
                                )}
                            </p>
                        </div>

                        {/* Description */}
                        <p className="text-gray-700 leading-relaxed">{product.description}</p>

                        {/* Seller Info */}
                        <div className="bg-light p-4 rounded-lg">
                            <p className="text-sm text-gray-600">Seller</p>
                            <p className="font-semibold text-lg">{product.seller}</p>
                            <p className="text-sm text-gray-600 mt-2">✓ Verified Seller | 4.8★ Rating</p>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3 p-3 bg-light rounded">
                                <FaTruck className="text-primary text-xl" />
                                <div>
                                    <p className="text-sm text-gray-600">Delivery</p>
                                    <p className="font-semibold">2-5 Days</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-light rounded">
                                <FaShieldAlt className="text-primary text-xl" />
                                <div>
                                    <p className="text-sm text-gray-600">Protection</p>
                                    <p className="font-semibold">Buyer Safe</p>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="space-y-4">
                            <div className="flex items-center border rounded-lg">
                                <button
                                    onClick={() => handleQuantityChange(-1)}
                                    className="px-4 py-2 text-gray-600 hover:bg-light transition"
                                >
                                    −
                                </button>
                                <input
                                    type="number"
                                    value={quantity}
                                    readOnly
                                    className="flex-1 text-center py-2 border-l border-r"
                                />
                                <button
                                    onClick={() => handleQuantityChange(1)}
                                    className="px-4 py-2 text-gray-600 hover:bg-light transition"
                                >
                                    +
                                </button>
                            </div>

                            <div className="flex gap-4">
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
                                    variant="outline"
                                    size="lg"
                                    onClick={async () => {
                                        if (!currentUser) {
                                            alert('Please log in to add items to your wishlist');
                                            return;
                                        }
                                        try {
                                            await addToWishlist(product.id);
                                        } catch (error) {
                                            console.error('Failed to add to wishlist:', error);
                                            alert('Failed to add to wishlist. Please try again.');
                                        }
                                    }}
                                >
                                    <FaHeart fill={inWishlist ? 'currentColor' : 'none'} />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="lg"
                                >
                                    <FaShare />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Reviews Section */}
                <section className="mb-16">
                    <h2 className="text-3xl font-bold mb-6">Customer Reviews</h2>
                    <div className="grid md:grid-cols-3 gap-6">
                        {productReviews.map(review => (
                            <div key={review.id} className="bg-white p-6 rounded-lg border">
                                <div className="flex items-center gap-2 mb-3">
                                    <div className="flex text-yellow-400">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <FaStar
                                                key={i}
                                                size={14}
                                                fill={i < review.rating ? 'currentColor' : '#e5e7eb'}
                                            />
                                        ))}
                                    </div>
                                    {review.verified && <span className="text-xs bg-success text-white px-2 py-1 rounded">✓ Verified</span>}
                                </div>
                                <h3 className="font-bold mb-2">{review.title}</h3>
                                <p className="text-sm text-gray-600 mb-3">{review.comment}</p>
                                <p className="text-sm text-gray-500">By {review.userName}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Related Products */}
                <section>
                    <h2 className="text-3xl font-bold mb-6">Related Products</h2>
                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {relatedProducts.map(relatedProduct => (
                            <ProductCard key={relatedProduct.id} product={relatedProduct} />
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
};

export default ProductDetail;
