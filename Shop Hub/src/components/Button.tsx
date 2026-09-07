import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    icon?: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
    variant = 'primary',
    size = 'md',
    isLoading = false,
    icon,
    children,
    ...props
}) => {
    const baseClasses = 'font-semibold rounded-lg transition duration-300 flex items-center gap-2 justify-center';

    const variantClasses = {
        primary: 'bg-primary text-white hover:bg-opacity-90 disabled:opacity-50',
        secondary: 'bg-secondary text-white hover:bg-opacity-90 disabled:opacity-50',
        danger: 'bg-danger text-white hover:bg-opacity-90 disabled:opacity-50',
        outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-white disabled:opacity-50',
    };

    const sizeClasses = {
        sm: 'px-3 py-1 text-sm',
        md: 'px-6 py-2 text-base',
        lg: 'px-8 py-3 text-lg',
    };

    return (
        <button
            className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${isLoading ? 'opacity-75' : ''}`}
            disabled={isLoading || props.disabled}
            {...props}
        >
            {isLoading && (
                <div className="animate-spin">⚙️</div>
            )}
            {icon && !isLoading && icon}
            {children}
        </button>
    );
};

export default Button;
