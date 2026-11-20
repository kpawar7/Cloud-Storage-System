# Vault: Cloud-Based File Storage System

A Google Drive-style web app. Users sign in with Google, then upload, organise, preview, search, rename, move, download and delete their files and folders. Each user can only see their own data.

## Architecture

```
User -> React (Vite) -> Axios -> FastAPI -+-> MongoDB     (metadata only)
                                          +-> Cloudinary  (file bytes)
                                          +-> Firebase    (verify ID tokens)
```

| Layer | Responsibility |
|---|---|
| React + Axios | UI, drag-and-drop, upload progress, attaches the Firebase ID token to every request |
| FastAPI | REST API, token verification, validation, ownership checks, business logic |
| MongoDB | `files` and `folders` collections: names, sizes, MIME types, owner UID, folder IDs, Cloudinary `public_id` |
| Cloudinary | Stores the actual file bytes (private `authenticated` delivery) |
| Firebase Auth | Google Sign-In; the backend verifies tokens with the Admin SDK |

### Key design decisions (good viva answers)

1. **Folders are metadata only.** Folders exist only in MongoDB (`parent_id`). Cloudinary stays flat (`users/{uid}/{uuid}`), so rename and move never touch Cloudinary.
2. **Private files, signed URLs.** Files are uploaded with `type="authenticated"`. MongoDB stores the `public_id`, never a URL. The API creates a short-lived (5 min) signed URL on demand, after checking ownership.
3. **Ownership on every query.** One dependency (`get_current_user`) verifies the token and returns the UID. Every query includes `owner_uid`. Another user's resource returns **404**, not 403, so its existence isn't leaked.
4. **Validation by content.** Size cap, extension allowlist, and the real file type is checked from the bytes (`filetype`), so a renamed `.exe` is rejected.
5. **Consistent deletes.** Cloudinary is deleted first, then MongoDB. If the cloud call fails, nothing is removed. If the database insert fails after an upload, the cloud file is cleaned up.
6. **Cloudinary resource types.** Images are `image`, everything else is `raw`. The type is stored because deletion needs it.
7. **Text previews are proxied** by the backend to avoid browser CORS problems.

## Project structure

```
backend/   FastAPI app: core/ (config, firebase, security), db/, routers/, services/, schemas/, utils/, tests/
frontend/  React app: api/, auth/, components/, hooks/, pages/, utils/
```

## API

| Method | Path | Purpose |
|---|---|---|
| POST | `/files/upload` | Upload one file (multipart: `file`, optional `folder_id`) |
| GET | `/files` | List files: `folder_id`, `search`, `type`, `sort_by`, `order`, `skip`, `limit` |
| GET | `/files/{id}/url?download=` | Signed preview/download URL |
| GET | `/files/{id}/text` | Text preview content |
| PATCH | `/files/{id}` | Rename and/or move |
| DELETE | `/files/{id}` | Delete from Cloudinary and MongoDB |
| POST/GET | `/folders` | Create / list all folders |
| PATCH/DELETE | `/folders/{id}` | Rename, move / delete the whole tree |
| GET | `/storage/usage` | Used bytes, quota, counts |

Interactive docs are at `http://localhost:8000/docs`.

## Setup

### 1. Accounts you need
- **Firebase**: create a project, enable *Authentication > Google*, add a Web app (copy its config), and download a **service account key** (Project settings > Service accounts).
- **Cloudinary**: free account; copy cloud name, API key and secret. Under *Settings > Security*, enable delivery of PDF and ZIP files, or PDF previews will be blocked.
- **MongoDB**: a free Atlas cluster (or local MongoDB).

### 2. Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # fill in values
# place the Firebase service-account JSON at backend/firebase-service-account.json
uvicorn app.main:app --reload
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env            # fill in the Firebase web config
npm run dev                     # http://localhost:5173
```

### 4. Tests
```bash
cd backend
pip install -r requirements-dev.txt
pytest
```
The tests use an in-memory MongoDB and a faked Cloudinary, so they need no accounts. They prove that user A cannot read, rename, move or delete user B's files and folders.

### Limits (configurable in `.env`)
10 MB per file, 100 MB per user. Allowed types: images (jpg, png, gif, webp), PDF, Word/Excel/PowerPoint (docx, xlsx, pptx), text (txt, md, csv, json, log).

## Deployment notes
- **Backend:** Render or Railway. Set the `.env` variables as environment variables and store the Firebase key as a secret file. Set `CORS_ORIGINS` to the frontend URL.
- **Frontend:** Vercel or Netlify. Set the `VITE_*` variables; add the deployed domain to Firebase *Authentication > Authorized domains*.
- **Database:** MongoDB Atlas; allow the backend's IP.

## Implemented

- Google sign-in, sign-out, protected routes, token verification on every API call
- Single and multiple file upload by picker or drag-and-drop, with per-file progress
- Folders: create, rename, move, delete (recursive), nested navigation, breadcrumbs, sidebar tree
- Files: preview (images, PDFs, text), download, rename (extension preserved), move, delete
- Duplicate names auto-suffixed: `report (1).pdf`
- Search by name (across all folders), filter by type, sort by name/date/size, pagination
- Storage meter with per-user quota and per-file cap
- Content-based upload validation, ownership enforcement, clear error messages
- Responsive layout (desktop, tablet, mobile) with dark mode
- Backend ownership and validation tests

## Future enhancements (not implemented)

- File sharing and permissions
- Version history
- Trash / restore
- Folder download as ZIP
- Thumbnails in a grid view
- Direct-to-Cloudinary signed uploads for files larger than 10 MB
- Rate limiting
