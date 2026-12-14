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
    className = '',
    ...props
}) => {
    const baseClasses = 'font-bold rounded-xl transition duration-200 inline-flex items-center gap-2 justify-center focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed';

    const variantClasses = {
        primary: 'bg-primary text-white hover:bg-primary-hover disabled:opacity-50 shadow-sm',
        secondary: 'bg-secondary text-white hover:bg-secondary-light disabled:opacity-50',
        danger: 'bg-danger text-white hover:bg-red-600 disabled:opacity-50',
        outline: 'border-2 border-primary text-primary hover:bg-primary hover:text-white disabled:opacity-50 dark:border-primary-dark dark:text-primary-dark dark:hover:bg-primary dark:hover:text-white',
    };

    const sizeClasses = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-5 py-2.5 text-sm',
        lg: 'px-7 py-3 text-base',
    };

    return (
        <button
            className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${isLoading ? 'opacity-75' : ''} ${className}`}
            disabled={isLoading || props.disabled}
            {...props}
        >
            {isLoading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {icon && !isLoading && icon}
            {children}
        </button>
    );
};

export default Button;
