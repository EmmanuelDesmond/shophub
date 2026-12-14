import React, { useEffect, useState } from 'react';
import { FaCheckCircle, FaEnvelope, FaHeadset, FaMapMarkerAlt, FaPaperPlane, FaPhone, FaQuestionCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { apiCall, useUserStore } from '@/store/index';
import { useSettings } from '@/contexts/SettingsContext';
import Button from '@/components/Button';

const faqs = [
    {
        q: 'How long does delivery take?',
        a: 'Standard delivery arrives within 3–5 business days, Express within 1–2 business days, and Overnight Priority by the next business day.'
    },
    {
        q: 'What payment methods are accepted?',
        a: 'You can pay securely online via Paystack (Card, Bank, USSD), Direct Bank Transfer, or Cash on Delivery depending on your checkout preference.'
    },
    {
        q: 'How do returns and refunds work?',
        a: 'Eligible items can be returned within 30 days. Sign in to your Account → Orders, select your order, and click Request Return.'
    },
    {
        q: 'How do I become a vendor on ShopHub?',
        a: 'Click "Become a Vendor" in the footer or register at /vendor/register to launch your storefront and upload products immediately.'
    }
];

const Support: React.FC = () => {
    const { currentUser } = useUserStore();
    const { storeConfig } = useSettings();
    const [tickets, setTickets] = useState<any[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [submittedId, setSubmittedId] = useState<string | null>(null);
    const [form, setForm] = useState({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        subject: '',
        category: 'general',
        priority: 'medium',
        orderNumber: '',
        message: ''
    });

    useEffect(() => {
        if (currentUser) {
            setForm((prev) => ({
                ...prev,
                name: prev.name || currentUser.name,
                email: prev.email || currentUser.email
            }));
            apiCall('/support/my')
                .then((res) => setTickets(res.data || []))
                .catch(() => {});
        }
    }, [currentUser]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await apiCall('/support', {
                method: 'POST',
                body: JSON.stringify(form)
            });
            setSubmittedId(res.data?._id?.slice(-6).toUpperCase() || 'CREATED');
            toast.success('Support ticket submitted! Our team will respond shortly.');
            setForm((prev) => ({ ...prev, subject: '', orderNumber: '', message: '' }));
            if (currentUser) {
                const updated = await apiCall('/support/my');
                setTickets(updated.data || []);
            }
        } catch (err: any) {
            toast.error(err.message || 'Failed to submit support request');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-10">
                <section className="rounded-3xl bg-secondary p-8 text-white shadow-xl md:p-12">
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-lime-accent">Customer care</p>
                    <h1 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">How can we help today?</h1>
                    <p className="mt-3 max-w-2xl text-sm text-white/70 md:text-base">
                        Reach our support team about orders, payments, returns, or vendor onboarding.
                    </p>
                    <div className="mt-8 grid gap-4 sm:grid-cols-3">
                        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                            <FaPhone className="text-lime-accent" />
                            <div><p className="text-xs text-white/60">Phone</p><p className="text-sm font-bold">{storeConfig.supportPhone}</p></div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                            <FaEnvelope className="text-lime-accent" />
                            <div><p className="text-xs text-white/60">Email</p><p className="text-sm font-bold truncate">{storeConfig.supportEmail}</p></div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4">
                            <FaMapMarkerAlt className="text-lime-accent" />
                            <div><p className="text-xs text-white/60">Location</p><p className="text-sm font-bold">{storeConfig.address}</p></div>
                        </div>
                    </div>
                </section>

                <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
                    {/* Ticket Form */}
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">
                        <div className="mb-6 flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-primary dark:bg-orange-950/40">
                                <FaHeadset size={20} />
                            </span>
                            <div>
                                <h2 className="text-xl font-black text-slate-900 dark:text-white">Submit a support ticket</h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Average response time under 4 business hours.</p>
                            </div>
                        </div>

                        {submittedId && (
                            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <FaCheckCircle className="shrink-0" />
                                <span>Ticket <strong>#{submittedId}</strong> has been logged. We&apos;ll update you by email and in your ticket list.</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Full Name *</label>
                                    <input
                                        required
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        placeholder="Ada Okafor"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Email Address *</label>
                                    <input
                                        required
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Topic</label>
                                    <select
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    >
                                        <option value="order">Order Issue</option>
                                        <option value="payment">Payment</option>
                                        <option value="delivery">Delivery</option>
                                        <option value="returns">Returns & Refunds</option>
                                        <option value="vendor">Vendor Inquiry</option>
                                        <option value="general">General</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Priority</label>
                                    <select
                                        value={form.priority}
                                        onChange={(e) => setForm({ ...form, priority: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                        <option value="urgent">Urgent</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Order # (optional)</label>
                                    <input
                                        value={form.orderNumber}
                                        onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        placeholder="ORD-..."
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Subject *</label>
                                <input
                                    required
                                    value={form.subject}
                                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="How can we help?"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Message *</label>
                                <textarea
                                    required
                                    rows={4}
                                    value={form.message}
                                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    placeholder="Describe your question or issue in detail..."
                                />
                            </div>

                            <Button type="submit" isLoading={submitting} icon={<FaPaperPlane />} className="w-full">
                                Send Support Request
                            </Button>
                        </form>
                    </section>

                    {/* FAQ + My Tickets */}
                    <div className="space-y-6">
                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="mb-4 flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
                                <FaQuestionCircle className="text-primary" /> Frequently Asked Questions
                            </h2>
                            <div className="space-y-4">
                                {faqs.map((item) => (
                                    <div key={item.q} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
                                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.q}</h3>
                                        <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-slate-300">{item.a}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {currentUser && tickets.length > 0 && (
                            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="mb-4 text-lg font-black text-slate-900 dark:text-white">Your Recent Tickets</h2>
                                <div className="space-y-3">
                                    {tickets.map((t) => (
                                        <div key={t._id} className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{t.subject}</p>
                                                <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary dark:bg-orange-950/50">
                                                    {t.status.replace('_', ' ')}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{t.message}</p>
                                            {t.replies && t.replies.length > 0 && (
                                                <div className="mt-3 space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                                                    {t.replies.map((r: any, idx: number) => (
                                                        <div key={idx} className="rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
                                                            <span className="font-bold text-primary">{r.senderName} ({r.senderRole}): </span>
                                                            <span className="text-slate-700 dark:text-slate-200">{r.message}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
};

export default Support;
