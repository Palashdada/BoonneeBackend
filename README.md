# Boonnee Backend API

A production-ready Node.js backend API built with Express, MongoDB (Mongoose), and JWT authentication.

## Features

- ✅ Express server with JSON parsing
- ✅ CORS enabled (configurable)
- ✅ MongoDB connection using Mongoose
- ✅ JWT-based authentication
- ✅ Role-based authorization (ADMIN, VENDOR, CUSTOMER)
- ✅ Password hashing with bcrypt
- ✅ Centralized error handling
- ✅ Health check endpoint
- ✅ Multi-vendor marketplace system
- ✅ Store management (one vendor = one store)
- ✅ Category management with parent-child structure
- ✅ Product management with approval workflow
- ✅ Product search and filtering

## Project Structure

```
back-end/
├── src/
│   ├── server.js              # Server bootstrap
│   ├── app.js                 # Express app configuration
│   ├── config/
│   │   ├── db.js              # MongoDB connection
│   │   └── env.js             # Environment configuration
│   ├── middlewares/
│   │   ├── auth.js            # JWT protect + role authorize
│   │   └── error.js          # Error handling
│   ├── utils/
│   │   ├── jwt.js             # JWT sign & verify helpers
│   │   └── slug.js            # Slug generation utility
│   ├── models/
│   │   ├── User.js            # User model
│   │   ├── Store.js           # Store model
│   │   ├── Category.js        # Category model
│   │   └── Product.js         # Product model
│   ├── controllers/
│   │   ├── auth.controller.js # Auth controller
│   │   ├── store.controller.js # Store controller
│   │   ├── category.controller.js # Category controller
│   │   └── product.controller.js # Product controller
│   └── routes/
│       ├── auth.routes.js     # Auth routes
│       ├── vendor.routes.js  # Vendor routes (store, products)
│       ├── admin.routes.js   # Admin routes (categories, products)
│       ├── category.routes.js # Public category routes
│       └── product.routes.js # Public product routes
├── .env.example               # Environment variables template
├── package.json
└── README.md
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/boonnee
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000

# SSLCommerz Configuration (for payment integration)
SSLCZ_STORE_ID=your-store-id
SSLCZ_STORE_PASSWD=your-store-password
SSLCZ_IS_LIVE=false
BACKEND_BASE_URL=http://localhost:5000
FRONTEND_BASE_URL=http://localhost:5173

# Commission Configuration
COMMISSION_PCT=5
```

### 3. Start MongoDB

Make sure MongoDB is running on your system. If using a local installation:

```bash
# Windows (if MongoDB is installed as a service, it should start automatically)
# Or start manually:
mongod
```

### 4. Run the Server

**Development mode (with nodemon):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:5000` (or your configured PORT).

## API Endpoints

### Health Check

- **GET** `/health`
  - Returns: `{ ok: true }`

### Authentication

#### Register User
- **POST** `/auth/register`
  - Body:
    ```json
    {
      "name": "John Doe",
      "email": "john@example.com",
      "password": "password123"
    }
    ```
  - Response:
    ```json
    {
      "success": true,
      "message": "User registered successfully",
      "token": "jwt-token-here",
      "user": {
        "id": "user-id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "CUSTOMER"
      }
    }
    ```

#### Login
- **POST** `/auth/login`
  - Body:
    ```json
    {
      "email": "john@example.com",
      "password": "password123"
    }
    ```
  - Response:
    ```json
    {
      "success": true,
      "message": "Login successful",
      "token": "jwt-token-here",
      "user": {
        "id": "user-id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "CUSTOMER"
      }
    }
    ```

#### Get Current User (Protected)
- **GET** `/auth/me`
  - Headers: `Authorization: Bearer <token>`
  - Response:
    ```json
    {
      "success": true,
      "user": {
        "id": "user-id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "CUSTOMER"
      }
    }
    ```

## Testing with Postman

### 1. Health Check

1. Create a new GET request
2. URL: `http://localhost:5000/health`
3. Send request
4. Expected response: `{ "ok": true }`

### 2. Register a New User

