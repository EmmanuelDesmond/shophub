import React from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaHeart, FaMapMarkerAlt, FaShoppingBag, FaUser } from 'react-icons/fa';
import { useUserStore } from '@/store/index';

const Account: React.FC = () => {
    const { currentUser } = useUserStore();
    const firstName = currentUser?.firstName || currentUser?.name?.split(' ')[0] || 'there';

    return (
        <main className="min-h-screen bg-[#f4f6f8] px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="rounded-3xl bg-[#10231f] p-8 text-white shadow-xl md:p-12"><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#c1ff55]">Your ShopHub account</p><h1 className="mt-3 text-4xl font-black tracking-tight">Welcome back, {firstName}.</h1><p className="mt-3 max-w-xl text-white/65">Your orders, saved finds, and delivery details all in one place.</p></div>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[{ icon: FaShoppingBag, title: 'Your orders', text: 'Track purchases and delivery', to: '/order-confirmation' }, { icon: FaHeart, title: 'Wishlist', text: 'Your saved favorites', to: '/wishlist' }, { icon: FaMapMarkerAlt, title: 'Saved addresses', text: 'Manage delivery details', to: '/account' }, { icon: FaUser, title: 'Account settings', text: 'Update your profile', to: '/account' }].map(({ icon: Icon, title, text, to }) => <Link key={title} to={to} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><Icon className="text-xl text-[#e56b45]" /><h2 className="mt-5 font-black">{title}</h2><p className="mt-1 text-sm text-slate-500">{text}</p><FaArrowRight className="mt-5 text-xs text-slate-300 transition group-hover:translate-x-1 group-hover:text-[#e56b45]" /></Link>)}
                </div>
            </div>
        </main>
    );
};

export default Account;
