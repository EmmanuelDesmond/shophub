import React, { useEffect, useRef, useState } from 'react';
import { FaBell, FaChevronDown, FaGlobe, FaLock, FaMoon, FaShieldAlt, FaSun, FaTruck, FaTimes, FaUserShield } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { DeliveryLocation, useSettings } from '@/contexts/SettingsContext';
import { useUserStore } from '@/store/index';

const locations: DeliveryLocation[] = ['Nigeria', 'Ghana', 'Kenya', 'United Kingdom', 'United States'];

interface SettingsBarProps {
    className?: string;
}

const SettingsBar: React.FC<SettingsBarProps> = ({ className = '' }) => {
    const { theme, toggleTheme } = useTheme();
    const { currentUser } = useUserStore();
    const {
        storeConfig,
        deliveryLocation,
        orderUpdates,
        priceDropAlerts,
        backInStockAlerts,
        marketingEmails,
        loginAlerts,
        personalizedRecommendations,
        setDeliveryLocation,
        setOrderUpdates,
        setPriceDropAlerts,
        setBackInStockAlerts,
        setMarketingEmails,
        setLoginAlerts,
        setPersonalizedRecommendations,
        resetSettings
    } = useSettings();
    const [isOpen, setIsOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const closeOnOutsideClick = (event: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(event.target as Node)) setIsOpen(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('mousedown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('mousedown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, []);

    return (
        <div className={`relative z-[60] bg-secondary text-white ${className}`} ref={panelRef}>
            <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-between gap-2 px-4 text-[11px] sm:px-6 sm:text-xs lg:px-8">
                <div className="flex min-w-0 items-center gap-2 text-white/80">
                    <FaTruck className="shrink-0 text-lime-accent" aria-hidden="true" />
                    <span className="truncate">
                        Delivering to <strong className="text-white">{deliveryLocation}</strong>
                    </span>
                </div>

                {storeConfig.announcementEnabled && storeConfig.announcementText && (
                    <span className="hidden lg:inline-block truncate font-medium text-lime-accent">
                        {storeConfig.announcementText}
                    </span>
                )}

                <div className="flex shrink-0 items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setIsOpen((open) => !open)}
                        aria-expanded={isOpen}
                        aria-controls="store-settings-panel"
                        className="flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-lime-accent"
                    >
                        <FaGlobe aria-hidden="true" />
                        <span>Preferences</span>
                        <FaChevronDown className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                </div>
            </div>

            {isOpen && (
                <div id="store-settings-panel" role="dialog" aria-label="Store settings" className="absolute right-4 top-full mt-2 max-h-[calc(100vh-5rem)] w-[min(92vw,24rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
                        <div>
                            <h2 className="font-bold">Shopping preferences</h2>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Saved automatically on this device.</p>
                        </div>
                        <button type="button" onClick={() => setIsOpen(false)} aria-label="Close settings" className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"><FaTimes /></button>
                    </div>

                    <label className="mt-4 block text-sm font-medium" htmlFor="delivery-location">Delivery location</label>
                    <select id="delivery-location" value={deliveryLocation} onChange={(event) => setDeliveryLocation(event.target.value as DeliveryLocation)} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800">
                        {locations.map((location) => <option key={location} value={location}>{location}</option>)}
                    </select>

                    <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"><FaBell className="text-primary" /> Notifications</p>
                        <SettingToggle label="Order updates" checked={orderUpdates} onChange={setOrderUpdates} description="Shipping and delivery status" />
                        <SettingToggle label="Price drop alerts" checked={priceDropAlerts} onChange={setPriceDropAlerts} description="When saved items get cheaper" />
                        <SettingToggle label="Back-in-stock alerts" checked={backInStockAlerts} onChange={setBackInStockAlerts} description="When unavailable items return" />
                        <SettingToggle label="Offers and recommendations" checked={marketingEmails} onChange={setMarketingEmails} description="Deals picked for you" />
                    </div>

                    <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"><FaShieldAlt className="text-primary" /> Security</p>
                        <SettingToggle label="Login alerts" checked={loginAlerts} onChange={setLoginAlerts} description="Get notified about new sign-ins" />
                        <Link to={currentUser ? '/account' : '/login'} onClick={() => setIsOpen(false)} className="flex items-center justify-between rounded-lg py-1 text-sm hover:text-primary"><span className="flex items-center gap-3"><FaLock className="text-slate-400" /> {currentUser ? 'Account & password security' : 'Sign in to manage security'}</span><span className="text-slate-400">›</span></Link>
                    </div>

                    <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"><FaUserShield className="text-primary" /> Privacy</p>
                        <SettingToggle label="Personalized recommendations" checked={personalizedRecommendations} onChange={setPersonalizedRecommendations} description="Use activity to improve suggestions" />
                        <div className="flex gap-3 text-xs"><Link to="/privacy-policy" onClick={() => setIsOpen(false)} className="text-primary hover:underline">Privacy policy</Link><Link to="/cookie-policy" onClick={() => setIsOpen(false)} className="text-primary hover:underline">Cookie settings</Link></div>
                    </div>

                    <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Appearance</p>
                        <button type="button" onClick={toggleTheme} className="flex w-full items-center justify-between text-left text-sm">
                            <span className="flex items-center gap-3"><span className="rounded-md bg-slate-100 p-2 dark:bg-slate-800">{theme === 'light' ? <FaMoon /> : <FaSun className="text-amber-400" />}</span>Theme</span>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{theme === 'light' ? 'Light' : 'Dark'}</span>
                        </button>
                        <button type="button" onClick={resetSettings} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left text-sm text-slate-600 transition hover:border-primary hover:text-primary dark:border-slate-700 dark:text-slate-300">Reset all preferences</button>
                    </div>
                </div>
            )}
        </div>
    );
};

interface SettingToggleProps {
    label: string;
    description: string;
    checked: boolean;
    onChange: (enabled: boolean) => void;
}

const SettingToggle: React.FC<SettingToggleProps> = ({ label, description, checked, onChange }) => (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
        <span><span className="block font-medium">{label}</span><span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-primary" />
    </label>
);

export default SettingsBar;
