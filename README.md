# School Records Portal

Express and MongoDB Atlas school records app for students and teachers.

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI` to your local MongoDB or Atlas URI.
2. Set `AUTH_SECRET` to a long random string. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` to your own admin credentials.
3. Run `npm install` and then `npm start`.
4. Open `http://localhost:3000`. The health endpoint is `/health`.

The local starter admin values in `.env.example` are `admin` / `Admin123!`. Change them before sharing or deploying. Never commit `.env`.

## API

The dashboard has Admin, Student, and Teacher sign-in choices. The default local admin credentials are listed above. Student and teacher logins can be set up using the email on an existing record and a password of at least 8 characters. Admin creates the records first. Passwords are stored as salted hashes. Every signed-in role can access the records dashboard.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/students` | List students |
| GET | `/api/students/:id` | Read student by ID |
| POST | `/api/students` | Add student |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| GET | `/api/teachers` | List teachers |
| GET | `/api/teachers/:id` | Read teacher by ID |
| POST | `/api/teachers` | Add teacher |
| PUT | `/api/teachers/:id` | Update teacher |
| DELETE | `/api/teachers/:id` | Delete teacher |

## Deploy with Atlas and Render

1. Create an Atlas cluster and a database user. In Atlas **Network Access → IP Access List**, allow the outbound IP ranges shown on your Render web service under **Connect → Outbound**. For this service in Singapore, the ranges supplied were `74.220.52.0/24` and `74.220.60.0/24`.
2. Copy the Atlas driver URI and replace the username/password placeholders. Use `StudentDb` as the database name. URL-encode special characters in the database username/password.
3. Push the project to GitHub. Make sure `.env` is ignored and not committed.
4. In Render, create a **Web Service** connected to that repository. Use build command `npm install` and start command `npm start`.
5. Add these Render environment variables: `MONGODB_URI`, `AUTH_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `NODE_ENV=production`. Choose a new admin password; do not use the local starter values.
6. Deploy. Visit `https://<service>.onrender.com/health`; a working app responds with `{"status":"ok"}`.

Keep Atlas credentials and admin credentials private. Render uses `PORT` automatically; the app listens on it.