1. Create a new POST request
2. URL: `http://localhost:5000/auth/register`
3. Go to **Body** tab → Select **raw** → Choose **JSON**
4. Enter:
   ```json
   {
     "name": "John Doe",
     "email": "john@example.com",
     "password": "password123"
   }
   ```
5. Send request
6. Copy the `token` from the response

### 3. Login

1. Create a new POST request
2. URL: `http://localhost:5000/auth/login`
3. Go to **Body** tab → Select **raw** → Choose **JSON**
4. Enter:
   ```json
   {
     "email": "john@example.com",
     "password": "password123"
   }
   ```
5. Send request
6. Copy the `token` from the response

### 4. Get Current User (Protected Route)

1. Create a new GET request
2. URL: `http://localhost:5000/auth/me`
3. Go to **Headers** tab
4. Add header:
   - Key: `Authorization`
   - Value: `Bearer <your-token-here>`
5. Send request
6. You should receive the user information

### 5. Test Error Cases

**Invalid credentials:**
- POST `/auth/login` with wrong email/password
- Expected: `401 Unauthorized`

**Missing token:**
- GET `/auth/me` without Authorization header
- Expected: `401 Unauthorized`

**Invalid token:**
- GET `/auth/me` with invalid token
- Expected: `401 Unauthorized`

## Store Management (Vendor)

### Create Store
- **POST** `/vendor/store`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body:
    ```json
    {
      "name": "My Store",
      "address": "123 Main St",
      "phone": "1234567890",
      "logo": "https://example.com/logo.png"
    }
    ```
  - **Note:** One vendor can have only one store

### Get My Store
- **GET** `/vendor/store`
  - Headers: `Authorization: Bearer <vendor-token>`

### Update Store
- **PATCH** `/vendor/store`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body: (any fields to update)

## Category Management (Admin)

### Create Category
- **POST** `/admin/categories`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body:
    ```json
    {
      "name": "Electronics",
      "parentId": null
    }
    ```

### Update Category
- **PATCH** `/admin/categories/:id`
  - Headers: `Authorization: Bearer <admin-token>`

### Delete Category (Soft Delete)
- **DELETE** `/admin/categories/:id`
  - Headers: `Authorization: Bearer <admin-token>`

### Get Categories (Public)
- **GET** `/categories`
  - Returns active categories with parent-child structure

## Product Management

### Vendor: Create Product
- **POST** `/vendor/products`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body:
    ```json
    {
      "title": "iPhone 15 Pro",
      "description": "Latest iPhone with advanced features",
      "price": 999.99,
      "discount": 10,
      "stock": 50,
      "images": ["https://example.com/image1.jpg"],
      "categoryId": "category-id-here",
      "storeId": "store-id-here"
    }
    ```
  - **Note:** Product status defaults to PENDING (requires admin approval)

### Vendor: Get My Products
- **GET** `/vendor/products?page=1&limit=10&status=PENDING`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Query params: `page`, `limit`, `status` (optional)

### Vendor: Update Product
- **PATCH** `/vendor/products/:id`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body: (any fields to update)
  - **Note:** Updating an APPROVED product sets it back to PENDING

### Vendor: Delete Product (Soft Delete)
- **DELETE** `/vendor/products/:id`
  - Headers: `Authorization: Bearer <vendor-token>`

### Admin: Get Products by Status
- **GET** `/admin/products?status=PENDING&page=1&limit=10`
  - Headers: `Authorization: Bearer <admin-token>`
  - Query params: `status` (PENDING, APPROVED, REJECTED), `page`, `limit`

### Admin: Approve Product
- **PATCH** `/admin/products/:id/approve`
  - Headers: `Authorization: Bearer <admin-token>`

### Admin: Reject Product
- **PATCH** `/admin/products/:id/reject`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body (optional):
    ```json
    {
      "reason": "Product does not meet quality standards"
    }
    ```

