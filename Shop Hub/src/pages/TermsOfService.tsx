import React from 'react';
import { Link } from 'react-router-dom';

const TermsOfService: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-3xl p-8 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900">Terms of Service</h1>
                    <p className="mt-4 text-gray-600 text-lg">
                        These terms govern your use of ShopHub and explain the rights and responsibilities of both buyers and sellers.
                    </p>
                </div>

                <section className="space-y-6 text-gray-700">
                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Using ShopHub</h2>
                        <p className="leading-7">
                            You agree to use our platform lawfully and fairly. You must provide accurate information, keep your account secure, and respect the rights of other users.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Orders and Payments</h2>
                        <p className="leading-7">
                            Orders placed through ShopHub are subject to product availability and verification. Payment must be completed through our secure checkout process, and fees may apply for certain services.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Returns and Cancellations</h2>
                        <p className="leading-7">
                            Return policies vary by seller, but we strive to make returns easy and reliable. If you need to cancel an order, contact support promptly.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Limitations of Liability</h2>
                        <p className="leading-7">
                            ShopHub is not liable for indirect damages or losses caused by your use of the site. We work hard to ensure a safe experience, but you use the platform at your own risk.
                        </p>
                    </div>
                </section>

                <div className="mt-10">
                    <Link to="/" className="text-primary hover:text-secondary font-medium">
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default TermsOfService;
