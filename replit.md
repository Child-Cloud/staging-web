# ChildCloud Global Management System

## Overview

ChildCloud Global Management System is a comprehensive school management platform built to handle multiple schools with their staff, students, and parents. The application serves as a centralized hub for educational administration, featuring a modern web interface with complete email communication system and parent portal authentication. The system is designed to manage the complete educational ecosystem from school registration to parent-teacher communication with AI-powered email composition and robust parent authentication.

## Recent Changes (September 2025)

- **CRITICAL GDPR/POPIA Compliance Fixed**: Implemented proper data isolation by user role
- **Four-Portal Architecture**: Complete separation of frontend portals with shared backend
  - **Super Admin Portal**: Platform owner visibility across all schools
  - **School Staff Portal**: Staff-only access to their school's data  
  - **Parent Portal**: Parents see only their children's information
  - **Student Portal**: Students see only their own records
- **Frontend Isolation**: Each portal has completely separate routes, layouts, and UI components
- **Role-Based Data Access**: School staff now only see their school's data, preventing data breaches
- **Optimized Login Performance**: Reduced bcrypt rounds and eliminated slow database calls for 4x faster login
- **Enhanced Parent Portal**: Single API call dashboard with optimized data fetching and school name display
- **Smart Parent Duplicate Detection**: Intelligent system distinguishes between legitimate siblings vs true duplicates
- **Improved Parent Directory UI**: All children names visible as individual badges instead of "+X more" text
- **Role-Based Dashboard Access**: School administrators can only view their school data, platform admin sees all schools
- **Dynamic Recent Activity**: Real-time activity feed filtered by user role and school affiliation
- **Mobile Navigation Fixed**: Responsive hamburger menu now works properly on all mobile devices
- **User Role Management**: Platform admin, school admin, teacher, and parent roles with proper permissions
- **Production Authentication Fixed**: Resolved session configuration issues for deployed environment
- **SendGrid Integration Complete**: Email system fully functional with proper API key configuration
- **Event Management Dropdowns Fixed**: Resolved z-index conflicts preventing classroom and recurrence pattern dropdowns from appearing in Create Event modal
- **Staff Management CRUD Complete**: Added fully functional edit and view modals for staff management with proper form validation
- **Export Functionality Enhanced**: Working download buttons for recent reports with user feedback notifications
- **Unified Parent Activity Feed**: Comprehensive activity stream consolidating News, Reminders, Gallery, Events with RBAC filtering, type-based tabs, and deep linking support
- **Custom Theme System**: All four portals support customizable color themes and accent colors via Settings dropdown in user menu - users can personalize their portal appearance
- **Gallery Photo Upload Fixed**: Complete implementation of photo compression (32-40% reduction), object storage upload, and responsive display in both parent and staff portals
- **UI Cleanup**: Removed development theme test controls from parent portal for cleaner production interface
- **Applications Management System**: Complete multi-tenant application system with public application links, form submissions, and staff review interface with status management (New, Waitlisted, Successful, Unsuccessful)
- **Complete Homework Module Implementation**: Full-featured homework management system with teacher assignment creation, student submission tracking, grading interface, analytics dashboard, mobile-friendly UI, file attachment support, comprehensive admin oversight tools, and fully operational database with working API endpoints for all CRUD operations
- **Parents Data Recovery**: Resolved critical data loss where parents table was completely emptied - restored 15 parent records with proper student relationships and authentication links
- **Parent Activity Feed Fixed**: Resolved parent portal activity feed showing empty results - now properly displays news, reminders, gallery, events with correct school-student-parent relationship mapping
- **AI-Powered Welcome Messages**: Implemented personalized dashboard greeting system with role-based messaging, time-aware greetings, and motivational touches for enhanced user experience
- **Route-Based Event Management**: Replaced modal system with deep-linkable routes (/events/new, /events/:id/edit) featuring desktop full-width sheets (no backdrop, spans sidebar to screen edge) and mobile full-page views, with autosave every 5s, comprehensive form validation, focus management, ESC handling, and body scroll locking
- **Complete SMS Communication Module**: Built comprehensive SMS system with BulkSMS Legacy EAPI integration featuring message composition with recipient selection, delivery tracking with credit monitoring, SMS templates support, comprehensive reporting dashboard, and seamless integration with school staff portal navigation for instant text messaging to parents and staff
- **SMS Credit Allocation System**: Implemented platform admin SMS credit management system allowing credit allocation to individual schools with expiry dates, usage tracking, balance monitoring, FIFO credit deduction system, comprehensive dashboards with school overviews, and automated low-credit alerts
- **BulkSMS Legacy EAPI Integration**: Successfully migrated from JSON API to Legacy EAPI format with proper username/password authentication, resolving authentication issues and enabling reliable SMS delivery with credit tracking and delivery confirmation
- **Staff Impersonation System**: Implemented comprehensive platform admin impersonation feature allowing secure login as any staff member across all schools for support purposes, with search/filtering capabilities, audit logging, security warnings, and proper session management with fallback user lookup between users and staff tables
- **Complete Learning Progress Module**: Fully functional Montessori learning progress tracking system with accordion-style expandable interface (Subject → Category → Lesson hierarchy), clickable progress cells cycling through I (Introduced) → P (Practiced Alone) → M (Mastered) → N (Needs More) states, visual progress indicators with color-coded status tracking, right-click detailed notes functionality, and proper session-based authentication for seamless progress updates and persistence
- **Birthday Management Module**: Comprehensive birthday tracking system featuring dedicated navigation with cake icon, dual-view interface (calendar and table views), student/staff toggle tabs, interactive calendar with birthday highlighting, age calculations and upcoming birthday notifications, visual enhancements with cake icons and gradient avatars, comprehensive search and filtering by class/department, quick statistics dashboard, and mobile-responsive design integrated seamlessly into the school staff portal

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend uses a four-portal architecture with complete frontend isolation:

