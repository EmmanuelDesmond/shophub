import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { FaCheckCircle, FaBox, FaTruck, FaShoppingBag } from 'react-icons/fa';
import Button from '@/components/Button';
import { apiCall, useUserStore } from '@/store/index';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';

const OrderConfirmation: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { currentUser } = useUserStore();

    const stateOrder = (location.state as any)?.order;
    const orderIdParam = searchParams.get('orderId');

    const [order, setOrder] = useState<any>(stateOrder || null);
    const [loading, setLoading] = useState(!stateOrder && Boolean(orderIdParam));

    useEffect(() => {
        if (!stateOrder && orderIdParam && currentUser) {
            apiCall(`/orders/${orderIdParam}`)
                .then((res) => setOrder(res.data))
                .catch(() => {})
                .finally(() => setLoading(false));
        }
    }, [stateOrder, orderIdParam, currentUser]);

    if (!currentUser) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center px-4">
                <div className="text-center">
                    <h1 className="text-2xl font-black mb-3">Sign in to view your order</h1>
                    <Button onClick={() => navigate('/login')}>Sign In</Button>
                </div>
            </main>
        );
    }

    if (loading) {
        return (
            <main className="flex min-h-[60vh] items-center justify-center px-4">
                <p className="text-slate-500">Loading your order confirmation...</p>
            </main>
        );
    }

    const orderNumber = order?.orderNumber || (order?._id ? `ORD-${String(order._id).slice(-8).toUpperCase()}` : 'CONFIRMED');

    return (
        <main className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
                <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-12">
                    <div className="text-center">
                        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-950/40">
                            <FaCheckCircle size={44} />
                        </div>
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">Order received</p>
                        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white md:text-4xl">Thank you for your order!</h1>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            We&apos;ve registered your order and started preparing your items.
                        </p>

                        <div className="mt-6 inline-block rounded-2xl bg-slate-50 px-6 py-4 dark:bg-slate-800">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Order Reference</p>
                            <p className="mt-1 text-2xl font-black text-primary">{orderNumber}</p>
                        </div>
                    </div>

                    {order && (
                        <div className="mt-8 space-y-6 border-t border-slate-100 pt-8 dark:border-slate-800">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/70">
                                    <p className="text-xs font-bold uppercase text-slate-400">Shipping Address</p>
                                    <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                                        {order.shippingAddress?.street}<br />
                                        {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postcode}<br />
                                        {order.shippingAddress?.country}
                                    </p>
                                </div>
                                <div className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/70">
                                    <p className="text-xs font-bold uppercase text-slate-400">Payment & Status</p>
                                    <p className="mt-1 capitalize font-semibold text-slate-800 dark:text-slate-200">
                                        Method: {String(order.paymentMethod || '').replace(/_/g, ' ')}
                                    </p>
                                    <p className="mt-0.5 capitalize text-slate-600 dark:text-slate-300">
                                        Payment: <span className="font-bold text-primary">{order.paymentStatus}</span> · Order: <span className="font-bold">{order.status}</span>
                                    </p>
                                </div>
                            </div>

                            {Array.isArray(order.items) && order.items.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Items Ordered</h3>
                                    {order.items.map((item: any, idx: number) => (
                                        <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <img src={resolveImageUrl(item.productImage || item.product?.image || '')} alt="" className="h-12 w-12 rounded-lg object-cover bg-slate-100" />
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{item.productName}</p>
                                                    <p className="text-xs text-slate-500">Qty {item.quantity} × {formatPrice(item.price)}</p>
                                                </div>
                                            </div>
                                            <p className="text-sm font-black">{formatPrice(item.total || item.price * item.quantity)}</p>
                                        </div>
                                    ))}
                                    <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-black dark:border-slate-800">
                                        <span>Total</span>
                                        <span className="text-primary">{formatPrice(order.totalAmount || 0)}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="mt-8 grid gap-3 sm:grid-cols-3 text-xs">
                        <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-3 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <FaCheckCircle /> <span>Order Confirmed</span>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <FaBox className="text-primary" /> <span>Preparing Package</span>
                        </div>
                        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <FaTruck className="text-primary" /> <span>3–5 Days Delivery</span>
                        </div>
                    </div>

                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <Button variant="primary" onClick={() => navigate('/account')} icon={<FaShoppingBag />}>
                            Track in My Account
                        </Button>
                        <Button variant="outline" onClick={() => navigate('/shop')}>
                            Continue Shopping
                        </Button>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default OrderConfirmation;
