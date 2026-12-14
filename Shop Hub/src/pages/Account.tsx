import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    FaBoxOpen,
    FaHeart,
    FaKey,
    FaMapMarkerAlt,
    FaPlus,
    FaShoppingBag,
    FaTrash,
    FaUndo,
    FaUser
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { apiCall, useUserStore, useWishlistStore } from '@/store/index';
import { formatDate, formatPrice, resolveImageUrl } from '@/utils/helpers';
import Button from '@/components/Button';
import Modal from '@/components/Modal';

type AccountTab = 'Overview' | 'Orders' | 'Returns' | 'Addresses' | 'Security';

const statusPill = (status: string) => {
    const map: Record<string, string> = {
        pending: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
        confirmed: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
        processing: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
        shipped: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
        delivered: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
        cancelled: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
        refunded: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        requested: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
        approved: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
        rejected: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    };
    return map[status] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
};

const Account: React.FC = () => {
    const { currentUser, updateProfile, changePassword, loadUserFromStorage } = useUserStore();
    const { items: wishlistIds } = useWishlistStore();
    const [activeTab, setActiveTab] = useState<AccountTab>('Overview');
    const [orders, setOrders] = useState<any[]>([]);
    const [returns, setReturns] = useState<any[]>([]);
    const [loadingData, setLoadingData] = useState(false);

    // Profile & password forms
    const [profileForm, setProfileForm] = useState({
        name: currentUser?.name || '',
        phone: currentUser?.phone || ''
    });
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    // Address form
    const [showAddressForm, setShowAddressForm] = useState(false);
    const [addressForm, setAddressForm] = useState({
        type: 'home' as 'home' | 'office' | 'other',
        street: '',
        city: '',
        state: '',
        postcode: '',
        country: 'Nigeria',
        isDefault: false
    });

    // Return modal
    const [returnOrder, setReturnOrder] = useState<any | null>(null);
    const [returnReason, setReturnReason] = useState('Defective or damaged item');
    const [returnDetails, setReturnDetails] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const loadOrdersAndReturns = useCallback(async () => {
        setLoadingData(true);
        try {
            const [ordersRes, returnsRes] = await Promise.all([
                apiCall('/orders?limit=50'),
                apiCall('/orders/returns/my')
            ]);
            setOrders(ordersRes.data || []);
            setReturns(returnsRes.data || []);
        } catch {
            // keep empty
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        loadOrdersAndReturns();
    }, [loadOrdersAndReturns]);

    useEffect(() => {
        if (currentUser) {
            setProfileForm({
                name: currentUser.name || '',
                phone: currentUser.phone || ''
            });
        }
    }, [currentUser]);

    const firstName = currentUser?.firstName || currentUser?.name?.split(' ')[0] || 'there';

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await updateProfile(profileForm);
            toast.success('Profile updated');
        } catch (err: any) {
            toast.error(err.message || 'Unable to update profile');
        } finally {
            setSubmitting(false);
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            return toast.error('New passwords do not match');
        }
        if (passwordForm.newPassword.length < 6) {
            return toast.error('New password must be at least 6 characters');
        }
        setSubmitting(true);
        try {
            await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            toast.success('Password changed successfully');
        } catch (err: any) {
            toast.error(err.message || 'Failed to change password');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAddAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await apiCall('/users/addresses', {
                method: 'POST',
                body: JSON.stringify(addressForm)
            });
            await loadUserFromStorage();
            setAddressForm({ type: 'home', street: '', city: '', state: '', postcode: '', country: 'Nigeria', isDefault: false });
            setShowAddressForm(false);
            toast.success('Address added');
        } catch (err: any) {
            toast.error(err.message || 'Failed to save address');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteAddress = async (addressId: string) => {
        try {
            await apiCall(`/users/addresses/${addressId}`, { method: 'DELETE' });
            await loadUserFromStorage();
            toast.info('Address removed');
        } catch (err: any) {
            toast.error(err.message || 'Failed to delete address');
        }
    };

    const handleSetDefaultAddress = async (addressId: string) => {
        try {
            await apiCall(`/users/addresses/${addressId}`, {
                method: 'PUT',
                body: JSON.stringify({ isDefault: true })
            });
            await loadUserFromStorage();
            toast.success('Default address updated');
        } catch (err: any) {
            toast.error(err.message || 'Failed to update address');
        }
    };

    const handleCancelOrder = async (orderId: string) => {
        if (!window.confirm('Are you sure you want to cancel this order?')) return;
        try {
            await apiCall(`/orders/${orderId}/cancel`, { method: 'PUT' });
            toast.info('Order cancelled');
            loadOrdersAndReturns();
        } catch (err: any) {
            toast.error(err.message || 'Cannot cancel this order');
        }
    };

    const handleSubmitReturn = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!returnOrder) return;
        setSubmitting(true);
        try {
            await apiCall(`/orders/${returnOrder._id}/return`, {
                method: 'POST',
                body: JSON.stringify({ reason: returnReason, details: returnDetails })
            });
            toast.success('Return request submitted');
            setReturnOrder(null);
            setReturnDetails('');
            loadOrdersAndReturns();
        } catch (err: any) {
            toast.error(err.message || 'Unable to request return');
        } finally {
            setSubmitting(false);
        }
    };

    const addresses = currentUser?.addresses || [];

    return (
        <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-8">
                {/* Header Banner */}
                <section className="rounded-3xl bg-secondary p-7 text-white shadow-xl md:p-10">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.22em] text-lime-accent">Your ShopHub account</p>
                            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Welcome back, {firstName}.</h1>
                            <p className="mt-2 text-sm text-white/70">{currentUser?.email}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link to="/shop" className="rounded-full bg-lime-accent px-5 py-2 text-xs font-bold text-secondary hover:bg-white">
                                Browse Shop
                            </Link>
                            <Link to="/support" className="rounded-full border border-white/25 px-5 py-2 text-xs font-bold text-white hover:bg-white/10">
                                Get Help
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Tab Bar */}
                <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    {(['Overview', 'Orders', 'Returns', 'Addresses', 'Security'] as AccountTab[]).map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveTab(tab)}
                            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition ${activeTab === tab
                                ? 'bg-secondary text-lime-accent'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {activeTab === 'Overview' && (
                    <div className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                { icon: FaShoppingBag, label: 'Orders placed', value: orders.length, action: () => setActiveTab('Orders') },
                                { icon: FaHeart, label: 'Wishlist items', value: wishlistIds.length, to: '/wishlist' },
                                { icon: FaMapMarkerAlt, label: 'Saved addresses', value: addresses.length, action: () => setActiveTab('Addresses') },
                                { icon: FaUndo, label: 'Return requests', value: returns.length, action: () => setActiveTab('Returns') },
                            ].map((card) => {
                                const Icon = card.icon;
                                const content = (
                                    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-primary dark:bg-orange-950/40">
                                            <Icon />
                                        </span>
                                        <div className="mt-5">
                                            <p className="text-2xl font-black text-slate-900 dark:text-white">{card.value}</p>
                                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
                                        </div>
                                    </div>
                                );
                                return card.to ? (
                                    <Link key={card.label} to={card.to}>{content}</Link>
                                ) : (
                                    <button key={card.label} type="button" onClick={card.action} className="text-left">{content}</button>
                                );
                            })}
                        </div>

                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-lg font-black text-slate-900 dark:text-white">Recent Orders</h2>
                                <button type="button" onClick={() => setActiveTab('Orders')} className="text-xs font-bold text-primary hover:underline">
                                    View all →
                                </button>
                            </div>
                            {orders.length === 0 ? (
                                <p className="py-6 text-sm text-slate-500">You haven&apos;t placed any orders yet.</p>
                            ) : (
                                <div className="space-y-3">
                                    {orders.slice(0, 3).map((order) => (
                                        <div key={order._id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                            <div>
                                                <p className="font-bold text-sm text-slate-900 dark:text-white">{order.orderNumber || `ORD-${String(order._id).slice(-8).toUpperCase()}`}</p>
                                                <p className="text-xs text-slate-500">{formatDate(order.createdAt)} · {order.items?.length || 0} item(s)</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusPill(order.status)}`}>{order.status}</span>
                                                <span className="font-black text-primary">{formatPrice(order.totalAmount || 0)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {activeTab === 'Orders' && (
                    <section className="space-y-4">
                        {loadingData ? (
                            <p className="text-sm text-slate-500">Loading your orders...</p>
                        ) : orders.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
                                <FaBoxOpen className="mx-auto mb-3 text-3xl text-slate-300" />
                                <p className="font-bold text-slate-700 dark:text-slate-200">No orders yet</p>
                                <Link to="/shop" className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-white">
                                    Start Shopping
                                </Link>
                            </div>
                        ) : (
                            orders.map((order) => (
                                <div key={order._id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                                        <div>
                                            <p className="text-base font-black text-slate-900 dark:text-white">
                                                {order.orderNumber || `ORD-${String(order._id).slice(-8).toUpperCase()}`}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                Placed on {formatDate(order.createdAt)} · Payment: <span className="capitalize font-semibold">{String(order.paymentMethod || '').replace(/_/g, ' ')} ({order.paymentStatus})</span>
                                            </p>
                                            {order.trackingNumber && (
                                                <p className="mt-1 text-xs font-bold text-primary">Tracking #: {order.trackingNumber}</p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusPill(order.status)}`}>
                                                {order.status}
                                            </span>
                                            <span className="text-lg font-black text-primary">{formatPrice(order.totalAmount || 0)}</span>
                                        </div>
                                    </div>

                                    <div className="my-4 space-y-3">
                                        {(order.items || []).map((item: any, idx: number) => (
                                            <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <img src={resolveImageUrl(item.productImage || item.product?.image || '')} alt="" className="h-12 w-12 rounded-xl object-cover bg-slate-100" />
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-slate-900 dark:text-white">{item.productName}</p>
                                                        <p className="text-xs text-slate-500">Qty {item.quantity} × {formatPrice(item.price)}</p>
                                                    </div>
                                                </div>
                                                <span className="font-bold">{formatPrice(item.total || item.price * item.quantity)}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                                        {(order.status === 'pending' || order.status === 'confirmed') && (
                                            <Button variant="danger" size="sm" onClick={() => handleCancelOrder(order._id)}>
                                                Cancel Order
                                            </Button>
                                        )}
                                        {['delivered', 'shipped', 'confirmed'].includes(order.status) && (
                                            <Button variant="outline" size="sm" onClick={() => setReturnOrder(order)} icon={<FaUndo />}>
                                                Request Return
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                )}

                {activeTab === 'Returns' && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-xl font-black text-slate-900 dark:text-white">Returns & Refunds</h2>
                        {returns.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500">No return requests submitted.</p>
                        ) : (
                            <div className="space-y-3">
                                {returns.map((ret) => (
                                    <div key={ret._id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                        <div>
                                            <p className="font-bold text-sm text-slate-900 dark:text-white">{ret.reason}</p>
                                            <p className="text-xs text-slate-500">Order #{String(ret.order?._id || ret.order).slice(-8).toUpperCase()} · {formatPrice(ret.refundAmount || 0)}</p>
                                            {ret.adminNotes && <p className="mt-1 text-xs text-primary">Note: {ret.adminNotes}</p>}
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusPill(ret.status)}`}>
                                            {ret.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {activeTab === 'Addresses' && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-6 flex items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Saved Addresses</h2>
                                <p className="text-xs text-slate-500">Speed up checkout with saved delivery locations.</p>
                            </div>
                            <Button size="sm" onClick={() => setShowAddressForm(!showAddressForm)} icon={<FaPlus />}>
                                Add Address
                            </Button>
                        </div>

                        {showAddressForm && (
                            <form onSubmit={handleAddAddress} className="mb-6 grid gap-4 rounded-2xl bg-slate-50 p-5 dark:bg-slate-800/60 sm:grid-cols-2">
                                <select value={addressForm.type} onChange={(e) => setAddressForm({ ...addressForm, type: e.target.value as any })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900">
                                    <option value="home">Home</option>
                                    <option value="office">Office</option>
                                    <option value="other">Other</option>
                                </select>
                                <input required placeholder="Street address" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                <input required placeholder="City" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                <input required placeholder="State" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                <input required placeholder="Postal code" value={addressForm.postcode} onChange={(e) => setAddressForm({ ...addressForm, postcode: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                <input required placeholder="Country" value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                                    <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} className="accent-primary" />
                                    Set as default shipping address
                                </label>
                                <Button type="submit" isLoading={submitting} className="sm:col-span-2">Save Address</Button>
                            </form>
                        )}

                        {addresses.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500">No saved addresses yet.</p>
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {addresses.map((addr: any) => {
                                    const addrId = addr._id || addr.id;
                                    return (
                                        <div key={addrId} className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase dark:bg-slate-800">{addr.type}</span>
                                                    {addr.isDefault && <span className="text-xs font-bold text-emerald-600">Default</span>}
                                                </div>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-white">{addr.street}</p>
                                                <p className="text-xs text-slate-500">{addr.city}, {addr.state} {addr.postcode}</p>
                                                <p className="text-xs text-slate-500">{addr.country}</p>
                                            </div>
                                            <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                                                {!addr.isDefault && (
                                                    <button type="button" onClick={() => handleSetDefaultAddress(addrId)} className="text-xs font-bold text-primary hover:underline">
                                                        Make Default
                                                    </button>
                                                )}
                                                <button type="button" onClick={() => handleDeleteAddress(addrId)} className="ml-auto text-xs font-bold text-red-500 hover:underline inline-flex items-center gap-1">
                                                    <FaTrash size={11} /> Remove
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {activeTab === 'Security' && (
                    <div className="grid gap-6 md:grid-cols-2">
                        <form onSubmit={handleSaveProfile} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white"><FaUser className="text-primary" /> Profile Information</h2>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Full Name</label>
                                <input required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Phone Number</label>
                                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <Button type="submit" isLoading={submitting}>Save Changes</Button>
                        </form>

                        <form onSubmit={handleChangePassword} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white"><FaKey className="text-primary" /> Change Password</h2>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Current Password</label>
                                <input type="password" required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">New Password</label>
                                <input type="password" required minLength={6} value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Confirm New Password</label>
                                <input type="password" required minLength={6} value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <Button type="submit" isLoading={submitting}>Update Password</Button>
                        </form>
                    </div>
                )}
            </div>

            <Modal isOpen={Boolean(returnOrder)} title="Request Order Return" onClose={() => setReturnOrder(null)}>
                <form onSubmit={handleSubmitReturn} className="space-y-4">
                    <p className="text-sm text-slate-500">
                        Order: <strong>{returnOrder?.orderNumber || returnOrder?._id?.slice(-8)}</strong> ({formatPrice(returnOrder?.totalAmount || 0)})
                    </p>
                    <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Reason</label>
                        <select value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                            <option>Defective or damaged item</option>
                            <option>Wrong item delivered</option>
                            <option>Item does not match description</option>
                            <option>Changed my mind (unopened)</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Additional Details</label>
                        <textarea rows={3} value={returnDetails} onChange={(e) => setReturnDetails(e.target.value)} placeholder="Share details so we can process your refund faster..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setReturnOrder(null)}>Cancel</Button>
                        <Button type="submit" isLoading={submitting}>Submit Return</Button>
                    </div>
                </form>
            </Modal>
        </main>
    );
};

export default Account;
