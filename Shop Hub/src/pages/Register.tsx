import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowRight, FaCheckCircle, FaEye, FaEyeSlash, FaUserPlus } from 'react-icons/fa';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';
import GoogleSignInButton from '@/components/GoogleSignInButton';

const Register: React.FC = () => {
    const navigate = useNavigate();
    const { register, googleLogin } = useUserStore();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }
        if (formData.password.length < 6) {
            return setError('Password must be at least 6 characters long');
        }

        setIsLoading(true);
        try {
            const ok = await register({
                name: formData.name,
                email: formData.email,
                password: formData.password,
                phone: formData.phone || undefined,
            });
            if (ok) {
                setSuccess(true);
                setTimeout(() => navigate('/account', { replace: true }), 1200);
            } else {
                setError(useUserStore.getState().error || 'Registration failed. Please try again.');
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
                const role = useUserStore.getState().currentUser?.role;
                navigate(role === 'ADMIN' ? '/admin/dashboard' : role === 'VENDOR' ? '/vendor/dashboard' : '/account', { replace: true });
            } else {
                setError(useUserStore.getState().error || 'Google sign-in failed. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    if (success) {
        return (
            <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
                    <FaCheckCircle className="mx-auto mb-4 text-5xl text-emerald-500" />
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">Account Created!</h2>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Welcome to Baya. Redirecting to your account...</p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-10">
                <div className="mb-7">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-primary dark:bg-orange-950/40">
                        <FaUserPlus size={20} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Join Baya</p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white">Create your account</h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Save favorites, check out faster, and track every order.</p>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                            {error}
                        </div>
                    )}

                    <div>
                        <label htmlFor="name" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Full Name *</label>
                        <input
                            id="name"
                            name="name"
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="Ada Okafor"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Email Address *</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="you@example.com"
                        />
                    </div>

                    <div>
                        <label htmlFor="phone" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Phone Number (Optional)</label>
                        <input
                            id="phone"
                            name="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="+234 801 234 5678"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Password *</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="Min 6 chars"
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Confirm *</label>
                            <div className="relative">
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    required
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="Repeat password"
                                />
                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="mt-2 w-full">
                        {isLoading ? 'Creating Account...' : <>Create Account <FaArrowRight /></>}
                    </Button>
                </form>

                <div className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                    <span>or</span>
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                </div>
                <GoogleSignInButton onCredential={handleGoogleCredential} />

                <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    Already have an account?{' '}
                    <Link to="/login" className="font-bold text-primary hover:underline">Sign in</Link>
                </p>
            </div>
        </main>
    );
};

export default Register;
