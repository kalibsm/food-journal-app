# Food Journal Tracker

A React Native mobile application for logging meals with photos, descriptions, and categories. Built with Expo and SQLite for persistent local storage.

---

## Features

- **User Authentication** — Register and log in with email and password; sessions are isolated per user
- **Camera Integration** — Take a photo of your meal directly using the device camera
- **Gallery Picker** — Choose an existing photo from your photo library
- **Journal Entries** — Add a description and meal category to each photo
- **Browse Entries** — Scroll through all your journal entries in reverse-chronological order
- **Category Filter** — Filter entries by meal type: Breakfast, Lunch, Dinner, Snacks, or Other
- **Edit Entries** — Swipe left on any entry to edit its photo, description, or category
- **Delete Entries** — Swipe left on any entry to delete it with a confirmation prompt
- **Logout** — Securely log out via the header button

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| React Native | 0.76.9 | Mobile UI framework |
| Expo | ~52.0.46 | Development platform and native APIs |
| expo-sqlite | ~15.1.4 | Persistent local SQLite database |
| expo-camera | ^16.0.18 | Camera access |
| expo-image-picker | ^16.0.6 | Photo library access |
| @react-navigation/stack | ^7.2.10 | Screen navigation |
| react-native-swipe-list-view | ^3.2.9 | Swipeable journal list |
| @react-native-picker/picker | ^2.11.0 | Category selection |

---

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Expo Go](https://expo.dev/client) app on your phone, **or** Android Studio with an AVD
- Git

---

## Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd Week11-15

# 2. Install dependencies
npm install
```

---

## Running the App

### On a physical device (same Wi-Fi network)
```bash
npx expo start --clear
```
Scan the QR code with Expo Go (Android) or the Camera app (iOS).

### On Android Emulator
```bash
# Start your AVD from Android Studio first, then:
npx expo start --android
```

### On iOS Simulator (macOS only)
```bash
npx expo start --ios
```

---

## Project Structure

```
Week11-15/
├── App.js                          # Root component; initialises DB and navigation stack
├── index.js                        # Expo entry point
├── app.json                        # Expo config; declares camera + image-picker plugins
├── package.json
│
├── components/
│   ├── auth/
│   │   └── authScreen.js           # Login and registration screen
│   └── database/
│       └── database.js             # SQLite helpers: initDatabase, dbGetAll, dbGetFirst, dbRun
│
├── screens/
│   └── homeScreen.js               # Main journal screen (camera, picker, list, filter)
│
└── assets/
    ├── icon.png
    ├── splash-icon.png
    └── adaptive-icon.png
```

---

## Database Schema

```sql
CREATE TABLE users (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  email    TEXT UNIQUE,
  password TEXT
);

CREATE TABLE journals (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  userId      INTEGER,
  image       TEXT,
  description TEXT,
  date        TEXT,
  category    TEXT,
  FOREIGN KEY(userId) REFERENCES users(id)
);
```

---

## How to Use

1. **Register** — open the app, tap *"Need an account? Register"*, enter a valid email and a password of at least 6 characters.
2. **Log in** — enter your credentials on the Login screen.
3. **Add an entry** — tap *Take Photo* to use the camera, or *Choose from Gallery* to pick an existing image. Fill in the description, select a category, and tap *Save Journal*.
4. **Browse entries** — scroll up and down through your saved entries beneath the form.
5. **Filter** — use the *Filter* picker to show only entries from a specific meal category.
6. **Edit / Delete** — swipe left on any entry to reveal the *Edit* and *Delete* action buttons.
7. **Log out** — tap *Logout* in the top-right corner and confirm.

---

## Author

Sidi Mohamed El Eyil  
Master's Programme — Mobile Application Development  
