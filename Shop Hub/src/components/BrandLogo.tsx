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
    const darkImgClass = `${imgClass} mix-blend-screen brightness-200 saturate-150`;

    if (forceDark) {
        return (
            <span className={`inline-flex items-center ${className}`}>
                <img src="/logo-dark.jpg" alt="Baya — Shop Smart. Live Better." className={darkImgClass} />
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
            <span className="hidden dark:inline-flex">
                <img
                    src="/logo-dark.jpg"
                    alt="Baya — Shop Smart. Live Better."
                    className={darkImgClass}
                />
            </span>
        </span>
    );
};

export default BrandLogo;
