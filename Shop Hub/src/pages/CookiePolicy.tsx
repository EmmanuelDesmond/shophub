import React from 'react';
import { Link } from 'react-router-dom';

const CookiePolicy: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-3xl p-8 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900">Cookie Policy</h1>
                    <p className="mt-4 text-gray-600 text-lg">
                        This Cookie Policy explains how ShopHub uses cookies and similar technologies to improve your experience.
                    </p>
                </div>

                <section className="space-y-6 text-gray-700">
                    <div>
                        <h2 className="text-2xl font-semibold mb-3">What Are Cookies?</h2>
                        <p className="leading-7">
                            Cookies are small text files stored on your device to remember your preferences, identify your session, and help make the site faster.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">How We Use Cookies</h2>
                        <p className="leading-7">
                            We use cookies for essential functionality, analytics, and personalized content. You can manage or disable cookies in your browser settings.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Third-Party Cookies</h2>
                        <p className="leading-7">
                            Some cookies may come from trusted third-party services that support our site, such as analytics or payment systems.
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

export default CookiePolicy;
