import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaArrowRight, FaCheck, FaEye, FaEyeSlash, FaLock, FaStore } from 'react-icons/fa';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';
import BrandLogo from '@/components/BrandLogo';
import GoogleSignInButton from '@/components/GoogleSignInButton';

const Login: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, googleLogin } = useUserStore();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const fromPath = (location.state as any)?.from;

    const navigateAfterLogin = () => {
        if (fromPath && fromPath !== '/login') {
            navigate(fromPath, { replace: true });
            return;
        }
        const role = useUserStore.getState().currentUser?.role;
        if (role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
        else if (role === 'VENDOR') navigate('/vendor/dashboard', { replace: true });
        else navigate('/account', { replace: true });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const success = await login(formData.email, formData.password);
            if (success) {
                navigateAfterLogin();
            } else {
                setError(useUserStore.getState().error || 'Invalid email or password');
            }
        } catch {
            setError(useUserStore.getState().error || 'An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleCredential = async (credential: string) => {
        setIsLoading(true);
        setError('');
        try {
            if (await googleLogin(credential)) {
                navigateAfterLogin();
            } else {
                setError(useUserStore.getState().error || 'Google sign-in failed. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto grid min-h-[640px] max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[0.92fr_1.08fr]">
                <section className="relative hidden overflow-hidden bg-secondary p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
                    <div className="absolute -right-28 -top-24 h-80 w-80 rounded-full border border-lime-accent/20" />
                    <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-lime-accent/10 blur-3xl" />
                    <div className="relative">
                        <Link to="/" className="inline-flex items-center">
                            <BrandLogo size="md" forceDark />
                        </Link>
                        <p className="mt-16 text-xs font-bold uppercase tracking-[0.25em] text-lime-accent">Your everyday edit</p>
                        <h1 className="mt-4 max-w-md text-5xl font-black leading-[0.98] tracking-tight">
                            Good finds. Better <span className="text-lime-accent">days.</span>
                        </h1>
                        <p className="mt-5 max-w-md text-base leading-7 text-white/70">
                            Sign in to track orders, manage saved addresses, and pick up where you left off.
                        </p>
                    </div>
                    <div className="relative space-y-3 text-sm text-white/75">
                        <p className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-accent text-secondary"><FaCheck size={10} /></span>Curated products from verified vendors</p>
                        <p className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-accent text-secondary"><FaCheck size={10} /></span>Protected Paystack, transfer & COD checkout</p>
                        <p className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-accent text-secondary"><FaCheck size={10} /></span>One account for shoppers, vendors, and admins</p>
                    </div>
                </section>

                <section className="flex items-center p-6 sm:p-10 lg:p-14">
                    <div className="mx-auto w-full max-w-md">
                        <div className="mb-8">
                            <div className="mb-5 lg:hidden">
                                <BrandLogo size="sm" />
                            </div>
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-primary dark:bg-orange-950/40">
                                <FaLock />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Welcome back</p>
                            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white sm:text-4xl">Sign in to Baya</h2>
                            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Access your orders, wishlist, and account dashboard.</p>
                        </div>

                        <form className="space-y-5" onSubmit={handleSubmit}>
                            {error && (
                                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                                    {error}
                                </div>
                            )}

                            <div>
                                <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Email address</label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="you@example.com"
                                />
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between">
                                    <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-500">Password</label>
                                    <Link to="/forgot-password" className="text-xs font-bold text-primary hover:underline">Forgot password?</Link>
                                </div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm outline-none transition focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        placeholder="Enter your password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-primary"
                                    >
                                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>

                            <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="w-full">
                                {isLoading ? 'Signing in...' : <>Continue securely <FaArrowRight /></>}
                            </Button>
                        </form>

                        <div className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                            <span>or</span>
                            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                        </div>
                        <GoogleSignInButton onCredential={handleGoogleCredential} />

                        <div className="mt-8 border-t border-slate-100 pt-6 text-center dark:border-slate-800">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                New to Baya?{' '}
                                <Link to="/register" className="font-bold text-primary hover:underline">Create a customer account</Link>
                            </p>
                            <Link to="/vendor/register" className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 transition hover:text-primary dark:text-slate-400">
                                <FaStore /> Open a vendor storefront <FaArrowRight size={10} />
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
};

export default Login;
