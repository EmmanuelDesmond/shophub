const nodemailer = require('nodemailer');

const createTransporter = () => {
    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.EMAIL_PORT || '465', 10);
    const secure = process.env.EMAIL_SECURE !== 'false';
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;

    if (!user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        host,
        port,
        secure,
        auth: {
            user,
            pass
        }
    });
};

const buildOrderItemsHtml = (items) => {
    return items.map(item => `
        <tr>
            <td style="padding: 8px;border:1px solid #ddd;">${item.productName}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">${item.quantity}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">₦${item.price.toFixed(2)}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">₦${item.total.toFixed(2)}</td>
        </tr>
    `).join('');
};

const sendOrderConfirmationEmail = async ({ to, name, order }) => {
    const transporter = createTransporter();
    if (!transporter) {
        console.warn('Email transporter is not configured. Skipping order confirmation email.');
        return;
    }

    const itemsHtml = buildOrderItemsHtml(order.items);
    const totalAmount = new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN'
    }).format(order.totalAmount);

    const html = `
        <p>Hello ${name || 'Customer'},</p>
        <p>Thank you for your purchase! Your order <strong>${order.orderNumber}</strong> has been received.</p>
        <h3>Order summary</h3>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
            <thead>
                <tr>
                    <th style="padding:8px;border:1px solid #ddd;text-align:left;">Item</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Qty</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Price</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Total</th>
                </tr>
            </thead>
            <tbody>
                ${itemsHtml}
            </tbody>
        </table>
        <p><strong>Total Paid:</strong> ${totalAmount}</p>
        <p><strong>Shipping Address:</strong><br>
            ${order.shippingAddress.street}<br>
            ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postcode}<br>
            ${order.shippingAddress.country}
        </p>
        <p>If you have any questions, reply to this email and we will get back to you shortly.</p>
        <p>Thank you for shopping with ShopHub.</p>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || `ShopHub <${process.env.EMAIL_USER}>`,
        to,
        subject: `Your order is confirmed - ${order.orderNumber}`,
        html
    };

    await transporter.sendMail(mailOptions);
};

const sendVendorOrderNotification = async ({ order, vendor, items }) => {
    const transporter = createTransporter();
    if (!transporter || !vendor?.email) {
        return;
    }

    const itemsHtml = items.map(item => `
        <tr>
            <td style="padding: 8px;border:1px solid #ddd;">${item.productName}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">${item.quantity}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">₦${item.total.toFixed(2)}</td>
        </tr>
    `).join('');

    const html = `
        <p>Hello ${vendor.name || 'Vendor'},</p>
        <p>You have a new order to fulfill: <strong>${order.orderNumber}</strong>.</p>
        <h3>Items to fulfill</h3>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
            <thead>
                <tr>
                    <th style="padding:8px;border:1px solid #ddd;text-align:left;">Item</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Qty</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Total</th>
                </tr>
            </thead>
            <tbody>
                ${itemsHtml}
            </tbody>
        </table>
        <p><strong>Customer:</strong> ${order.user?.name || 'Customer'} (${order.user?.email || 'unknown'})</p>
        <p><strong>Total Amount:</strong> ₦${order.totalAmount.toFixed(2)}</p>
        <p>Please prepare this order and ship it once it is processed.</p>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || `ShopHub <${process.env.EMAIL_USER}>`,
        to: vendor.email,
        subject: `You have a new order to fulfill - ${order.orderNumber}`,
        html
    };

    await transporter.sendMail(mailOptions);
};

const sendVendorLowStockNotification = async ({ vendor, products }) => {
    const transporter = createTransporter();
    if (!transporter || !vendor?.email || !products?.length) {
        return;
    }

    const productsHtml = products.map(item => `
        <tr>
            <td style="padding: 8px;border:1px solid #ddd;">${item.productName}</td>
            <td style="padding: 8px;border:1px solid #ddd;text-align:right;">${item.stock}</td>
        </tr>
    `).join('');

    const html = `
        <p>Hello ${vendor.name || 'Vendor'},</p>
        <p>The following product(s) are running low on stock and may need restocking soon:</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
            <thead>
                <tr>
                    <th style="padding:8px;border:1px solid #ddd;text-align:left;">Product</th>
                    <th style="padding:8px;border:1px solid #ddd;text-align:right;">Remaining Stock</th>
                </tr>
            </thead>
            <tbody>
                ${productsHtml}
            </tbody>
        </table>
        <p>Please restock these items as soon as possible to avoid lost sales.</p>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || `ShopHub <${process.env.EMAIL_USER}>`,
        to: vendor.email,
        subject: 'Low stock alert for your products',
        html
    };

    await transporter.sendMail(mailOptions);
};

const sendAdminOrderNotification = async ({ order, user }) => {
    const transporter = createTransporter();
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!transporter || !adminEmail) {
        return;
    }

    const html = `
        <p>A new order has been placed.</p>
        <p><strong>Order:</strong> ${order.orderNumber}</p>
        <p><strong>Customer:</strong> ${user?.name || order.user?.name || 'Customer'} (${user?.email || order.user?.email || 'unknown'})</p>
        <p><strong>Total:</strong> ₦${order.totalAmount.toFixed(2)}</p>
        <p>Please review the order in the admin panel.</p>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || `ShopHub <${process.env.EMAIL_USER}>`,
        to: adminEmail,
        subject: `New Order Received ${order.orderNumber}`,
        html
    };

    await transporter.sendMail(mailOptions);
};

module.exports = {
    sendOrderConfirmationEmail,
    sendVendorOrderNotification,
    sendVendorLowStockNotification,
    sendAdminOrderNotification
};
