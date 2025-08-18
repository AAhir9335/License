# Overview

This is a professional license management system built with a modern full-stack architecture. The application allows users to create, track, and manage digital product licenses across multiple platforms, prevent unauthorized use, increase revenue, and provide exceptional customer experience. It features comprehensive license lifecycle management, customer management, email automation, reporting capabilities, and administrative controls.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation

## Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Authentication**: Replit Auth with OpenID Connect integration
- **Session Management**: Express sessions with PostgreSQL storage
- **API Design**: RESTful API with standardized error handling

## Database Design
- **Database**: PostgreSQL with Neon serverless connection
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Key Tables**: Users, products, license types, licenses, license activations, blocked domains, email templates, activity logs, and sessions
- **Relationships**: Well-structured foreign key relationships between entities

## Authentication & Authorization
- **Provider**: Replit Auth using OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions with connect-pg-simple
- **Security**: Secure HTTP-only cookies with proper expiration handling
- **User Management**: Automatic user creation and profile synchronization

## Development & Deployment
- **Build System**: Vite for frontend bundling, esbuild for server bundling
- **Development**: Hot module replacement with Vite middleware integration
- **Static Assets**: Served through Express with proper caching headers
- **Error Handling**: Comprehensive error boundaries and API error responses

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Connection**: Uses @neondatabase/serverless with WebSocket support

## Authentication Services
- **Replit Auth**: OpenID Connect provider for user authentication
- **Session Store**: PostgreSQL-based session persistence

## UI Component Libraries
- **Radix UI**: Headless component primitives for accessibility
- **Lucide Icons**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework

## Development Tools
- **TypeScript**: Type safety across the entire stack
- **Drizzle ORM**: Type-safe database operations and migrations
- **TanStack React Query**: Server state management and caching
- **Zod**: Runtime type validation and schema validation

## Build & Development
- **Vite**: Frontend build tool and development server
- **esbuild**: Server-side code bundling for production
- **PostCSS**: CSS processing with Tailwind CSS integration