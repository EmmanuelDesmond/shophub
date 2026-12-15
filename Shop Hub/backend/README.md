# ShopHub Backend API

A comprehensive e-commerce backend built with Node.js, Express, and Supabase Postgres.

## Features

- **User Authentication & Authorization** - JWT-based auth with role management
- **Product Management** - Full CRUD operations with search, filtering, and reviews
- **Order Management** - Complete order lifecycle from creation to delivery
- **Category Management** - Hierarchical category system
- **User Profiles** - Address management, wishlist, order history
- **Security** - Helmet, rate limiting, input validation
- **Scalable Architecture** - MVC pattern with proper separation of concerns

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: Supabase Postgres with a JSONB-backed document repository
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Express Validator
- **Security**: Helmet, CORS, Rate Limiting
- **Password Hashing**: bcryptjs

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- A Supabase project with a Postgres connection string
- npm or yarn

### Installation

1. Clone the repository
2. Navigate to the backend directory
3. Install dependencies:
   ```bash
   npm install
   ```

4. Create a `.env` file in the backend directory and set `DATABASE_URL` to the Supabase Postgres connection string. Never expose it in the frontend.
   ```env
   NODE_ENV=development
   PORT=5000
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@YOUR_SUPABASE_HOST:5432/postgres
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRE=7d
   FRONTEND_URL=http://localhost:5173
   GOOGLE_CLIENT_ID=your-google-oauth-web-client-id
   PAYSTACK_PUBLIC_KEY=your-paystack-public-key
   PAYSTACK_SECRET_KEY=your-paystack-secret-key
   EMAIL_USER=your-smtp-user@example.com
   EMAIL_PASS=your-smtp-password
   EMAIL_HOST=smtp.example.com
   EMAIL_PORT=465
   EMAIL_SECURE=true
   EMAIL_FROM="ShopHub <no-reply@example.com>"
   ADMIN_EMAIL=orders@example.com
   ```

   Configure Google Identity Services with a Web application OAuth client. Add the development origin (`http://localhost:5173`) and your production site origin to its authorized JavaScript origins, then set the same `GOOGLE_CLIENT_ID` in the backend environment. The client secret is not used by this ID-token flow.

   Email notifications require valid SMTP credentials in `EMAIL_USER` and `EMAIL_PASS`. `ADMIN_EMAIL` receives new-order alerts. Password-reset emails use `FRONTEND_URL`, or Render's `RENDER_EXTERNAL_URL` when the frontend and backend share one service.

5. Apply the checked-in schema migration:
   ```bash
   npm run migrate
   ```

6. (Optional) Seed the catalog with sample products and categories:
   ```bash
   npm run seed
   ```

7. Create the first admin using your own credentials:
   ```bash
   npm run seed:admin
   ```
   Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in the environment first. The sample catalog seed does not create demo accounts.

8. Start the development server:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:5000` and also applies the schema migration on startup.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/google/config` and `POST /api/auth/google` - Configure and complete Google sign-in
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout

### Products
- `GET /api/products` - Get all products (with filtering/pagination)
- `GET /api/products/:id` - Get single product
- `GET /api/products/featured` - Get featured products
- `GET /api/products/category/:category` - Get products by category
- `GET /api/products/search` - Search products
- `GET /api/products/:id/reviews` - Get product reviews
- `POST /api/products/:id/reviews` - Add product review

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/addresses` - Get user addresses
- `POST /api/users/addresses` - Add address
- `PUT /api/users/addresses/:addressId` - Update address
- `DELETE /api/users/addresses/:addressId` - Delete address
- `GET /api/users/wishlist` - Get wishlist
- `POST /api/users/wishlist/:productId` - Add to wishlist
- `DELETE /api/users/wishlist/:productId` - Remove from wishlist
- `GET /api/users/orders` - Get user orders

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get single order
- `PUT /api/orders/:id/cancel` - Cancel order
- `GET /api/orders/admin/all` - Get all orders (Admin)
- `PUT /api/orders/:id/status` - Update order status (Admin)

### Paystack
- `POST /api/paystack/initialize` - Initialize Paystack payment
- `POST /api/paystack/verify` - Verify Paystack payment and create order

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get single category
- `GET /api/categories/with-subcategories` - Get categories with subcategories
- `POST /api/categories` - Create category (Admin)
- `PUT /api/categories/:id` - Update category (Admin)
- `DELETE /api/categories/:id` - Delete category (Admin)

## Data Models

### User
- name, email, password (hashed), phone, avatar
- addresses (array), wishlist (array), orders (virtual)
- role (user/admin), isActive, emailVerified, lastLogin

### Product
- name, description, price, originalPrice, discount
- category, images, stock, seller, brand, tags
- specifications (map), weight, dimensions
- badge, isActive, reviews, rating, reviewCount, soldCount

### Order
- user, items (array), status, totalAmount
- shippingAddress, billingAddress, paymentMethod, paymentStatus
- trackingNumber, estimatedDelivery, deliveredAt

### Category
- name, slug, description, icon, image
- subcategories (array), parentCategory, isActive, sortOrder

## Authentication

The API uses JWT (JSON Web Token) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error messages"] // for validation errors
}
```

## Development

### Available Scripts

- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm run migrate` - Apply the Supabase Postgres schema
- `npm run seed` - Seed database with sample data
- `npm run seed:admin` - Create or reset the admin account from environment credentials
- `npm run destroy` - Remove all data from database

### Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route handlers
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   ├── middleware/     # Custom middleware
│   ├── utils/          # Utility functions
│   └── config/         # Configuration files
├── server.js           # Main server file
├── seeder.js          # Database seeder
├── package.json
├── .env               # Environment variables
└── README.md
```

## Deployment

1. Set `NODE_ENV=production` in environment
2. Create the Supabase project in Frankfurt and set `DATABASE_URL` to its Postgres session-pooler connection string
3. Set strong `JWT_SECRET`
4. Configure proper CORS settings
5. Add Cloudinary credentials for durable product uploads
6. Deploy from the repository Blueprint (`render.yaml`); it builds the Dockerfile and serves the storefront and API from one service.

## License

This project is licensed under the MIT License.