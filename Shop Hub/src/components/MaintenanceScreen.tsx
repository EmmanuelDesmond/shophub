import React from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaLock, FaPhone, FaTools } from 'react-icons/fa';
import { useSettings } from '@/contexts/SettingsContext';
import BrandLogo from '@/components/BrandLogo';

const MaintenanceScreen: React.FC = () => {
    const { storeConfig } = useSettings();

    return (
        <main className="flex min-h-screen items-center justify-center bg-secondary px-4 py-12 text-white">
            <div className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-xl md:p-12">
                <div className="mx-auto mb-5 flex justify-center">
                    <BrandLogo size="lg" forceDark />
                </div>
                <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-accent text-xl text-secondary shadow-lg">
                    <FaTools />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-accent">Scheduled maintenance</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                    {storeConfig.storeName} is getting an upgrade
                </h1>
                <p className="mt-4 text-sm leading-7 text-white/75 sm:text-base">
                    {storeConfig.maintenanceMessage || 'We are currently performing scheduled maintenance to make your shopping experience even better. Please check back shortly.'}
                </p>

                <div className="mt-8 grid gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 text-xs sm:grid-cols-2">
                    <div className="flex items-center justify-center gap-2 text-white/80">
                        <FaEnvelope className="text-lime-accent" />
                        <span>{storeConfig.supportEmail}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-white/80">
                        <FaPhone className="text-lime-accent" />
                        <span>{storeConfig.supportPhone}</span>
                    </div>
                </div>

                <div className="mt-8">
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2 text-xs font-semibold text-white/75 transition hover:border-lime-accent hover:text-lime-accent"
                    >
                        <FaLock size={11} /> Administrator Sign In
                    </Link>
                </div>
            </div>
        </main>
    );
};

export default MaintenanceScreen;
