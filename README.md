# CAMPORA

**Report. Track. Resolve.**

## Run the prototype

Use Node 22 or newer. Run `npm ci` and `npm run dev`, then open the Vite URL. Run `npm test` for the workflow suite and `npm run build` for production. Static hosting needs an index.html fallback for React Router.

## Demo accounts

The demo password is **Campus2026!**. Demo login offers User, Admin and Staff. New User accounts require an @indoreinstitute.com email and sign in with that email and their password. Existing ID-based accounts continue to use their college ID. The domain check does not establish mailbox ownership or validate the ID against campus records. Enforce these checks on the server before production use. Existing faculty accounts retain email login.

| Role        | Login                |
| ----------- | -------------------- |
| User        | CAMP-1001            |
| Second user | CAMP-1002            |
| Legacy user | faculty@campora.demo |
| IT staff    | staff@campora.demo   |
| Admin       | admin@campora.demo   |

## Try the updated workflow

1. Sign in as CAMP-1001. Enter a title (up to 80 characters), describe the problem in at least 20 characters and choose its building, floor and room. For optional evidence, open the live camera, grant camera permission, take a photo or record a silent video of up to 30 seconds, then submit. The browser must support getUserMedia and run on HTTPS or localhost. Video recording additionally requires MediaRecorder.
2. Sign in as CAMP-1002. Open Other tickets to view the first user’s complaint title, description, location and status. Full ticket details, attachments, comments and management actions stay limited to the owner and authorized staff.
3. Sign in as admin and open the new request in All complaints. It starts in Admin triage with no priority. Choose the department, technician if known, and priority, then save the assignment.
4. Sign in as a worker from the assigned department. Review the request, adjust assignment priority if necessary, and advance it through Under Review, Assigned, In Progress and Resolved. Repair proof is captured with the live camera.
5. The original reporter can confirm the resolution or reopen it with a reason. Admin closes the ticket. The original reporter can then rate the repair.

Existing mock tickets and account histories are retained. Admin can find or change a student's college ID in User management. Self-registration checks that the college email is unique. The mock does not verify IDs against a college directory.

## Storage and real API

Mock mode persists fictional records in localStorage and captured media in IndexedDB. Mock roles restrict what the application displays. Anyone controlling the browser's storage can inspect demo data. Use an authenticated backend for real student records.

To connect Express, put the following in .env.local and restart Vite:

    VITE_USE_MOCK=false
    VITE_API_URL=http://localhost:5000/api

All requests pass through src/services/api.js. Login posts {email,password} or {collegeId,password} for existing ID-based accounts. Registration sends {name,email,password,phone,role} without a separate college ID. Successful auth returns {user,token}. Complaints send multipart title, description, building, floor, room and optional live capture files. The server stores the supplied title, sets priority to null, and routes intake to Admin triage. Assignment accepts {departmentId,staffId,priority} from authorized staff/admin. Duplicate checks accept a description and return only the reporter's own similar open tickets. Enforce ownership for all reads, mutations, notifications and media access on the server. Camera-only selection governs the browser interface; media provenance is not independently attested.

Reports, charts, ticket lifecycle, CSV exports, departments and user management are included. The application uses React 18, Vite, React Router v6, Tailwind, React Hook Form, Recharts, Axios and Lucide. The live Express backend and college roster integration are outside this frontend.

Student and faculty responses use a stable opaque navigation reference in the id field. The real API must return the same reference in notifications and duplicate suggestions, scope every lookup to the owner, and reserve internal ticket numbers for operations staff.

The Tickets screen offers My tickets and Other tickets to reporters. GET /complaints/other-summary returns only total, byCategory and byStatus counts for tickets created by other reporters. Each breakdown is a list of {label,count} entries. A new complaint sends active admins a notification linked to its internal ticket number.

GET /complaints/other returns read-only listings for all complaints from other reporters. Return only title, description, building, floor, room and status. Public registration provisions the user role. Map student and faculty roles to user when migrating existing accounts.
