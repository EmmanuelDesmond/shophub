import React, { useEffect, useRef, useState } from 'react';
import {
    FaArrowRight,
    FaBolt,
    FaComments,
    FaHeadset,
    FaPaperPlane,
    FaRedo,
    FaShoppingCart,
    FaTimes,
    FaUser
} from 'react-icons/fa';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Product } from '@/types/index';
import { apiCall, useCartStore, useUserStore } from '@/store/index';
import { formatPrice, resolveImageUrl } from '@/utils/helpers';

interface ChatAction {
    label: string;
    route: string;
}

interface ChatMessage {
    id: number;
    role: 'assistant' | 'user';
    text: string;
    products?: Product[];
    actions?: ChatAction[];
    canEscalate?: boolean;
}

const quickPrompts = [
    'Track my order',
    'Show current deals',
    'Payment methods & promos',
    'Delivery rates & speed',
    'How do returns work?'
];

const initialMessage: ChatMessage = {
    id: 1,
    role: 'assistant',
    text: 'Hello! I am **Baya Concierge**, your 24/7 support specialist. I can track your live orders, recommend or compare products by budget, check active promo codes, and help with payments, delivery, returns, or selling on Baya. How can I assist you today?',
};

const renderFormattedLine = (line: string, lineIdx: number) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
        <p key={lineIdx} className={lineIdx > 0 ? 'mt-1.5 leading-5' : 'leading-5'}>
            {parts.map((part, i) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
                }
                if (part.startsWith('*') && part.endsWith('*')) {
                    return <em key={i} className="italic">{part.slice(1, -1)}</em>;
                }
                return <React.Fragment key={i}>{part}</React.Fragment>;
            })}
        </p>
    );
};

