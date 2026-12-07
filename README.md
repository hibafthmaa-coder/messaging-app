# Messaging App

A full-stack messaging application built as part of The Odin Project NodeJS curriculum.

Users can register, log in, customize their profiles, find other users, create private conversations, and send messages.

## Features

- User registration and login
- Password hashing with bcrypt
- JWT authentication
- Protected API routes
- View and update user profiles
- Browse registered users
- Create private conversations
- Send and retrieve messages
- Responsive React interface

## Tech Stack

### Frontend
- React
- Vite
- CSS
- React Router DOM (installed)

### Backend
- Node.js
- Express
- PostgreSQL
- Prisma ORM
- JWT
- bcryptjs

## Project Structure

```text
messaging-app/
├── backend/
│   ├── controllers/
│   ├── lib/
│   ├── middleware/
│   ├── prisma/
│   ├── routes/
│   ├── app.js
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   └── index.html
├── .gitignore
└── README.md