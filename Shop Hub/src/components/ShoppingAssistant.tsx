import React, { useEffect, useRef, useState } from 'react';
import { FaArrowRight, FaBolt, FaComments, FaPaperPlane, FaRedo, FaTimes, FaUser } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { mockProducts } from '@/mock/data';
import { Product } from '@/types/index';
import { useProductStore } from '@/store/index';
import { formatPrice } from '@/utils/helpers';

interface ChatMessage {
    id: number;
    role: 'assistant' | 'user';
    text: string;
    products?: Product[];
}

const quickPrompts = ['Find a good laptop', 'What is on sale?', 'How does delivery work?'];

const initialMessage: ChatMessage = {
    id: 1,
    role: 'assistant',
    text: 'Hello! I am ShopHub Assistant. I can help you find products, compare options, check availability, and answer questions about delivery, payments, returns, and orders. What can I help you with?',
};

const getProductMatches = (question: string, products: Product[]): Product[] => {
    const normalizedQuestion = question.toLowerCase();
    const terms = normalizedQuestion.split(/\s+/).filter((term) => term.length > 2);
    const scoredProducts = products.map((product) => {
        const searchableText = `${product.name} ${product.description} ${product.category} ${(product.tags || []).join(' ')}`.toLowerCase();
        const score = terms.reduce((total, term) => total + (searchableText.includes(term) ? 1 : 0), 0);
        return { product, score };
    });

    return scoredProducts
        .filter(({ score }) => score > 0)
        .sort((first, second) => second.score - first.score || second.product.rating - first.product.rating)
        .slice(0, 3)
        .map(({ product }) => product);
};

const buildResponse = (question: string, products: Product[]): Omit<ChatMessage, 'id' | 'role'> => {
    const normalizedQuestion = question.toLowerCase();
    const matches = getProductMatches(question, products);
    const isSaleQuestion = /sale|deal|discount|cheap|offer|budget|affordable/.test(normalizedQuestion);
    const isDeliveryQuestion = /deliver|shipping|ship|arrive|location|where/.test(normalizedQuestion);
    const isOrderQuestion = /order|track|return|refund|cancel/.test(normalizedQuestion);
    const isPaymentQuestion = /pay|payment|card|checkout|secure/.test(normalizedQuestion);
    const isGreeting = /^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(normalizedQuestion.trim());

    if (isGreeting) return { text: 'Welcome to ShopHub. Tell me what you are shopping for, your budget, or a product you want to compare and I will narrow it down.' };
    if (isDeliveryQuestion) return { text: 'We offer standard, express, and overnight delivery options at checkout. Your available delivery methods and estimated arrival date are calculated from your shipping address. Orders over ₦50,000 qualify for free shipping.' };
    if (isPaymentQuestion) return { text: 'Checkout supports secure card payments, PayPal, and bank transfer. Review your order total and delivery address before confirming payment. Never share your password or payment PIN in chat.' };
    if (isOrderQuestion) return { text: 'For order history and status, sign in and open your account area. Returns and refunds are handled according to the order terms; keep your order number ready when contacting ShopHub support.' };
    if (isSaleQuestion) {
        const saleProducts = products.filter((product) => product.discount && product.discount > 0).sort((first, second) => (second.discount || 0) - (first.discount || 0)).slice(0, 3);
        return saleProducts.length > 0
            ? { text: 'Here are some of the strongest current deals in the catalog:', products: saleProducts }
            : { text: 'I could not find discounted products in the current catalog. Try asking for a category or a specific product.' };
    }
    if (matches.length > 0) return { text: `I found ${matches.length} option${matches.length === 1 ? '' : 's'} that match your request. Here are the best places to start:`, products: matches };
    if (/help|what can you do|assist/.test(normalizedQuestion)) return { text: 'I can recommend products from the catalog, find deals, explain delivery and payment options, and guide you to orders, your cart, or your wishlist. Try “find wireless headphones” or “show me affordable electronics”.' };
    return { text: 'I could not find an exact match in the current catalog. Try naming a category such as electronics, fashion, beauty, gaming, sports, or home, or tell me your budget.' };
};

