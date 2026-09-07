import React from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';

const NotFound: React.FC = () => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-light">
            <div className="text-center space-y-6">
                <div className="text-6xl md:text-8xl">
                    <FaExclamationTriangle className="text-danger w-full" />
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-dark">404</h1>
                <p className="text-xl text-gray-600">Page Not Found</p>
                <a
                    href="/"
                    className="inline-block bg-primary text-white px-8 py-3 rounded-lg hover:bg-opacity-90 transition"
                >
                    Back to Home
                </a>
            </div>
        </div>
    );
};

export default NotFound;