const ShoppingAssistant: React.FC = () => {
    const prefersReduced = useReducedMotion();
    const { addItem } = useCartStore();
    const { currentUser } = useUserStore();
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
    const [showTicketForm, setShowTicketForm] = useState(false);
    const [ticketSubject, setTicketSubject] = useState('');
    const [ticketEmail, setTicketEmail] = useState(currentUser?.email || '');
    const [ticketName, setTicketName] = useState(currentUser?.name || '');
    const [ticketMsg, setTicketMsg] = useState('');
    const [sendingTicket, setSendingTicket] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (currentUser) {
            setTicketEmail(currentUser.email || '');
            setTicketName(currentUser.name || '');
        }
    }, [currentUser]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping, showTicketForm]);

    const sendMessage = async (messageText = input) => {
        const trimmedMessage = messageText.trim();
        if (!trimmedMessage || isTyping) return;

        const userMessage: ChatMessage = { id: Date.now(), role: 'user', text: trimmedMessage };
        const historySnapshot = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
        setMessages((current) => [...current, userMessage]);
        setInput('');
        setIsTyping(true);

        try {
            const res = await apiCall('/assistant/chat', {
                method: 'POST',
                body: JSON.stringify({ message: trimmedMessage, history: historySnapshot })
            });
            const payload = res.data || {};
            setMessages((current) => [
                ...current,
                {
                    id: Date.now() + 1,
                    role: 'assistant',
                    text: payload.text || 'I am here to help. Please let me know what you need.',
                    products: payload.products || [],
                    actions: payload.actions || [],
                    canEscalate: Boolean(payload.canEscalate)
                }
            ]);
        } catch {
            setMessages((current) => [
                ...current,
                {
                    id: Date.now() + 1,
                    role: 'assistant',
                    text: 'I am having trouble connecting to the support server right now. You can browse the Shop or open a Support Ticket for immediate assistance.',
                    actions: [{ label: 'Open Support Center', route: '/support' }],
                    canEscalate: true
                }
            ]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleEscalateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSendingTicket(true);
        try {
            const res = await apiCall('/support', {
                method: 'POST',
                body: JSON.stringify({
                    name: ticketName || currentUser?.name || 'Baya Customer',
                    email: ticketEmail || currentUser?.email,
                    subject: ticketSubject,
                    category: 'general',
                    priority: 'medium',
                    message: ticketMsg
                })
            });
            const ticketCode = res.data?._id?.slice(-6).toUpperCase() || 'LOGGED';
            setShowTicketForm(false);
            setTicketSubject('');
            setTicketMsg('');
            setMessages((current) => [
                ...current,
                {
                    id: Date.now() + 2,
                    role: 'assistant',
                    text: `Your support ticket **#${ticketCode}** has been created! Our team will follow up via email and in your Support Center.`,
                    actions: [{ label: 'View Support Center', route: '/support' }]
                }
            ]);
            toast.success(`Support ticket #${ticketCode} created`);
        } catch (err: any) {
            toast.error(err.message || 'Unable to create ticket');
        } finally {
            setSendingTicket(false);
        }
    };

    const resetConversation = () => {
        setMessages([{ ...initialMessage, id: Date.now() }]);
        setShowTicketForm(false);
        setInput('');
    };

    return (
        <div className="fixed bottom-4 right-4 z-[65] sm:bottom-6 sm:right-6">
            <AnimatePresence>
                {isOpen && (
                    <motion.section
                        initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
                        transition={{ duration: prefersReduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="mb-3 flex h-[min(78vh,40rem)] w-[calc(100vw-2rem)] max-w-[25rem] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                        aria-label="Baya AI support concierge"
                    >
                        <header className="flex items-center justify-between bg-secondary px-4 py-3.5 text-white">
                            <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-accent text-secondary shadow-sm">
                                    <FaBolt />
                                </span>
                                <div>
                                    <h2 className="text-sm font-black tracking-tight">Baya AI Support</h2>
                                    <p className="text-[11px] text-lime-accent">● Live catalog &amp; order help</p>
                                </div>
                            </div>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setShowTicketForm((v) => !v)}
                                title="Create human support ticket"
                                className="rounded-lg p-2 text-white/75 transition hover:bg-white/10 hover:text-lime-accent"
                                aria-label="Create support ticket"
                            >
                                <FaHeadset size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={resetConversation}
                                aria-label="Start a new conversation"
                                title="New conversation"
                                className="rounded-lg p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
                            >
                                <FaRedo size={13} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close assistant"
                                className="rounded-lg p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
                            >
                                <FaTimes />
                            </button>
                        </div>
                    </header>

                    <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950" aria-live="polite">
                        {messages.map((message) => (
                            <div key={message.id} className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {message.role === 'assistant' && (
                                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs text-lime-accent">
                                        <FaBolt />
                                    </span>
                                )}
                                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] ${message.role === 'user'
                                    ? 'rounded-br-sm bg-primary text-white shadow-sm'
                                    : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                                    }`}>
                                    <div>
                                        {message.text.split('\n').map((line, i) => renderFormattedLine(line, i))}
                                    </div>

                                    {message.products && message.products.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {message.products.map((product) => (
                                                <div key={product.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800">
                                                    <Link to={`/product/${product.id}`} onClick={() => setIsOpen(false)} className="flex min-w-0 flex-1 items-center gap-2">
                                                        <img src={resolveImageUrl(product.image)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover bg-white" />
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate text-xs font-bold text-slate-900 dark:text-white">{product.name}</span>
                                                            <span className="block text-xs font-black text-primary">{formatPrice(product.price)}</span>
                                                        </span>
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        disabled={product.stock === 0}
                                                        onClick={() => {
                                                            addItem(product, 1);
                                                            toast.success(`Added "${product.name}" to cart`);
                                                        }}
                                                        title="Add to cart"
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white transition hover:bg-primary-hover disabled:opacity-40"
                                                    >
                                                        <FaShoppingCart size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {(message.actions && message.actions.length > 0) || message.canEscalate ? (
                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            {(message.actions || []).map((act) => (
                                                <Link
                                                    key={act.label}
                                                    to={act.route}
                                                    onClick={() => setIsOpen(false)}
                                                    className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-[11px] font-bold text-lime-accent transition hover:opacity-90"
                                                >
                                                    {act.label} <FaArrowRight size={9} />
                                                </Link>
                                            ))}
                                            {message.canEscalate && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowTicketForm(true)}
                                                    className="inline-flex items-center gap-1 rounded-full border border-primary px-3 py-1 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-white"
                                                >
                                                    <FaHeadset size={10} /> Open Ticket Here
                                                </button>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                                {message.role === 'user' && (
                                    <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                                        <FaUser />
                                    </span>
                                )}
                            </div>
                        ))}

                        {showTicketForm && (
                            <form onSubmit={handleEscalateSubmit} className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-black text-slate-900 dark:text-white">Create Support Ticket</p>
                                    <button type="button" onClick={() => setShowTicketForm(false)} className="text-xs text-slate-400">Cancel</button>
                                </div>
                                {!currentUser && (
                                    <>
                                        <input required placeholder="Your name" value={ticketName} onChange={(e) => setTicketName(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                                        <input required type="email" placeholder="Your email" value={ticketEmail} onChange={(e) => setTicketEmail(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                                    </>
                                )}
                                <input required placeholder="Subject (e.g. Order inquiry)" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                                <textarea required rows={2} placeholder="How can our human team help?" value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                                <button type="submit" disabled={sendingTicket} className="w-full rounded-lg bg-primary py-2 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50">
                                    {sendingTicket ? 'Sending...' : 'Submit Ticket'}
                                </button>
                            </form>
                        )}

                        {isTyping && (
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-lime-accent">
                                    <FaBolt />
                                </span>
                                Checking live store data...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="border-t border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                        <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
                            {quickPrompts.map((prompt) => (
                                <button
                                    key={prompt}
                                    type="button"
                                    onClick={() => sendMessage(prompt)}
                                    className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-300"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                        <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
                            <input
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder="Ask anything about orders, items, payments..."
                                aria-label="Message Baya AI Support"
                                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs sm:text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isTyping}
                                aria-label="Send message"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FaPaperPlane size={14} />
                            </button>
                        </form>
                    </div>
                    </motion.section>
                )}
            </AnimatePresence>

            <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { scale: 1.04, y: -2 }}
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-label={isOpen ? 'Close Baya AI Support' : 'Open Baya AI Support'}
                className="ml-auto flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-white shadow-xl transition-colors hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
                <FaComments /> <span className="hidden sm:inline">AI Support</span>
            </motion.button>
        </div>
    );
};

export default ShoppingAssistant;
