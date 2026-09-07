import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowRight, FaCheck, FaEye, FaEyeSlash, FaLock, FaStore } from 'react-icons/fa';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const { login } = useUserStore();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const success = await login(formData.email, formData.password);
            if (success) {
                const role = useUserStore.getState().currentUser?.role;
                if (role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
                else if (role === 'VENDOR') navigate('/vendor/dashboard', { replace: true });
                else navigate('/account', { replace: true });
            } else {
                const storeError = useUserStore.getState().error;
                setError(storeError || 'Invalid email or password');
            }
        } catch (err) {
            const storeError = useUserStore.getState().error;
            setError(storeError || 'An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    return (
        <main className="min-h-screen bg-[#f4f6f8] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto grid min-h-[680px] max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-[0.92fr_1.08fr]">
                <section className="relative hidden overflow-hidden bg-[#10231f] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
                    <div className="absolute -right-28 -top-24 h-80 w-80 rounded-full border border-[#c1ff55]/20" />
                    <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-[#c1ff55]/10 blur-3xl" />
                    <div className="relative"><Link to="/" className="inline-flex items-center gap-3"><img src="/logo.png" alt="ShopHub" className="h-12 w-auto" /><span className="text-2xl font-black tracking-tight">ShopHub</span></Link><p className="mt-20 text-xs font-bold uppercase tracking-[0.25em] text-[#c1ff55]">Your everyday edit</p><h1 className="mt-5 max-w-md text-5xl font-black leading-[0.98] tracking-tight xl:text-6xl">Good finds. Better <span className="text-[#c1ff55]">days.</span></h1><p className="mt-6 max-w-md text-lg leading-8 text-white/65">Sign in to pick up where you left off, track orders, and discover what is next.</p></div>
                    <div className="relative space-y-4 text-sm text-white/70"><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c1ff55] text-[#10231f]"><FaCheck size={12} /></span>Curated products from trusted sellers</p><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c1ff55] text-[#10231f]"><FaCheck size={12} /></span>Secure checkout with Paystack</p><p className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c1ff55] text-[#10231f]"><FaCheck size={12} /></span>One account for every ShopHub role</p></div>
                </section>

                <section className="flex items-center p-6 sm:p-10 lg:p-14">
                    <div className="mx-auto w-full max-w-md">
                        <div className="mb-9 lg:hidden"><Link to="/" className="flex items-center gap-3"><img src="/logo.png" alt="ShopHub" className="h-10 w-auto" /><span className="text-2xl font-black text-[#e56b45]">ShopHub</span></Link></div>
                        <div className="mb-9"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#e56b45]"><FaLock /></div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Welcome back</p><h2 className="mt-2 text-4xl font-black tracking-tight text-slate-900">Sign in to ShopHub</h2><p className="mt-3 text-sm leading-6 text-slate-500">Access your orders, account, and personalized shopping experience.</p></div>

                        <form className="space-y-5" onSubmit={handleSubmit}>
                            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
                            <div><label htmlFor="email" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Email address</label><input id="email" name="email" type="email" required autoComplete="email" value={formData.email} onChange={handleChange} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="you@example.com" /></div>
                            <div><div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-500">Password</label><Link to="/forgot-password" className="text-xs font-bold text-[#e56b45] hover:text-[#cf5734]">Forgot password?</Link></div><div className="relative"><input id="password" name="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" value={formData.password} onChange={handleChange} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 transition hover:text-[#e56b45]">{showPassword ? <FaEyeSlash /> : <FaEye />}</button></div></div>
                            <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="w-full rounded-xl bg-[#e56b45] py-3.5 shadow-lg shadow-orange-500/15 hover:bg-[#cf5734]">{isLoading ? 'Signing you in...' : <>Continue securely <FaArrowRight /></>}</Button>
                        </form>

                        <div className="mt-8 border-t border-slate-100 pt-7 text-center"><p className="text-sm text-slate-500">New to ShopHub? <Link to="/register" className="font-bold text-[#e56b45] hover:text-[#cf5734]">Create a customer account</Link></p><Link to="/vendor/register" className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 transition hover:text-[#e56b45]"><FaStore /> Open a vendor storefront <FaArrowRight size={10} /></Link></div>
                        <p className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-slate-400"><FaLock className="text-emerald-600" /> Your sign-in is protected with secure encryption.</p>
                    </div>
                </section>
            </div>
        </main>
    );
};

export default Login;