import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUserStore } from '@/store/index';

const GuardLoading: React.FC = () => (
    <div className="flex min-h-[50vh] items-center justify-center bg-[#f4f6f8] px-6">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-7 text-center shadow-sm">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#e56b45]" />
            <p className="text-sm font-semibold text-slate-600">Checking your session...</p>
        </div>
    </div>
);

export const AccessDenied: React.FC = () => {
    const location = useLocation();
    return (
        <div className="flex min-h-[60vh] items-center justify-center bg-[#f4f6f8] px-6">
            <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                <p className="text-7xl font-black tracking-tight text-[#10231f]">403</p>
                <h1 className="mt-4 text-2xl font-black text-slate-900">Access denied</h1>
                <p className="mt-3 text-sm leading-6 text-slate-500">You do not have permission to access this page.</p>
                <button type="button" onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/')} className="mt-7 rounded-full bg-[#e56b45] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#cf5734]">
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
    <ProtectedRoute roles={['VENDOR']}>{children}</ProtectedRoute>
);

export const CustomerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <ProtectedRoute roles={['CUSTOMER']}>{children}</ProtectedRoute>
);
