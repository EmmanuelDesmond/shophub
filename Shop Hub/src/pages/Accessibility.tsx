import React from 'react';
import { Link } from 'react-router-dom';

const Accessibility: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-16 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-3xl p-8 lg:p-12">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-900">Accessibility</h1>
                    <p className="mt-4 text-gray-600 text-lg">
                        ShopHub is committed to making our website accessible to everyone, including customers with disabilities.
                    </p>
                </div>

                <section className="space-y-6 text-gray-700">
                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Navigation</h2>
                        <p className="leading-7">
                            The website includes clear headings, keyboard-friendly navigation, and labels that make it easier to browse using assistive technologies.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Readable Content</h2>
                        <p className="leading-7">
                            We strive for high contrast, legible fonts, and accessible form controls so content is easy to read for all visitors.
                        </p>
                    </div>

                    <div>
                        <h2 className="text-2xl font-semibold mb-3">Support</h2>
                        <p className="leading-7">
                            If you have difficulty using the site or need help with an order, contact our support team and we will provide assistance.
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

export default Accessibility;