### Public: Get Products (with filters)
- **GET** `/products?q=iphone&category=category-id&minPrice=100&maxPrice=1000&sort=price-asc&page=1&limit=12`
  - Query params:
    - `q` - Search term (title/description)
    - `category` - Filter by category ID
    - `minPrice` - Minimum price
    - `maxPrice` - Maximum price
    - `sort` - Sort option: `price-asc`, `price-desc`, `newest`, `oldest`
    - `page` - Page number
    - `limit` - Items per page

### Public: Get Product by Slug
- **GET** `/products/:slug`
  - Example: `GET /products/iphone-15-pro`

## Order Management

### Customer: Checkout (Create Order)
- **POST** `/orders/checkout`
  - Headers: `Authorization: Bearer <customer-token>`
  - Body:
    ```json
    {
      "items": [
        {
          "productId": "product-id-1",
          "qty": 2
        },
        {
          "productId": "product-id-2",
          "qty": 1
        }
      ],
      "shippingAddress": {
        "name": "John Doe",
        "phone": "1234567890",
        "address": "123 Main Street",
        "city": "Dhaka",
        "area": "Gulshan"
      },
      "paymentMethod": "COD",
      "shippingFee": 50
    }
    ```
  - **Note:** 
    - Validates products (must be APPROVED and isActive)
    - Checks stock availability
    - Decrements stock automatically
    - Creates order with product snapshots
    - Generates unique order code (BOON-YYYYMMDD-XXXX)

### Customer: Get My Orders
- **GET** `/orders?page=1&limit=10&status=PENDING`
  - Headers: `Authorization: Bearer <customer-token>`
  - Query params: `page`, `limit`, `status` (optional)

### Customer: Get Order Details
- **GET** `/orders/:orderCode`
  - Headers: `Authorization: Bearer <customer-token>`
  - Example: `GET /orders/BOON-20241215-1234`
  - **Note:** Only order owner can view

### Vendor: Get My Orders
- **GET** `/vendor/orders?page=1&limit=10`
  - Headers: `Authorization: Bearer <vendor-token>`
  - **Note:** Returns only items belonging to the vendor (multi-vendor split)

### Vendor: Update Item Status
- **PATCH** `/vendor/orders/:orderCode/items/:itemId/status`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body:
    ```json
    {
      "itemStatus": "CONFIRMED"
    }
    ```
  - Valid statuses: `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`
  - **Note:** Vendor can only update their own items

### Admin: Get All Orders
- **GET** `/admin/orders?page=1&limit=10&status=PENDING&paymentStatus=UNPAID`
  - Headers: `Authorization: Bearer <admin-token>`
  - Query params: `page`, `limit`, `status`, `paymentStatus` (optional)

### Admin: Update Order Status
- **PATCH** `/admin/orders/:orderCode/status`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body:
    ```json
    {
      "status": "CONFIRMED"
    }
    ```
  - Valid statuses: `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`

## Payment Integration (SSLCommerz)

### Setup

1. **Environment Variables:**
   Add to your `.env` file:
   ```env
   SSLCZ_STORE_ID=your-store-id
   SSLCZ_STORE_PASSWD=your-store-password
   SSLCZ_IS_LIVE=false
   BACKEND_BASE_URL=http://localhost:5000
   FRONTEND_BASE_URL=http://localhost:5173
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```
   The `sslcommerz-lts` package is already included.

### Customer: Initialize Payment
- **POST** `/payments/sslcommerz/init`
  - Headers: `Authorization: Bearer <customer-token>`
  - Body:
    ```json
    {
      "orderCode": "BOON-20241215-1234"
    }
    ```
  - Response:
    ```json
    {
      "success": true,
      "message": "Payment session initialized",
      "GatewayPageURL": "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?sessionkey=...",
      "tranId": "BOON-20241215-1234-1234567890-123"
    }
    ```
  - **Requirements:**
    - Order must belong to the customer
    - Order must be UNPAID
    - Order paymentMethod must be ONLINE
    - Order must not have an existing transaction

### Payment Callbacks (Public)

These routes are called by SSLCommerz and redirect to your frontend:

