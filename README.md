# 🏠 Hüttenapp - Cabin Booking Management System

A modern, intuitive cabin booking management system built with Laravel and React. Perfect for managing single cabin bookings with role-based access control and advanced calendar visualization.

## ✨ Features

### 🗓️ Advanced Calendar System

- **Dual Calendar Views**: Dashboard mini-calendar and full-year calendar
- **Half-Day Visualization**: Guests arrive in the afternoon and leave in the morning, so two bookings can share a day
- **Quick Selection**: Choose the arrival day, then the departure day
- **Real-time Availability**: Instant visual feedback on booking status

### 👥 Role-Based Access Control

- **Admin Users**: Full access to all bookings and management features
- **Guest Users**: See the whole calendar, but create and manage only their own bookings
- **New Accounts**: Can log in as soon as an admin has activated them

### 📅 Booking Management

- **Easy Booking Creation**: Click on free calendar days to create bookings
- **Booking Details**: Comprehensive view of all booking information
- **Overlap Prevention**: Smart validation to prevent booking conflicts
- **Status Management**: Bookings are reserved until an admin confirms them. After that only admins can change them

### 📸 Hüttagram

The photo page. In the code it is called logbook.

- **Shared Photos**: Everybody who can log in shares photos from the cabin with a short text, up to 10 at a time
- **Hearts and Comments**: Tap a photo twice to like it, or write something below it
- **Private**: Photos are only delivered to logged-in users. The place where they were taken is removed before the upload
- **Tidy**: Everybody can delete their own entries and comments, admins all of them

### 🎨 Modern UI/UX

- **Responsive Design**: Works perfectly on desktop and mobile
- **Home Screen App**: Can be installed on phones (needs HTTPS and `APP_ENV=production`)
- **shadcn/ui Components**: Beautiful, accessible UI components
- **German Localization**: Full German language support
- **Intuitive Navigation**: Clean topbar navigation with cabin logo

## 🚀 Technology Stack

### Backend

- **Laravel 13**: Modern PHP framework
- **MySQL/SQLite**: Database management
- **Inertia.js**: SPA experience without API complexity
- **Laravel Policies**: Role-based authorization
- **Form Requests**: Comprehensive validation with German messages

### Frontend

- **React 19**: Latest React with function components
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **shadcn/ui**: High-quality component library
- **Vite**: Fast build tool and development server

## 📦 Installation

### Prerequisites

- PHP 8.4+ with the GD extension
- Node.js 22.13+
- Composer
- MySQL/SQLite

### Setup Steps

1. **Clone the repository**

    ```bash
    git clone https://github.com/itsjustvita/booking-calendar.git
    cd huettenapp
    ```

2. **Install PHP dependencies**

    ```bash
    composer install
    ```

3. **Install Node.js dependencies**

    ```bash
    npm install
    ```

4. **Environment setup**

    ```bash
    cp .env.example .env
    php artisan key:generate
    ```

5. **Database setup**

    ```bash
    # Configure your database in .env file
    php artisan migrate
    php artisan db:seed
    ```

6. **Build frontend assets**

    ```bash
    npm run build
    ```

7. **Start development server**
    ```bash
    php artisan serve
    ```

## 👤 Default Users

After seeding, you can login with:

### Admin User

- **Email**: admin@huettenapp.de
- **Password**: password
- **Role**: Admin (can manage all bookings)

### Guest Users

- **Email**: mueller@example.com, schmidt@example.com, etc.
- **Password**: password
- **Role**: Guest (can manage own bookings only)

## 🎯 Usage

### Creating Bookings

1. Navigate to Dashboard or Year Calendar
2. Click on the arrival day, then on the departure day
3. Fill out the booking form with details
4. Submit to create the booking

### Viewing Bookings

1. Click on any booked day
2. View comprehensive booking details
3. Edit or delete (if you have permissions)

### Managing Bookings

- **Admins**: Can edit/delete any booking
- **Guests**: Can edit/delete their own bookings until the end of the arrival day, unless they are confirmed
- **Visual Status**: See booking status through color coding

## 🎨 Calendar Features

### Half-Day Visualization

- **Arrival Days**: Free in the morning (upper left), booked in the afternoon (lower right)
- **Departure Days**: Booked in the morning (upper left), free in the afternoon (lower right)
- **Changeover Days**: One booking ends and the next one starts
- **Colors**: Each booking has the color of the guest's category

### Smart Interactions

- **Two Clicks**: The first one chooses the arrival day, the second one the departure day
- **Changeover Days**: Show both bookings and allow new ones on the free half

## 🛠️ Development

### Available Scripts

```bash
# Development
npm run dev          # Start Vite dev server
php artisan serve    # Start Laravel server

# Building
npm run build        # Build for production
npm run check        # Type checking

# Database
php artisan migrate:fresh --seed  # Reset database with sample data
php artisan legacy:import dump.sql --dry-run  # Show what would be taken over from the old app (without --dry-run: do it)
php artisan tinker                # Laravel REPL
```

### File Structure

```
app/
├── Http/Controllers/     # Laravel controllers
├── Models/              # Eloquent models
├── Policies/            # Authorization policies
└── Http/Requests/       # Form validation

resources/js/
├── components/          # React components
├── layouts/            # Page layouts
├── pages/              # Inertia pages
└── types/              # TypeScript definitions

database/
├── migrations/         # Database migrations
└── seeders/           # Sample data
```

## 🚢 Deployment

Every push to `main` goes online after the tests have passed (`.github/workflows/deploy.yml`). GitHub logs in to the server with a key that can only start `docker/deploy.sh`. The script builds the Docker image, copies the database and restarts the app. To go back to an earlier version, re-run all jobs of its workflow run.

The server needs:

- A checkout of this repository in `/opt/apps/huettenapp`, with a `.env` that contains `APP_NAME`, `APP_KEY`, `APP_URL` and the `MAIL_*` settings
- An nginx in front of the app, see `docker/nginx-host-vhost.conf.beispiel`

The repository needs the secrets `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY` and `SSH_KNOWN_HOSTS`.

The copies of the database are in `storage/app/sicherungen` inside the container. This restores one of them:

```bash
docker compose -f docker-compose.prod.yml exec -u www-data app sh -c 'sqlite3 $DB_DATABASE ".restore storage/app/sicherungen/<file>"'
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Laravel](https://laravel.com) - The PHP framework
- [React](https://react.dev) - The JavaScript library
- [Inertia.js](https://inertiajs.com) - The modern monolith
- [shadcn/ui](https://ui.shadcn.com) - Beautiful UI components
- [Tailwind CSS](https://tailwindcss.com) - Utility-first CSS framework

## 📞 Support

For support, email [support@huettenapp.com](mailto:support@huettenapp.com) or create an issue on GitHub.

---

**Built with ❤️ for cabin booking management**
