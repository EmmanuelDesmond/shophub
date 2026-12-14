# ShopHub - Full-Stack E-Commerce Website

A professional, full-featured e-commerce website built with React, TypeScript, Vite, and Node.js.

## 🚀 Features

### Frontend
- **Modern React Application** - Built with React 18, TypeScript, and Vite
- **Responsive Design** - Tailwind CSS for beautiful, mobile-first UI
- **State Management** - Zustand for efficient state management
- **Routing** - React Router for client-side navigation
- **Component Library** - Reusable UI components
- **Product Catalog** - Browse products by category, search, and filters
- **Shopping Cart** - Add/remove items, persistent cart storage
- **User Authentication** - Login, register, profile management
- **Wishlist** - Save favorite products
- **Order Management** - Place orders, view order history
- **Product Reviews** - Rate and review products

### Backend
- **RESTful API** - Express.js with comprehensive endpoints
- **Database** - Supabase Postgres
- **Authentication** - JWT-based auth with role management
- **Security** - Helmet, CORS, rate limiting, input validation
- **Product Management** - Full CRUD with search and filtering
- **Order Processing** - Complete order lifecycle
- **User Management** - Profiles, addresses, wishlist
- **Category System** - Hierarchical product categories
- **Review System** - Product reviews and ratings

## 🛠 Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Zustand
- React Router
- Axios/Fetch API

### Backend
- Node.js
- Express.js
- Supabase Postgres
- JWT
- bcryptjs
- Express Validator
- Helmet
- CORS

## 📁 Project Structure

```
Shop Hub/
├── backend/                 # Backend API
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── utils/          # Utility functions
│   │   └── config/         # Configuration
│   ├── server.js           # Main server file
│   ├── seeder.js          # Database seeder
│   └── package.json
├── src/                    # Frontend source
│   ├── components/         # Reusable components
│   ├── pages/             # Page components
│   ├── contexts/          # React contexts
│   ├── store/             # Zustand stores
│   ├── types/             # TypeScript types
│   ├── utils/             # Utility functions
│   └── mock/              # Mock data (for development)
├── public/                # Static assets
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v14+)
- Supabase project with a Postgres connection string
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment file:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. Set `DATABASE_URL` and `JWT_SECRET` in `backend/.env`; apply the schema migration with `npm run migrate` from the backend folder.

5. Seed the catalog with sample data:
   ```bash
   npm run seed
   ```

6. Start development server:
   ```bash
   npm run dev
   ```

Backend will run on `http://localhost:5000`

### Frontend Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create environment file:
   ```bash
   cp .env.example .env
   # Edit .env with your API URL
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

Frontend will run on `http://localhost:5173`

## 🔧 Configuration

### Backend Environment Variables
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@YOUR_SUPABASE_HOST:5432/postgres
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

### Frontend Environment Variables
```env
VITE_API_URL=http://localhost:5000/api
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Products
- `GET /api/products` - Get products (with filters)
- `GET /api/products/:id` - Get single product
- `GET /api/products/search` - Search products
- `POST /api/products/:id/reviews` - Add review

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get user orders
- `PUT /api/orders/:id/cancel` - Cancel order

### Users
- `GET /api/users/profile` - Get profile
- `POST /api/users/addresses` - Add address
- `GET /api/users/wishlist` - Get wishlist
- `POST /api/users/wishlist/:productId` - Add to wishlist

## 🔐 Authentication

The API uses JWT tokens for authentication. Include the token in requests:

```
Authorization: Bearer <token>
```

## 🗄 Database Models

- **User**: Authentication, profiles, addresses, wishlist
- **Product**: Product catalog with reviews and ratings
- **Order**: Order management and tracking
- **Category**: Product categorization

## 🚀 Deployment

### Backend Deployment
1. Create a Supabase Postgres project in Frankfurt.
2. Deploy the repository Blueprint in `render.yaml` to Render and provide Supabase's session-pooler `DATABASE_URL`.
3. Render generates `JWT_SECRET`; the same service serves both the storefront and API.
4. Add Cloudinary credentials in Render to enable durable product-image uploads.
5. In the Render Shell, run `npm run seed` from `backend/` for the sample catalog, then `npm run seed:admin` after setting unique `ADMIN_EMAIL` and `ADMIN_PASSWORD` values.

### Frontend Deployment
The frontend is included in the Render Docker service. For separate static hosting, build the application:
   ```bash
   npm run build
   ```
2. Deploy `dist` folder to hosting service (Vercel, Netlify, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For questions or issues, please open an issue on GitHub.

---

**Happy Shopping! 🛒**
npm run dev

# 4. Open in browser
# Navigate to http://localhost:5173
```

### Build for Production

```bash
npm run build
npm run preview
```

## 📁 Project Structure

