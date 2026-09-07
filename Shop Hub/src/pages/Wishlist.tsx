import React from 'react';
import { useWishlistStore, useUserStore } from '@/store/index';
import { useNavigate } from 'react-router-dom';
import ProductCard from '@/components/ProductCard';
import Button from '@/components/Button';
import { FaArrowLeft } from 'react-icons/fa';

const Wishlist: React.FC = () => {
    const { getWishlistProducts } = useWishlistStore();
    const { currentUser } = useUserStore();
    const navigate = useNavigate();

    // If user is not logged in, show login prompt
    if (!currentUser) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-3xl font-bold mb-4">Your Wishlist</h1>
                    <p className="text-gray-600 mb-8">
                        Please log in to view and manage your wishlist.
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

    const wishlistProducts = getWishlistProducts();

    if (wishlistProducts.length === 0) {
        return (
            <main className="min-h-screen py-12 px-4">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-4xl font-bold mb-8">My Wishlist</h1>
                    <div className="bg-light rounded-lg p-12 text-center">
                        <div className="text-6xl mb-4">❤️</div>
                        <p className="text-xl text-gray-600 mb-4">Your wishlist is empty</p>
                        <p className="text-gray-500 mb-6">Add items to your wishlist to save them for later</p>
                        <Button variant="primary" onClick={() => navigate('/shop')}>
                            Start Shopping
                        </Button>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen py-12 px-4">
            <div className="max-w-7xl mx-auto">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-primary hover:text-secondary transition mb-8"
                >
                    <FaArrowLeft /> Back
                </button>

                <h1 className="text-4xl font-bold mb-8">My Wishlist ({wishlistProducts.length})</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {wishlistProducts.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </main>
    );
};

export default Wishlist;
