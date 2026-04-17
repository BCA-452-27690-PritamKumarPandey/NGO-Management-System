A **full-stack web application** designed to simplify NGO operations by connecting **donors, volunteers, and administrators** on a single platform.
It enables seamless **donation management, volunteer coordination, campaign tracking, and impact analysis**.
## Features Overview
* All-in-one NGO platform
* Role-based dashboards (Admin, Donor, Volunteer)
* Secure online donation system
* Volunteer tracking and certification
* Real-time analytics and reports
* Notification and communication system
## Project Structure
Ngo-Management-System/
│
├── Backend/                  
│   ├── admin/               
│   ├── donor/               
│   ├── volunteer/           
│   ├── idle/                
│   ├── models/              
│   ├── config/              
│   ├── middleware/          
│   └── services/            
│
└── Frontend/
    └── Ngo_system_frontend/
        ├── src/
        │   ├── admin/
        │   ├── donor/
        │   ├── volunteer/
        │   └── idle/
        └── public/

## Technology Stack
### Backend
* Node.js with Express.js
* MongoDB with Mongoose
* JWT Authentication
* Stripe Payment Gateway
* Cloudinary (Image Uploads)
* Nodemailer (Email Service)
* PDFKit (Certificates/Invoices)
### Frontend
* React.js (Vite)
* Tailwind CSS
* React Router
* Chart.js
* Stripe React SDK
* Google Maps API
* Framer Motion
## User Roles
### Administrator
* Manage campaigns
* Manage users (donors and volunteers)
* View analytics dashboard
* Generate certificates
* Send notifications
### Donor
* Make secure donations
* View donation history
* Browse campaigns
* Track impact
### Volunteer
* Find opportunities
* Track working hours
* Get certificates
* Skill-based matching
## Key Functionalities
### Donation System
* One-time and recurring payments
* Secure transactions via Stripe
* Auto-generated receipts
### Analytics
* Donation tracking
* Campaign performance
* Volunteer engagement statistics
### Communication
* Email notifications
* In-app alerts
* Event reminders
## Installation Guide
### Prerequisites
* Node.js (v18+)
* MongoDB
* Stripe Account
* Google Cloud Account
### Backend Setup
cd Backend
npm install
cp .env.example .env
npm run dev
### Frontend Setup
cd Frontend/Ngo_system_frontend
npm install
cp .env.example .env
npm run dev
## Security
* JWT Authentication
* Password hashing using bcrypt
* Role-Based Access Control (RBAC)
* API rate limiting
* Secure file uploads
* Stripe PCI compliance
## Database Collections
* Users
* Campaigns
* Donations
* Volunteers
* Certificates
* Notifications
* Analytics
## Performance Optimization
### Backend
* Database indexing
* API caching
* Pagination
### Frontend
* Lazy loading
* Code splitting
* Optimized assets
## Contributing
git checkout -b feature/new-feature
git commit -m "Added new feature"
git push origin feature/new-feature
## Acknowledgment
This project is built to support NGOs in improving efficiency and maximizing social impact using technology.