- **POST/GET** `/payments/sslcommerz/success`
  - Called when payment is successful
  - Validates payment with SSLCommerz
  - Updates order: `paymentStatus=PAID`, `status=CONFIRMED`, all `itemStatus=CONFIRMED`
  - Redirects to: `${FRONTEND_BASE_URL}/payment/success?orderCode=...`

- **POST/GET** `/payments/sslcommerz/fail`
  - Called when payment fails
  - Redirects to: `${FRONTEND_BASE_URL}/payment/failed`

- **POST/GET** `/payments/sslcommerz/cancel`
  - Called when payment is cancelled
  - Redirects to: `${FRONTEND_BASE_URL}/payment/cancelled`

- **POST** `/payments/sslcommerz/ipn`
  - Server-to-server callback (Instant Payment Notification)
  - Validates payment and updates order
  - Returns JSON response

### Payment Flow

1. **Customer creates order with `paymentMethod: "ONLINE"`**
   ```json
   {
     "items": [...],
     "shippingAddress": {...},
     "paymentMethod": "ONLINE",
     "shippingFee": 50
   }
   ```

2. **Customer initiates payment:**
   ```bash
   POST /payments/sslcommerz/init
   Body: { "orderCode": "BOON-20241215-1234" }
   ```

3. **Frontend redirects user to `GatewayPageURL`**

4. **User completes payment on SSLCommerz**

5. **SSLCommerz redirects to success/fail/cancel callbacks**

6. **On success/IPN:**
   - Payment is validated with SSLCommerz
   - Order is updated: `paymentStatus=PAID`, `status=CONFIRMED`
   - All items are set to `itemStatus=CONFIRMED`

## Testing Examples

### Using cURL

**Create Product (Vendor):**
```bash
curl -X POST http://localhost:5000/vendor/products \
  -H "Authorization: Bearer YOUR_VENDOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "iPhone 15 Pro",
    "description": "Latest iPhone",
    "price": 999.99,
    "discount": 10,
    "stock": 50,
    "images": ["https://example.com/image.jpg"],
    "categoryId": "CATEGORY_ID",
    "storeId": "STORE_ID"
  }'
```

**Approve Product (Admin):**
```bash
curl -X PATCH http://localhost:5000/admin/products/PRODUCT_ID/approve \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Search Products (Public):**
```bash
curl "http://localhost:5000/products?q=iphone&minPrice=500&maxPrice=1500&sort=price-asc"
```

**Checkout (Create Order):**
```bash
curl -X POST http://localhost:5000/orders/checkout \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"productId": "PRODUCT_ID_1", "qty": 2},
      {"productId": "PRODUCT_ID_2", "qty": 1}
    ],
    "shippingAddress": {
      "name": "John Doe",
      "phone": "1234567890",
      "address": "123 Main St",
      "city": "Dhaka"
    },
    "paymentMethod": "COD",
    "shippingFee": 50
  }'
```

**Get Vendor Orders:**
```bash
curl http://localhost:5000/vendor/orders \
  -H "Authorization: Bearer YOUR_VENDOR_TOKEN"
```

**Update Item Status (Vendor):**
```bash
curl -X PATCH http://localhost:5000/vendor/orders/BOON-20241215-1234/items/ITEM_ID/status \
  -H "Authorization: Bearer YOUR_VENDOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"itemStatus": "SHIPPED"}'
```

**Initialize Payment (Customer):**
```bash
curl -X POST http://localhost:5000/payments/sslcommerz/init \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"orderCode": "BOON-20241215-1234"}'
```

**Get Vendor Wallet:**
```bash
curl http://localhost:5000/vendor/wallet \
  -H "Authorization: Bearer YOUR_VENDOR_TOKEN"
```

**Create Payout Request:**
```bash
curl -X POST http://localhost:5000/vendor/payouts \
  -H "Authorization: Bearer YOUR_VENDOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000,
    "method": "BKASH",
    "accountInfo": {"accountNumber": "01712345678"}
  }'
```

**Approve Payout (Admin):**
```bash
curl -X PATCH http://localhost:5000/admin/payouts/PAYOUT_ID/approve \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Using Postman

