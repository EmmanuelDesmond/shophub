const Product = require('../models/Product');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const ReturnRequest = require('../models/ReturnRequest');
const StoreSettings = require('../models/StoreSettings');

const formatNGN = (amount) =>
    `₦${Number(amount || 0).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

const parseBudget = (text) => {
    const normalized = text.toLowerCase().replace(/,/g, '').replace(/₦|ngn/g, '');
    const underMatch = normalized.match(/(?:under|below|less than|max|budget|within|cheaper than)\s*(\d+(?:\.\d+)?)\s*(k|m)?/);
    if (underMatch) {
        let val = parseFloat(underMatch[1]);
        if (underMatch[2] === 'k') val *= 1000;
        if (underMatch[2] === 'm') val *= 1000000;
        return { maxPrice: val };
    }
    const aboveMatch = normalized.match(/(?:above|over|more than|min|at least)\s*(\d+(?:\.\d+)?)\s*(k|m)?/);
    if (aboveMatch) {
        let val = parseFloat(aboveMatch[1]);
        if (aboveMatch[2] === 'k') val *= 1000;
        if (aboveMatch[2] === 'm') val *= 1000000;
        return { minPrice: val };
    }
    const betweenMatch = normalized.match(/between\s*(\d+(?:\.\d+)?)\s*(k|m)?\s*(?:and|to|-)\s*(\d+(?:\.\d+)?)\s*(k|m)?/);
    if (betweenMatch) {
        let minVal = parseFloat(betweenMatch[1]);
        if (betweenMatch[2] === 'k') minVal *= 1000;
        if (betweenMatch[2] === 'm') minVal *= 1000000;
        let maxVal = parseFloat(betweenMatch[3]);
        if (betweenMatch[4] === 'k') maxVal *= 1000;
        if (betweenMatch[4] === 'm') maxVal *= 1000000;
        return { minPrice: minVal, maxPrice: maxVal };
    }
    return {};
};

const STOP_WORDS = new Set([
    'i', 'me', 'my', 'we', 'our', 'you', 'your', 'the', 'a', 'an', 'and', 'or', 'but',
    'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did',
    'can', 'could', 'would', 'should', 'will', 'what', 'which', 'who', 'whom', 'where',
    'when', 'why', 'how', 'with', 'for', 'from', 'about', 'into', 'this', 'that', 'these',
    'those', 'some', 'any', 'find', 'show', 'looking', 'need', 'want', 'buy', 'get',
    'recommend', 'best', 'good', 'great', 'nice', 'please', 'tell', 'know', 'have',
    'under', 'below', 'above', 'over', 'between', 'price', 'cost', 'much', 'compare', 'vs',
    'baya', 'shophub', 'product', 'products', 'item', 'items', 'available', 'stock', 'in',
    'work', 'works', 'working', 'make', 'help', 'give', 'take', 'accept', 'support'
]);

const extractKeywords = (text) => {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
};

const matchProducts = (query, products, budget = {}) => {
    const keywords = extractKeywords(query);
    let pool = products.slice();

    if (budget.minPrice !== undefined) {
        pool = pool.filter((p) => p.price >= budget.minPrice);
    }
    if (budget.maxPrice !== undefined) {
        pool = pool.filter((p) => p.price <= budget.maxPrice);
    }

    if (keywords.length === 0) {
        if (budget.maxPrice !== undefined || budget.minPrice !== undefined) {
            return pool.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.price - b.price).slice(0, 4);
        }
        return [];
    }

    const scored = pool.map((p) => {
        const haystack = `${p.name} ${p.description} ${p.category} ${p.subcategory || ''} ${p.brand || ''} ${p.seller || ''} ${(p.tags || []).join(' ')}`.toLowerCase();
        let score = 0;
        keywords.forEach((kw) => {
            if (p.name.toLowerCase().includes(kw)) score += 3;
            else if (p.category.toLowerCase().includes(kw)) score += 2;
            else if (haystack.includes(kw)) score += 1;
        });
        return { product: p, score };
    });

    return scored
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score || (b.product.rating || 0) - (a.product.rating || 0))
        .slice(0, 4)
        .map((s) => s.product);
};

const tryExternalLLM = async ({ message, history, contextSummary }) => {
    const openAiKey = process.env.OPENAI_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    const systemPrompt = [
        'You are Baya Concierge, a warm, concise, and highly professional e-commerce customer & vendor support specialist.',
        'Always answer accurately using ONLY the live store facts provided below. Never invent prices, policies, or order statuses.',
        'Use clear formatting, keep replies helpful and under 180 words unless listing order or comparison details.',
        '',
        contextSummary
    ].join('\n');

    if (openAiKey) {
        try {
            const messages = [
                { role: 'system', content: systemPrompt },
                ...history.slice(-6).map((h) => ({
                    role: h.role === 'user' ? 'user' : 'assistant',
                    content: String(h.text || h.content || '')
                })),
                { role: 'user', content: message }
            ];
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${openAiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
                    messages,
                    temperature: 0.4,
                    max_tokens: 450
                })
            });
            if (res.ok) {
                const json = await res.json();
                const text = json.choices?.[0]?.message?.content?.trim();
                if (text) return text;
            }
        } catch (err) {
            console.warn('OpenAI assistant fallback:', err.message);
        }
    }

    if (geminiKey) {
        try {
            const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: systemPrompt }] },
                    contents: [{ role: 'user', parts: [{ text: message }] }]
                })
            });
            if (res.ok) {
                const json = await res.json();
                const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                if (text) return text;
            }
        } catch (err) {
            console.warn('Gemini assistant fallback:', err.message);
        }
    }

    return null;
};

const generateProfessionalReply = ({
    message,
    products,
    categories,
    coupons,
    settings,
    user,
    userOrders,
    userReturns
}) => {
    const q = message.toLowerCase().trim();
    const budget = parseBudget(q);
    const matchedProducts = matchProducts(q, products, budget);

    // 1. Greetings / Gratitude / Closing
    if (/^(hi|hello|hey|good morning|good afternoon|good evening|greetings)\b/.test(q) && q.split(/\s+/).length <= 5) {
        const namePart = user ? `, ${user.name.split(' ')[0]}` : '';
        return {
            text: `Hello${namePart}! Welcome to ${settings.storeName} Support. I can help you track orders, find or compare products, check active promo codes, or answer questions about payments, delivery, returns, and selling as a vendor. How can I assist you today?`,
            actions: [
                { label: 'Browse Catalog', route: '/shop' },
                { label: 'Track Orders', route: user ? '/account' : '/login' }
            ]
        };
    }

    if (/^(thanks|thank you|appreciate|cheers|awesome|cool|great)\b/.test(q) && q.split(/\s+/).length <= 6) {
        return {
            text: `You're very welcome! If anything else comes up—whether checking an order, finding an item, or speaking with our support team—I'm right here to help.`
        };
    }

    // 2. Order tracking & order status (with live database lookup!)
    if (/\b(orders?|track(?:ing)?|packages?|dispatch(?:ed)?|shipments?|ord-|my orders|where is my)\b/.test(q) && !/\b(cancel|return|refund)\b/.test(q)) {
        const ordCodeMatch = q.match(/ord-[a-z0-9]+/i);
        if (user && userOrders.length > 0) {
            const target = ordCodeMatch
                ? userOrders.find((o) => (o.orderNumber || '').toLowerCase() === ordCodeMatch[0].toLowerCase())
                : userOrders[0];

            if (target) {
                const ref = target.orderNumber || `ORD-${String(target._id).slice(-8).toUpperCase()}`;
                const trackingInfo = target.trackingNumber ? `Tracking Number: **${target.trackingNumber}**` : 'Tracking number will appear once dispatched.';
                return {
                    text: `Here is the live status of your order **${ref}**:\n• **Order Status:** ${target.status.toUpperCase()}\n• **Payment:** ${String(target.paymentMethod || '').replace(/_/g, ' ')} (${target.paymentStatus})\n• **Total:** ${formatNGN(target.totalAmount)}\n• **Shipping:** ${trackingInfo}\n\nYou can view all items, cancel eligible orders, or request a return directly in your Account.`,
                    actions: [{ label: 'Open My Orders', route: '/account' }]
                };
            }
        }
        if (!user) {
            return {
                text: `To check live order status and tracking numbers, please sign in to your Baya account and open the **Orders** tab. If you need immediate help with an order reference, our human support team can look it up for you.`,
                actions: [
                    { label: 'Sign In to Track Order', route: '/login' },
                    { label: 'Contact Support', route: '/support' }
                ]
            };
        }
        return {
            text: `You don't have any orders on your account yet. Once you place an order at checkout, you can track every step—from confirmation to delivery—right here or in your Account.`,
            actions: [{ label: 'Explore Shop', route: '/shop' }]
        };
    }

    // 3. Returns, Refunds, Cancellations
    if (/\b(returns?|refunds?|cancell?(?:ed|ing|ation)?|exchanges?|damaged|defective|broken|wrong item|money back)\b/.test(q)) {
        const pendingReturnNote = user && userReturns.length > 0
            ? `\n\nYou currently have **${userReturns.length}** return request(s) on file (latest status: **${userReturns[0].status}**).`
            : '';
        return {
            text: `We offer a straightforward **30-day return & buyer protection policy**:\n• **Cancel before shipping:** Orders in *pending* or *confirmed* status can be cancelled immediately from **My Account → Orders**.\n• **Request a return/refund:** For delivered or shipped items, click **Request Return** on your order in **My Account → Orders** and select your reason.${pendingReturnNote}`,
            actions: [
                { label: user ? 'Manage Orders & Returns' : 'Sign In', route: user ? '/account' : '/login' },
                { label: 'Submit Support Ticket', route: '/support' }
            ],
            canEscalate: true
        };
    }

    // 4. Payments, Promo Codes, Tax
    if (/\b(pay|payments?|paystack|cards?|ussd|bank transfer|transfers?|cash on delivery|cod|coupons?|promos?|discount codes?|vouchers?|tax|vat)\b/.test(q) && !/\b(sales?|deals?|cheapest)\b/.test(q)) {
        const methods = [];
        if (settings.enablePaystack !== false) methods.push('**Paystack** (Visa, Mastercard, Verve, Bank, USSD)');
        if (settings.enableBankTransfer !== false) methods.push(`**Direct Bank Transfer** (${settings.bankDetails?.bankName || 'Escrow Bank'} · Acct: ${settings.bankDetails?.accountNumber || 'See checkout'})`);
        if (settings.enableCashOnDelivery !== false) methods.push('**Cash on Delivery** (pay with cash or POS at your doorstep)');

        const couponLine = coupons.length > 0
            ? `\n• **Active Promo Codes:** ${coupons.map((c) => `**${c.code}** (${c.description})`).join(' | ')}`
            : '';

        return {
            text: `Checkout is 100% encrypted and currently supports:\n• ${methods.join('\n• ')}\n• **Estimated Tax:** ${Math.round((settings.taxRate ?? 0.08) * 100)}% applied at checkout.${couponLine}`,
            actions: [
                { label: 'View Cart', route: '/cart' },
                { label: 'Go to Checkout', route: '/checkout' }
            ]
        };
    }

    // 5. Shipping & Delivery
    if (/\b(deliver(?:y|ed|ing)?|shipping|ship(?:ping)?|arrive|how long|shipping fee|free shipping|express|overnight)\b/.test(q)) {
        return {
            text: `Here are our live delivery options:\n• **Standard Delivery (3–5 business days):** ${formatNGN(settings.standardShippingCost ?? 2500)} — **FREE** on orders over ${formatNGN(settings.freeShippingThreshold ?? 50000)}\n• **Express Delivery (1–2 business days):** ${formatNGN(settings.expressShippingCost ?? 5000)}\n• **Overnight Priority (Next business day):** ${formatNGN(settings.overnightShippingCost ?? 10000)}\n\nYou can select your preferred speed at checkout.`,
            actions: [{ label: 'Shop Now', route: '/shop' }]
        };
    }

    // 6. Vendor / Selling / Commission / Payouts
    if (/\b(vendors?|sell|sellers?|merchants?|storefronts?|commissions?|payouts?|withdraw(?:al)?|upload product)\b/.test(q)) {
        const commPct = Math.round((settings.platformCommissionRate ?? 0.05) * 100);
        return {
            text: `Selling on ${settings.storeName} is simple and transparent:\n• **Open a Storefront:** Register in under a minute at **Become a Vendor**.\n• **Platform Fee:** Only **${commPct}%** commission on completed sales.\n• **Seller Tools:** Manage inventory, upload images, track orders, and request bank payouts directly from your **Vendor Dashboard**.`,
            actions: [
                { label: 'Become a Vendor', route: '/vendor/register' },
                { label: 'Vendor Dashboard', route: '/vendor/dashboard' }
            ]
        };
    }

    // 7. Account, Password, Security, Privacy
    if (/\b(account|password|login|sign in|register|reset|forgot|wishlist|address|privacy|security)\b/.test(q)) {
        return {
            text: `Here are quick shortcuts for your account & security:\n• **Profile, Orders & Saved Addresses:** Manage everything in **My Account**.\n• **Forgot or Reset Password:** Use the password reset tool to securely update your credentials.\n• **Wishlist:** Save favorite products with the heart icon while signed in.`,
            actions: [
                { label: user ? 'My Account' : 'Sign In', route: user ? '/account' : '/login' },
                { label: 'Reset Password', route: '/forgot-password' }
            ]
        };
    }

    // 8. Human Support / Contact / Escalation
    if (/\b(human|agents?|representatives?|person|contact|phone|email|support|complaints?|help desk|speak to)\b/.test(q)) {
        return {
            text: `You can reach our dedicated support team anytime:\n• **Phone:** ${settings.supportPhone}\n• **Email:** ${settings.supportEmail}\n• **Location:** ${settings.address}\n\nYou can also submit a tracked support ticket directly below or on our Support page and get a reply in your inbox.`,
            actions: [{ label: 'Open Support Center', route: '/support' }],
            canEscalate: true
        };
    }

    // 9. Product Comparisons
    if (/\b(compare|versus|vs|difference between)\b/.test(q) && matchedProducts.length >= 2) {
        const [a, b] = matchedProducts;
        return {
            text: `Here is a quick comparison between **${a.name}** and **${b.name}**:\n• **${a.name}:** ${formatNGN(a.price)} · ${a.rating || 0}★ · ${a.stock > 0 ? `${a.stock} in stock` : 'Out of stock'} (${a.seller})\n• **${b.name}:** ${formatNGN(b.price)} · ${b.rating || 0}★ · ${b.stock > 0 ? `${b.stock} in stock` : 'Out of stock'} (${b.seller})\n\nTap either card below to view full specifications and reviews.`,
            products: [a, b]
        };
    }

    // 10. Deals, Sales, Top Rated, Categories Overview
    if (/\b(sale|deal|discount|offer|promo|cheap|cheapest|affordable)\b/.test(q) && matchedProducts.length === 0) {
        const deals = products
            .filter((p) => (p.discount && p.discount > 0) || (p.originalPrice && p.originalPrice > p.price))
            .sort((a, b) => (b.discount || 0) - (a.discount || 0))
            .slice(0, 4);
        const promoText = coupons.length > 0
            ? ` Plus, use code **${coupons[0].code}** at checkout (${coupons[0].description}).`
            : '';
        return {
            text: `Here are the top discounted items in our catalog right now.${promoText}`,
            products: deals,
            actions: [{ label: 'View All Sale Items', route: '/shop?sale=true' }]
        };
    }

    if (/\b(categor|what do you sell|browse|catalog|popular|best seller|trending|top rated)\b/.test(q) && matchedProducts.length === 0) {
        const catNames = categories.map((c) => c.name).join(', ');
        const topPicks = products.slice().sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 4);
        return {
            text: `We carry products across **${catNames}**. Here are our current most popular picks:`,
            products: topPicks,
            actions: [{ label: 'Explore Full Catalog', route: '/shop' }]
        };
    }

    // 11. Matched products from search/budget
    if (matchedProducts.length > 0) {
        const budgetNote = budget.maxPrice ? ` under ${formatNGN(budget.maxPrice)}` : '';
        return {
            text: `I found **${matchedProducts.length}** great match${matchedProducts.length === 1 ? '' : 'es'}${budgetNote} for you. You can add any item directly to your cart or open its details:`,
            products: matchedProducts
        };
    }

    // 12. Professional fallback with helpful guidance & ticket escalation
    return {
        text: `Thank you for reaching out! While I didn't find an exact catalog item for "${message.trim()}", I can assist with:\n• **Product discovery** (try *"laptops under 1.5m"* or *"wireless headphones"*)\n• **Order tracking, returns & cancellations**\n• **Payments, promo codes & delivery rates**\n• **Connecting you directly with a human support specialist**`,
        actions: [
            { label: 'Browse All Products', route: '/shop' },
            { label: 'Contact Human Support', route: '/support' }
        ],
        canEscalate: true
    };
};

