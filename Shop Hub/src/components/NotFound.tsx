import React from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
    return (
        <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
            <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-3xl text-primary dark:bg-orange-950/40">
                    <FaExclamationTriangle />
                </div>
                <h1 className="text-5xl font-black tracking-tight text-slate-900 dark:text-white">404</h1>
                <p className="mt-2 text-lg font-bold text-slate-700 dark:text-slate-300">Page not found</p>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    The page you are looking for might have been moved or does not exist.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                    <Link
                        to="/"
                        className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover"
                    >
                        Back to Home
                    </Link>
                    <Link
                        to="/shop"
                        className="rounded-full border border-slate-200 px-6 py-2.5 text-sm font-bold text-slate-700 transition hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-200"
                    >
                        Browse Shop
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default NotFound;
