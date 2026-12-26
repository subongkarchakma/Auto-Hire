# Auto-Hire

Auto-Hire is a full-stack vehicle rental platform that connects
customers with vehicle owners. It provides a centralized system
for discovering vehicles, managing rental bookings, and
administering the platform through role-based dashboards.

## Live Demo

[Visit Auto-Hire](YOUR_LIVE_URL)

## Project Purpose

Auto-Hire was developed to demonstrate a complete vehicle rental
workflow, from vehicle discovery and booking to owner approval,
simulated payments, and platform administration.

The project focuses on a clean user experience, secure
authentication, role-based authorization, and maintainable
full-stack architecture.

## Key Features

### Customer

- Browse the vehicle catalogue and view vehicle details.
- Create rental bookings.
- Track booking status and rental history.
- Cancel eligible bookings.
- Complete simulated payment workflows.

### Vehicle Owner

- View owned vehicles.
- Review rental requests for owned vehicles.
- Approve or reject eligible rental requests.
- Manage rental activity through a dedicated dashboard.

### Administrator

- View platform overview and statistics.
- View and filter registered users by role.
- View all vehicles across the platform.
- Manage vehicle availability.
- View all rental bookings.

### Authentication and Authorization

- Email and password authentication with Better Auth.
- Role-based access for customers, owners, and admins.
- Protected dashboard routes.
- JWT verification on the Express backend.
- Server-side API communication through Next.js BFF routes.

## Technology Stack

| Category | Technologies |
| --- | --- |
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express.js, JavaScript |
| Database | MongoDB |
| Authentication | Better Auth, JWT |
| UI Components | shadcn/ui, HeroUI, Base UI |
| Styling | Tailwind CSS |
| Animation | Framer Motion, tw-animate-css |
| Icons | Lucide React |
| Version Control | Git, GitHub |

## NPM Packages

### Frontend

| Package | Purpose |
| --- | --- |
| `next` | React framework and App Router |
| `react`, `react-dom` | User interface and rendering |
| `better-auth` | Authentication and session management |
| `@better-auth/mongo-adapter` | Better Auth MongoDB integration |
| `mongodb` | MongoDB database access |
| `@base-ui/react` | Accessible UI primitives |
| `@heroui/react`, `@heroui/styles` | UI components and styling |
| `shadcn` | Component tooling |
| `tailwindcss` | Utility-first CSS |
| `framer-motion` | UI animations and transitions |
| `tw-animate-css` | Tailwind CSS animation utilities |
| `lucide-react` | Icon library |
| `next-themes` | Theme management |
| `sonner` | Toast notifications |
| `class-variance-authority` | Component style variants |
| `cn` | Class name composition |

### Development Tools

| Package | Purpose |
| --- | --- |
| `typescript` | Static type checking |
| `eslint`, `eslint-config-next` | Code linting |
| `prettier` | Code formatting |
| `prettier-plugin-tailwindcss` | Tailwind class sorting |
| `@tailwindcss/postcss` | Tailwind PostCSS integration |
| `@gravity-ui/icons` | Additional icons |
| `@types/node`, `@types/react`, `@types/react-dom` | Type definitions |

### Backend

| Package | Purpose |
| --- | --- |
| `express` | REST API and routing |
| `mongodb` | MongoDB database access |
| `cors` | Cross-origin request handling |
| `dotenv` | Environment variable loading |

## Project Repositories

- [Auto-Hire — Frontend](https://github.com/subongkarchakma/Auto-Hire)
- [Auto-Hire — Backend](https://github.com/subongkarchakma/Auto-Hire-server)

## Demo Disclaimer

Auto-Hire is a demonstration project. Vehicle listings, prices,
and booking data are illustrative. Payment processing is
simulated; no real payments or commercial vehicle
reservations are made.