const chatWithAssistant = async (req, res, next) => {
    try {
        const { message, history = [] } = req.body;
        if (!message || !String(message).trim()) {
            return res.status(400).json({ success: false, message: 'Message is required' });
        }

        const cleanMsg = String(message).trim();
        const [settings, products, categories, coupons] = await Promise.all([
            StoreSettings.getSettings(),
            Product.find({ isActive: true })
                .select('name description price originalPrice discount category subcategory stock seller brand tags badge rating reviewCount soldCount image images')
                .limit(100),
            Category.find({ isActive: true }).select('name description subcategories'),
            Coupon.find({ isActive: true, isFeaturedPromo: true }).select('code description discountType discountValue minOrderAmount')
        ]);

        let userOrders = [];
        let userReturns = [];
        if (req.user) {
            [userOrders, userReturns] = await Promise.all([
                Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10),
                ReturnRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5)
            ]);
        }

        const heuristic = generateProfessionalReply({
            message: cleanMsg,
            products,
            categories,
            coupons,
            settings,
            user: req.user,
            userOrders,
            userReturns
        });

        // Build live context string if an external LLM key is configured
        const contextSummary = [
            `Store: ${settings.storeName} | Support: ${settings.supportEmail}, ${settings.supportPhone}`,
            `Shipping: Standard ${formatNGN(settings.standardShippingCost)} (free over ${formatNGN(settings.freeShippingThreshold)}), Express ${formatNGN(settings.expressShippingCost)}, Overnight ${formatNGN(settings.overnightShippingCost)}`,
            `Tax Rate: ${Math.round((settings.taxRate ?? 0.08) * 100)}% | Commission: ${Math.round((settings.platformCommissionRate ?? 0.05) * 100)}%`,
            `Active Coupons: ${coupons.map((c) => `${c.code} (${c.description})`).join('; ') || 'None'}`,
            `Categories: ${categories.map((c) => c.name).join(', ')}`,
            `Top Catalog Matches: ${(heuristic.products || products.slice(0, 6)).map((p) => `${p.name} (${formatNGN(p.price)}, stock: ${p.stock}, rating: ${p.rating})`).join(' | ')}`,
            req.user
                ? `Customer Orders: ${userOrders.slice(0, 3).map((o) => `${o.orderNumber || o._id}: ${o.status}, payment ${o.paymentStatus}, total ${formatNGN(o.totalAmount)}`).join(' | ') || 'None'}`
                : 'Customer: Guest (not signed in)'
        ].join('\n');

        const llmText = await tryExternalLLM({ message: cleanMsg, history, contextSummary });

        const formattedProducts = (heuristic.products || []).map((p) => ({
            id: p._id,
            name: p.name,
            description: p.description,
            price: p.price,
            originalPrice: p.originalPrice,
            discount: p.discount,
            category: p.category,
            rating: p.rating,
            reviews: p.reviewCount || 0,
            stock: p.stock,
            seller: p.seller,
            image: p.image || (p.images && p.images[0]) || ''
        }));

        res.json({
            success: true,
            data: {
                text: llmText || heuristic.text,
                products: formattedProducts,
                actions: heuristic.actions || [],
                canEscalate: Boolean(heuristic.canEscalate)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { chatWithAssistant };
