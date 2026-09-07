import React from 'react';
import { Category } from '@/types/index';
import { Link } from 'react-router-dom';

interface CategoryCardProps {
    category: Category;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
    return (
        <Link
            to={`/category/${category.id}`}
            className="group bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition-all duration-300"
        >
            <div className="relative h-40 md:h-48 overflow-hidden bg-light">
                <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black bg-opacity-40 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                    <div className="text-center">
                        <div className="text-4xl md:text-5xl mb-2">{category.icon}</div>
                        <h3 className="text-white font-bold text-lg md:text-xl">{category.name}</h3>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default CategoryCard;
