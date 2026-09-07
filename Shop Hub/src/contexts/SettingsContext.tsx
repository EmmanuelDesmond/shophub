import React, { createContext, useContext, useEffect, useState } from 'react';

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
    setDeliveryLocation: (location: DeliveryLocation) => void;
    setOrderUpdates: (enabled: boolean) => void;
    setPriceDropAlerts: (enabled: boolean) => void;
    setBackInStockAlerts: (enabled: boolean) => void;
    setMarketingEmails: (enabled: boolean) => void;
    setLoginAlerts: (enabled: boolean) => void;
    setPersonalizedRecommendations: (enabled: boolean) => void;
    resetSettings: () => void;
}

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

    useEffect(() => {
        localStorage.setItem(storageKey, JSON.stringify(settings));
    }, [settings]);

    return (
        <SettingsContext.Provider
            value={{
                ...settings,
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