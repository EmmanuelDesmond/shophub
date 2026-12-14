import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUserStore } from '@/store/index';
import Button from '@/components/Button';

const VendorRegister: React.FC = () => {
    const navigate = useNavigate();
    const { registerVendor } = useUserStore();
    const [form, setForm] = React.useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError('');
        if (form.password.length < 8) return setError('Password must be at least 8 characters.');
        if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
        setLoading(true);
        const success = await registerVendor({
            name: form.name,
            email: form.email,
            phone: form.phone || undefined,
            password: form.password
        });
        setLoading(false);
        if (success) navigate('/vendor/dashboard', { replace: true });
        else setError(useUserStore.getState().error || 'Unable to create vendor account.');
    };

    return (
        <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-12">
            <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-slate-900 md:p-10">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Sell with ShopHub</p>
                <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Open your storefront</h1>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Create a vendor account and start reaching thousands of shoppers.
                </p>

                <form onSubmit={submit} className="mt-7 space-y-4">
                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                            {error}
                        </div>
                    )}
                    {[
                        { key: 'name', label: 'Store / Full name', type: 'text', required: true },
                        { key: 'email', label: 'Business email', type: 'email', required: true },
                        { key: 'phone', label: 'Phone (optional)', type: 'tel', required: false },
                        { key: 'password', label: 'Password (min 8 chars)', type: 'password', required: true },
                        { key: 'confirmPassword', label: 'Confirm password', type: 'password', required: true }
                    ].map((field) => (
                        <div key={field.key}>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500" htmlFor={field.key}>
                                {field.label}
                            </label>
                            <input
                                id={field.key}
                                type={field.type}
                                required={field.required}
                                value={form[field.key as keyof typeof form]}
                                onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                        </div>
                    ))}
                    <Button type="submit" size="lg" isLoading={loading} className="w-full">
                        {loading ? 'Creating storefront...' : 'Create vendor account'}
                    </Button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    Already have an account? <Link to="/login" className="font-bold text-primary hover:underline">Sign in</Link>
                </p>
            </div>
        </main>
    );
};

export default VendorRegister;
