import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { StorePublicConfig } from '@/types/index';
import { API_BASE_URL } from '@/utils/constants';

export type DeliveryLocation = 'Nigeria' | 'Ghana' | 'Kenya' | 'United Kingdom' | 'United States';

interface Settings {
    deliveryLocation: DeliveryLocation;
    orderUpdates: boolean;
    priceDropAlerts: boolean;
    backInStockAlerts: boolean;
    marketingEmails: boolean;
    loginAlerts: boolean;
    personalizedRecommendations: boolean;
}

interface SettingsContextType extends Settings {
    storeConfig: StorePublicConfig;
    refreshStoreConfig: () => Promise<void>;
    setDeliveryLocation: (location: DeliveryLocation) => void;
    setOrderUpdates: (enabled: boolean) => void;
    setPriceDropAlerts: (enabled: boolean) => void;
    setBackInStockAlerts: (enabled: boolean) => void;
    setMarketingEmails: (enabled: boolean) => void;
    setLoginAlerts: (enabled: boolean) => void;
    setPersonalizedRecommendations: (enabled: boolean) => void;
    resetSettings: () => void;
}

const defaultStoreConfig: StorePublicConfig = {
    storeName: 'ShopHub',
    tagline: 'Your global marketplace for quality products',
    supportEmail: 'shophub2006@gmail.com',
    supportPhone: '+234 912-093-5154',
    address: 'Abia State, Nigeria',
    currency: 'NGN',
    taxRate: 0.08,
    freeShippingThreshold: 50000,
    standardShippingCost: 2500,
    expressShippingCost: 5000,
    overnightShippingCost: 10000,
    allowVendorRegistration: true,
    maintenanceMode: false,
    maintenanceMessage: 'We are currently performing scheduled upgrades to improve your shopping experience. We will be back shortly!',
    announcementEnabled: true,
    announcementText: 'Free standard shipping on orders over ₦50,000',
    enablePaystack: true,
    enableBankTransfer: true,
    enableCashOnDelivery: true,
    bankDetails: {
        bankName: 'ShopHub Escrow Bank (Zenith Bank)',
        accountName: 'ShopHub Marketplace Ltd',
        accountNumber: '1012345678',
        instructions: 'Include your order reference in the transfer narration.',
    },
};

const defaultSettings: Settings = {
    deliveryLocation: 'Nigeria',
    orderUpdates: true,
    priceDropAlerts: true,
    backInStockAlerts: true,
    marketingEmails: false,
    loginAlerts: true,
    personalizedRecommendations: true,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);
const storageKey = 'shophub-settings';

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<Settings>(() => {
        const savedSettings = localStorage.getItem(storageKey);
        if (!savedSettings) return defaultSettings;

        try {
            return { ...defaultSettings, ...JSON.parse(savedSettings) };
        } catch {
            return defaultSettings;
        }
    });
    const [storeConfig, setStoreConfig] = useState<StorePublicConfig>(defaultStoreConfig);

    const refreshStoreConfig = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/settings/public`);
            if (!response.ok) return;
            const json = await response.json();
            if (json?.success && json.data) {
                setStoreConfig({ ...defaultStoreConfig, ...json.data });
            }
        } catch {
            // Keep default config offline
        }
    }, []);

    useEffect(() => {
        refreshStoreConfig();
    }, [refreshStoreConfig]);

    useEffect(() => {
        localStorage.setItem(storageKey, JSON.stringify(settings));
    }, [settings]);

    return (
        <SettingsContext.Provider
            value={{
                ...settings,
                storeConfig,
                refreshStoreConfig,
                setDeliveryLocation: (deliveryLocation) => setSettings((current) => ({ ...current, deliveryLocation })),
                setOrderUpdates: (orderUpdates) => setSettings((current) => ({ ...current, orderUpdates })),
                setPriceDropAlerts: (priceDropAlerts) => setSettings((current) => ({ ...current, priceDropAlerts })),
                setBackInStockAlerts: (backInStockAlerts) => setSettings((current) => ({ ...current, backInStockAlerts })),
                setMarketingEmails: (marketingEmails) => setSettings((current) => ({ ...current, marketingEmails })),
                setLoginAlerts: (loginAlerts) => setSettings((current) => ({ ...current, loginAlerts })),
                setPersonalizedRecommendations: (personalizedRecommendations) => setSettings((current) => ({ ...current, personalizedRecommendations })),
                resetSettings: () => setSettings(defaultSettings),
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
};
