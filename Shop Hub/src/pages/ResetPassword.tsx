import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';

const ResetPassword: React.FC = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { resetPassword } = useUserStore();
    const token = searchParams.get('token');

    useEffect(() => {
        if (!token) {
            setError('Invalid reset link. Please request a new password reset.');
        }
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (password !== confirmPassword) return setError('Passwords do not match');
        if (password.length < 6) return setError('Password must be at least 6 characters long');
        if (!token) return setError('Invalid reset token');

        setIsLoading(true);
        try {
            await resetPassword(token, password);
            setMessage('Password reset successfully! Redirecting to sign in...');
            setTimeout(() => navigate('/login'), 1500);
        } catch (err: any) {
            setError(err.message || 'Failed to reset password');
        } finally {
            setIsLoading(false);
        }
    };

    if (!token) {
        return (
            <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white">Invalid Reset Link</h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">This password reset link is invalid or expired.</p>
                    <Button className="mt-6 w-full" onClick={() => navigate('/forgot-password')}>
                        Request New Reset Link
                    </Button>
                </div>
            </main>
        );
    }

    return (
        <main className="flex min-h-[75vh] items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">Reset your password</h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Enter your new password below.</p>

                <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">New Password</label>
                        <input
                            id="password"
                            type="password"
                            required
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="New password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Confirm Password</label>
                        <input
                            id="confirmPassword"
                            type="password"
                            required
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                    </div>

                    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
                    {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{message}</div>}

                    <Button type="submit" isLoading={isLoading} className="w-full">
                        Reset Password
                    </Button>
                </form>
            </div>
        </main>
    );
};

export default ResetPassword;
