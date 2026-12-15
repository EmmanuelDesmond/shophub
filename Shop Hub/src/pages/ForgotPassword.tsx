import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaKey } from 'react-icons/fa';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';

const ForgotPassword: React.FC = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { forgotPassword } = useUserStore();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setIsLoading(true);

        try {
            await forgotPassword(email);
            setMessage('If an account exists for that email, password reset instructions have been sent.');
        } catch (err: any) {
            setError(err.message || 'Failed to generate reset link');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-primary dark:bg-orange-950/40">
                        <FaKey />
                    </div>
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white">Forgot your password?</h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Enter your email and we&apos;ll send a reset link.
                    </p>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                            Email address
                        </label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</div>}
                    {message && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <p>{message}</p>
                        </div>
                    )}

                    <Button type="submit" isLoading={isLoading} className="w-full">
                        Send Reset Link
                    </Button>

                    <div className="pt-2 text-center">
                        <Link to="/login" className="text-sm font-bold text-primary hover:underline">
                            Back to Sign In
                        </Link>
                    </div>
                </form>
            </div>
        </main>
    );
};

export default ForgotPassword;
