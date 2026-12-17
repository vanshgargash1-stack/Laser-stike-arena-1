# Build the Android APK from an Android phone

This project includes a free GitHub Actions build workflow. It creates a debug APK; it does not require Replit.

## Steps
1. Download and unzip this project.
2. Create/sign in to a GitHub account.
3. Create a new repository named `laser-strike-arena` (Public or Private).
4. Upload all files and folders from this ZIP to the repository root. Make sure `.github/workflows/build-apk.yml` is included.
5. Open the repository's **Actions** tab. If asked, enable Actions.
6. Choose **Build Laser Strike Arena APK** → **Run workflow**.
7. Wait for the workflow to finish, open the successful run, and under **Artifacts** download `laser-strike-arena-debug-apk`.
8. Extract the artifact ZIP and install `app-debug.apk`. Android may ask you to allow installation from that browser/file manager.

## Notes
- This is a debug APK for testing, not a Play Store release build.
- The packaged app includes solo practice. Multiplayer is not connected in this APK; it needs a separately hosted Socket.IO server and a configured server URL.
- The game uses a live camera background with virtual 3D bots. It is camera-overlay AR-style play, not world-anchored WebXR tracking.
- Three.js is loaded from a CDN, so internet is required on first launch.
- Grant camera permission when prompted. Test while stationary and never point the phone at people.
