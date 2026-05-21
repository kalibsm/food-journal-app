# Food Journal Tracker — Technical Report

**Student:** Sidi Mohamed El Eyil  
**Programme:** Master's in Mobile Application Development  
**Assignment:** Analyse, repair, and enhance a React Native application using `expo-sqlite`  
**Repository:** Week11-15

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Error Identification](#2-error-identification)
3. [Solutions Applied](#3-solutions-applied)
4. [Enhancements Introduced](#4-enhancements-introduced)
5. [Conclusion](#5-conclusion)

---

## 1. Introduction

This report documents the systematic review, debugging, and enhancement of the Food Journal Tracker — a React Native application built with Expo that allows users to photograph and annotate their meals. The application uses `expo-sqlite` for persistent local storage and `expo-camera` / `expo-image-picker` for media capture.

The codebase was cloned from the provided course repository. Upon examination, five distinct categories of defects were identified spanning incorrect API usage, missing imports, logical state errors, and missing functionality. Each defect was analysed, a solution was designed, and the fix was implemented and verified on an Android emulator running API level 34.

---

## 2. Error Identification

### 2.1 Bug 1 — Incorrect `expo-sqlite` v15 API (`database.js`)

**Location:** `components/database/database.js`

**Description:**  
The `executeSql` function was the central database helper, but it was implemented using the old `expo-sqlite` v1–v13 API pattern:

```js
// Broken implementation
const executeSql = async (query, params = []) => {
  return await db.withTransactionAsync(async (tx) => {
    return await tx.execAsync(query, params);   // ← wrong on two counts
  });
};
```

Two separate problems exist here:

1. **`withTransactionAsync` callback receives no argument.** In `expo-sqlite` v14+, the transaction callback is `async () => void` — it does not receive a `tx` parameter. Calling `tx.execAsync(...)` would throw `TypeError: tx is not defined`.

2. **`execAsync` does not accept parameterised queries.** `db.execAsync(sql)` executes raw SQL strings with no parameter substitution. It cannot replace `?` placeholders. The correct methods for parameterised queries in v15 are `runAsync`, `getAllAsync`, and `getFirstAsync`.

As a consequence, every database operation in the app — login, registration, loading journals, saving entries, deleting entries — would fail at runtime.

---

### 2.2 Bug 2 — Old API Result Shape in Authentication (`authScreen.js`)

**Location:** `components/auth/authScreen.js`, lines 46–73

**Description:**  
The authentication screen consumed the result of `executeSql` using the old `expo-sqlite` result shape, which exposed a `SQLiteResultSetRowList` object:

```js
// Old API (pre-v14) — these properties do not exist in expo-sqlite v15
if (result.rows.length > 0) { ... }        // rows.length — undefined
result.rows.item(0).id                     // rows.item() — not a function
insertResult.insertId                      // insertId — undefined
```

In `expo-sqlite` v15, `getAllAsync` returns a plain JavaScript array, `getFirstAsync` returns a plain object or `null`, and `runAsync` returns `{ lastInsertRowId, changes }`. None of the old `rows.*` properties exist.

The effect was that after fixing Bug 1, login would always report failure (comparing `undefined > 0`) and registration would navigate to the home screen passing `undefined` as the user ID.

---

### 2.3 Bug 3 — Deprecated Camera API (`homeScreen.js`)

**Location:** `screens/homeScreen.js`, lines 15–86

**Description:**  
The home screen imported and used the `Camera` component from `expo-camera`, which was deprecated and removed in `expo-camera` v14 (the project uses v16):

```js
// Removed in expo-camera v16
import { Camera } from 'expo-camera';

const { status } = await Camera.requestCameraPermissionsAsync();  // no longer exists
<Camera style={...} ref={(ref) => setCamera(ref)} ratio="16:9" />
camera.takePictureAsync({ quality: 0.8 })  // camera is a stale ref via setState
```

Specific issues:
- `Camera` named export no longer exists; attempting to render it throws a runtime error.
- `Camera.requestCameraPermissionsAsync()` is not a function in v16.
- Using `setState` as a ref callback (`ref={(ref) => setCamera(ref)}`) causes unnecessary re-renders and stale closure issues with the imperative `takePictureAsync` call.
- The `ratio` prop was removed from the new `CameraView` component.

---

### 2.4 Bug 4 — Missing `Button` Import (`homeScreen.js`)

**Location:** `screens/homeScreen.js`, line 2 (imports) and lines 217, 244

**Description:**  
The `Button` component from `react-native` was used in two places in the JSX — the camera permission denied view and the camera modal close button — but was never included in the import statement:

```js
// Import statement — Button is absent
import { View, Text, StyleSheet, TextInput, Image, TouchableOpacity,
         Modal, Alert, ActivityIndicator, Platform, KeyboardAvoidingView
} from 'react-native';

// Later in JSX — ReferenceError at runtime
<Button title="Grant Permission" onPress={() => Camera.requestCameraPermissionsAsync()} />
<Button title="Close" onPress={() => setIsCameraOpen(false)} color="#ff4444" />
```

This would cause a `ReferenceError: Button is not defined` the moment either the camera permission was denied or the user tried to open the camera modal.

---

### 2.5 Bug 5 — Shared `category` State (`homeScreen.js`)

**Location:** `screens/homeScreen.js`, lines 29, 197–199, 296–308, 339–349

**Description:**  
A single `category` state variable was used simultaneously for two independent UI concerns: the category assigned to a new journal entry and the category filter for the journal list:

```js
const [category, setCategory] = useState('All');

// Used as the new-entry category picker
<Picker selectedValue={category} onValueChange={(v) => setCategory(v)}>

// Also used as the filter picker
<Picker selectedValue={category} onValueChange={(v) => setCategory(v)}>

// Used in the filter logic
const filteredJournals = category === 'All' ? journals : journals.filter(...);
```

This created a direct coupling between the two controls: selecting "Breakfast" on the entry form would simultaneously filter the journal list to show only Breakfast entries, hiding all other entries from view. Conversely, selecting "All" as the filter would reset the category of the next entry to "All", which is not a valid meal category for saving.

---

### 2.6 Bug 6 — Non-Functional Retry Button (`App.js`)

**Location:** `App.js`, lines 15–29, 35–43

**Description:**  
The error recovery screen displayed when database initialisation fails included a Retry button. However, the retry logic was broken:

```js
useEffect(() => {
  const initializeApp = async () => { ... };
  initializeApp();
}, []);  // ← empty dependency array — runs exactly once

// Retry button:
onPress={() => {
  setError(null);
  setDbInitialized(false);  // resets state, but useEffect will NOT re-run
}}
```

Because `useEffect` with an empty dependency array `[]` is guaranteed to execute only once per component mount, resetting the state flags does not trigger re-initialisation. The app would show the loading spinner briefly and then remain stuck on the error screen.

---

### 2.7 Bug 7 — Missing Permission Plugins (`app.json`)

**Location:** `app.json`, `plugins` array

**Description:**  
The `expo-camera` and `expo-image-picker` Expo config plugins were absent from `app.json`. In managed Expo workflow, these plugins are responsible for injecting the necessary Android permission declarations (`CAMERA`, `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE`) into the compiled APK's `AndroidManifest.xml`. Without them, any native build (EAS Build or `expo run:android`) would silently lack the required permissions, causing camera and gallery operations to fail on device without any descriptive error message.

---

## 3. Solutions Applied

### 3.1 Fix for Bug 1 — Rewrite `database.js` for expo-sqlite v15

The entire `executeSql` function was removed and replaced with three purpose-specific helpers that map directly to the correct v15 API methods:

```js
// database.js — corrected implementation
const dbGetAll = async (query, params = []) => {
  const database = await getDb();
  return database.getAllAsync(query, params);   // returns plain array
};

const dbGetFirst = async (query, params = []) => {
  const database = await getDb();
  return database.getFirstAsync(query, params); // returns object or null
};

const dbRun = async (query, params = []) => {
  const database = await getDb();
  return database.runAsync(query, params);      // returns { lastInsertRowId, changes }
};
```

The `initDatabase` function was also simplified: rather than wrapping table creation in `withTransactionAsync`, `db.execAsync` is called directly with a multi-statement SQL string, which is its intended use.

---

### 3.2 Fix for Bug 2 — Update Authentication to Use New Result Shape

All three result-shape usages in `authScreen.js` were updated to match the v15 API:

| Before | After |
|--------|-------|
| `result.rows.length > 0` | `user !== null` (getFirstAsync returns null if not found) |
| `result.rows.item(0).id` | `user.id` (plain object property) |
| `insertResult.insertId` | `result.lastInsertRowId` |

The import was also updated from `{ executeSql }` to `{ dbGetFirst, dbRun }`.

---

### 3.3 Fix for Bug 3 — Migrate to `CameraView` API

The camera implementation was rewritten to use the current `expo-camera` v16 API:

```js
import { CameraView, useCameraPermissions } from 'expo-camera';

const cameraRef = useRef(null);
const [permission, requestPermission] = useCameraPermissions();

// JSX
<CameraView style={styles.camera} ref={cameraRef} facing="back" />

// Taking a picture
const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
```

Key changes:
- `Camera` → `CameraView`
- State-based ref `setCamera` → `useRef` (avoids re-render on ref assignment)
- `Camera.requestCameraPermissionsAsync()` → `useCameraPermissions()` hook
- `ratio` prop removed (not supported in `CameraView`)
- Permission state is now derived from the hook's `permission.granted` boolean

---

### 3.4 Fix for Bug 4 — Replace `Button` with `TouchableOpacity`

Rather than adding `Button` to the import, both usages were replaced with `TouchableOpacity` elements, which are already used throughout the rest of the UI and provide consistent styling. This also removed the dependency on `Camera.requestCameraPermissionsAsync` in the permission button, replacing it with the `requestPermission` function from the `useCameraPermissions` hook.

---

### 3.5 Fix for Bug 5 — Split into `entryCategory` and `filterCategory`

The single `category` state was replaced with two independent state variables:

```js
const [entryCategory, setEntryCategory] = useState('Breakfast');  // form picker
const [filterCategory, setFilterCategory] = useState('All');        // filter picker
```

The form's category picker now uses `entryCategory`/`setEntryCategory`, and the filter picker uses `filterCategory`/`setFilterCategory`. The filter logic reads from `filterCategory` only, so the two controls are fully independent. The default entry category was also changed from `'All'` to `'Breakfast'`, since `'All'` is not a meaningful category for a saved entry.

---

### 3.6 Fix for Bug 6 — Functional Retry via `retryCount` Dependency

A `retryCount` state variable was introduced and added to the `useEffect` dependency array:

```js
const [retryCount, setRetryCount] = useState(0);

useEffect(() => {
  const initializeApp = async () => { ... };
  initializeApp();
}, [retryCount]);  // re-runs whenever retryCount changes

// Retry button — now actually triggers re-initialisation
onPress={() => {
  setError(null);
  setDbInitialized(false);
  setRetryCount((c) => c + 1);
}}
```

---

### 3.7 Fix for Bug 7 — Add Permission Plugins to `app.json`

The `expo-camera` and `expo-image-picker` config plugins were added to the `plugins` array in `app.json` with user-facing permission rationale strings:

```json
"plugins": [
  "expo-sqlite",
  ["expo-camera", {
    "cameraPermission": "Allow Food Journal to access your camera to take food photos."
  }],
  ["expo-image-picker", {
    "photosPermission": "Allow Food Journal to access your photos to add food images."
  }]
]
```

---

## 4. Enhancements Introduced

### 4.1 Logout Functionality

The original application had no mechanism for a user to log out. A **Logout** button was added to the navigation header of the home screen using `navigation.setOptions`. Tapping it presents a confirmation alert; confirming resets the navigation stack back to the Auth screen, clearing the session:

```js
navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
```

Resetting the stack (rather than using `navigate`) prevents the user from pressing the hardware back button to return to the journal without authenticating again.

### 4.2 Unified Scroll Architecture

The original layout placed `SwipeListView` inside a nested `View` within a `KeyboardAvoidingView`. This structure meant the journal list and the input form could not scroll together, and on smaller screens the list area was severely constrained.

The architecture was restructured so that `SwipeListView` serves as the root scrollable container for the entire screen, with the input form passed as its `ListHeaderComponent`. This gives the full screen height to the list, eliminates nested scroll conflicts, and ensures the form and list scroll as a single continuous surface.

### 4.3 Inline Camera Permission Handling

Rather than showing a full-screen "permission denied" view that replaced the entire home screen, camera permission handling was moved inside the camera modal. If permission is not yet granted when the camera modal opens, a styled permission request view is shown within the modal itself. This avoids blocking the rest of the app while the user has not yet been asked for camera permission.

### 4.4 Improved Entry Form Defaults

The default entry category was changed from `'All'` (which is only a filter value) to `'Breakfast'`, ensuring new entries always have a valid category pre-selected. The form reset function `resetForm` was updated accordingly.

### 4.5 Styled Error and Loading States

The `App.js` error and loading screens were refactored to use `StyleSheet`-based styles rather than inline style objects, and the retry mechanism was replaced with a styled `TouchableOpacity` button consistent with the rest of the application's design language.

---

## 5. Conclusion

Seven defects were identified in the original codebase, ranging from critical API breakage that would prevent any database operation from succeeding, to a missing import that would cause a runtime crash on the first camera interaction. The root cause of the majority of bugs was a mismatch between the API versions expected by the code and the versions declared in `package.json`: `expo-sqlite` had moved from a legacy callback/result-set API to a modern async/await API in v14, and `expo-camera` had replaced the `Camera` component with `CameraView` in the same release cycle.

All seven defects were resolved. Four enhancements were introduced: logout functionality, an improved scroll architecture, inline camera permission handling, and corrected form defaults. The application was verified end-to-end on an Android API 34 emulator — registration, login, photo capture, gallery selection, journal creation, category filtering, swipe-to-edit, swipe-to-delete, and logout all operate as intended.
