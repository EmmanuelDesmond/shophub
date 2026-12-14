import React from 'react';
import { useWishlistStore, useUserStore, useProductStore } from '@/store/index';
import { Link, useNavigate } from 'react-router-dom';
import ProductCard from '@/components/ProductCard';
import Button from '@/components/Button';
import { FaArrowLeft, FaHeart } from 'react-icons/fa';

const Wishlist: React.FC = () => {
    const { getWishlistProducts } = useWishlistStore();
    const { products, fetchProducts } = useProductStore();
    const { currentUser } = useUserStore();
    const navigate = useNavigate();

    React.useEffect(() => {
        if (products.length === 0) fetchProducts();
    }, [products.length, fetchProducts]);

    if (!currentUser) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center px-4">
                <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-2xl text-primary dark:bg-orange-950/40">
                        <FaHeart />
                    </div>
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white">Your Wishlist</h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Sign in to view and sync your saved favorite items across devices.
                    </p>
                    <div className="mt-6 space-y-3">
                        <Link to="/login" className="block w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-primary-hover">
                            Sign In
                        </Link>
                        <Link to="/register" className="block w-full rounded-xl border border-primary py-3 text-sm font-bold text-primary hover:bg-primary hover:text-white">
                            Create Account
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    const wishlistProducts = getWishlistProducts();

    if (wishlistProducts.length === 0) {
        return (
            <main className="min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-3xl text-primary dark:bg-orange-950/40">
                        <FaHeart />
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white">Your wishlist is empty</h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Tap the heart icon on any product to save it here for later.
                    </p>
                    <Button variant="primary" className="mt-7" onClick={() => navigate('/shop')}>
                        Start Shopping
                    </Button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary dark:text-slate-300"
                >
                    <FaArrowLeft size={12} /> Back
                </button>

                <h1 className="mb-8 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
                    My Wishlist ({wishlistProducts.length})
                </h1>

                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                    {wishlistProducts.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </main>
    );
};

export default Wishlist;
