# NovelHook-Online-Bookstore
A full-stack online bookstore built with the MERN stack, featuring genre-based book browsing, search, authentication, cart, secure payments, and admin management.
# 📚 NovelHook - Online Bookstore

NovelHook is a full-stack online bookstore developed as a BCA major project using the MERN stack. The platform is designed to provide users with a simple, focused, and user-friendly experience for discovering, browsing, and purchasing books online.

Unlike general-purpose e-commerce platforms, NovelHook focuses specifically on books and provides features such as genre-based browsing, search and filtering, user authentication, cart and checkout, secure payment integration, and an admin dashboard for managing books, users, and orders.

## 🚀 Features

### User Features

- User registration and login
- JWT-based authentication
- Browse books by genre and category
- Search and filter books
- View book details
- Add books to cart
- Checkout and online payment
- View order history
- Responsive user interface
- Light/Dark mode

### Admin Features

- Admin dashboard
- Add, update, and delete books
- Manage book inventory
- Manage registered users
- Manage orders and transactions
- CRUD operations for book listings
- Dashboard-based management

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express.js
- RESTful APIs

### Database
- MongoDB
- Mongoose

### Authentication & Security
- JWT
- bcrypt

### Payment Integration
- Razorpay / Stripe

### Development & Testing Tools
- Visual Studio Code
- Git & GitHub
- Postman
- MongoDB Compass
- Jest

## 🏗️ System Architecture

NovelHook follows a client-server architecture using RESTful APIs.

```text
User
  │
  ▼
React.js + Tailwind CSS
  │
  ▼
Node.js + Express.js
  │
  ▼
RESTful APIs
  │
  ▼
MongoDB + Mongoose
  │
  ▼
Orders / Users / Books