```
ShopHub/
├── src/
│   ├── components/        # Reusable React components
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   ├── ProductCard.tsx
│   │   ├── CategoryCard.tsx
│   │   ├── ProductFilters.tsx
│   │   ├── Modal.tsx
│   │   ├── Button.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── NotFound.tsx
│   ├── pages/             # Page components
│   │   ├── Home.tsx
│   │   ├── Shop.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── Cart.tsx
│   │   ├── Checkout.tsx
│   │   ├── OrderConfirmation.tsx
│   │   └── Wishlist.tsx
│   ├── store/             # Zustand state management
│   │   └── index.ts
│   ├── types/             # TypeScript type definitions
│   │   └── index.ts
│   ├── utils/             # Utility functions
│   │   ├── constants.ts
│   │   └── helpers.ts
│   ├── mock/              # Mock data
│   │   └── data.ts
│   ├── styles/            # Global styles
│   ├── App.tsx            # Main App component
│   ├── main.tsx           # Entry point
│   └── index.css          # Global CSS
├── public/                # Static assets
├── .env.example           # Environment variables example
├── index.html             # HTML template
├── package.json           # Project dependencies
├── tsconfig.json          # TypeScript config
├── tailwind.config.ts     # Tailwind CSS config
├── vite.config.ts         # Vite config
└── README.md             # This file
```

## 🛠 Tech Stack

- **Frontend Framework**: React 18.2
- **Language**: TypeScript 5.2
- **Styling**: Tailwind CSS 3.3
- **Build Tool**: Vite 5.0
- **State Management**: Zustand 4.4
- **Routing**: React Router DOM 6.20
- **Animations**: Framer Motion 10.16
- **Icons**: React Icons 4.12
- **HTTP Client**: Axios 1.6
- **Notifications**: React Toastify 9.1
- **Date Handling**: date-fns 2.30

## 🎨 Design Features

### Color Scheme
- **Primary**: `#FF6B35` (Vibrant Orange)
- **Secondary**: `#004E89` (Deep Blue)
- **Accent**: `#F7931E` (Golden Yellow)
- **Success**: `#10B981` (Green)
- **Danger**: `#EF4444` (Red)
- **Warning**: `#F59E0B` (Amber)
- **Info**: `#3B82F6` (Blue)

### Responsive Breakpoints
- **XS**: 320px (Mobile phones)
- **SM**: 640px (Tablets)
- **MD**: 768px (Small laptops)
- **LG**: 1024px (Desktops)
- **XL**: 1280px (Large screens)
- **2XL**: 1536px (Ultra-wide screens)

## 📱 Pages & Routes

- `/` - Home page with featured products
- `/shop` - Product listing with filters
- `/product/:id` - Product detail page
- `/cart` - Shopping cart
- `/checkout` - Checkout process
- `/order-confirmation` - Order confirmation
- `/wishlist` - Saved items
- `/*` - 404 Not Found

## 🔧 Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run type-check   # Check TypeScript errors
npm run lint         # Run ESLint
```

## 💾 State Management

### Store Modules (Zustand)

1. **useCartStore**: Shopping cart management
   - Add/remove items
   - Update quantities
   - Calculate totals

2. **useUserStore**: User authentication
   - Login/logout
   - User profile updates
   - Persistent storage

3. **useProductStore**: Product data
   - Product listing
   - Search functionality
   - Filtered products

4. **useWishlistStore**: Wishlist management
   - Add/remove from wishlist
   - Retrieve wishlist products

5. **useFilterStore**: Product filtering
   - Price range
   - Categories
   - Sorting options
   - Rating filters

## 🚀 Deployment

### Deploy to Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

### Deploy to Netlify

```bash
npm run build
# Drag and drop 'dist' folder to Netlify
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "preview"]
```

## 🔐 Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:3000/api
VITE_STRIPE_KEY=your_stripe_public_key
```

## 📝 Features Roadmap

- [ ] User authentication system
- [ ] Product reviews and ratings system
- [ ] Advanced search with AI
- [ ] Real-time chat support
- [ ] Seller dashboard
- [ ] Admin panel
- [ ] Inventory management
- [ ] Analytics and reporting
- [ ] Mobile app (React Native)
- [ ] PWA support

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙋 Support

For support, email support@shophub.com or open an issue in the repository.

## 🎯 Performance Optimization Tips

1. **Code Splitting**: Routes are automatically code-split by Vite
2. **Image Optimization**: Use WebP format for images
3. **Lazy Loading**: Components load on demand using React Router
4. **Caching**: Implementation-ready for service workers (PWA)
5. **Tree Shaking**: Unused code is automatically removed during build

## 📊 SEO Ready

- Semantic HTML structure
- Open Graph meta tags ready
- XML sitemap support
- Mobile-first indexing
- Fast load times (Core Web Vitals optimized)

---

**ShopHub** - Built with ❤️ for Global Shoppers
