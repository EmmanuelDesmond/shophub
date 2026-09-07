import React from 'react';
import { Link } from 'react-router-dom';

const PrivacyPolicy: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-3xl p-8 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900">Privacy Policy</h1>
                    <p className="mt-4 text-gray-600 text-lg">
                        Your privacy is important to us. This policy explains how ShopHub collects, uses, and protects your information.
                    </p>
                </div>

                <section className="space-y-6 text-gray-700">
                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Information We Collect</h2>
                        <p className="leading-7">
                            We collect information you provide directly, such as your name, email address, shipping details, and payment information. We also gather usage data when you browse our site, add items to your cart, or make a purchase.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">How We Use Your Information</h2>
                        <p className="leading-7">
                            We use your data to process orders, provide customer service, personalize your shopping experience, and improve our services. We may also send promotional offers when you agree to receive marketing communications.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Sharing and Security</h2>
                        <p className="leading-7">
                            We do not sell your personal information. We may share data with trusted partners and service providers who help us operate the site and process payments. We protect your information using industry-standard security measures.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Your Choices</h2>
                        <p className="leading-7">
                            You can update or delete your account information by contacting our support team. You may also opt-out of marketing messages at any time.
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

export default PrivacyPolicy;
