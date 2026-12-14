import React, { useCallback, useEffect, useState } from 'react';
import {
    FaBoxOpen,
    FaChartLine,
    FaCheckCircle,
    FaCloudUploadAlt,
    FaCog,
    FaEdit,
    FaExclamationTriangle,
    FaMoneyBillWave,
    FaPlus,
    FaStar,
    FaStore,
    FaTrash,
    FaTruck,
    FaWallet
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { apiCall, useProductStore, useUserStore } from '@/store/index';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import { formatDate, formatPrice, resolveImageUrl } from '@/utils/helpers';
import { API_BASE_URL } from '@/utils/constants';

type VendorTab = 'Overview' | 'Products' | 'Add Product' | 'Orders' | 'Earnings & Payouts' | 'Reviews' | 'Store Settings';

const VendorDashboard: React.FC = () => {
    const { currentUser, loadUserFromStorage } = useUserStore();
    const { categories, fetchCategories } = useProductStore();

    const [activeTab, setActiveTab] = useState<VendorTab>('Overview');
    const [overview, setOverview] = useState<any>(null);
    const [vendorProducts, setVendorProducts] = useState<any[]>([]);
    const [vendorOrders, setVendorOrders] = useState<any[]>([]);
    const [payoutData, setPayoutData] = useState<any>(null);
    const [reviews, setReviews] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        originalPrice: '',
        category: '',
        brand: '',
        tags: '',
        stock: '',
        image: null as File | null,
        imageUrl: ''
    });
    const [imagePreview, setImagePreview] = useState<string>('');
    const [restockValues, setRestockValues] = useState<Record<string, string>>({});
    const [editingProduct, setEditingProduct] = useState<any | null>(null);
    const [editForm, setEditForm] = useState<any>({});
    const [isLoading, setIsLoading] = useState(false);

    // Payout & bank state
    const [payoutAmount, setPayoutAmount] = useState('');
    const [payoutNotes, setPayoutNotes] = useState('');
    const [bankForm, setBankForm] = useState({
        bankName: currentUser?.bankName || '',
        accountName: currentUser?.accountName || '',
        accountNumber: currentUser?.accountNumber || '',
        phone: currentUser?.phone || ''
    });

    const loadAllVendorData = useCallback(async () => {
        if (!currentUser) return;
        try {
            const [ovRes, prodRes, ordRes, payRes, revRes] = await Promise.all([
                apiCall('/vendor/overview'),
                apiCall('/products/vendor'),
                apiCall('/vendor/orders'),
                apiCall('/vendor/payouts'),
                apiCall('/vendor/reviews')
            ]);
            setOverview(ovRes.data);
            setVendorProducts(prodRes.data || []);
            setVendorOrders(ordRes.data || []);
            setPayoutData(payRes.data);
            setReviews(revRes.data || []);
        } catch (err: any) {
            toast.error(err.message || 'Unable to load vendor data');
        }
    }, [currentUser]);

    useEffect(() => {
        fetchCategories();
        loadAllVendorData();
    }, [fetchCategories, loadAllVendorData]);

    useEffect(() => {
        if (currentUser) {
            setBankForm({
                bankName: currentUser.bankName || '',
                accountName: currentUser.accountName || '',
                accountNumber: currentUser.accountNumber || '',
                phone: currentUser.phone || ''
            });
        }
    }, [currentUser]);

    useEffect(() => {
        return () => {
            if (imagePreview) URL.revokeObjectURL(imagePreview);
        };
    }, [imagePreview]);

    const role = String(currentUser?.role || '').toUpperCase();
    if (!currentUser || (role !== 'VENDOR' && role !== 'ADMIN')) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center px-4">
                <div className="text-center">
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">Access Denied</h2>
                    <p className="mt-2 text-sm text-slate-500">You need a vendor account to access this portal.</p>
                </div>
            </div>
        );
    }

    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.image && !formData.imageUrl.trim()) {
            return toast.error('Please upload a product image or paste an image URL');
        }
        setIsLoading(true);
        try {
            const fd = new FormData();
            fd.append('name', formData.name);
            fd.append('description', formData.description);
            fd.append('price', formData.price);
            if (formData.originalPrice) fd.append('originalPrice', formData.originalPrice);
            fd.append('category', formData.category);
            if (formData.brand) fd.append('brand', formData.brand);
            if (formData.tags) fd.append('tags', formData.tags);
            fd.append('stock', formData.stock);
            if (formData.image) fd.append('image', formData.image);
            else if (formData.imageUrl) fd.append('imageUrl', formData.imageUrl);

            const token = localStorage.getItem('shopHub_token');
            const res = await fetch(`${API_BASE_URL}/products`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: fd
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to create product');

            toast.success('Product published to catalog!');
            setFormData({ name: '', description: '', price: '', originalPrice: '', category: '', brand: '', tags: '', stock: '', image: null, imageUrl: '' });
            setImagePreview('');
            await loadAllVendorData();
            setActiveTab('Products');
        } catch (err: any) {
            toast.error(err.message || 'Product creation failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateStock = async (productId: string) => {
        const val = restockValues[productId];
        if (val === undefined || val.trim() === '') return;
        const parsed = parseInt(val, 10);
        if (isNaN(parsed) || parsed < 0) return toast.error('Invalid stock quantity');
        setIsLoading(true);
        try {
            await apiCall(`/products/${productId}/stock`, {
                method: 'PUT',
                body: JSON.stringify({ stock: parsed })
            });
            toast.success('Stock updated');
            setRestockValues((prev) => ({ ...prev, [productId]: '' }));
            await loadAllVendorData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to update stock');
        } finally {
            setIsLoading(false);
        }
    };

    const openEditModal = (product: any) => {
        setEditingProduct(product);
        setEditForm({
            name: product.name || '',
            description: product.description || '',
            price: product.price || '',
            originalPrice: product.originalPrice || '',
            category: product.category || '',
            brand: product.brand || '',
            stock: product.stock ?? 0
        });
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingProduct) return;
        setIsLoading(true);
        try {
            await apiCall(`/products/${editingProduct._id || editingProduct.id}`, {
                method: 'PUT',
                body: JSON.stringify(editForm)
            });
            toast.success('Product updated');
            setEditingProduct(null);
            await loadAllVendorData();
        } catch (err: any) {
            toast.error(err.message || 'Update failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteProduct = async (productId: string, name: string) => {
        if (!window.confirm(`Delete "${name}" permanently?`)) return;
        try {
            await apiCall(`/products/${productId}`, { method: 'DELETE' });
            toast.info('Product deleted');
            await loadAllVendorData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to delete product');
        }
    };

    const handleOrderStatusChange = async (orderId: string, status: string) => {
        try {
            await apiCall(`/vendor/orders/${orderId}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            });
            toast.success(`Order marked ${status}`);
            await loadAllVendorData();
        } catch (err: any) {
            toast.error(err.message || 'Could not update order');
        }
    };

    const handleRequestPayout = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await apiCall('/vendor/payouts', {
                method: 'POST',
                body: JSON.stringify({ amount: Number(payoutAmount), notes: payoutNotes })
            });
            toast.success('Payout request submitted!');
            setPayoutAmount('');
            setPayoutNotes('');
            await loadAllVendorData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to request payout');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSaveBankDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await apiCall('/vendor/bank-details', {
                method: 'PUT',
                body: JSON.stringify(bankForm)
            });
            await loadUserFromStorage();
            toast.success('Bank & store settings saved');
        } catch (err: any) {
            toast.error(err.message || 'Failed to save bank details');
        } finally {
            setIsLoading(false);
        }
    };

    const navTabs: VendorTab[] = ['Overview', 'Products', 'Add Product', 'Orders', 'Earnings & Payouts', 'Reviews', 'Store Settings'];

    return (
        <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl space-y-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Seller workspace</p>
                        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white md:text-4xl">
                            {currentUser.name}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage products, fulfill orders, and track earnings.</p>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-lime-accent"><FaStore /></span>
                        <div>
                            <p className="font-bold text-slate-900 dark:text-white">Storefront Active</p>
                            <p className="text-xs text-slate-500">{overview?.activeProducts ?? vendorProducts.length} live products</p>
                        </div>
                        <FaCheckCircle className="ml-2 text-emerald-500" />
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                        { label: 'Gross Sales', value: formatPrice(overview?.grossSales || 0), icon: FaMoneyBillWave, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40' },
                        { label: 'Available Payout', value: formatPrice(overview?.availableBalance || 0), icon: FaWallet, tone: 'bg-lime-50 text-lime-700 dark:bg-lime-950/40 dark:text-lime-400' },
                        { label: 'Total Orders', value: overview?.totalOrders || 0, icon: FaTruck, tone: 'bg-orange-50 text-primary dark:bg-orange-950/40' },
                        { label: 'Low / Out of Stock', value: `${overview?.lowStockCount || 0} / ${overview?.outOfStockCount || 0}`, icon: FaExclamationTriangle, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40' }
                    ].map(({ label, value, icon: Icon, tone }) => (
                        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon /></span>
                            <p className="mt-4 text-xl font-black text-slate-900 dark:text-white sm:text-2xl">{value}</p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{label}</p>
                        </div>
                    ))}
                </div>

                {/* Tab Nav */}
                <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    {navTabs.map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveTab(tab)}
                            className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${activeTab === tab
                                ? 'bg-secondary text-lime-accent'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* OVERVIEW */}
                {activeTab === 'Overview' && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white"><FaChartLine className="text-primary" /> Performance Summary</h2>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                                    <p className="text-xs text-slate-500">Inventory Value</p>
                                    <p className="mt-1 text-lg font-black">{formatPrice(overview?.inventoryValue || 0)}</p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                                    <p className="text-xs text-slate-500">Units Sold</p>
                                    <p className="mt-1 text-lg font-black">{overview?.totalUnitsSold || 0}</p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                                    <p className="text-xs text-slate-500">Net Earnings (after {Math.round((overview?.commissionRate || 0.05) * 100)}% fee)</p>
                                    <p className="mt-1 text-lg font-black text-emerald-600">{formatPrice(overview?.netEarnings || 0)}</p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                                    <p className="text-xs text-slate-500">Paid Out</p>
                                    <p className="mt-1 text-lg font-black">{formatPrice(overview?.paidTotal || 0)}</p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-lg font-black text-slate-900 dark:text-white">Recent Orders</h2>
                                <button type="button" onClick={() => setActiveTab('Orders')} className="text-xs font-bold text-primary hover:underline">Manage →</button>
                            </div>
                            {vendorOrders.length === 0 ? (
                                <p className="py-8 text-center text-sm text-slate-500">No vendor orders yet.</p>
                            ) : (
                                <div className="space-y-3">
                                    {vendorOrders.slice(0, 5).map((ord) => (
                                        <div key={ord._id} className="flex items-center justify-between rounded-2xl border border-slate-100 p-3 dark:border-slate-800">
                                            <div>
                                                <p className="text-sm font-bold">{ord.orderNumber || ord._id.slice(-8)}</p>
                                                <p className="text-xs text-slate-500">{ord.customer?.name || 'Customer'} · {ord.items?.length} item(s)</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-black text-primary">{formatPrice(ord.vendorSubtotal || 0)}</p>
                                                <span className="text-[11px] font-bold uppercase text-slate-500">{ord.status}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {/* PRODUCTS */}
                {activeTab === 'Products' && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Your Inventory ({vendorProducts.length})</h2>
                                <p className="text-xs text-slate-500">Edit product details, adjust stock, or remove listings.</p>
                            </div>
                            <Button size="sm" onClick={() => setActiveTab('Add Product')} icon={<FaPlus />}>
                                Add Product
                            </Button>
                        </div>

                        {vendorProducts.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-200 p-12 text-center dark:border-slate-700">
                                <FaBoxOpen className="mx-auto mb-3 text-3xl text-slate-300" />
                                <p className="font-bold">No products listed yet</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {vendorProducts.map((product) => {
                                    const pid = product._id || product.id;
                                    const img = resolveImageUrl(product.image || product.images?.[0] || '');
                                    return (
                                        <div key={pid} className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
                                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                                <img src={img} alt={product.name} className="h-16 w-16 shrink-0 rounded-xl object-cover bg-slate-100" />
                                                <div className="min-w-0">
                                                    <p className="truncate font-bold text-slate-900 dark:text-white">{product.name}</p>
                                                    <p className="text-xs text-slate-500">{formatPrice(product.price)} · {product.category} · {product.stock} in stock</p>
                                                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                                        {product.isActive ? 'Active' : 'Hidden by Admin'}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={restockValues[pid] ?? String(product.stock)}
                                                    onChange={(e) => setRestockValues({ ...restockValues, [pid]: e.target.value })}
                                                    className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                                                />
                                                <Button size="sm" onClick={() => handleUpdateStock(pid)} disabled={isLoading}>Stock</Button>
                                                <button type="button" onClick={() => openEditModal(product)} className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-300" aria-label="Edit product">
                                                    <FaEdit size={13} />
                                                </button>
                                                <button type="button" onClick={() => handleDeleteProduct(pid, product.name)} className="rounded-xl border border-red-200 p-2.5 text-red-500 hover:bg-red-50 dark:border-red-900" aria-label="Delete product">
                                                    <FaTrash size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {/* ADD PRODUCT */}
                {activeTab === 'Add Product' && (
                    <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
                        <h2 className="mb-6 text-xl font-black text-slate-900 dark:text-white">Publish New Product</h2>
                        <form onSubmit={handleCreateProduct} className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Product Name *</label>
                                <input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" placeholder="Studio Wireless Headphones" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Description *</label>
                                <textarea required rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Price (₦) *</label>
                                    <input required type="number" min={0} value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Compare At Price</label>
                                    <input type="number" min={0} value={formData.originalPrice} onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Stock *</label>
                                    <input required type="number" min={0} value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Category *</label>
                                    <select required value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="">Select category</option>
                                        {categories.map((c) => <option key={c.id || c.name} value={c.name}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Brand</label>
                                    <input value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" placeholder="e.g. Sony" />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Product Image *</label>
                                <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-primary dark:border-slate-700 dark:bg-slate-800">
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" className="h-32 rounded-xl object-contain" />
                                    ) : (
                                        <>
                                            <FaCloudUploadAlt className="mb-2 text-3xl text-primary" />
                                            <span className="text-xs font-bold">Click to upload JPG, PNG, or WebP</span>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0] || null;
                                            if (file) {
                                                setFormData({ ...formData, image: file });
                                                setImagePreview(URL.createObjectURL(file));
                                            }
                                        }}
                                    />
                                </label>
                                <input
                                    type="url"
                                    placeholder="Or paste an image URL (https://...)"
                                    value={formData.imageUrl}
                                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                                    className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <Button type="submit" size="lg" isLoading={isLoading} className="w-full">
                                Publish Product
                            </Button>
                        </form>
                    </section>
                )}

                {/* ORDERS */}
                {activeTab === 'Orders' && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-xl font-black text-slate-900 dark:text-white">Fulfillment Queue ({vendorOrders.length})</h2>
                        {vendorOrders.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-500">No orders for your products yet.</p>
                        ) : (
                            <div className="space-y-4">
                                {vendorOrders.map((ord) => (
                                    <div key={ord._id} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="font-bold">{ord.orderNumber || ord._id.slice(-8)}</p>
                                                <p className="text-xs text-slate-500">{ord.customer?.name} · {ord.shippingAddress?.city}, {ord.shippingAddress?.state} · {formatDate(ord.createdAt)}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-black text-primary">{formatPrice(ord.vendorSubtotal || 0)}</span>
                                                <select
                                                    value={ord.status}
                                                    onChange={(e) => handleOrderStatusChange(ord._id, e.target.value)}
                                                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                                                >
                                                    <option value={ord.status}>{ord.status}</option>
                                                    {['confirmed', 'processing', 'shipped'].filter(s => s !== ord.status).map(s => (
                                                        <option key={s} value={s}>{s}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                                            {ord.items.map((i: any, idx: number) => (
                                                <p key={idx}>• {i.productName} × {i.quantity} ({formatPrice(i.total)})</p>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* EARNINGS & PAYOUTS */}
                {activeTab === 'Earnings & Payouts' && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <form onSubmit={handleRequestPayout} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="text-xl font-black text-slate-900 dark:text-white">Request Payout</h2>
                            <div className="rounded-2xl bg-secondary p-5 text-white">
                                <p className="text-xs font-bold uppercase tracking-wider text-lime-accent">Available Balance</p>
                                <p className="mt-1 text-3xl font-black">{formatPrice(payoutData?.availableBalance || 0)}</p>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Amount (₦) *</label>
                                <input required type="number" min={500} max={payoutData?.availableBalance || undefined} value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" placeholder="Minimum ₦500" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Notes (optional)</label>
                                <input value={payoutNotes} onChange={(e) => setPayoutNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" placeholder="Monthly settlement" />
                            </div>
                            <Button type="submit" isLoading={isLoading} className="w-full">Submit Payout Request</Button>
                        </form>

                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 text-xl font-black text-slate-900 dark:text-white">Payout History</h2>
                            {(payoutData?.payouts || []).length === 0 ? (
                                <p className="py-10 text-center text-sm text-slate-500">No payouts requested yet.</p>
                            ) : (
                                <div className="space-y-3">
                                    {payoutData.payouts.map((p: any) => (
                                        <div key={p._id} className="flex items-center justify-between rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                            <div>
                                                <p className="font-bold">{formatPrice(p.netAmount)}</p>
                                                <p className="text-xs text-slate-500">{p.bankName} · {p.accountNumber}</p>
                                            </div>
                                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase dark:bg-slate-800">{p.status}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {/* REVIEWS */}
                {activeTab === 'Reviews' && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white"><FaStar className="text-amber-400" /> Customer Reviews ({reviews.length})</h2>
                        {reviews.length === 0 ? (
                            <p className="py-10 text-center text-sm text-slate-500">No customer reviews on your products yet.</p>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2">
                                {reviews.map((rev: any) => (
                                    <div key={rev._id} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                        <p className="text-xs font-bold text-primary">{rev.productName}</p>
                                        <p className="mt-1 font-bold text-slate-900 dark:text-white">{rev.title} ({rev.rating}★)</p>
                                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                                        <p className="mt-2 text-xs text-slate-400">By {rev.userName}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* STORE SETTINGS */}
                {activeTab === 'Store Settings' && (
                    <form onSubmit={handleSaveBankDetails} className="mx-auto max-w-xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
                        <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white"><FaCog className="text-primary" /> Payout Bank Details</h2>
                        <p className="text-xs text-slate-500">Required to receive payouts from completed sales.</p>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Bank Name *</label>
                            <input required value={bankForm.bankName} onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" placeholder="GTBank / Access Bank" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Account Name *</label>
                            <input required value={bankForm.accountName} onChange={(e) => setBankForm({ ...bankForm, accountName: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Account Number *</label>
                            <input required value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Business Phone</label>
                            <input value={bankForm.phone} onChange={(e) => setBankForm({ ...bankForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                        <Button type="submit" isLoading={isLoading} className="w-full">Save Settings</Button>
                    </form>
                )}
            </div>

            <Modal isOpen={Boolean(editingProduct)} title="Edit Product" onClose={() => setEditingProduct(null)} size="lg">
                <form onSubmit={handleSaveEdit} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Name</label>
                        <input required value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Description</label>
                        <textarea rows={3} required value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Price</label>
                            <input type="number" required value={editForm.price || 0} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Original Price</label>
                            <input type="number" value={editForm.originalPrice || ''} onChange={(e) => setEditForm({ ...editForm, originalPrice: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Stock</label>
                            <input type="number" required value={editForm.stock ?? 0} onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setEditingProduct(null)}>Cancel</Button>
                        <Button type="submit" isLoading={isLoading}>Save Changes</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default VendorDashboard;
