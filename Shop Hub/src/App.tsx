import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScrollToTop from '@/components/ScrollToTop';
import NotFound from '@/components/NotFound';
import MaintenanceScreen from '@/components/MaintenanceScreen';
import Home from '@/pages/Home';
import Shop from '@/pages/Shop';
import ProductDetail from '@/pages/ProductDetail';
import Cart from '@/pages/Cart';
import Checkout from '@/pages/Checkout';
import Wishlist from '@/pages/Wishlist';
import OrderConfirmation from '@/pages/OrderConfirmation';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import VendorDashboard from '@/pages/VendorDashboard';
import VendorRegister from '@/pages/VendorRegister';
import Account from '@/pages/Account';
import AdminDashboard from '@/pages/AdminDashboard';
import Support from '@/pages/Support';
import { AdminRoute, CustomerRoute, VendorRoute } from '@/components/RouteGuards';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import TermsOfService from '@/pages/TermsOfService';
import Accessibility from '@/pages/Accessibility';
import CookiePolicy from '@/pages/CookiePolicy';
import { useUserStore } from '@/store/index';
import { useSettings } from '@/contexts/SettingsContext';
import ShoppingAssistant from '@/components/ShoppingAssistant';

const AppLayout: React.FC = () => {
    const location = useLocation();
    const { currentUser } = useUserStore();
    const { storeConfig } = useSettings();

    const isAdmin = String(currentUser?.role || '').toUpperCase() === 'ADMIN';
    const isAdminOrLoginRoute = location.pathname.startsWith('/admin') || location.pathname === '/login';
    const showMaintenance = Boolean(storeConfig.maintenanceMode && !isAdmin && !isAdminOrLoginRoute);

    if (showMaintenance) {
        return <MaintenanceScreen />;
    }

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors dark:bg-background-dark dark:text-foreground-dark">
            <Header />
            <main className="flex-grow pt-[132px] md:pt-[104px]">
                {storeConfig.maintenanceMode && isAdmin && (
                    <div className="bg-amber-500 px-4 py-2 text-center text-xs font-black text-slate-950">
                        MAINTENANCE MODE IS ACTIVE — Storefront is paused for shoppers while you work as Administrator.
                    </div>
                )}
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/product/:id" element={<ProductDetail />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/order-confirmation" element={<OrderConfirmation />} />
                    <Route path="/support" element={<Support />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/vendor/register" element={<VendorRegister />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/account" element={<CustomerRoute><Account /></CustomerRoute>} />
                    <Route path="/vendor/dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />
                    <Route path="/vendor-dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />
                    <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/terms-of-service" element={<TermsOfService />} />
                    <Route path="/accessibility" element={<Accessibility />} />
                    <Route path="/cookie-policy" element={<CookiePolicy />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </main>
            <Footer />
            <ShoppingAssistant />
            <ToastContainer position="bottom-left" autoClose={3000} hideProgressBar={false} newestOnTop />
        </div>
    );
};

function App() {
    const { loadUserFromStorage } = useUserStore();

    useEffect(() => {
        loadUserFromStorage();
    }, [loadUserFromStorage]);

    return (
        <Router>
            <ScrollToTop />
            <AppLayout />
        </Router>
    );
}

export default App;
