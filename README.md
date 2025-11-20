# CashFlowX - Smart Expense Manager

A modern, responsive expense tracking web application with PWA capabilities.

## Features
- 📱 Mobile-first responsive design
- 🔐 PIN-based authentication system
- 💰 Balance management (add/remove money)
- 📊 Expense tracking with categories
- 📄 PDF report generation
- 🎨 Animated intro screen for first-time users
- 🔄 Auto-update functionality
- 📱 PWA support for mobile installation

## Installation

### Desktop/Web
1. Open `index.html` in a web browser
2. Register with your name to get a unique PIN
3. Set your initial balance and start tracking expenses

### Mobile Installation
1. **Chrome Browser**: Open site → Menu → "Add to Home screen"
2. **Direct APK**: Open `CashFlowX.apk` file in mobile browser
3. **Local Server**: Run `python -m http.server 8000` and access via mobile

## Files Structure
- `index.html` - Main application file
- `style.css` - Complete styling and responsive design
- `app.js` - JavaScript functionality and PWA features
- `manifest.json` - PWA manifest for app installation
- `sw.js` - Service worker for offline functionality
- `CashFlowX.apk` - Mobile-optimized standalone version
- `README.md` - This documentation file

## Usage
1. **Register**: Create account with your name
2. **Login**: Use your 6-digit PIN to access
3. **Set Balance**: Enter your current balance
4. **Track Expenses**: Add expenses with categories
5. **View History**: See all your transactions
6. **Generate PDF**: Download expense reports
7. **Manage Balance**: Add or remove money manually

## Technologies Used
- HTML5, CSS3, JavaScript (Vanilla)
- PWA (Progressive Web App)
- Service Worker for offline support
- Local Storage for data persistence
- Font Awesome icons
- Responsive design with CSS Grid/Flexbox

## Browser Support
- Chrome (recommended for PWA features)
- Firefox
- Safari
- Edge
- Mobile browsers (Android/iOS)

## Data Storage
All data is stored locally in browser's localStorage:
- User accounts and PINs
- Expense transactions
- Balance information
- App preferences

## Updates
The app includes auto-update functionality that checks for new versions and prompts users to update when available.