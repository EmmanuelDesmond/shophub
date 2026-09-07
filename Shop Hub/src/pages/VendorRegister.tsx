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
        const success = await registerVendor({ name: form.name, email: form.email, phone: form.phone || undefined, password: form.password });
        setLoading(false);
        if (success) navigate('/vendor/dashboard', { replace: true });
        else setError(useUserStore.getState().error || 'Unable to create vendor account.');
    };

    return <main className="flex min-h-screen items-center justify-center bg-[#10231f] px-4 py-12"><div className="w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl md:p-10"><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Sell with ShopHub</p><h1 className="mt-3 text-3xl font-black">Open your storefront</h1><p className="mt-2 text-sm text-slate-500">Create a vendor account and start reaching new customers.</p><form onSubmit={submit} className="mt-8 space-y-4">{error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}{['name', 'email', 'phone', 'password', 'confirmPassword'].map((field) => <div key={field}><label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500" htmlFor={field}>{field === 'confirmPassword' ? 'Confirm password' : field === 'name' ? 'Full name' : field === 'phone' ? 'Phone (optional)' : field}</label><input id={field} type={field.includes('password') ? 'password' : field === 'email' ? 'email' : 'text'} required={!['phone'].includes(field)} value={form[field as keyof typeof form]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#e56b45] focus:bg-white" /></div>)}<Button type="submit" isLoading={loading} className="w-full rounded-xl bg-[#e56b45] py-3 hover:bg-[#cf5734]">{loading ? 'Creating storefront...' : 'Create vendor account'}</Button></form><p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-bold text-[#e56b45]">Sign in</Link></p></div></main>;
};

export default VendorRegister;