const ShoppingAssistant: React.FC = () => {
    const { products } = useProductStore();
    const availableProducts = products.length > 0 ? products : mockProducts;
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    const sendMessage = (messageText = input) => {
        const trimmedMessage = messageText.trim();
        if (!trimmedMessage || isTyping) return;

        const userMessage: ChatMessage = { id: Date.now(), role: 'user', text: trimmedMessage };
        setMessages((current) => [...current, userMessage]);
        setInput('');
        setIsTyping(true);

        window.setTimeout(() => {
            const response = buildResponse(trimmedMessage, availableProducts);
            setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', ...response }]);
            setIsTyping(false);
        }, 450);
    };

    const resetConversation = () => {
        setMessages([{ ...initialMessage, id: Date.now() }]);
        setInput('');
    };

    return (
        <div className="fixed bottom-5 right-4 z-[55] sm:bottom-6 sm:right-6">
            {isOpen && (
                <section className="mb-3 flex h-[min(75vh,38rem)] w-[calc(100vw-2rem)] max-w-[24rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" aria-label="ShopHub AI shopping assistant">
                    <header className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
                        <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary"><FaBolt /></span><div><h2 className="text-sm font-semibold">ShopHub Assistant</h2><p className="text-xs text-slate-300">Catalog help, always available</p></div></div>
                        <div className="flex items-center gap-1"><button type="button" onClick={resetConversation} aria-label="Start a new conversation" title="New conversation" className="rounded-md p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaRedo size={13} /></button><button type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant" className="rounded-md p-2 text-slate-300 hover:bg-white/10 hover:text-white"><FaTimes /></button></div>
                    </header>

                    <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950" aria-live="polite">
                        {messages.map((message) => (
                            <div key={message.id} className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {message.role === 'assistant' && <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-white"><FaBolt /></span>}
                                <div className={`max-w-[86%] rounded-2xl px-3 py-2 text-sm ${message.role === 'user' ? 'rounded-br-sm bg-primary text-white' : 'rounded-bl-sm bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200'}`}>
                                    <p className="leading-6">{message.text}</p>
                                    {message.products && <div className="mt-3 space-y-2">{message.products.map((product) => <Link key={product.id} to={`/product/${product.id}`} onClick={() => setIsOpen(false)} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 transition hover:border-primary dark:border-slate-700"><img src={product.image} alt="" className="h-10 w-10 rounded-md object-cover" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium">{product.name}</span><span className="block text-xs font-semibold text-primary">{formatPrice(product.price)}</span></span><FaArrowRight className="text-xs text-slate-400" /></Link>)}</div>}
                                </div>
                                {message.role === 'user' && <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-200"><FaUser /></span>}
                            </div>
                        ))}
                        {isTyping && <div className="flex items-center gap-2 text-xs text-slate-500"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white"><FaBolt /></span> Assistant is thinking...</div>}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="border-t border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                        {messages.length === 1 && <div className="mb-3 flex gap-2 overflow-x-auto pb-1">{quickPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => sendMessage(prompt)} className="shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-300">{prompt}</button>)}</div>}
                        <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex items-center gap-2"><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about products or orders..." aria-label="Message ShopHub Assistant" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white" /><button type="submit" disabled={!input.trim() || isTyping} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"><FaPaperPlane size={14} /></button></form>
                    </div>
                </section>
            )}
            <button type="button" onClick={() => setIsOpen((open) => !open)} aria-expanded={isOpen} aria-label={isOpen ? 'Close ShopHub Assistant' : 'Open ShopHub Assistant'} className="ml-auto flex items-center gap-2 rounded-full bg-primary px-4 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"><FaComments /> <span className="hidden sm:inline">Ask ShopHub</span></button>
        </div>
    );
};

export default ShoppingAssistant;