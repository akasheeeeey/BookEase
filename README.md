# BookEase – Appointment Management SaaS

**Simplify Scheduling. Manage Time. Grow Business.**

BookEase is a professional appointment management SaaS platform designed to help businesses manage appointments through a modern dashboard.

It provides appointment scheduling, booking management, status tracking and business performance insights through a responsive web interface.

## Screenshots

### Login Page
![BookEase Login](screenshots/login.png)

### Admin Dashboard
![BookEase Dashboard](screenshots/dashboard.png)

### Appointment Management
![BookEase Appointments](screenshots/appointments.png)

### Create New Appointment
![BookEase New Appointment](screenshots/new-appointment.png)

## Features

- User registration and login.
- Secure password hashing and session management.
- Business admin dashboard.
- Appointment creation, editing and deletion.
- Appointment status management.
- Appointment search and filtering.
- Appointment conflict prevention.
- Staff-based appointment access.
- Dashboard statistics and revenue overview.
- Responsive user interface.
- MySQL database integration.

## Technology Stack

- Next.js
- React
- TypeScript
- Prisma ORM
- MySQL
- Tailwind CSS
- Zod

## Project Structure

```text
BookEase/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── public/
├── screenshots/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── lib/
│   ├── server/
│   └── types/
├── docs/
├── tests/
├── .env.example
├── .gitignore
├── AGENTS.md
├── DEVELOPMENT_PLAN.md
├── PROJECT_STATUS.md
├── README.md
└── package.json
```

## Requirements

Before running BookEase, install:

- Node.js 22 or later
- npm 10 or later
- MySQL 8 or later
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/BookEase.git
cd BookEase
```

Replace `YOUR-USERNAME` with your GitHub username.

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file by copying `.env.example`.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the database connection settings in `.env` with your own MySQL credentials.

Configure:

- `DATABASE_URL`
- `SHADOW_DATABASE_URL`
- `APP_URL`
- `NODE_ENV`

Never publish your `.env` file.

### 4. Create the Database

Create the required MySQL databases and configure the database URLs.

### 5. Run Database Migrations

```bash
npm run db:migrate
```

### 6. Generate Prisma Client

```bash
npm run db:generate
```

### 7. Seed Demo Data

```bash
npm run db:seed
```

### 8. Start the Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

## Demo Account

The project includes fictional demo account credentials documented in the application README/setup.

These credentials are intended only for demonstration and must never be reused in production.

## Security

- Environment files are excluded through `.gitignore`.
- Database credentials must be configured locally.
- `.env.example` contains placeholders only.
- Never upload passwords, API keys, private keys or other sensitive information.

## Project Status

The current MVP focuses on:

- Authentication
- Admin Dashboard
- Appointment Management
- Database integration
- Final testing and polishing

Additional modules such as Calendar, Staff Management, Customer Management, Analytics and Settings are planned for future development.

## Future Enhancements

- Dedicated calendar management.
- Customer management dashboard.
- Staff management.
- Advanced analytics.
- Business settings.
- Notification and reminder integration.

## License

This project is currently provided without an open-source license.
