import React, { useCallback, useEffect, useState } from 'react';
import {
    FaBars,
    FaBell,
    FaBoxOpen,
    FaChartLine,
    FaClipboardList,
    FaCog,
    FaCreditCard,
    FaDownload,
    FaEdit,
    FaExclamationTriangle,
    FaEye,
    FaHeadset,
    FaHistory,
    FaMoneyBillWave,
    FaPercent,
    FaPlus,
    FaStar,
    FaStore,
    FaTag,
    FaTimes,
    FaTools,
    FaTrash,
    FaTruck,
    FaUndo,
    FaUserShield,
    FaUsers,
    FaWallet
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { apiCall, useProductStore } from '@/store/index';
import { useSettings } from '@/contexts/SettingsContext';
import { formatDate, formatPrice, resolveImageUrl } from '@/utils/helpers';
import { API_BASE_URL } from '@/utils/constants';
import Button from '@/components/Button';
import Modal from '@/components/Modal';

type AdminTab =
    | 'Overview'
    | 'Orders'
    | 'Products'
    | 'Categories'
    | 'Delivery'
    | 'Vendors'
    | 'Customers'
    | 'Reviews'
    | 'Support'
    | 'Payments'
    | 'Commissions'
    | 'Payouts'
    | 'Returns'
    | 'Coupons'
    | 'Analytics'
    | 'Audit Logs'
    | 'Admin Users'
    | 'Settings';

const navGroups: { group: string; items: { id: AdminTab; icon: React.ComponentType<any> }[] }[] = [
    {
        group: 'Core Operations',
        items: [
            { id: 'Overview', icon: FaChartLine },
            { id: 'Orders', icon: FaClipboardList },
            { id: 'Products', icon: FaBoxOpen },
            { id: 'Categories', icon: FaTag },
            { id: 'Delivery', icon: FaTruck },
        ],
    },
    {
        group: 'Marketplace & Care',
        items: [
            { id: 'Vendors', icon: FaStore },
            { id: 'Customers', icon: FaUsers },
            { id: 'Reviews', icon: FaStar },
            { id: 'Support', icon: FaHeadset },
        ],
    },
    {
        group: 'Finance & Growth',
        items: [
            { id: 'Payments', icon: FaCreditCard },
            { id: 'Commissions', icon: FaPercent },
            { id: 'Payouts', icon: FaWallet },
            { id: 'Returns', icon: FaUndo },
            { id: 'Coupons', icon: FaTag },
            { id: 'Analytics', icon: FaChartLine },
        ],
    },
    {
        group: 'Platform & Security',
        items: [
            { id: 'Audit Logs', icon: FaHistory },
            { id: 'Admin Users', icon: FaUserShield },
            { id: 'Settings', icon: FaCog },
        ],
    },
];

const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const exportCsvFile = (filename: string, headers: string[], rows: any[][]) => {
    const allRows = [headers, ...rows];
    const csv = allRows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
};

const AdminDashboard: React.FC = () => {
    const { storeConfig, refreshStoreConfig } = useSettings();
    const { fetchProducts: refreshCatalogProducts, fetchCategories: refreshCatalogCategories } = useProductStore();

    const [activeTab, setActiveTab] = useState<AdminTab>('Overview');
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Data states
    const [overview, setOverview] = useState<any>(null);
    const [orders, setOrders] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [deliveryData, setDeliveryData] = useState<any>(null);
    const [users, setUsers] = useState<any[]>([]);
    const [admins, setAdmins] = useState<any[]>([]);
    const [payments, setPayments] = useState<any>(null);
    const [commissions, setCommissions] = useState<any>(null);
    const [payouts, setPayouts] = useState<any[]>([]);
    const [returns, setReturns] = useState<any[]>([]);
    const [reviews, setReviews] = useState<any[]>([]);
    const [coupons, setCoupons] = useState<any[]>([]);
    const [analytics, setAnalytics] = useState<any>(null);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    const [tickets, setTickets] = useState<any[]>([]);
    const [settingsForm, setSettingsForm] = useState<any>(null);

    // Filters
    const [orderFilter, setOrderFilter] = useState('');
    const [orderSearch, setOrderSearch] = useState('');
    const [productSearch, setProductSearch] = useState('');
    const [productStockFilter, setProductStockFilter] = useState<'all' | 'low' | 'out' | 'hidden'>('all');
    const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
    const [userFilter, setUserFilter] = useState('');
    const [reviewRatingFilter, setReviewRatingFilter] = useState('');
    const [ticketStatusFilter, setTicketStatusFilter] = useState('');
    const [auditFilter, setAuditFilter] = useState('');

    // Modals & forms
    const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
    const [trackingInput, setTrackingInput] = useState('');
    const [inspectedUser, setInspectedUser] = useState<any | null>(null);
    const [productModalOpen, setProductModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any | null>(null);
    const [productForm, setProductForm] = useState({
        name: '', description: '', price: '', originalPrice: '', category: '', brand: '', stock: '', badge: '', imageUrl: '', image: null as File | null
    });

    const [newCategory, setNewCategory] = useState({ name: '', description: '', icon: '📦', image: '' });
    const [editingCategory, setEditingCategory] = useState<any | null>(null);

    const [newCoupon, setNewCoupon] = useState({
        code: '', description: '', discountType: 'percentage', discountValue: '', minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '', isFeaturedPromo: true
    });

    const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });
    const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
    const [ticketReply, setTicketReply] = useState('');

    const loadTab = useCallback(async (tab: AdminTab) => {
        setLoading(true);
        try {
            if (tab === 'Overview') {
                setOverview((await apiCall('/admin/overview')).data);
            } else if (tab === 'Orders') {
                setOrders((await apiCall(`/admin/orders${orderFilter ? `?status=${orderFilter}` : ''}`)).data || []);
            } else if (tab === 'Products') {
                const [prodRes, catRes] = await Promise.all([apiCall('/admin/products'), apiCall('/admin/categories')]);
                setProducts(prodRes.data || []);
                setCategories(catRes.data || []);
            } else if (tab === 'Categories') {
                setCategories((await apiCall('/admin/categories')).data || []);
            } else if (tab === 'Delivery') {
                setDeliveryData((await apiCall('/admin/delivery')).data);
            } else if (tab === 'Vendors' || tab === 'Customers') {
                setUsers((await apiCall(`/admin/users?role=${tab === 'Vendors' ? 'VENDOR' : 'CUSTOMER'}`)).data || []);
            } else if (tab === 'Payments') {
                setPayments((await apiCall('/admin/payments')).data);
            } else if (tab === 'Commissions') {
                setCommissions((await apiCall('/admin/commissions')).data);
            } else if (tab === 'Payouts') {
                setPayouts((await apiCall('/admin/payouts')).data || []);
            } else if (tab === 'Returns') {
                setReturns((await apiCall('/admin/returns')).data || []);
            } else if (tab === 'Reviews') {
                setReviews((await apiCall('/admin/reviews')).data || []);
            } else if (tab === 'Coupons') {
                setCoupons((await apiCall('/coupons')).data || []);
            } else if (tab === 'Analytics') {
                setAnalytics((await apiCall('/admin/analytics')).data);
            } else if (tab === 'Audit Logs') {
                setAuditLogs((await apiCall(`/admin/audit-logs${auditFilter ? `?targetType=${auditFilter}` : ''}`)).data || []);
            } else if (tab === 'Support') {
                setTickets((await apiCall(`/admin/support${ticketStatusFilter ? `?status=${ticketStatusFilter}` : ''}`)).data || []);
            } else if (tab === 'Admin Users') {
                setAdmins((await apiCall('/admin/users/admins')).data || []);
            } else if (tab === 'Settings') {
                setSettingsForm((await apiCall('/admin/settings')).data);
            }
        } catch (err: any) {
            toast.error(err.message || 'Unable to load section');
        } finally {
            setLoading(false);
        }
    }, [orderFilter, ticketStatusFilter, auditFilter]);

    useEffect(() => {
        loadTab(activeTab);
    }, [activeTab, loadTab]);

    const mutate = async (fn: () => Promise<void>, successMessage: string) => {
        setLoading(true);
        try {
            await fn();
            toast.success(successMessage);
            await loadTab(activeTab);
        } catch (err: any) {
            toast.error(err.message || 'Action failed');
        } finally {
            setLoading(false);
        }
    };

    const toggleMaintenanceQuick = async () => {
        setLoading(true);
        try {
            const res = await apiCall('/admin/settings/maintenance', {
                method: 'PATCH',
                body: JSON.stringify({ maintenanceMode: !storeConfig.maintenanceMode })
            });
            await refreshStoreConfig();
            if (settingsForm) setSettingsForm(res.data);
            toast.info(res.message);
        } catch (err: any) {
            toast.error(err.message || 'Failed to toggle maintenance mode');
        } finally {
            setLoading(false);
        }
    };

    const updateOrder = (id: string, payload: Record<string, any>) =>
        mutate(async () => {
            await apiCall(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        }, 'Order updated');

    const openCreateProduct = () => {
        setEditingProduct(null);
        setProductForm({ name: '', description: '', price: '', originalPrice: '', category: categories[0]?.name || 'Electronics', brand: '', stock: '10', badge: '', imageUrl: '', image: null });
        setProductModalOpen(true);
    };

    const openEditProduct = (p: any) => {
        setEditingProduct(p);
        setProductForm({
            name: p.name || '',
            description: p.description || '',
            price: String(p.price ?? ''),
            originalPrice: p.originalPrice ? String(p.originalPrice) : '',
            category: p.category || '',
            brand: p.brand || '',
            stock: String(p.stock ?? 0),
            badge: p.badge || '',
            imageUrl: p.image || '',
            image: null
        });
        setProductModalOpen(true);
    };

    const handleSaveProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('name', productForm.name);
            fd.append('description', productForm.description);
            fd.append('price', productForm.price);
            if (productForm.originalPrice) fd.append('originalPrice', productForm.originalPrice);
            fd.append('category', productForm.category);
            if (productForm.brand) fd.append('brand', productForm.brand);
            fd.append('stock', productForm.stock);
            if (productForm.badge) fd.append('badge', productForm.badge);
            if (productForm.image) fd.append('image', productForm.image);
            else if (productForm.imageUrl) fd.append('imageUrl', productForm.imageUrl);

            const token = localStorage.getItem('shopHub_token') || '';
            const url = editingProduct ? `${API_BASE_URL}/products/${editingProduct._id}` : `${API_BASE_URL}/products`;
            const res = await fetch(url, {
                method: editingProduct ? 'PUT' : 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: fd
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Save failed');
            toast.success(editingProduct ? 'Product updated' : 'Product created');
            setProductModalOpen(false);
            await loadTab('Products');
            refreshCatalogProducts();
        } catch (err: any) {
            toast.error(err.message || 'Unable to save product');
        } finally {
            setLoading(false);
        }
    };

    const saveInlineStock = (productId: string) => {
        const val = stockEdits[productId];
        if (val === undefined || val === '') return;
        mutate(async () => {
            await apiCall(`/admin/products/${productId}/stock`, { method: 'PATCH', body: JSON.stringify({ stock: Number(val) }) });
            setStockEdits((prev) => { const n = { ...prev }; delete n[productId]; return n; });
            refreshCatalogProducts();
        }, 'Stock updated');
    };

    const toggleProductStatus = (id: string, isActive: boolean) =>
        mutate(async () => {
            await apiCall(`/admin/products/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) });
            refreshCatalogProducts();
        }, 'Product visibility updated');

    const deleteProduct = (id: string, name: string) => {
        if (!window.confirm(`Delete "${name}" permanently?`)) return;
        mutate(async () => {
            await apiCall(`/products/${id}`, { method: 'DELETE' });
            refreshCatalogProducts();
        }, 'Product deleted');
    };

    const inspectUser = async (userId: string) => {
        try {
            const res = await apiCall(`/admin/users/${userId}/details`);
            setInspectedUser(res.data);
        } catch (err: any) {
            toast.error(err.message || 'Could not load user profile');
        }
    };

    const createCategory = (e: React.FormEvent) => {
        e.preventDefault();
        return mutate(async () => {
            await apiCall('/categories', { method: 'POST', body: JSON.stringify(newCategory) });
            setNewCategory({ name: '', description: '', icon: '📦', image: '' });
            refreshCatalogCategories();
        }, 'Category created');
    };

    const saveEditedCategory = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCategory) return;
        return mutate(async () => {
            await apiCall(`/categories/${editingCategory._id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    name: editingCategory.name,
                    description: editingCategory.description,
                    icon: editingCategory.icon,
                    isActive: editingCategory.isActive
                })
            });
            setEditingCategory(null);
            refreshCatalogCategories();
        }, 'Category updated');
    };

    const deleteCategory = (id: string) => {
        if (!window.confirm('Delete this category?')) return;
        mutate(async () => {
            await apiCall(`/categories/${id}?hard=true`, { method: 'DELETE' });
            refreshCatalogCategories();
        }, 'Category deleted');
    };

    const createCoupon = (e: React.FormEvent) => {
        e.preventDefault();
        return mutate(async () => {
            await apiCall('/coupons', { method: 'POST', body: JSON.stringify(newCoupon) });
            setNewCoupon({ code: '', description: '', discountType: 'percentage', discountValue: '', minOrderAmount: '', maxDiscount: '', usageLimit: '', expiresAt: '', isFeaturedPromo: true });
        }, 'Coupon created');
    };

    const saveSettings = (e: React.FormEvent) => {
        e.preventDefault();
        return mutate(async () => {
            await apiCall('/admin/settings', { method: 'PUT', body: JSON.stringify(settingsForm) });
            await refreshStoreConfig();
        }, 'Store settings saved');
    };

    const filteredOrders = orders.filter((o) =>
        `${o.orderNumber || o._id} ${o.user?.name || ''} ${o.user?.email || ''}`.toLowerCase().includes(orderSearch.toLowerCase())
    );
    const filteredProducts = products.filter((p) => {
        const textOk = `${p.name} ${p.category} ${p.seller}`.toLowerCase().includes(productSearch.toLowerCase());
        if (!textOk) return false;
        if (productStockFilter === 'low') return p.stock > 0 && p.stock <= 5;
        if (productStockFilter === 'out') return p.stock === 0;
        if (productStockFilter === 'hidden') return !p.isActive;
        return true;
    });
    const filteredUsers = users.filter((u) =>
        `${u.name} ${u.email}`.toLowerCase().includes(userFilter.toLowerCase())
    );
    const filteredReviews = reviews.filter((r) =>
        !reviewRatingFilter || String(r.rating) === reviewRatingFilter
    );

    const maxMonthSales = Math.max(1, ...(overview?.monthlySales || analytics?.salesByMonth || []).map((m: any) => m.sales || 0));
    const totalAlerts = (overview?.pendingOrders || 0) + (overview?.openTickets || 0) + (overview?.pendingReturns || 0) + (overview?.pendingPayouts || 0);

    return (
        <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Platform control center</p>
                        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white md:text-4xl">
                            Admin · {activeTab}
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Quick Maintenance Mode Switch */}
                        <button
                            type="button"
                            onClick={toggleMaintenanceQuick}
                            disabled={loading}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${storeConfig.maintenanceMode
                                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-primary dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                                }`}
                        >
                            <FaTools className={storeConfig.maintenanceMode ? 'text-amber-600' : 'text-slate-400'} />
                            <span>Maintenance: {storeConfig.maintenanceMode ? 'ON' : 'OFF'}</span>
                        </button>

                        {/* Action Queue Indicator */}
                        <button
                            type="button"
                            onClick={() => setActiveTab('Overview')}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                            title="Pending actions"
                        >
                            <FaBell className={totalAlerts > 0 ? 'text-primary' : 'text-slate-400'} />
                            <span>{totalAlerts} Alerts</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setMobileNavOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 lg:hidden"
                        >
                            <FaBars className="text-primary" /> Menu
                        </button>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
                    {/* Desktop Sidebar */}
                    <aside className="hidden h-fit rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:block lg:sticky lg:top-28">
                        <div className="space-y-5">
                            {navGroups.map((g) => (
                                <div key={g.group}>
                                    <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{g.group}</p>
                                    <nav className="space-y-1">
                                        {g.items.map(({ id, icon: Icon }) => (
                                            <button
                                                key={id}
                                                type="button"
                                                onClick={() => setActiveTab(id)}
                                                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${activeTab === id
                                                    ? 'bg-secondary text-lime-accent shadow-sm'
                                                    : 'text-slate-600 hover:bg-slate-50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800'
                                                    }`}
                                            >
                                                <Icon size={13} />
                                                <span className="flex-1 truncate">{id}</span>
                                                {id === 'Orders' && overview?.pendingOrders > 0 && (
                                                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-white">{overview.pendingOrders}</span>
                                                )}
                                                {id === 'Support' && overview?.openTickets > 0 && (
                                                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] text-white">{overview.openTickets}</span>
                                                )}
                                                {id === 'Returns' && overview?.pendingReturns > 0 && (
                                                    <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">{overview.pendingReturns}</span>
                                                )}
                                            </button>
                                        ))}
                                    </nav>
                                </div>
                            ))}
                        </div>
                    </aside>

                    {/* Mobile Nav Drawer */}
                    {mobileNavOpen && (
                        <div className="fixed inset-0 z-[75] flex lg:hidden">
                            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
                            <div className="relative z-10 h-full w-[82vw] max-w-xs overflow-y-auto bg-white p-5 shadow-2xl dark:bg-slate-950">
                                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                                    <span className="text-sm font-black text-primary">Admin Modules</span>
                                    <button type="button" onClick={() => setMobileNavOpen(false)} className="p-2 text-slate-500"><FaTimes /></button>
                                </div>
                                <div className="space-y-5">
                                    {navGroups.map((g) => (
                                        <div key={g.group}>
                                            <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">{g.group}</p>
                                            <div className="space-y-1">
                                                {g.items.map(({ id, icon: Icon }) => (
                                                    <button
                                                        key={id}
                                                        type="button"
                                                        onClick={() => { setActiveTab(id); setMobileNavOpen(false); }}
                                                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold ${activeTab === id ? 'bg-secondary text-lime-accent' : 'text-slate-600 dark:text-slate-300'}`}
                                                    >
                                                        <Icon size={14} /> {id}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Main Content */}
                    <section className="min-w-0 space-y-6">
                        {loading && (
                            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                Syncing live marketplace data...
                            </div>
                        )}

                        {/* OVERVIEW */}
                        {activeTab === 'Overview' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
                                    {[
                                        { label: 'Gross Sales', value: formatPrice(overview?.totalSales || 0), icon: FaMoneyBillWave, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40' },
                                        { label: `Platform Commission (${Math.round((overview?.commissionRate || 0.05) * 100)}%)`, value: formatPrice(overview?.platformCommission || 0), icon: FaPercent, tone: 'bg-lime-50 text-lime-700 dark:bg-lime-950/40 dark:text-lime-400' },
                                        { label: 'Total Orders', value: overview?.orders ?? 0, sub: `${overview?.pendingOrders ?? 0} pending`, icon: FaClipboardList, tone: 'bg-orange-50 text-primary dark:bg-orange-950/40' },
                                        { label: 'Customers', value: overview?.customers ?? 0, icon: FaUsers, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/40' },
                                        { label: 'Vendors', value: overview?.vendors ?? 0, sub: `${overview?.pendingPayouts ?? 0} payouts`, icon: FaStore, tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40' },
                                        { label: 'Catalog Products', value: overview?.products ?? 0, sub: `${overview?.lowStockCount ?? 0} low stock`, icon: FaBoxOpen, tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
                                    ].map(({ label, value, sub, icon: Icon, tone }) => (
                                        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                            <div className="flex items-center justify-between">
                                                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon /></span>
                                                {sub && <span className="text-[11px] font-bold text-primary">{sub}</span>}
                                            </div>
                                            <p className="mt-4 text-xl font-black text-slate-900 dark:text-white sm:text-2xl">{value}</p>
                                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{label}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="grid gap-6 lg:grid-cols-2">
                                    <Panel title="Monthly Revenue" description="Gross sales trend across active months">
                                        {(overview?.monthlySales || []).length === 0 ? (
                                            <p className="py-10 text-center text-sm text-slate-500">Orders will populate your revenue chart here.</p>
                                        ) : (
                                            <div className="flex h-48 items-end gap-3 pt-4">
                                                {overview.monthlySales.map((m: any, idx: number) => {
                                                    const heightPct = Math.max(10, Math.round(((m.sales || 0) / maxMonthSales) * 100));
                                                    return (
                                                        <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                                                            <span className="text-[10px] font-bold text-slate-500">{formatPrice(m.sales)}</span>
                                                            <div className="w-full max-w-[44px] rounded-t-xl bg-primary transition-all" style={{ height: `${heightPct}%` }} />
                                                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{monthNames[m._id?.month || 1]}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </Panel>

                                    <Panel title="Action Queue & Low Stock" description="Items requiring immediate admin attention">
                                        <div className="mb-4 grid grid-cols-3 gap-3 text-center">
                                            <button type="button" onClick={() => setActiveTab('Returns')} className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
                                                <p className="text-xl font-black text-amber-700 dark:text-amber-300">{overview?.pendingReturns ?? 0}</p>
                                                <p className="text-[11px] font-bold text-amber-800 dark:text-amber-400">Returns</p>
                                            </button>
                                            <button type="button" onClick={() => setActiveTab('Payouts')} className="rounded-xl bg-sky-50 p-3 dark:bg-sky-950/30">
                                                <p className="text-xl font-black text-sky-700 dark:text-sky-300">{overview?.pendingPayouts ?? 0}</p>
                                                <p className="text-[11px] font-bold text-sky-800 dark:text-sky-400">Payouts</p>
                                            </button>
                                            <button type="button" onClick={() => setActiveTab('Support')} className="rounded-xl bg-orange-50 p-3 dark:bg-orange-950/30">
                                                <p className="text-xl font-black text-primary">{overview?.openTickets ?? 0}</p>
                                                <p className="text-[11px] font-bold text-primary">Tickets</p>
                                            </button>
                                        </div>
                                        <div className="space-y-2">
                                            {(overview?.lowStockProducts || []).slice(0, 4).map((p: any) => (
                                                <div key={p._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
                                                    <span className="truncate font-semibold">{p.name}</span>
                                                    <span className={`shrink-0 font-bold ${p.stock === 0 ? 'text-red-500' : 'text-amber-600'}`}>{p.stock} left</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Panel>
                                </div>

                                <Panel title="Recent Orders" description="Latest orders across the marketplace">
                                    <Table
                                        headers={['Order', 'Customer', 'Total', 'Payment', 'Status']}
                                        rows={(overview?.recentOrders || []).map((o: any) => [
                                            o.orderNumber || o._id?.slice(-8),
                                            o.user?.name || o.user?.email || 'Guest',
                                            formatPrice(o.totalAmount || 0),
                                            <span className="capitalize">{o.paymentStatus}</span>,
                                            <span className="capitalize font-bold">{o.status}</span>
                                        ])}
                                    />
                                </Panel>
                            </div>
                        )}

                        {/* ORDERS */}
                        {activeTab === 'Orders' && (
                            <Panel title="Order Management" description="Inspect items, update fulfillment status, tracking numbers, and export orders.">
                                <div className="mb-5 flex flex-wrap items-center gap-3">
                                    <input
                                        placeholder="Search order # or customer..."
                                        value={orderSearch}
                                        onChange={(e) => setOrderSearch(e.target.value)}
                                        className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                    />
                                    <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="">All statuses</option>
                                        {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map(s => <option key={s}>{s}</option>)}
                                    </select>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => exportCsvFile(
                                            `shophub-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                                            ['OrderNumber', 'Customer', 'Email', 'Total', 'PaymentMethod', 'PaymentStatus', 'Status', 'Date'],
                                            orders.map((o) => [o.orderNumber || o._id, o.user?.name || 'Guest', o.user?.email || '', o.totalAmount || 0, o.paymentMethod, o.paymentStatus, o.status, o.createdAt])
                                        )}
                                        icon={<FaDownload />}
                                    >
                                        Export CSV
                                    </Button>
                                </div>

                                <Table
                                    headers={['Order', 'Customer', 'Total', 'Payment', 'Status', 'Inspect']}
                                    rows={filteredOrders.map((order) => [
                                        <span className="font-bold">{order.orderNumber || order._id?.slice(-8)}</span>,
                                        <div><p className="font-semibold">{order.user?.name || 'Guest'}</p><p className="text-xs text-slate-400">{order.user?.email}</p></div>,
                                        <span className="font-bold text-primary">{formatPrice(order.totalAmount || 0)}</span>,
                                        <select value={order.paymentStatus} onChange={(e) => updateOrder(order._id, { paymentStatus: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                            {['pending', 'paid', 'failed', 'refunded'].map(ps => <option key={ps}>{ps}</option>)}
                                        </select>,
                                        <select value={order.status} onChange={(e) => updateOrder(order._id, { status: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                            {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map(s => <option key={s}>{s}</option>)}
                                        </select>,
                                        <button
                                            type="button"
                                            onClick={() => { setSelectedOrder(order); setTrackingInput(order.trackingNumber || ''); }}
                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold hover:text-primary dark:bg-slate-800"
                                        >
                                            <FaEye /> Details
                                        </button>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* PRODUCTS & INVENTORY */}
                        {activeTab === 'Products' && (
                            <Panel title="Product & Inventory Catalog" description="Add, edit, restock inline, moderate visibility, and export inventory.">
                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                    <input
                                        placeholder="Search products by name, category, or seller..."
                                        value={productSearch}
                                        onChange={(e) => setProductSearch(e.target.value)}
                                        className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                    />
                                    <select value={productStockFilter} onChange={(e) => setProductStockFilter(e.target.value as any)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="all">All Products</option>
                                        <option value="low">Low Stock (&le;5)</option>
                                        <option value="out">Out of Stock</option>
                                        <option value="hidden">Hidden</option>
                                    </select>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => exportCsvFile(
                                            `shophub-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
                                            ['Name', 'Category', 'Seller', 'Price', 'Stock', 'Sold', 'Active'],
                                            products.map((p) => [p.name, p.category, p.seller, p.price, p.stock, p.soldCount || 0, p.isActive])
                                        )}
                                        icon={<FaDownload />}
                                    >
                                        CSV
                                    </Button>
                                    <Button size="sm" onClick={openCreateProduct} icon={<FaPlus />}>Add Product</Button>
                                </div>
                                <Table
                                    headers={['Product', 'Category', 'Price', 'Quick Stock', 'Visibility', 'Actions']}
                                    rows={filteredProducts.map((p) => [
                                        <div className="flex items-center gap-2.5"><img src={resolveImageUrl(p.image || p.images?.[0] || '')} alt="" className="h-10 w-10 rounded-lg object-cover bg-slate-100" /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-slate-400">{p.vendor?.name || p.seller || '—'}</p></div></div>,
                                        p.category,
                                        formatPrice(p.price || 0),
                                        <div className="flex items-center gap-1.5">
                                            <input
                                                type="number"
                                                min={0}
                                                value={stockEdits[p._id] ?? String(p.stock)}
                                                onChange={(e) => setStockEdits({ ...stockEdits, [p._id]: e.target.value })}
                                                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                                            />
                                            {stockEdits[p._id] !== undefined && stockEdits[p._id] !== String(p.stock) && (
                                                <button type="button" onClick={() => saveInlineStock(p._id)} className="rounded bg-primary px-2 py-1 text-[10px] font-bold text-white">Save</button>
                                            )}
                                        </div>,
                                        <button type="button" onClick={() => toggleProductStatus(p._id, !p.isActive)} className={`rounded-full px-3 py-1 text-xs font-bold ${p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                            {p.isActive ? 'Active' : 'Hidden'}
                                        </button>,
                                        <div className="flex items-center gap-2">
                                            <button type="button" onClick={() => openEditProduct(p)} className="rounded-lg p-1.5 text-slate-500 hover:text-primary" aria-label="Edit"><FaEdit /></button>
                                            <button type="button" onClick={() => deleteProduct(p._id, p.name)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50" aria-label="Delete"><FaTrash /></button>
                                        </div>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* CATEGORIES */}
                        {activeTab === 'Categories' && (
                            <Panel title="Category Catalog" description="Create, edit, and organize storefront categories.">
                                <form onSubmit={createCategory} className="mb-6 grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800 sm:grid-cols-[1fr_1fr_80px_auto]">
                                    <input required placeholder="Category name" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input placeholder="Description" value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input placeholder="Icon" value={newCategory.icon} onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-center dark:border-slate-700 dark:bg-slate-900" />
                                    <Button type="submit" size="sm" icon={<FaPlus />}>Add</Button>
                                </form>
                                <Table
                                    headers={['Icon', 'Name', 'Slug', 'Products', 'Status', 'Actions']}
                                    rows={categories.map((c) => [
                                        <span className="text-lg">{c.icon}</span>,
                                        <span className="font-bold">{c.name}</span>,
                                        c.slug,
                                        c.productCount || 0,
                                        c.isActive ? 'Active' : 'Hidden',
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => setEditingCategory({ ...c })} className="p-1.5 text-slate-500 hover:text-primary"><FaEdit /></button>
                                            <button type="button" onClick={() => deleteCategory(c._id)} className="p-1.5 text-red-500"><FaTrash /></button>
                                        </div>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* DELIVERY & SHIPPING */}
                        {activeTab === 'Delivery' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                    {[
                                        { label: 'Free Shipping Threshold', value: formatPrice(deliveryData?.shippingConfig?.freeShippingThreshold || 50000) },
                                        { label: 'Standard Rate', value: formatPrice(deliveryData?.shippingConfig?.standardShippingCost || 2500) },
                                        { label: 'Express Rate', value: formatPrice(deliveryData?.shippingConfig?.expressShippingCost || 5000) },
                                        { label: 'Overnight Rate', value: formatPrice(deliveryData?.shippingConfig?.overnightShippingCost || 10000) },
                                    ].map((card) => (
                                        <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                            <p className="text-xs text-slate-500">{card.label}</p>
                                            <p className="mt-2 text-xl font-black text-primary">{card.value}</p>
                                        </div>
                                    ))}
                                </div>

                                <Panel title="Shipment & Dispatch Queue" description="Track confirmed, processing, and shipped orders and assign carrier tracking numbers.">
                                    <div className="mb-4 flex justify-end">
                                        <Button size="sm" variant="outline" onClick={() => setActiveTab('Settings')} icon={<FaCog />}>
                                            Edit Shipping Rates
                                        </Button>
                                    </div>
                                    <Table
                                        headers={['Order', 'Customer & Destination', 'Status', 'Tracking #', 'Action']}
                                        rows={(deliveryData?.shipments || []).map((s: any) => [
                                            <span className="font-bold">{s.orderNumber || s._id?.slice(-8)}</span>,
                                            <div className="text-xs"><p className="font-bold">{s.user?.name || 'Guest'}</p><p className="text-slate-400">{s.shippingAddress?.city}, {s.shippingAddress?.state}, {s.shippingAddress?.country}</p></div>,
                                            <span className="capitalize font-bold">{s.status}</span>,
                                            <span className="font-mono text-xs">{s.trackingNumber || 'Not assigned'}</span>,
                                            <button
                                                type="button"
                                                onClick={() => { setSelectedOrder(s); setTrackingInput(s.trackingNumber || ''); }}
                                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold hover:text-primary dark:bg-slate-800"
                                            >
                                                Update Tracking
                                            </button>
                                        ])}
                                    />
                                </Panel>
                            </div>
                        )}

                        {/* VENDORS & CUSTOMERS */}
                        {(activeTab === 'Vendors' || activeTab === 'Customers') && (
                            <Panel title={`${activeTab} Management`} description="Inspect account details, activity, and manage access status.">
                                <div className="mb-5 flex flex-wrap gap-3">
                                    <input placeholder="Search by name or email..." value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => exportCsvFile(
                                            `shophub-${activeTab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`,
                                            ['Name', 'Email', 'Role', 'Status', 'Joined'],
                                            filteredUsers.map((u) => [u.name, u.email, u.role, u.status, u.createdAt])
                                        )}
                                        icon={<FaDownload />}
                                    >
                                        Export CSV
                                    </Button>
                                </div>
                                <Table
                                    headers={activeTab === 'Vendors' ? ['Vendor', 'Email', 'Products', 'Bank Setup', 'Status', 'Actions'] : ['Customer', 'Email', 'Orders', 'Total Spent', 'Status', 'Actions']}
                                    rows={filteredUsers.map((u) =>
                                        activeTab === 'Vendors'
                                            ? [
                                                <span className="font-bold">{u.name}</span>,
                                                u.email,
                                                u.productsCount || 0,
                                                u.bankName ? `${u.bankName} (${u.accountNumber})` : 'Not configured',
                                                u.status,
                                                <div className="flex items-center gap-2">
                                                    <button type="button" onClick={() => inspectUser(u.id)} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold hover:text-primary dark:bg-slate-800">Inspect</button>
                                                    <select value={u.status} onChange={(e) => mutate(() => apiCall(`/admin/users/${u.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Account status updated')} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                                        <option>ACTIVE</option><option>SUSPENDED</option><option>DISABLED</option>
                                                    </select>
                                                </div>
                                            ]
                                            : [
                                                <span className="font-bold">{u.name}</span>,
                                                u.email,
                                                u.ordersCount || 0,
                                                formatPrice(u.totalSpent || 0),
                                                u.status,
                                                <div className="flex items-center gap-2">
                                                    <button type="button" onClick={() => inspectUser(u.id)} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold hover:text-primary dark:bg-slate-800">Inspect</button>
                                                    <select value={u.status} onChange={(e) => mutate(() => apiCall(`/admin/users/${u.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Account status updated')} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                                        <option>ACTIVE</option><option>SUSPENDED</option><option>DISABLED</option>
                                                    </select>
                                                </div>
                                            ]
                                    )}
                                />
                            </Panel>
                        )}

                        {/* PAYMENTS */}
                        {activeTab === 'Payments' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                    {[
                                        { label: 'Total Volume', val: payments?.summary?.totalVolume || 0, color: 'text-slate-900 dark:text-white' },
                                        { label: 'Paid & Settled', val: payments?.summary?.paidVolume || 0, color: 'text-emerald-600' },
                                        { label: 'Pending Collection', val: payments?.summary?.pendingVolume || 0, color: 'text-amber-600' },
                                        { label: 'Refunded', val: payments?.summary?.refundedVolume || 0, color: 'text-red-500' },
                                    ].map((c) => (
                                        <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                            <p className="text-xs text-slate-500">{c.label}</p>
                                            <p className={`mt-2 text-xl font-black ${c.color}`}>{formatPrice(c.val)}</p>
                                        </div>
                                    ))}
                                </div>
                                <Panel title="Payment Transactions" description="Verify Paystack, bank transfer, and COD payment states.">
                                    <Table
                                        headers={['Order', 'Customer', 'Method', 'Reference', 'Amount', 'Status', 'Reconcile']}
                                        rows={(payments?.transactions || []).map((t: any) => [
                                            t.orderNumber || t._id?.slice(-8),
                                            t.user?.name || 'Guest',
                                            <span className="capitalize">{String(t.paymentMethod || '').replace(/_/g, ' ')}</span>,
                                            <span className="font-mono text-xs">{t.paymentId || '—'}</span>,
                                            <span className="font-bold">{formatPrice(t.totalAmount || 0)}</span>,
                                            <span className="capitalize font-bold">{t.paymentStatus}</span>,
                                            <select value={t.paymentStatus} onChange={(e) => updateOrder(t._id, { paymentStatus: e.target.value })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                                {['pending', 'paid', 'failed', 'refunded'].map(s => <option key={s}>{s}</option>)}
                                            </select>
                                        ])}
                                    />
                                </Panel>
                            </div>
                        )}

                        {/* COMMISSIONS */}
                        {activeTab === 'Commissions' && (
                            <Panel title="Marketplace Commissions" description={`Current platform fee: ${Math.round((commissions?.commissionRate || 0.05) * 100)}% per vendor sale.`}>
                                <Table
                                    headers={['Vendor', 'Orders', 'Gross Sales', 'Commission', 'Net Payable', 'Paid Out', 'Balance Due']}
                                    rows={(commissions?.vendors || []).map((v: any) => [
                                        <div><p className="font-bold">{v.vendorName}</p><p className="text-xs text-slate-400">{v.vendorEmail}</p></div>,
                                        v.ordersCount,
                                        formatPrice(v.grossSales),
                                        <span className="font-bold text-primary">{formatPrice(v.commissionAmount)}</span>,
                                        formatPrice(v.netEarnings),
                                        formatPrice(v.paidOut),
                                        <span className="font-black text-emerald-600">{formatPrice(v.balanceDue)}</span>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* PAYOUTS */}
                        {activeTab === 'Payouts' && (
                            <Panel title="Vendor Payout Requests" description="Approve, disburse, or reject seller payout withdrawals.">
                                <Table
                                    headers={['Vendor', 'Bank Details', 'Amount', 'Status', 'Reference', 'Action']}
                                    rows={payouts.map((p) => [
                                        <div><p className="font-bold">{p.vendor?.name}</p><p className="text-xs text-slate-400">{p.vendor?.email}</p></div>,
                                        <div className="text-xs"><p className="font-semibold">{p.bankName}</p><p>{p.accountNumber} · {p.accountName}</p></div>,
                                        <span className="font-black">{formatPrice(p.netAmount)}</span>,
                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase dark:bg-slate-800">{p.status}</span>,
                                        p.reference || '—',
                                        <select
                                            value={p.status}
                                            onChange={(e) => {
                                                const nextStatus = e.target.value;
                                                const ref = nextStatus === 'paid' ? (window.prompt('Enter bank transfer reference (optional):', p.reference || `PAY-${Date.now()}`) || '') : p.reference;
                                                mutate(() => apiCall(`/admin/payouts/${p._id}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus, reference: ref }) }), 'Payout updated');
                                            }}
                                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                                        >
                                            {['pending', 'approved', 'paid', 'rejected'].map(s => <option key={s}>{s}</option>)}
                                        </select>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* RETURNS */}
                        {activeTab === 'Returns' && (
                            <Panel title="Returns & Refunds" description="Review customer return claims and issue order refunds.">
                                <Table
                                    headers={['Order', 'Customer', 'Reason', 'Refund Amount', 'Status', 'Action']}
                                    rows={returns.map((r) => [
                                        String(r.order?._id || r.order).slice(-8).toUpperCase(),
                                        <div><p className="font-bold">{r.user?.name}</p><p className="text-xs text-slate-400">{r.user?.email}</p></div>,
                                        <div><p className="font-semibold">{r.reason}</p><p className="text-xs text-slate-400">{r.details}</p></div>,
                                        <span className="font-bold">{formatPrice(r.refundAmount || 0)}</span>,
                                        <span className="capitalize font-bold">{r.status}</span>,
                                        <select
                                            value={r.status}
                                            onChange={(e) => mutate(() => apiCall(`/admin/returns/${r._id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Return request updated')}
                                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                                        >
                                            {['requested', 'approved', 'rejected', 'refunded'].map(s => <option key={s}>{s}</option>)}
                                        </select>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* REVIEWS */}
                        {activeTab === 'Reviews' && (
                            <Panel title="Review Moderation" description="Monitor product ratings and remove spam or policy-violating reviews.">
                                <div className="mb-4 flex gap-3">
                                    <select value={reviewRatingFilter} onChange={(e) => setReviewRatingFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="">All ratings</option>
                                        {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} Stars</option>)}
                                    </select>
                                </div>
                                <Table
                                    headers={['Product', 'Reviewer', 'Rating', 'Review', 'Action']}
                                    rows={filteredReviews.map((r) => [
                                        <span className="font-bold">{r.productName}</span>,
                                        r.userName,
                                        <span className="font-bold text-amber-500">{r.rating} ★</span>,
                                        <div><p className="font-semibold">{r.title}</p><p className="text-xs text-slate-500">{r.comment}</p></div>,
                                        <button type="button" onClick={() => mutate(() => apiCall(`/admin/reviews/${r.productId}/${r._id}`, { method: 'DELETE' }), 'Review removed')} className="text-red-500 hover:underline text-xs font-bold">
                                            Delete
                                        </button>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* COUPONS */}
                        {activeTab === 'Coupons' && (
                            <Panel title="Coupons & Promotions" description="Create discount codes and feature active offers on the homepage.">
                                <form onSubmit={createCoupon} className="mb-6 grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800 sm:grid-cols-3">
                                    <input required placeholder="Code (e.g. SAVE20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold uppercase dark:border-slate-700 dark:bg-slate-900" />
                                    <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Fixed Amount (₦)</option>
                                    </select>
                                    <input required type="number" min={1} placeholder="Discount value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input placeholder="Description" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input type="number" min={0} placeholder="Min order (₦)" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input type="date" value={newCoupon.expiresAt} onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
                                        <input type="checkbox" checked={newCoupon.isFeaturedPromo} onChange={(e) => setNewCoupon({ ...newCoupon, isFeaturedPromo: e.target.checked })} className="accent-primary" />
                                        Feature in homepage promo banner
                                    </label>
                                    <Button type="submit" size="sm" icon={<FaPlus />}>Create Coupon</Button>
                                </form>

                                <Table
                                    headers={['Code', 'Discount', 'Min Order', 'Usage', 'Status', 'Action']}
                                    rows={coupons.map((c) => [
                                        <span className="font-mono font-black text-primary">{c.code}</span>,
                                        c.discountType === 'percentage' ? `${c.discountValue}%` : formatPrice(c.discountValue),
                                        formatPrice(c.minOrderAmount || 0),
                                        `${c.usedCount || 0} / ${c.usageLimit || '∞'}`,
                                        <button type="button" onClick={() => mutate(() => apiCall(`/coupons/${c._id}`, { method: 'PUT', body: JSON.stringify({ isActive: !c.isActive }) }), 'Coupon updated')} className={`rounded-full px-3 py-1 text-xs font-bold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                            {c.isActive ? 'Active' : 'Disabled'}
                                        </button>,
                                        <button type="button" onClick={() => mutate(() => apiCall(`/coupons/${c._id}`, { method: 'DELETE' }), 'Coupon deleted')} className="text-red-500"><FaTrash /></button>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* ANALYTICS */}
                        {activeTab === 'Analytics' && (
                            <div className="space-y-6">
                                <div className="grid gap-6 md:grid-cols-2">
                                    <Panel title="Order Status Breakdown" description="Distribution across order lifecycle stages">
                                        <div className="space-y-3">
                                            {(analytics?.orderStatus || []).map((item: any) => (
                                                <div key={item._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-800">
                                                    <span className="capitalize font-semibold">{item._id}</span>
                                                    <span className="font-black">{item.count} ({formatPrice(item.revenue || 0)})</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Panel>

                                    <Panel title="Payment Methods" description="Transaction volume by gateway">
                                        <div className="space-y-3">
                                            {(analytics?.paymentMethods || []).map((pm: any) => (
                                                <div key={pm._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-800">
                                                    <span className="capitalize font-semibold">{String(pm._id || '').replace(/_/g, ' ')}</span>
                                                    <span className="font-black text-primary">{pm.count} orders · {formatPrice(pm.volume || 0)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Panel>
                                </div>

                                <div className="grid gap-6 md:grid-cols-2">
                                    <Panel title="Top Selling Products" description="Best performers by units sold">
                                        <div className="space-y-2.5">
                                            {(analytics?.topProducts || []).map((p: any) => (
                                                <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800">
                                                    <span className="truncate font-semibold">{p.name}</span>
                                                    <span className="shrink-0 font-black text-emerald-600">{p.soldCount || 0} sold</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Panel>

                                    <Panel title="Low Stock Inventory Alert" description="Products with 5 or fewer units left">
                                        <div className="space-y-2.5">
                                            {(analytics?.lowStockProducts || []).map((p: any) => (
                                                <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800">
                                                    <span className="truncate font-semibold">{p.name}</span>
                                                    <span className="inline-flex items-center gap-1 font-bold text-amber-600"><FaExclamationTriangle size={11} /> {p.stock} left</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Panel>
                                </div>
                            </div>
                        )}

                        {/* AUDIT LOGS */}
                        {activeTab === 'Audit Logs' && (
                            <Panel title="Admin Activity & Audit Logs" description="Immutable log of administrative changes across orders, products, users, and settings.">
                                <div className="mb-4 flex gap-3">
                                    <select value={auditFilter} onChange={(e) => setAuditFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="">All categories</option>
                                        {['Order', 'Product', 'User', 'Settings', 'Payout', 'Return', 'Support', 'System'].map(t => <option key={t}>{t}</option>)}
                                    </select>
                                </div>
                                <Table
                                    headers={['Timestamp', 'Administrator', 'Action', 'Target', 'Details']}
                                    rows={auditLogs.map((log) => [
                                        <span className="text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>,
                                        <div><p className="font-bold text-xs">{log.actorName}</p><p className="text-[11px] text-slate-400">{log.actorEmail}</p></div>,
                                        <span className="font-bold text-primary">{log.action}</span>,
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-slate-800">{log.targetType}</span>,
                                        <span className="text-xs text-slate-600 dark:text-slate-300">{log.details || '—'}</span>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* SUPPORT */}
                        {activeTab === 'Support' && (
                            <Panel title="Support Ticket Queue" description="Respond to customer and vendor support inquiries.">
                                <div className="mb-4 flex gap-3">
                                    <select value={ticketStatusFilter} onChange={(e) => setTicketStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                                        <option value="">All tickets</option>
                                        {['open', 'in_progress', 'resolved', 'closed'].map(s => <option key={s}>{s}</option>)}
                                    </select>
                                </div>
                                <Table
                                    headers={['Subject', 'Requester', 'Category', 'Priority', 'Status', 'Action']}
                                    rows={tickets.map((t) => [
                                        <div><p className="font-bold">{t.subject}</p><p className="text-xs text-slate-400 truncate max-w-[220px]">{t.message}</p></div>,
                                        <div><p className="font-semibold">{t.name}</p><p className="text-xs text-slate-400">{t.email}</p></div>,
                                        <span className="capitalize">{t.category}</span>,
                                        <span className="uppercase text-xs font-bold text-primary">{t.priority}</span>,
                                        <select value={t.status} onChange={(e) => mutate(() => apiCall(`/admin/support/${t._id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Ticket status updated')} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                            {['open', 'in_progress', 'resolved', 'closed'].map(s => <option key={s}>{s}</option>)}
                                        </select>,
                                        <button type="button" onClick={() => { setSelectedTicket(t); setTicketReply(''); }} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold hover:text-primary dark:bg-slate-800">
                                            Reply ({t.replies?.length || 0})
                                        </button>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* ADMIN USERS */}
                        {activeTab === 'Admin Users' && (
                            <Panel title="Administrator Accounts" description="Create and manage privileged platform administrators.">
                                <form onSubmit={(e) => { e.preventDefault(); mutate(async () => { await apiCall('/admin/users/admins', { method: 'POST', body: JSON.stringify(newAdmin) }); setNewAdmin({ name: '', email: '', password: '' }); }, 'Admin created'); }} className="mb-6 grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800 sm:grid-cols-3">
                                    <input required placeholder="Full name" value={newAdmin.name} onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input required type="email" placeholder="Email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <input required minLength={12} type="password" placeholder="Password (12+ chars)" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
                                    <Button type="submit" size="sm" className="sm:col-span-3">Create Admin Account</Button>
                                </form>
                                <Table
                                    headers={['Name', 'Email', 'Status', 'Action']}
                                    rows={admins.map((a) => [
                                        <span className="font-bold">{a.name}</span>,
                                        a.email,
                                        a.status,
                                        <select value={a.status} onChange={(e) => mutate(() => apiCall(`/admin/users/${a.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Admin status updated')} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                                            <option>ACTIVE</option><option>SUSPENDED</option><option>DISABLED</option>
                                        </select>
                                    ])}
                                />
                            </Panel>
                        )}

                        {/* SETTINGS */}
                        {activeTab === 'Settings' && settingsForm && (
                            <Panel title="Store, Maintenance & Payment Configuration" description="Control maintenance mode, shipping rates, tax, commissions, gateways, and escrow details.">
                                <form onSubmit={saveSettings} className="space-y-6">
                                    {/* Maintenance Mode Card */}
                                    <div className={`rounded-2xl border p-5 ${settingsForm.maintenanceMode ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30' : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'}`}>
                                        <div className="flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <h3 className="flex items-center gap-2 text-base font-black text-slate-900 dark:text-white">
                                                    <FaTools className="text-primary" /> Maintenance Mode
                                                </h3>
                                                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                                                    When enabled, customers and guests see the maintenance page while administrators keep full access.
                                                </p>
                                            </div>
                                            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white px-4 py-2 text-xs font-black shadow-sm dark:bg-slate-900">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(settingsForm.maintenanceMode)}
                                                    onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })}
                                                    className="h-4 w-4 accent-primary"
                                                />
                                                {settingsForm.maintenanceMode ? 'ENABLED' : 'DISABLED'}
                                            </label>
                                        </div>
                                        <div className="mt-4">
                                            <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Maintenance Message</label>
                                            <input
                                                value={settingsForm.maintenanceMessage || ''}
                                                onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMessage: e.target.value })}
                                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                                                placeholder="We are upgrading ShopHub and will be back shortly!"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Store Name</label><input value={settingsForm.storeName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Support Email</label><input value={settingsForm.supportEmail || ''} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Support Phone</label><input value={settingsForm.supportPhone || ''} onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Announcement Banner Text</label><input value={settingsForm.announcementText || ''} onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Tax Rate (0.08 = 8%)</label><input type="number" step="0.005" value={settingsForm.taxRate ?? 0.08} onChange={(e) => setSettingsForm({ ...settingsForm, taxRate: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Commission Rate (0.05 = 5%)</label><input type="number" step="0.01" value={settingsForm.platformCommissionRate ?? 0.05} onChange={(e) => setSettingsForm({ ...settingsForm, platformCommissionRate: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Free Shipping Threshold (₦)</label><input type="number" value={settingsForm.freeShippingThreshold ?? 50000} onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Standard Shipping (₦)</label><input type="number" value={settingsForm.standardShippingCost ?? 2500} onChange={(e) => setSettingsForm({ ...settingsForm, standardShippingCost: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Express Shipping (₦)</label><input type="number" value={settingsForm.expressShippingCost ?? 5000} onChange={(e) => setSettingsForm({ ...settingsForm, expressShippingCost: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Overnight Shipping (₦)</label><input type="number" value={settingsForm.overnightShippingCost ?? 10000} onChange={(e) => setSettingsForm({ ...settingsForm, overnightShippingCost: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" /></div>
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                                        {[
                                            { key: 'announcementEnabled', label: 'Show Announcement' },
                                            { key: 'enablePaystack', label: 'Enable Paystack' },
                                            { key: 'enableBankTransfer', label: 'Enable Bank Transfer' },
                                            { key: 'enableCashOnDelivery', label: 'Enable Cash on Delivery' },
                                            { key: 'allowVendorRegistration', label: 'Allow Vendor Signups' },
                                        ].map(toggle => (
                                            <label key={toggle.key} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-bold dark:border-slate-700">
                                                <input type="checkbox" checked={Boolean(settingsForm[toggle.key])} onChange={(e) => setSettingsForm({ ...settingsForm, [toggle.key]: e.target.checked })} className="accent-primary" />
                                                {toggle.label}
                                            </label>
                                        ))}
                                    </div>

                                    <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800 sm:grid-cols-3">
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Escrow Bank Name</label><input value={settingsForm.bankDetails?.bankName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, bankDetails: { ...settingsForm.bankDetails, bankName: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Escrow Account Name</label><input value={settingsForm.bankDetails?.accountName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, bankDetails: { ...settingsForm.bankDetails, accountName: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" /></div>
                                        <div><label className="mb-1 block text-xs font-bold uppercase text-slate-500">Escrow Account #</label><input value={settingsForm.bankDetails?.accountNumber || ''} onChange={(e) => setSettingsForm({ ...settingsForm, bankDetails: { ...settingsForm.bankDetails, accountNumber: e.target.value } })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" /></div>
                                    </div>

                                    <Button type="submit" isLoading={loading}>Save All Settings</Button>
                                </form>
                            </Panel>
                        )}
                    </section>
                </div>
            </div>

            {/* Order Detail Modal */}
            <Modal isOpen={Boolean(selectedOrder)} title={`Order ${selectedOrder?.orderNumber || selectedOrder?._id?.slice(-8)}`} onClose={() => setSelectedOrder(null)} size="xl">
                {selectedOrder && (
                    <div className="space-y-5 text-sm">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                                <p className="text-xs font-bold uppercase text-slate-400">Customer</p>
                                <p className="mt-1 font-bold">{selectedOrder.user?.name || 'Guest'}</p>
                                <p className="text-xs text-slate-500">{selectedOrder.user?.email}</p>
                                <p className="mt-2 text-xs text-slate-500">Placed: {formatDate(selectedOrder.createdAt)}</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                                <p className="text-xs font-bold uppercase text-slate-400">Shipping Address</p>
                                <p className="mt-1">{selectedOrder.shippingAddress?.street}</p>
                                <p>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} {selectedOrder.shippingAddress?.postcode}</p>
                                <p>{selectedOrder.shippingAddress?.country}</p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs font-bold uppercase text-slate-400">Items</p>
                            {(selectedOrder.items || []).map((i: any, idx: number) => (
                                <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                                    <span>{i.productName} × {i.quantity}</span>
                                    <span className="font-bold">{formatPrice(i.total || i.price * i.quantity)}</span>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                            <div className="flex-1">
                                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Tracking Number</label>
                                <input value={trackingInput} onChange={(e) => setTrackingInput(e.target.value)} placeholder="e.g. DHL-9928172" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                            </div>
                            <Button
                                size="sm"
                                onClick={async () => {
                                    await updateOrder(selectedOrder._id, { trackingNumber: trackingInput });
                                    setSelectedOrder(null);
                                }}
                            >
                                Save Tracking
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* User Inspection Modal */}
            <Modal isOpen={Boolean(inspectedUser)} title={inspectedUser?.user?.name || 'User Details'} onClose={() => setInspectedUser(null)} size="xl">
                {inspectedUser && (
                    <div className="space-y-4 text-sm">
                        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                            <p className="font-bold">{inspectedUser.user.email} · {inspectedUser.user.role}</p>
                            <p className="text-xs text-slate-500">Status: {inspectedUser.user.status} · Phone: {inspectedUser.phone || '—'}</p>
                            {inspectedUser.bankDetails && (
                                <p className="mt-2 text-xs text-primary">
                                    Bank: {inspectedUser.bankDetails.bankName || 'Not set'} · {inspectedUser.bankDetails.accountNumber || '—'}
                                </p>
                            )}
                        </div>
                        {inspectedUser.orders?.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold uppercase text-slate-400">Recent Orders ({inspectedUser.orders.length})</p>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {inspectedUser.orders.map((o: any) => (
                                        <div key={o._id} className="flex justify-between rounded-lg border border-slate-100 p-2.5 text-xs dark:border-slate-800">
                                            <span>{o.orderNumber || o._id.slice(-8)} ({o.status})</span>
                                            <span className="font-bold">{formatPrice(o.totalAmount)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {inspectedUser.vendorProducts?.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-bold uppercase text-slate-400">Vendor Products ({inspectedUser.vendorProducts.length})</p>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {inspectedUser.vendorProducts.map((p: any) => (
                                        <div key={p._id} className="flex justify-between rounded-lg border border-slate-100 p-2.5 text-xs dark:border-slate-800">
                                            <span>{p.name} ({p.stock} stock)</span>
                                            <span className="font-bold">{formatPrice(p.price)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Product Create/Edit Modal */}
            <Modal isOpen={productModalOpen} title={editingProduct ? 'Edit Product' : 'Add New Product'} onClose={() => setProductModalOpen(false)} size="lg">
                <form onSubmit={handleSaveProduct} className="space-y-4">
                    <input required placeholder="Product name" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    <textarea required rows={3} placeholder="Description" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    <div className="grid grid-cols-3 gap-3">
                        <input required type="number" placeholder="Price (₦)" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <input type="number" placeholder="Original Price" value={productForm.originalPrice} onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <input required type="number" placeholder="Stock" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <select required value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                            <option value="">Select category</option>
                            {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
                        </select>
                        <select value={productForm.badge} onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                            <option value="">No badge</option>
                            {['new', 'bestseller', 'featured', 'sale', 'limited', 'top-rated', 'premium'].map(b => <option key={b}>{b}</option>)}
                        </select>
                    </div>
                    <input type="url" placeholder="Image URL (or upload file below)" value={productForm.imageUrl} onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                    <input type="file" accept="image/*" onChange={(e) => setProductForm({ ...productForm, image: e.target.files?.[0] || null })} className="w-full text-xs" />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setProductModalOpen(false)}>Cancel</Button>
                        <Button type="submit" isLoading={loading}>{editingProduct ? 'Save Changes' : 'Create Product'}</Button>
                    </div>
                </form>
            </Modal>

            {/* Category Edit Modal */}
            <Modal isOpen={Boolean(editingCategory)} title="Edit Category" onClose={() => setEditingCategory(null)}>
                {editingCategory && (
                    <form onSubmit={saveEditedCategory} className="space-y-4">
                        <input required value={editingCategory.name} onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <input value={editingCategory.description || ''} onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })} placeholder="Description" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <input value={editingCategory.icon || ''} onChange={(e) => setEditingCategory({ ...editingCategory, icon: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={editingCategory.isActive} onChange={(e) => setEditingCategory({ ...editingCategory, isActive: e.target.checked })} className="accent-primary" />
                            Active in storefront
                        </label>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setEditingCategory(null)}>Cancel</Button>
                            <Button type="submit" isLoading={loading}>Save</Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Ticket Reply Modal */}
            <Modal isOpen={Boolean(selectedTicket)} title={selectedTicket?.subject || 'Support Ticket'} onClose={() => setSelectedTicket(null)} size="lg">
                {selectedTicket && (
                    <div className="space-y-4 text-sm">
                        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                            <p className="font-bold">{selectedTicket.name} ({selectedTicket.email})</p>
                            <p className="mt-2 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{selectedTicket.message}</p>
                        </div>
                        {(selectedTicket.replies || []).map((r: any, idx: number) => (
                            <div key={idx} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                                <p className="text-xs font-bold text-primary">{r.senderName} ({r.senderRole})</p>
                                <p className="mt-1">{r.message}</p>
                            </div>
                        ))}
                        <form
                            onSubmit={async (e) => {
                                e.preventDefault();
                                await mutate(async () => {
                                    await apiCall(`/admin/support/${selectedTicket._id}`, {
                                        method: 'PATCH',
                                        body: JSON.stringify({ replyMessage: ticketReply })
                                    });
                                    setSelectedTicket(null);
                                }, 'Reply sent');
                            }}
                            className="space-y-3"
                        >
                            <textarea required rows={3} value={ticketReply} onChange={(e) => setTicketReply(e.target.value)} placeholder="Write your reply..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                            <Button type="submit" isLoading={loading}>Send Reply</Button>
                        </form>
                    </div>
                )}
            </Modal>
        </main>
    );
};

const Panel: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({ title, description, children }) => (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-7">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        <div className="mt-6">{children}</div>
    </section>
);

const Table: React.FC<{ headers: string[]; rows: React.ReactNode[][] }> = ({ headers, rows }) => (
    <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400 dark:border-slate-800">
                    {headers.map((header) => (
                        <th key={header} className="px-3 py-3 font-bold">{header}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.length === 0 ? (
                    <tr>
                        <td colSpan={headers.length} className="px-3 py-12 text-center text-slate-500">
                            No records found.
                        </td>
                    </tr>
                ) : (
                    rows.map((row, index) => (
                        <tr key={index} className="border-b border-slate-50 last:border-0 dark:border-slate-800/60">
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="px-3 py-3.5 align-middle text-slate-700 dark:text-slate-200">
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    </div>
);

export default AdminDashboard;