1. **Create Product:**
   - Method: POST
   - URL: `http://localhost:5000/vendor/products`
   - Headers: `Authorization: Bearer <vendor-token>`
   - Body (JSON):
     ```json
     {
       "title": "Samsung Galaxy S24",
       "description": "Flagship smartphone",
       "price": 899.99,
       "discount": 5,
       "stock": 30,
       "images": ["https://example.com/galaxy.jpg"],
       "categoryId": "your-category-id",
       "storeId": "your-store-id"
     }
     ```

2. **List Pending Products (Admin):**
   - Method: GET
   - URL: `http://localhost:5000/admin/products?status=PENDING`
   - Headers: `Authorization: Bearer <admin-token>`

3. **Search Products (Public):**
   - Method: GET
   - URL: `http://localhost:5000/products?q=laptop&category=CATEGORY_ID&minPrice=500&sort=newest`

4. **Checkout (Create Order):**
   - Method: POST
   - URL: `http://localhost:5000/orders/checkout`
   - Headers: `Authorization: Bearer <customer-token>`
   - Body (JSON):
     ```json
     {
       "items": [
         {"productId": "product-id-1", "qty": 2},
         {"productId": "product-id-2", "qty": 1}
       ],
       "shippingAddress": {
         "name": "John Doe",
         "phone": "1234567890",
         "address": "123 Main Street",
         "city": "Dhaka",
         "area": "Gulshan"
       },
       "paymentMethod": "COD",
       "shippingFee": 50
     }
     ```

5. **Get My Orders (Customer):**
   - Method: GET
   - URL: `http://localhost:5000/orders?page=1&limit=10`
   - Headers: `Authorization: Bearer <customer-token>`

6. **Get Vendor Orders:**
   - Method: GET
   - URL: `http://localhost:5000/vendor/orders`
   - Headers: `Authorization: Bearer <vendor-token>`
   - **Note:** Only shows items belonging to the vendor

7. **Update Item Status (Vendor):**
   - Method: PATCH
   - URL: `http://localhost:5000/vendor/orders/BOON-20241215-1234/items/ITEM_ID/status`
   - Headers: `Authorization: Bearer <vendor-token>`
   - Body (JSON):
     ```json
     {
       "itemStatus": "SHIPPED"
     }
     ```

8. **Get All Orders (Admin):**
   - Method: GET
   - URL: `http://localhost:5000/admin/orders?status=PENDING`
   - Headers: `Authorization: Bearer <admin-token>`

9. **Initialize Payment (Customer):**
   - Method: POST
   - URL: `http://localhost:5000/payments/sslcommerz/init`
   - Headers: `Authorization: Bearer <customer-token>`
   - Body (JSON):
     ```json
     {
       "orderCode": "BOON-20241215-1234"
     }
     ```
   - **Note:** 
     - Order must have `paymentMethod: "ONLINE"`
     - Order must be `UNPAID`
     - Response contains `GatewayPageURL` - redirect user to this URL

10. **Test Payment Flow:**
    - Create order with `paymentMethod: "ONLINE"`
    - Call `/payments/sslcommerz/init` with order code
    - Copy `GatewayPageURL` from response
    - In sandbox mode, use test cards from SSLCommerz documentation
    - After payment, user is redirected to success/fail/cancel URLs

## Wallet & Commission System

### Commission Calculation

When an order payment status becomes `PAID`, the system automatically:
- Calculates commission for each item: `commissionAmount = (itemTotal * commissionPct) / 100`
- Calculates vendor net amount: `vendorNetAmount = itemTotal - commissionAmount`
- Credits vendor wallet with `vendorNetAmount`
- Creates ledger entries for tracking

**Default Commission:** 5% (configurable via `COMMISSION_PCT` environment variable)

### Vendor: Get Wallet
- **GET** `/vendor/wallet`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Returns: `{ balance, totalEarned, totalPaidOut }`

### Vendor: Get Wallet Ledger
- **GET** `/vendor/ledger?page=1&limit=20&type=SALE_CREDIT`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Query params: `page`, `limit`, `type` (optional: SALE_CREDIT, COMMISSION_DEBIT, PAYOUT_DEBIT, REFUND_DEBIT)
  - Returns paginated ledger entries

