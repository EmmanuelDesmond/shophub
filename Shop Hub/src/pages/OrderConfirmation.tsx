import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheckCircle } from 'react-icons/fa';
import Button from '@/components/Button';
import { useUserStore } from '@/store/index';

const OrderConfirmation: React.FC = () => {
    const navigate = useNavigate();
    const { currentUser } = useUserStore();
    const orderId = `ORD-${Date.now()}`;

    // If user is not logged in, redirect to login
    if (!currentUser) {
        navigate('/login');
        return null;
    }

    return (
        <main className="min-h-screen py-12 px-4 bg-light">
            <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-lg shadow p-8 md:p-12 text-center">
                    <FaCheckCircle className="w-24 h-24 text-success mx-auto mb-6" />

                    <h1 className="text-4xl font-bold text-dark mb-4">Order Confirmed!</h1>

                    <p className="text-lg text-gray-600 mb-8">
                        Thank you for your purchase. Your order has been placed successfully.
                    </p>

                    <div className="bg-light rounded-lg p-6 mb-8">
                        <p className="text-gray-600 mb-2">Order Number</p>
                        <p className="text-2xl font-bold text-primary">{orderId}</p>
                    </div>

                    <div className="space-y-4 mb-8 text-left">
                        <div className="border-l-4 border-success pl-4 py-2">
                            <p className="font-semibold">✓ Order Placed</p>
                            <p className="text-sm text-gray-600">Just now</p>
                        </div>
                        <div className="border-l-4 border-info pl-4 py-2">
                            <p className="font-semibold">📦 Being Prepared</p>
                            <p className="text-sm text-gray-600">Estimated 1-2 days</p>
                        </div>
                        <div className="border-l-4 border-gray-300 pl-4 py-2">
                            <p className="font-semibold">🚚 Shipping Soon</p>
                            <p className="text-sm text-gray-600">You'll receive tracking info</p>
                        </div>
                        <div className="border-l-4 border-gray-300 pl-4 py-2">
                            <p className="font-semibold">📬 Delivered</p>
                            <p className="text-sm text-gray-600">Estimated 5-7 days</p>
                        </div>
                    </div>

                    <p className="text-gray-600 mb-8">
                        A confirmation email has been sent to your email address with order details and tracking information.
                    </p>

                    <div className="flex gap-4 flex-wrap justify-center">
                        <Button variant="primary" onClick={() => navigate('/')}>
                            Back to Home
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
