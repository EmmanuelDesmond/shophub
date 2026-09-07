import React from 'react';
import { FaStar, FaShoppingCart, FaHeart } from 'react-icons/fa';
import { Product } from '@/types/index';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import { useCartStore, useWishlistStore, useUserStore } from '@/store/index';
import { Link } from 'react-router-dom';

interface ProductCardProps {
    product: Product;
}

const placeholderImage = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22 viewBox=%220 0 400 400%22%3E%3Crect width=%22400%22 height=%22400%22 fill=%22%23f3f4f6%22/%3E%3Ctext x=%22200%22 y=%22210%22 font-family=%22Arial%22 font-size=%2236%22 fill=%22%239ca3af%22 text-anchor=%22middle%22%3ENo Image%3C/text%3E%3C/svg%3E';

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
    const { addItem, saveCartToStorage } = useCartStore();
    const { currentUser } = useUserStore();
    const { items, addItem: addToWishlist, removeItem: removeFromWishlist } = useWishlistStore();
    const [quantity, setQuantity] = React.useState(1);

    const inWishlist = items.includes(product.id);

    const getProductImageSource = (): string => {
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

        if (!firstValid) return placeholderImage;

        if (typeof firstValid === 'string') {
            return resolveImageUrl(firstValid.trim());
        }

        const imageObject = firstValid as any;
        const imageUrl = imageObject.secure_url || imageObject.secureUrl || imageObject.url || '';
        return resolveImageUrl(String(imageUrl).trim()) || placeholderImage;
    };

    const imageSrc = getProductImageSource();

    const handleAddToCart = () => {
        addItem(product, quantity);
        if (currentUser) {
            saveCartToStorage(currentUser.id);
        }
        setQuantity(1);
    };

    const handleWishlist = async () => {
        if (!currentUser) {
            // Redirect to login or show message
            alert('Please log in to add items to your wishlist');
            return;
        }

        try {
            if (inWishlist) {
                await removeFromWishlist(product.id);
            } else {
                await addToWishlist(product.id);
            }
        } catch (error) {
            console.error('Wishlist operation failed:', error);
            alert('Failed to update wishlist. Please try again.');
        }
    };

    return (
        <div className="w-full bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group flex flex-col">

            {/* Image */}
            <Link
                to={`/product/${product.id}`}
                className="relative aspect-square overflow-hidden bg-gray-100"
            >
                <img
                    src={imageSrc}
                    alt={product.name}
                    onError={(event) => {
                        if (event.currentTarget.src !== placeholderImage) {
                            event.currentTarget.src = placeholderImage;
                        }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />

                {product.discount && (
                    <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold">
                        -{product.discount}%
                    </div>
                )}

                {product.stock === 0 && (
                    <div className="absolute inset-x-3 bottom-3 bg-black/70 text-white text-xs font-semibold uppercase tracking-wide px-2 py-1 rounded">
                        Out of Stock
                    </div>
                )}
            </Link>

            {/* Content */}
            <div className="flex flex-1 flex-col p-4">

                <p className="text-xs text-gray-500 mb-1">{product.category}</p>

                <Link to={`/product/${product.id}`}>
                    <h3 className="font-medium text-sm line-clamp-2 min-h-[40px]">
                        {product.name}
                    </h3>
                </Link>

                {/* Rating */}
                <div className="flex items-center gap-1 my-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <FaStar
                            key={i}
                            size={12}
                            className={i < Math.floor(product.rating) ? "text-yellow-400" : "text-gray-300"}
                        />
                    ))}
                    <span className="text-xs text-gray-500">({product.reviews})</span>
                </div>

                {/* Price */}
                <div className="mb-2">
                    <p className="text-base font-bold text-primary">
                        {formatPrice(product.price)}
                    </p>
                    {product.originalPrice && (
                        <p className="text-xs text-gray-400 line-through">
                            {formatPrice(product.originalPrice)}
                        </p>
                    )}
                </div>

                {/* Spacer pushes buttons down evenly */}
                <div className="flex-1"></div>

                {/* Actions */}
                <div className="flex gap-2 mt-2">
                    <button
                        onClick={handleAddToCart}
                        disabled={product.stock === 0}
                        className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs transition ${product.stock === 0 ? 'bg-gray-300 text-gray-600 cursor-not-allowed' : 'bg-primary text-white hover:opacity-90'}`}
                    >
                        <FaShoppingCart size={14} />
                        Add
                    </button>

                    <button
                        onClick={handleWishlist}
                        className={`px-2 py-2 rounded-lg border ${inWishlist
                            ? 'border-red-500 text-red-500'
                            : 'border-gray-300 text-gray-500'
                            }`}
                    >
                        <FaHeart size={16} fill={inWishlist ? 'currentColor' : 'none'} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
