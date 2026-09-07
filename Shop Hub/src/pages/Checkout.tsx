import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore, useProductStore, useUserStore } from '@/store/index';
import { FaArrowLeft, FaArrowRight, FaCheckCircle, FaCreditCard, FaLock, FaMapMarkerAlt, FaShieldAlt, FaTruck } from 'react-icons/fa';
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
            if ((window as any).PaystackPop) {
                resolve((window as any).PaystackPop);
            } else {
                reject(new Error('Paystack failed to load.'));
            }
        };
        script.onerror = () => reject(new Error('Unable to load Paystack.'));
        document.body.appendChild(script);
    });
};

const Checkout: React.FC = () => {
    const navigate = useNavigate();
    const { items, getTotalPrice, clearCart } = useCartStore();
    const { products, fetchProducts } = useProductStore();
    const { currentUser } = useUserStore();
    const [step, setStep] = React.useState(1);

    React.useEffect(() => {
        if (products.length === 0) {
            fetchProducts();
        }
    }, [products.length, fetchProducts]);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [paymentError, setPaymentError] = React.useState<string | null>(null);

    // If user is not logged in, show login prompt
    if (!currentUser) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="text-center max-w-md">
                    <h1 className="text-3xl font-bold mb-4">Checkout</h1>
                    <p className="text-gray-600 mb-8">
                        Please log in to complete your purchase.
                    </p>
                    <div className="space-y-4">
                        <a
                            href="/login"
                            className="block w-full bg-primary text-white py-3 px-6 rounded-lg hover:bg-primary/90 transition"
                        >
                            Log In
                        </a>
                        <a
                            href="/register"
                            className="block w-full border border-primary text-primary py-3 px-6 rounded-lg hover:bg-primary hover:text-white transition"
                        >
                            Create Account
                        </a>
                    </div>
                </div>
            </main>
        );
    }

    // Get cart items
    const cartItems = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return { ...item, product };
    }).filter(item => item.product);

    const cartHasOutOfStock = cartItems.some(item => item.product?.stock === 0);
    const cartHasInvalidQty = cartItems.some(item => item.quantity > (item.product?.stock || 0));
    const paymentDisabled = cartHasOutOfStock || cartHasInvalidQty;

    // Form state
    const [formData, setFormData] = React.useState({
        firstName: '',
        lastName: '',
        email: currentUser?.email || '',
        phone: currentUser?.phone || '',
        street: '',
        city: '',
        state: '',
        country: 'NG'
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;

        if (name === 'phone') {
            const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
            setFormData(prev => ({ ...prev, [name]: digitsOnly }));
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validateShippingStep = () => {
        const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'street', 'city', 'state', 'country'];
        const missingFields = requiredFields.filter(field => !formData[field as keyof typeof formData].toString().trim());

        if (missingFields.length > 0) {
            alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
            return false;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            alert('Please enter a valid email address');
            return false;
        }

        // Phone validation: exactly 10 digits
        const phoneRegex = /^\d{10}$/;
        if (!phoneRegex.test(formData.phone)) {
            alert('Please enter a valid 10-digit phone number');
            return false;
        }

        return true;
    };

    const handleShippingContinue = () => {
        if (validateShippingStep()) {
            setStep(2);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateShippingStep()) {
            return;
        }

        if (cartItems.length === 0) {
            setPaymentError('Your cart is empty.');
            return;
        }

        const outOfStockItem = cartItems.find(item => item.product?.stock === 0);
        if (outOfStockItem) {
            setPaymentError(`Product ${outOfStockItem.product?.name || 'item'} is out of stock. Please remove it before paying.`);
            setIsSubmitting(false);
            return;
        }

        const invalidQuantityItem = cartItems.find(item => item.quantity > (item.product?.stock || 0));
        if (invalidQuantityItem) {
            setPaymentError(`Quantity for ${invalidQuantityItem.product?.name || 'item'} exceeds available stock. Please update your cart.`);
            setIsSubmitting(false);
            return;
        }

        setIsSubmitting(true);
        setPaymentError(null);

        try {
            if (!PAYSTACK_PUBLIC_KEY) {
                throw new Error('Paystack public key is not configured.');
            }

            const amountInKobo = Math.round(total * 100);
            const response = await fetch(`${API_BASE_URL}/paystack/initialize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('shopHub_token') || ''}`
                },
                body: JSON.stringify({
                    amount: amountInKobo,
                    email: formData.email
                })
            });

            const initData = await response.json();
            if (!response.ok || !initData.success) {
                throw new Error(initData.message || 'Unable to initialize payment.');
            }

            const PaystackPop = await loadPaystackScript();
            const handler = PaystackPop.setup({
                key: PAYSTACK_PUBLIC_KEY,
                email: formData.email,
                amount: amountInKobo,
                currency: 'NGN',
                ref: initData.data.reference,
                metadata: {
                    custom_fields: [
                        {
                            display_name: 'Phone Number',
                            variable_name: 'phone',
                            value: formData.phone
                        }
                    ]
                },
                callback: (paymentResponse: any) => {
                    fetch(`${API_BASE_URL}/paystack/verify`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${localStorage.getItem('shopHub_token') || ''}`
                        },
                        body: JSON.stringify({
                            reference: paymentResponse.reference,
                            items: cartItems.map(item => ({ productId: item.productId, quantity: item.quantity })),
                            shippingAddress: {
                                street: formData.street,
                                city: formData.city,
                                state: formData.state,
                                country: formData.country
                            },
                            billingAddress: {
                                street: formData.street,
                                city: formData.city,
                                state: formData.state,
                                country: formData.country
                            },
                            paymentMethod: 'paystack',
                            notes: ''
                        })
                    })
                        .then(verifyResponse => verifyResponse.json())
                        .then(verifyData => {
                            if (!verifyData.success) {
                                setPaymentError(verifyData.message || 'Payment verification failed.');
                                setIsSubmitting(false);
                                return;
                            }
                            clearCart();
                            navigate('/order-confirmation');
                        })
                        .catch(verifyError => {
                            setPaymentError(verifyError.message || 'Failed to verify payment.');
                            setIsSubmitting(false);
                        });
                },
                onClose: () => {
                    setIsSubmitting(false);
                    setPaymentError('Payment window closed. Please try again.');
                }
            });

            handler.openIframe();
        } catch (error: any) {
            setPaymentError(error.message || 'Payment failed. Please try again.');
            setIsSubmitting(false);
        }
    };

    const subtotal = getTotalPrice();
    const shipping = subtotal >= 50000 ? 0 : 2500;
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;

    if (cartItems.length === 0) {
        return (
            <main className="min-h-screen py-12 px-4">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-xl text-gray-600 mb-4">Your cart is empty</p>
                    <Button variant="primary" onClick={() => navigate('/shop')} icon={<FaArrowRight />}>
                        Continue Shopping
                    </Button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-[#f4f6f8] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e56b45]">Almost yours</p><h1 className="text-3xl font-black tracking-tight md:text-4xl">Complete your order</h1><p className="mt-2 text-sm text-slate-500">A secure checkout, designed to be quick and clear.</p></div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><FaLock className="text-emerald-600" /> Secure checkout</div>
                </div>

                {/* Steps */}
                <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                    <div className="flex items-center justify-between">
                        {[
                            { num: 1, label: 'Shipping' },
                            { num: 2, label: 'Payment' }
                        ].map((s, i) => (
                            <React.Fragment key={s.num}>
                                <div
                                    className={`flex flex-col items-center ${step >= s.num ? 'text-[#e56b45]' : 'text-slate-400'}`}
                                >
                                    <div
                                        className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full border-2 ${step >= s.num ? 'border-[#e56b45] bg-[#e56b45] text-white' : 'border-slate-200 bg-slate-50'}`}
                                    >
                                        {step > s.num ? <FaCheckCircle /> : s.num}
                                    </div>
                                    <span className="text-sm font-semibold">{s.label}</span>
                                </div>
                                {i < 1 && (
                                    <div className={`mx-4 h-1 flex-1 rounded-full ${step > s.num ? 'bg-[#e56b45]' : 'bg-slate-100'}`} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
                    {/* Form */}
                    <div className="lg:col-span-2">
                        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8">
                            {step === 1 && (
                                <div className="space-y-6">
                                    <div className="mb-7 flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#e56b45]"><FaMapMarkerAlt /></span><div><h2 className="text-2xl font-black">Shipping address</h2><p className="mt-1 text-sm text-slate-500">Where should we deliver your order?</p></div></div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div><label htmlFor="firstName" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">First name *</label>
                                        <input
                                            type="text"
                                            name="firstName"
                                            placeholder="Ada"
                                            value={formData.firstName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        /></div><div><label htmlFor="lastName" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Last name *</label>
                                        <input
                                            type="text"
                                            name="lastName"
                                            placeholder="Okafor"
                                            value={formData.lastName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        /></div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div><label htmlFor="email" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Email address *</label>
                                        <input
                                            type="email"
                                            name="email"
                                            placeholder="you@example.com"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        /></div><div><label htmlFor="phone" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Phone number *</label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            placeholder="8012345678"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            required
                                            maxLength={10}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        /></div>
                                    </div>

                                    <input
                                        type="text"
                                        name="street"
                                        placeholder="Street address"
                                        value={formData.street}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                    />

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <input
                                            type="text"
                                            name="city"
                                            placeholder="City"
                                            value={formData.city}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        />
                                        <input
                                            type="text"
                                            name="state"
                                            placeholder="State/Province"
                                            value={formData.state}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                        />
                                    </div>

                                    <select
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-[#e56b45] focus:bg-white focus:ring-4 focus:ring-orange-100"
                                    >
                                        <option value="">Select Country</option>
                                        <option value="NG">Nigeria</option>
                                    </select>

                                    <Button
                                        type="button"
                                        variant="primary"
                                        size="lg"
                                        onClick={handleShippingContinue}
                                        className="w-full rounded-xl bg-[#e56b45] py-3 hover:bg-[#cf5734]"
                                    >
                                        Continue to Payment
                                    </Button>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-6">
                                    <div className="mb-7 flex items-start gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><FaCreditCard /></span><div><h2 className="text-2xl font-black">Review & pay</h2><p className="mt-1 text-sm text-slate-500">Check your details before placing the order.</p></div></div>

                                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                                        <h3 className="font-semibold mb-2">Delivery To:</h3>
                                        <p className="text-sm text-gray-600">
                                            {formData.firstName} {formData.lastName}
                                            <br />
                                            {formData.street}
                                            <br />
                                            {formData.city}, {formData.state}
                                            <br />
                                            {formData.country}
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                                        <h3 className="mb-3 flex items-center gap-2 font-bold text-emerald-800"><FaShieldAlt /> Pay securely with Paystack</h3>
                                        <p className="text-sm text-green-700 mb-4">
                                            Secure payment powered by Paystack. Customers can pay with card, bank transfer, or USSD. Your order will be saved and a confirmation email will be sent after payment.
                                        </p>
                                        <p className="text-sm text-gray-700">
                                            Order total: <span className="font-semibold">{formatPrice(total)}</span>
                                        </p>
                                    </div>

                                    {paymentError && (
                                        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700">
                                            {paymentError}
                                        </div>
                                    )}

                                    {paymentDisabled && (
                                        <div className="mb-4 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-800">
                                            Please remove out-of-stock items or adjust quantities before completing payment.
                                        </div>
                                    )}

                                    <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            onClick={() => setStep(1)}
                                            className="flex-1 rounded-xl"
                                        >
                                            Back
                                        </Button>
                                        <Button
                                            variant="primary"
                                            size="lg"
                                            type="submit"
                                            isLoading={isSubmitting}
                                            className="flex-1 rounded-xl bg-[#e56b45] hover:bg-[#cf5734]"
                                            disabled={paymentDisabled}
                                        >
                                            {isSubmitting ? 'Processing payment...' : 'Pay with Paystack'}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </form>
                    </div>

                    {/* Order Summary */}
                    <div className="h-fit">
                        <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="mb-5 flex items-center justify-between"><h3 className="text-xl font-black">Order summary</h3><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">{cartItems.length} item{cartItems.length === 1 ? '' : 's'}</span></div>

                            <div className="space-y-2 max-h-64 overflow-y-auto mb-4 pb-4 border-b">
                                {cartItems.map(item => (
                                    <div key={item.productId} className="flex items-center gap-3 text-sm">
                                        <img src={resolveImageUrl(item.product!.image || item.product!.images?.[0] || '')} alt="" className="h-12 w-12 rounded-xl object-cover" />
                                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{item.product!.name}</span><span className="text-xs text-slate-500">Qty {item.quantity}</span></span>
                                        <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-2 text-sm mb-4">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Subtotal</span>
                                    <span>{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Shipping</span>
                                    <span className={shipping === 0 ? 'font-bold text-emerald-600' : ''}>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Tax</span>
                                    <span>{formatPrice(tax)}</span>
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <div className="flex justify-between font-bold text-lg">
                                    <span>Total:</span>
                                    <span className="text-xl font-black text-[#e56b45]">{formatPrice(total)}</span>
                                </div>
                            </div>
                            <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500"><FaTruck className="text-[#e56b45]" /><span>Estimated delivery: 3–7 business days</span></div>
                            <div className="mt-3 flex items-center gap-3 text-xs text-slate-500"><FaLock className="text-emerald-600" /><span>Your payment details are encrypted</span></div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Checkout;