### Vendor: Create Payout Request
- **POST** `/vendor/payouts`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Body:
    ```json
    {
      "amount": 1000,
      "method": "BKASH",
      "accountInfo": {
        "accountNumber": "01712345678",
        "accountName": "John Doe"
      }
    }
    ```
  - **Note:** Amount cannot exceed wallet balance
  - Valid methods: `BKASH`, `NAGAD`, `BANK`

### Vendor: Get My Payout Requests
- **GET** `/vendor/payouts?page=1&limit=10&status=PENDING`
  - Headers: `Authorization: Bearer <vendor-token>`
  - Query params: `page`, `limit`, `status` (optional)

### Admin: Get All Payout Requests
- **GET** `/admin/payouts?status=PENDING&page=1&limit=10`
  - Headers: `Authorization: Bearer <admin-token>`
  - Query params: `page`, `limit`, `status` (optional)

### Admin: Approve Payout Request
- **PATCH** `/admin/payouts/:id/approve`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body (optional):
    ```json
    {
      "adminNote": "Approved for processing"
    }
    ```

### Admin: Reject Payout Request
- **PATCH** `/admin/payouts/:id/reject`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body (optional):
    ```json
    {
      "adminNote": "Insufficient documentation"
    }
    ```

### Admin: Mark Payout as Paid
- **PATCH** `/admin/payouts/:id/paid`
  - Headers: `Authorization: Bearer <admin-token>`
  - Body (optional):
    ```json
    {
      "adminNote": "Payment processed via bKash"
    }
    ```
  - **Note:** 
    - Payout must be `APPROVED` before marking as `PAID`
    - Deducts amount from vendor wallet
    - Creates `PAYOUT_DEBIT` ledger entry
    - Updates `totalPaidOut` in wallet

### Testing Wallet & Payout Flow

1. **Create and pay for an order:**
   ```bash
   # Create order with ONLINE payment
   POST /orders/checkout
   # Complete payment via SSLCommerz
   # Wallet is automatically credited when payment is validated
   ```

2. **Check vendor wallet:**
   ```bash
   GET /vendor/wallet
   # Should show balance = vendorNetAmount from order items
   ```

3. **View ledger:**
   ```bash
   GET /vendor/ledger
   # Should show SALE_CREDIT and COMMISSION_DEBIT entries
   ```

4. **Create payout request:**
   ```bash
   POST /vendor/payouts
   Body: {
     "amount": 500,
     "method": "BKASH",
     "accountInfo": {"accountNumber": "01712345678"}
   }
   ```

5. **Admin approves payout:**
   ```bash
   PATCH /admin/payouts/:id/approve
   ```

6. **Admin marks as paid:**
   ```bash
   PATCH /admin/payouts/:id/paid
   # Wallet balance is deducted
   ```

## User Roles

The system supports three roles:
- **CUSTOMER** (default) - Regular users
- **VENDOR** - Vendor users
- **ADMIN** - Administrator users

To create users with different roles, you can modify the User model or create them directly in the database. The registration endpoint defaults to CUSTOMER.

## Middleware Usage

### Protect Routes

Use the `protect` middleware to require authentication:

```javascript
const { protect } = require('./middlewares/auth');

router.get('/protected-route', protect, controller);
```

### Authorize by Role

Use the `authorize` middleware to restrict access by role:

```javascript
const { protect, authorize } = require('./middlewares/auth');

// Only ADMIN can access
router.get('/admin-only', protect, authorize('ADMIN'), controller);

// ADMIN or VENDOR can access
router.get('/admin-vendor', protect, authorize('ADMIN', 'VENDOR'), controller);
```

## Error Handling

The API uses centralized error handling:
- Returns appropriate HTTP status codes
- Provides clear error messages
- Includes stack trace in development mode

## Security Notes

- Passwords are hashed using bcrypt (salt rounds: 12)
- JWT tokens are used for authentication
- Passwords are excluded from user queries by default
- CORS is configured to restrict origins
- Input validation is performed on registration and login

## License

ISC