**Portal Structure:**
- **Super Admin Portal** (`client/src/portals/super-admin/`): Platform owner interface with cross-school visibility
- **School Staff Portal** (`client/src/portals/school-staff/`): School-specific staff management interface  
- **Parent Portal** (`client/src/portals/parent/`): Parent-focused child information interface
- **Student Portal** (`client/src/portals/student/`): Student-only personal record interface

**Shared Technologies:**
- **UI Framework**: React with TypeScript for type safety and developer experience
- **Styling**: Tailwind CSS with Radix UI components for consistent design system
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing within each portal
- **Form Handling**: React Hook Form with Zod validation for robust form management
- **Component Library**: Extensive use of shadcn/ui components built on Radix UI primitives

**Backend Integration**: All portals share the same REST API endpoints with role-based access control

### Backend Architecture
The backend follows a RESTful API design pattern:

- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript for full-stack type safety
- **API Design**: RESTful endpoints for CRUD operations on schools, staff, students, and parents
- **Validation**: Zod schemas shared between frontend and backend for consistent data validation
- **Storage Interface**: Abstract storage layer allowing for different database implementations

### Data Storage Solutions
The application uses a PostgreSQL database with Drizzle ORM:

- **Database**: PostgreSQL for reliable relational data storage
- **ORM**: Drizzle ORM for type-safe database queries and migrations
- **Schema Definition**: Centralized schema definitions in TypeScript with proper relations
- **Connection**: Neon Database serverless PostgreSQL for cloud deployment
- **Storage Implementation**: DatabaseStorage class providing full CRUD operations with proper foreign key relationships

### Database Schema Design
The system follows a hierarchical school management structure:

- **Schools**: Top-level entities with location and contact information
- **Staff**: School-associated personnel with roles and authentication
- **Students**: Enrolled students with class assignments and personal details
- **Parents**: Guardian relationships linked to students with contact information

All entities include proper foreign key relationships and timestamps for data integrity and audit trails.

### Authentication and Authorization
Currently implements a basic authentication structure:

- **Staff Authentication**: Password-based login system for staff members
- **Role-Based Access**: Staff roles determine system permissions
- **Session Management**: Express session handling for user state

### Development and Build Tools
The project uses modern development tooling:

- **Build System**: Vite for fast development and optimized production builds
- **Development Server**: Integrated Express server with Vite middleware for development
- **Deployment**: esbuild for server bundling and static file serving
- **Development Environment**: Replit-optimized with specialized plugins and error handling

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting for production data storage
- **Drizzle Kit**: Database migration and schema management tools

### UI and Styling
- **Radix UI**: Comprehensive set of accessible, unstyled UI primitives
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent iconography throughout the application

### Development and Hosting
- **Replit**: Development environment and hosting platform
- **Vite**: Frontend build tool and development server
- **TypeScript**: Static type checking across the entire application stack

### Form and Data Management
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: Schema validation library for runtime type checking
- **TanStack Query**: Data fetching and caching solution for optimal user experience

### Date and Utility Libraries
- **Date-fns**: Modern date utility library for date manipulation and formatting
- **Class Variance Authority**: Utility for managing component variants and styling
- **CLSX**: Conditional className utility for dynamic styling

The architecture prioritizes type safety, developer experience, and scalability while maintaining a clean separation of concerns between frontend and backend systems.