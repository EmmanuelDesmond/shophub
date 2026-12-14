import React from 'react';

interface BrandLogoProps {
    size?: 'sm' | 'md' | 'lg';
    forceDark?: boolean;
    className?: string;
}

const sizeMap = {
    sm: 'h-8 w-auto',
    md: 'h-10 sm:h-11 w-auto',
    lg: 'h-12 sm:h-14 w-auto',
};

const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', forceDark = false, className = '' }) => {
    const imgClass = `${sizeMap[size]} object-contain select-none transition-transform duration-300`;

    if (forceDark) {
        return (
            <span className={`inline-flex items-center overflow-hidden rounded-xl bg-black px-2 py-1 ring-1 ring-white/15 ${className}`}>
                <img src="/logo-dark.jpg" alt="Baya — Shop Smart. Live Better." className={imgClass} />
            </span>
        );
    }

    return (
        <span className={`inline-flex items-center ${className}`}>
            <img
                src="/logo-light.jpg"
                alt="Baya — Shop Smart. Live Better."
                className={`${imgClass} rounded-lg dark:hidden`}
            />
            <span className="hidden overflow-hidden rounded-xl bg-black px-1.5 py-0.5 ring-1 ring-white/10 dark:inline-flex">
                <img
                    src="/logo-dark.jpg"
                    alt="Baya — Shop Smart. Live Better."
                    className={imgClass}
                />
            </span>
        </span>
    );
};

export default BrandLogo;
