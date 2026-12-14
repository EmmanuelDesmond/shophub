import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUserStore } from '@/store/index';

const GuardLoading: React.FC = () => (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-primary dark:border-slate-700" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Checking your session...</p>
        </div>
    </div>
);

export const AccessDenied: React.FC = () => {
    const location = useLocation();
    return (
        <div className="flex min-h-[60vh] items-center justify-center px-6 py-12">
            <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-7xl font-black tracking-tight text-secondary dark:text-lime-accent">403</p>
                <h1 className="mt-4 text-2xl font-black text-slate-900 dark:text-white">Access denied</h1>
                <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">You do not have permission to access this page.</p>
                <button
                    type="button"
                    onClick={() => (window.history.length > 1 ? window.history.back() : window.location.assign('/'))}
                    className="mt-7 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-primary-hover"
                >
                    {location.pathname.startsWith('/admin') ? 'Go back' : 'Return home'}
                </button>
            </div>
        </div>
    );
};

type AppRole = 'CUSTOMER' | 'VENDOR' | 'ADMIN';

interface ProtectedRouteProps {
    children: React.ReactNode;
    roles?: AppRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, roles }) => {
    const { authInitialized, isAuthenticated, currentUser } = useUserStore();
    const location = useLocation();

    if (!authInitialized) return <GuardLoading />;
    if (!isAuthenticated || !currentUser) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    if (roles && !roles.includes(String(currentUser.role).toUpperCase() as AppRole)) return <AccessDenied />;

    return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ProtectedRoute roles={['ADMIN']}>{children}</ProtectedRoute>
);

export const VendorRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ProtectedRoute roles={['VENDOR', 'ADMIN']}>{children}</ProtectedRoute>
);

export const CustomerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ProtectedRoute roles={['CUSTOMER', 'VENDOR', 'ADMIN']}>{children}</ProtectedRoute>
);
