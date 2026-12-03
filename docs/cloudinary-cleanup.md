# Cloudinary trade images

The app uploads JPG, JPEG, PNG and WEBP files (up to 5 MB each) through
Cloudinary's unsigned upload endpoint. Configure
`VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` locally. The
unsigned preset should restrict file formats and size and disable overwriting.
Client-side checks are not a security boundary. Do not put `CLOUDINARY_URL`, an
API key or the API secret in a `VITE_` variable.

Trades store image URLs in `imageUrls` and their Cloudinary IDs in the aligned
optional `imagePublicIds` list. Older trades with only `imageUrls` remain
supported. Images are never stored as binary data in Firestore.

This version supports upload and removal of image references from a trade.
Removing a reference or deleting a trade does not delete the remote Cloudinary
asset. Secure remote deletion requires a backend and is not enabled.

The user profile stores the current photo in `photoURL` and `photoPublicId`.
When a profile photo is replaced, its prior Cloudinary reference is retained in
`photoCleanupPending` for a future secure cleanup backend. The old remote image
is not deleted by the app. Account deletion remains disabled until a trusted
backend can clean up Cloudinary assets before removing the user data.
