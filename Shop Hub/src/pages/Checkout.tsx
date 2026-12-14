import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiCall, useCartStore, useProductStore, useUserStore } from '@/store/index';
import { useSettings } from '@/contexts/SettingsContext';
import {
    FaArrowRight,
    FaCheckCircle,
    FaCreditCard,
    FaLock,
    FaMapMarkerAlt,
    FaMoneyBillWave,
    FaShieldAlt,
    FaTag,
    FaTruck,
    FaUniversity
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import Button from '@/components/Button';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';
import { API_BASE_URL, PAYSTACK_PUBLIC_KEY } from '@/utils/constants';

const loadPaystackScript = (): Promise<any> => {
    return new Promise((resolve, reject) => {
        if ((window as any).PaystackPop) {
            return resolve((window as any).PaystackPop);
        }

        const script = document.createElement('script');
        script.src = 'https://js.paystack.co/v1/inline.js';
        script.async = true;
        script.onload = () => {
            if ((window as any).PaystackPop) resolve((window as any).PaystackPop);
            else reject(new Error('Paystack failed to load.'));
        };
        script.onerror = () => reject(new Error('Unable to load Paystack script.'));
        document.body.appendChild(script);
    });
};

const Checkout: React.FC = () => {
    const navigate = useNavigate();
    const { items, getTotalPrice, clearCart } = useCartStore();
    const { products, fetchProducts } = useProductStore();
    const { currentUser } = useUserStore();
    const { storeConfig } = useSettings();

    const [step, setStep] = React.useState(1);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [paymentError, setPaymentError] = React.useState<string | null>(null);
    const [shippingMethod, setShippingMethod] = React.useState<'standard' | 'express' | 'overnight'>('standard');
    const [paymentMethod, setPaymentMethod] = React.useState<'paystack' | 'bank_transfer' | 'cash_on_delivery'>('paystack');
    const [paymentConfig, setPaymentConfig] = React.useState<any>(null);
    const [bankReference, setBankReference] = React.useState('');
    const [orderNotes, setOrderNotes] = React.useState('');

    // Coupon state
    const [couponInput, setCouponInput] = React.useState('');
    const [appliedCoupon, setAppliedCoupon] = React.useState<{ code: string; discountAmount: number; description?: string } | null>(null);
    const [applyingCoupon, setApplyingCoupon] = React.useState(false);

    React.useEffect(() => {
        if (products.length === 0) fetchProducts();
    }, [products.length, fetchProducts]);

    React.useEffect(() => {
        apiCall('/paystack/config')
            .then((res) => {
                const cfg = res.data;
                setPaymentConfig(cfg);
                if (!cfg.paystackEnabled) {
                    if (cfg.bankTransferEnabled) setPaymentMethod('bank_transfer');
                    else if (cfg.cashOnDeliveryEnabled) setPaymentMethod('cash_on_delivery');
                }
            })
            .catch(() => {});
    }, []);

    const defaultAddr = currentUser?.addresses?.find((a) => a.isDefault) || currentUser?.addresses?.[0];

    const [formData, setFormData] = React.useState({
        firstName: currentUser?.firstName || currentUser?.name?.split(' ')[0] || '',
        lastName: currentUser?.lastName || currentUser?.name?.split(' ').slice(1).join(' ') || '',
        email: currentUser?.email || '',
        phone: (currentUser?.phone || '').replace(/\D/g, '').slice(-10),
        street: defaultAddr?.street || '',
        city: defaultAddr?.city || '',
        state: defaultAddr?.state || '',
        postcode: defaultAddr?.postcode || '100001',
        country: defaultAddr?.country || 'Nigeria'
    });

    if (!currentUser) {
        return (
            <main className="flex min-h-[70vh] items-center justify-center px-4">
                <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white">Sign in to Checkout</h1>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Please sign in or create an account so we can save and track your order.
                    </p>
                    <div className="mt-6 space-y-3">
                        <Link to="/login" className="block w-full rounded-xl bg-primary py-3 text-sm font-bold text-white hover:bg-primary-hover">
                            Sign In
                        </Link>
                        <Link to="/register" className="block w-full rounded-xl border border-primary py-3 text-sm font-bold text-primary hover:bg-primary hover:text-white">
                            Create Account
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    const cartItems = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return { ...item, product };
    }).filter(item => item.product);

    const cartHasOutOfStock = cartItems.some(item => item.product?.stock === 0);
    const cartHasInvalidQty = cartItems.some(item => item.quantity > (item.product?.stock || 0));
    const paymentDisabled = cartHasOutOfStock || cartHasInvalidQty;

    const subtotal = getTotalPrice();
    const discount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discountAmount) : 0;
    const shipping = shippingMethod === 'overnight'
        ? storeConfig.overnightShippingCost
        : shippingMethod === 'express'
            ? storeConfig.expressShippingCost
            : (subtotal >= storeConfig.freeShippingThreshold ? 0 : storeConfig.standardShippingCost);
    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * storeConfig.taxRate * 100) / 100;
    const total = Math.round((taxable + shipping + tax) * 100) / 100;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            setFormData(prev => ({ ...prev, phone: value.replace(/\D/g, '').slice(0, 11) }));
            return;
        }
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const selectSavedAddress = (addr: any) => {
        setFormData(prev => ({
            ...prev,
            street: addr.street || '',
            city: addr.city || '',
            state: addr.state || '',
            postcode: addr.postcode || '100001',
            country: addr.country || 'Nigeria'
        }));
        toast.info('Saved address applied');
    };

    const validateShippingStep = () => {
        const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'street', 'city', 'state', 'country'];
        const missing = requiredFields.filter(field => !String(formData[field as keyof typeof formData] || '').trim());
        if (missing.length > 0) {
            toast.error(`Please fill in: ${missing.join(', ')}`);
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            toast.error('Please enter a valid email address');
            return false;
        }
        if (!/^\d{10,11}$/.test(formData.phone)) {
            toast.error('Please enter a valid 10 or 11 digit phone number');
            return false;
        }
        return true;
    };

    const handleApplyCoupon = async () => {
        if (!couponInput.trim()) return;
        setApplyingCoupon(true);
        try {
            const res = await apiCall('/coupons/validate', {
                method: 'POST',
                body: JSON.stringify({ code: couponInput.trim(), subtotal })
            });
            setAppliedCoupon(res.data);
            toast.success(`Coupon ${res.data.code} applied (-${formatPrice(res.data.discountAmount)})`);
        } catch (err: any) {
            toast.error(err.message || 'Invalid coupon code');
        } finally {
            setApplyingCoupon(false);
        }
    };

    const shippingAddressPayload = {
        street: formData.street.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        postcode: formData.postcode.trim() || '100001',
        country: formData.country.trim() || 'Nigeria'
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateShippingStep()) return;
        if (cartItems.length === 0) return setPaymentError('Your cart is empty.');
        if (paymentDisabled) return setPaymentError('Please adjust out-of-stock items before checkout.');

        setIsSubmitting(true);
        setPaymentError(null);

        const orderPayload = {
            items: cartItems.map(item => ({ productId: item.productId, quantity: item.quantity })),
            shippingAddress: shippingAddressPayload,
            billingAddress: shippingAddressPayload,
            shippingMethod,
            couponCode: appliedCoupon?.code,
            notes: orderNotes
        };

        try {
            if (paymentMethod === 'paystack') {
                const publicKey = paymentConfig?.paystackPublicKey || PAYSTACK_PUBLIC_KEY;
                if (!paymentConfig?.paystackEnabled || !publicKey) {
                    throw new Error('Paystack gateway is not configured with API keys yet. Please select Bank Transfer or Cash on Delivery.');
                }

                const initRes = await fetch(`${API_BASE_URL}/paystack/initialize`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('shopHub_token') || ''}`
                    },
                    body: JSON.stringify({
                        email: formData.email,
                        items: orderPayload.items,
                        shippingMethod,
                        couponCode: appliedCoupon?.code
                    })
                });
                const initData = await initRes.json();
                if (!initRes.ok || !initData.success) {
                    throw new Error(initData.message || 'Unable to initialize Paystack.');
                }

                const PaystackPop = await loadPaystackScript();
                const handler = PaystackPop.setup({
                    key: publicKey,
                    email: formData.email,
                    amount: initData.data.amount || Math.round(total * 100),
                    currency: 'NGN',
                    ref: initData.data.reference,
                    metadata: {
                        custom_fields: [
                            { display_name: 'Customer', variable_name: 'customer', value: `${formData.firstName} ${formData.lastName}` },
                            { display_name: 'Phone Number', variable_name: 'phone', value: formData.phone }
                        ]
                    },
                    callback: (paymentResponse: any) => {
                        apiCall('/paystack/verify', {
                            method: 'POST',
                            body: JSON.stringify({
                                reference: paymentResponse.reference,
                                ...orderPayload,
                                paymentMethod: 'paystack'
                            })
                        })
                            .then((verifyData) => {
                                clearCart();
                                toast.success('Payment verified! Order confirmed.');
                                navigate(`/order-confirmation?orderId=${verifyData.data._id}`, {
                                    state: { order: verifyData.data }
                                });
                            })
                            .catch((err) => {
                                setPaymentError(err.message || 'Failed to verify payment.');
                                setIsSubmitting(false);
                            });
                    },
                    onClose: () => {
                        setIsSubmitting(false);
                        setPaymentError('Payment window closed. Your order was not charged.');
                    }
                });

                handler.openIframe();
                return;
            }

            // Bank Transfer or Cash on Delivery
            const res = await apiCall('/orders', {
                method: 'POST',
                body: JSON.stringify({
                    ...orderPayload,
                    paymentMethod,
                    paymentReference: paymentMethod === 'bank_transfer' ? (bankReference.trim() || undefined) : undefined
                })
            });

            clearCart();
            toast.success('Order placed successfully!');
            navigate(`/order-confirmation?orderId=${res.data._id}`, {
                state: { order: res.data }
            });
        } catch (error: any) {
            setPaymentError(error.message || 'Payment failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    if (cartItems.length === 0) {
        return (
            <main className="min-h-[60vh] px-4 py-12 text-center">
                <p className="mb-4 text-xl font-bold text-slate-600 dark:text-slate-300">Your cart is empty</p>
                <Button variant="primary" onClick={() => navigate('/shop')} icon={<FaArrowRight />}>
                    Continue Shopping
                </Button>
            </main>
        );
    }

    const bankDetails = paymentConfig?.bankDetails || storeConfig.bankDetails;
    const paystackReady = Boolean(paymentConfig?.paystackEnabled && (paymentConfig?.paystackPublicKey || PAYSTACK_PUBLIC_KEY));

    return (
        <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="mb-1 text-xs font-bold uppercase tracking-[0.22em] text-primary">Almost yours</p>
                        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white md:text-4xl">Complete your order</h1>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <FaLock className="text-emerald-500" /> 256-bit Encrypted Checkout
                    </div>
                </div>

                {/* Progress Stepper */}
                <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                        {[
                            { num: 1, label: 'Shipping & Delivery' },
                            { num: 2, label: 'Payment & Review' }
                        ].map((s, i) => (
                            <React.Fragment key={s.num}>
                                <button
                                    type="button"
                                    onClick={() => s.num < step && setStep(s.num)}
                                    className={`flex items-center gap-3 ${step >= s.num ? 'text-primary' : 'text-slate-400'}`}
                                >
                                    <span className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold ${step >= s.num ? 'border-primary bg-primary text-white' : 'border-slate-200 dark:border-slate-700'}`}>
                                        {step > s.num ? <FaCheckCircle /> : s.num}
                                    </span>
                                    <span className="text-sm font-bold">{s.label}</span>
                                </button>
                                {i < 1 && <div className={`mx-4 h-1 flex-1 rounded-full ${step > 1 ? 'bg-primary' : 'bg-slate-100 dark:bg-slate-800'}`} />}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
                    {/* Checkout Form */}
                    <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
                        {step === 1 ? (
                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-primary dark:bg-orange-950/40">
                                        <FaMapMarkerAlt />
                                    </span>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900 dark:text-white">Shipping details</h2>
                                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Where should we deliver your order?</p>
                                    </div>
                                </div>

                                {currentUser.addresses && currentUser.addresses.length > 0 && (
                                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Quick-fill saved address</p>
                                        <div className="flex flex-wrap gap-2">
                                            {currentUser.addresses.map((addr: any, idx: number) => (
                                                <button
                                                    key={addr._id || addr.id || idx}
                                                    type="button"
                                                    onClick={() => selectSavedAddress(addr)}
                                                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:border-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                                >
                                                    <span className="uppercase text-primary">{addr.type}</span> · {addr.street}, {addr.city}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">First name *</label>
                                        <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Last name *</label>
                                        <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Email *</label>
                                        <input type="email" name="email" value={formData.email} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Phone number *</label>
                                        <input type="tel" name="phone" placeholder="08012345678" value={formData.phone} onChange={handleInputChange} required maxLength={11} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Street address *</label>
                                    <input type="text" name="street" placeholder="14 Admiralty Way, Lekki Phase 1" value={formData.street} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-3">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">City *</label>
                                        <input type="text" name="city" value={formData.city} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">State *</label>
                                        <input type="text" name="state" value={formData.state} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Postal code *</label>
                                        <input type="text" name="postcode" value={formData.postcode} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Country *</label>
                                    <select name="country" value={formData.country} onChange={handleInputChange} required className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white">
                                        <option value="Nigeria">Nigeria</option>
                                        <option value="Ghana">Ghana</option>
                                        <option value="Kenya">Kenya</option>
                                        <option value="United Kingdom">United Kingdom</option>
                                        <option value="United States">United States</option>
                                    </select>
                                </div>

                                {/* Delivery speed */}
                                <div>
                                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Delivery speed</label>
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        {[
                                            { id: 'standard' as const, title: 'Standard', desc: '3–5 business days', price: subtotal >= storeConfig.freeShippingThreshold ? 0 : storeConfig.standardShippingCost },
                                            { id: 'express' as const, title: 'Express', desc: '1–2 business days', price: storeConfig.expressShippingCost },
                                            { id: 'overnight' as const, title: 'Overnight', desc: 'Next business day', price: storeConfig.overnightShippingCost }
                                        ].map(opt => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setShippingMethod(opt.id)}
                                                className={`rounded-2xl border p-3.5 text-left transition ${shippingMethod === opt.id ? 'border-primary bg-orange-50/70 dark:bg-orange-950/30' : 'border-slate-200 dark:border-slate-700'}`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</span>
                                                    <span className="text-xs font-black text-primary">{opt.price === 0 ? 'FREE' : formatPrice(opt.price)}</span>
                                                </div>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <Button type="button" size="lg" onClick={() => validateShippingStep() && setStep(2)} className="w-full">
                                    Continue to Payment <FaArrowRight />
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="flex items-start gap-4">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                                        <FaCreditCard />
                                    </span>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900 dark:text-white">Payment method</h2>
                                        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Choose your preferred way to pay securely.</p>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/50">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-900 dark:text-white">Delivering to:</span>
                                        <button type="button" onClick={() => setStep(1)} className="text-xs font-bold text-primary hover:underline">Edit</button>
                                    </div>
                                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                                        {formData.firstName} {formData.lastName} · {formData.phone}<br />
                                        {formData.street}, {formData.city}, {formData.state} {formData.postcode}, {formData.country}
                                    </p>
                                </div>

                                {/* Payment Options */}
                                <div className="space-y-3">
                                    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === 'paystack' ? 'border-primary bg-orange-50/60 dark:bg-orange-950/20' : 'border-slate-200 dark:border-slate-700'} ${!paystackReady ? 'opacity-65' : ''}`}>
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            checked={paymentMethod === 'paystack'}
                                            onChange={() => setPaymentMethod('paystack')}
                                            className="mt-1 accent-primary"
                                        />
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                                                    <FaShieldAlt className="text-emerald-600" /> Paystack (Card / Bank / USSD)
                                                </span>
                                                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${paystackReady ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                                    {paystackReady ? 'Live' : 'Needs API Key'}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                Instant verified payment with Visa, Mastercard, Verve, Bank or USSD.
                                            </p>
                                        </div>
                                    </label>

                                    {(paymentConfig?.bankTransferEnabled ?? storeConfig.enableBankTransfer) && (
                                        <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === 'bank_transfer' ? 'border-primary bg-orange-50/60 dark:bg-orange-950/20' : 'border-slate-200 dark:border-slate-700'}`}>
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                checked={paymentMethod === 'bank_transfer'}
                                                onChange={() => setPaymentMethod('bank_transfer')}
                                                className="mt-1 accent-primary"
                                            />
                                            <div className="flex-1">
                                                <span className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                                                    <FaUniversity className="text-primary" /> Direct Bank Transfer
                                                </span>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                    Transfer total to our verified marketplace escrow account.
                                                </p>
                                                {paymentMethod === 'bank_transfer' && (
                                                    <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
                                                        <p><strong>Bank:</strong> {bankDetails.bankName}</p>
                                                        <p><strong>Account Name:</strong> {bankDetails.accountName}</p>
                                                        <p><strong>Account Number:</strong> <span className="font-mono font-bold text-primary">{bankDetails.accountNumber}</span></p>
                                                        <p className="text-slate-400">{bankDetails.instructions}</p>
                                                        <input
                                                            type="text"
                                                            placeholder="Optional: Transfer session / reference ID"
                                                            value={bankReference}
                                                            onChange={(e) => setBankReference(e.target.value)}
                                                            className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </label>
                                    )}

                                    {(paymentConfig?.cashOnDeliveryEnabled ?? storeConfig.enableCashOnDelivery) && (
                                        <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${paymentMethod === 'cash_on_delivery' ? 'border-primary bg-orange-50/60 dark:bg-orange-950/20' : 'border-slate-200 dark:border-slate-700'}`}>
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                checked={paymentMethod === 'cash_on_delivery'}
                                                onChange={() => setPaymentMethod('cash_on_delivery')}
                                                className="mt-1 accent-primary"
                                            />
                                            <div className="flex-1">
                                                <span className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                                                    <FaMoneyBillWave className="text-emerald-600" /> Cash on Delivery
                                                </span>
                                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                                    Pay with cash or POS transfer when the courier arrives at your door.
                                                </p>
                                            </div>
                                        </label>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Order Notes (Optional)</label>
                                    <input
                                        type="text"
                                        placeholder="Gate code, call on arrival, preferred time..."
                                        value={orderNotes}
                                        onChange={(e) => setOrderNotes(e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>

                                {paymentError && (
                                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                                        {paymentError}
                                    </div>
                                )}

                                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                    <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} className="flex-1">
                                        Back
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="lg"
                                        type="submit"
                                        isLoading={isSubmitting}
                                        disabled={paymentDisabled}
                                        className="flex-1"
                                    >
                                        {paymentMethod === 'paystack'
                                            ? `Pay ${formatPrice(total)} with Paystack`
                                            : `Place Order (${formatPrice(total)})`}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </form>

                    {/* Order Summary */}
                    <div className="h-fit">
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-28">
                            <div className="mb-5 flex items-center justify-between">
                                <h3 className="text-xl font-black text-slate-900 dark:text-white">Order summary</h3>
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {cartItems.length} item{cartItems.length === 1 ? '' : 's'}
                                </span>
                            </div>

                            <div className="mb-5 max-h-60 space-y-3 overflow-y-auto border-b border-slate-100 pb-4 dark:border-slate-800">
                                {cartItems.map(item => (
                                    <div key={item.productId} className="flex items-center gap-3 text-sm">
                                        <img src={resolveImageUrl(item.product!.image || item.product!.images?.[0] || '')} alt="" className="h-12 w-12 rounded-xl object-cover bg-slate-100" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-slate-900 dark:text-white">{item.product!.name}</p>
                                            <p className="text-xs text-slate-500">Qty {item.quantity}</p>
                                        </div>
                                        <span className="font-bold">{formatPrice(item.price * item.quantity)}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Promo Code */}
                            <div className="mb-5 border-b border-slate-100 pb-5 dark:border-slate-800">
                                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <FaTag className="text-primary" /> Promo code
                                </label>
                                {appliedCoupon ? (
                                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/40">
                                        <div>
                                            <span className="font-black text-emerald-700 dark:text-emerald-300">{appliedCoupon.code}</span>
                                            <span className="ml-2 text-emerald-600">−{formatPrice(appliedCoupon.discountAmount)}</span>
                                        </div>
                                        <button type="button" onClick={() => { setAppliedCoupon(null); setCouponInput(''); }} className="font-bold text-red-500 hover:underline">
                                            Remove
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="e.g. WELCOME10"
                                            value={couponInput}
                                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                        <Button type="button" size="sm" onClick={handleApplyCoupon} isLoading={applyingCoupon}>
                                            Apply
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="mb-4 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Subtotal</span>
                                    <span>{formatPrice(subtotal)}</span>
                                </div>
                                {discount > 0 && (
                                    <div className="flex justify-between text-emerald-600 font-semibold">
                                        <span>Discount</span>
                                        <span>−{formatPrice(discount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Shipping ({shippingMethod})</span>
                                    <span className={shipping === 0 ? 'font-bold text-emerald-600' : ''}>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Tax ({Math.round(storeConfig.taxRate * 100)}%)</span>
                                    <span>{formatPrice(tax)}</span>
                                </div>
                            </div>

                            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                                <div className="flex justify-between text-lg font-black">
                                    <span>Total</span>
                                    <span className="text-xl text-primary dark:text-primary-dark">{formatPrice(total)}</span>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800">
                                <div className="flex items-center gap-2"><FaTruck className="text-primary" /> Estimated delivery: 1–5 business days</div>
                                <div className="flex items-center gap-2"><FaLock className="text-emerald-600" /> Protected by ShopHub Buyer Guarantee</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Checkout;
