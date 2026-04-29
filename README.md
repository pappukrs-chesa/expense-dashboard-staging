# CHESA Finance Dashboard

Internal finance and expense management dashboard for **Chesa Dental Care Ltd.** Built with React + Vite.

Handles TADA (Travel, Dearness & Daily Allowance) claim approvals, production expense tracking, SAP journal entry creation, vendor payment processing, technician GL code management, and PI raised intimations.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router DOM v6 |
| Styling | styled-components, Bootstrap 5, Ant Design, Semantic UI, MUI, Chakra UI, Tailwind CSS |
| Charts | Recharts |
| HTTP Client | Axios (configured instance with auto-401 logout) |
| State | React Context API (Auth, Theme, Sidebar, Search) |
| Tables | react-table v7 |
| Export | xlsx (Excel export), jsPDF + html2canvas (PDF) |
| QR Code | qrcode.react |
| Notifications | react-hot-toast |
| Testing | Vitest + React Testing Library |

---

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- Backend API server running (see [API.md](./API.md) for endpoints)

### Installation

```bash
npm install
```

### Environment Setup

Create a `.env` file in the project root:

```env
# "dev" for local development, "prod" for production
VITE_APP_ENV=dev
```

| Environment | API Base URL | Database |
|---|---|---|
| `dev` | `http://localhost:4000` | `chesa_inc_test` |
| `prod` | `https://api.chesadentalcare.com` | `chesa_inc_live` |

### Run Development Server

```bash
npm run dev
```

### Build for Production

```bash
npm run build
npm run preview   # Preview the production build locally
```

---

## Project Structure

```
src/
├── app/                           # App shell
│   ├── App.jsx                    # Root component
│   ├── Routes.jsx                 # Route definitions & auth guard
│   └── providers/                 # Context providers wrapper
│       └── index.jsx              # Theme → Search → Auth → Sidebar → Router
│
├── config/
│   ├── apiConfig.js               # API base URLs, endpoints, sidebar menu config
│   └── axiosInstance.js           # Axios instance with auto-401 logout
│
├── features/                      # Feature modules
│   ├── auth/                      # Authentication
│   │   ├── AuthContext.jsx        # Auth context (login, logout, token, remember me)
│   │   ├── Login.jsx              # Login page
│   │   └── Login.css
│   │
│   ├── home/                      # Dashboard home
│   │   ├── Home.jsx               # Stats cards, charts, recent activity
│   │   ├── Home.css
│   │   └── components/
│   │       └── TadaTable.jsx      # Home page TADA summary table
│   │
│   ├── tada/                      # TADA claims management
│   │   ├── TadaStatus.jsx         # TADA Approval page (accounts review, payments)
│   │   ├── TadaLifecycle.jsx      # TADA Lifecycle page (full status tracking)
│   │   ├── TadaDetailView.jsx     # Individual TADA claim detail
│   │   ├── TadaManagerApproval.jsx # Manager approval view
│   │   ├── TechnicianGlCodes.jsx  # Technician GL code mapping management
│   │   ├── VisitConflicts.jsx     # Visit conflict resolution
│   │   ├── PendingClosures.jsx    # Pending service call closures
│   │   ├── BankList.jsx           # Bank account list management
│   │   ├── TadaStatus.styles.js
│   │   ├── utils/
│   │   │   └── tadaUtils.js       # Status colors, file helpers, Excel export
│   │   └── components/
│   │       ├── TadaToolbar.jsx         # Filters, status select, date range, bulk actions
│   │       ├── TadaTable.jsx           # Desktop table view (switches to cards on mobile)
│   │       ├── TadaTableRow.jsx        # Individual table row
│   │       ├── TadaCardView.jsx        # Mobile card layout
│   │       ├── MediaFilesModal.jsx     # View attached bill images/PDFs
│   │       ├── ApprovalBankModal.jsx   # Bank selection for journal entry approval
│   │       ├── JournalPreviewModal.jsx # Preview journal entry before SAP posting
│   │       ├── JournalReceiptModal.jsx # Journal entry receipt after SAP posting
│   │       ├── UtrModal.jsx            # UTR number entry for payment
│   │       ├── PaymentPreviewModal.jsx # Preview payment before SAP posting (editable date)
│   │       ├── PaymentReceiptModal.jsx # Payment receipt after SAP posting
│   │       ├── BulkOperationModal.jsx  # Bulk approval processing
│   │       ├── BulkPaymentModal.jsx    # Bulk payment processing
│   │       └── RejectModal.jsx         # Rejection with reason
│   │
│   ├── expenses/                  # Production Expenses
│   │   ├── ExpensesProduction.jsx
│   │   ├── ExpensesProduction.styles.js
│   │   ├── utils/
│   │   │   └── expenseUtils.js    # Currency/date formatting, bill file builder
│   │   └── components/
│   │       ├── ExpenseTable.jsx        # Desktop table (switches to cards on mobile)
│   │       ├── ExpenseCardView.jsx     # Mobile card layout
│   │       ├── ExpenseFilters.jsx      # Status & category filters
│   │       ├── BillModal.jsx           # View bill images/PDFs
│   │       ├── InvoicePreviewModal.jsx # Preview SAP invoice before posting
│   │       ├── PaymentModal.jsx        # Expense payment processing
│   │       └── POPreviewModal.jsx      # Preview purchase order before posting
│   │
│   ├── global-expenses/           # Global Expenses
│   │   └── GlobalExpenses.jsx
│   │
│   ├── categories/                # Expense Category Management
│   │   ├── Categories.jsx         # CRUD, GL code validation, SAP sync
│   │   └── Categories.styles.js
│   │
│   ├── vendors/                   # Vendor Management
│   │   ├── Vendors.jsx            # CRUD, SAP sync
│   │   └── Vendors.styles.js
│   │
│   ├── employee-glcode-map/       # Employee GL Code Mapping
│   │   ├── EmployeeGlCodeMap.jsx  # Map employees to GL codes, bulk create, sync
│   │   └── EmployeeGlCodeMap.styles.js
│   │
│   ├── pi-intimations/            # Payment Intimations (PI Raised)
│   │   ├── PIRaisedIntimations.jsx # View/approve/reject/mark paid PI intimations
│   │   └── PIRaisedIntimations.styles.js
│   │
│   ├── system-health/             # System Health Monitoring
│   │   └── SystemHealth.jsx       # GL code and engineer mapping health checks
│   │
│   ├── test-workbench/            # Test Workbench (dev tools)
│   │   ├── TestWorkbench.jsx
│   │   └── TestWorkbench.styles.js
│   │
│   └── test-expense/              # Test Expense Module
│       ├── TestExpense.jsx
│       └── TestExpense.styles.js
│
├── shared/                        # Shared across features
│   ├── context/
│   │   ├── ThemeContext.jsx        # Light/dark theme
│   │   ├── SidebarContext.jsx     # Sidebar open/close/pinned state
│   │   └── SearchContext.jsx      # Global search state
│   ├── hooks/
│   │   └── useIsMobile.js         # Responsive breakpoint hook
│   ├── layout/
│   │   ├── Header/                # App header (search, breadcrumb, notifications, profile)
│   │   ├── Sidebar/               # Collapsible sidebar with submenu groups
│   │   └── Footer/                # Scroll-reveal footer
│   ├── components/
│   │   ├── Breadcrumb/            # Breadcrumb navigation
│   │   ├── Pagination/            # Paginated navigation
│   │   ├── TableScrollNav/        # Horizontal table scroll navigation
│   │   ├── TableSkeleton/         # Loading skeleton (table on desktop, cards on mobile)
│   │   ├── Tooltip/               # Custom tooltip
│   │   ├── LogoutModal/           # Logout confirmation
│   │   └── Modal/                 # Notification modal
│   └── utils/
│       └── toastUtils.jsx         # Toast notification wrapper
│
├── assets/                        # Static images (logo, no-data placeholder)
├── index.css                      # Global styles & responsive overrides
└── main.jsx                       # Entry point
```

---

## Routes

| Path | Page | Auth Required |
|---|---|---|
| `/` | Login | No |
| `/pi-raised-intimations` | PI Raised Intimations | No |
| `/home` | Dashboard Home | Yes |
| `/tada-approval` | TADA Approval (accounts review) | Yes |
| `/tada-approval/:id` | TADA Claim Detail | Yes |
| `/tada-lifecycle` | TADA Lifecycle (full tracking) | Yes |
| `/tada-lifecycle/:id` | TADA Lifecycle Detail | Yes |
| `/tada-gl-codes` | Technician GL Code Mapping | Yes |
| `/tada-manager` | TADA Manager Approval | Yes |
| `/tada-conflicts` | Visit Conflicts | Yes |
| `/pending-closures` | Pending Closures | Yes |
| `/expenses-production` | Production Expenses | Yes |
| `/global-expenses` | Global Expenses | Yes |
| `/categories` | Expense Categories | Yes |
| `/vendors` | Vendor Management | Yes |
| `/admin-employee-glcode` | Employee GL Code Mapping | Yes |
| `/system-health` | System Health | Yes |
| `/test-workbench` | Test Workbench | Yes |
| `/test-expense` | Test Expense | Yes |

---

## Sidebar Navigation

| Group | Menu Items |
|---|---|
| **Home** | Dashboard |
| **Service** | Visit Conflicts, Pending Closures, Manager Approval, System Health |
| **TADA** | TADA Approval, TADA Lifecycle, GL Code Mapping |
| **Finance** | Global Expenses, Production Expenses, Categories, Vendors, PI Raised Intimations |
| **Admin** | Employee GL Code Map |
| **Test** | Test Workbench, Test Expense |

Menu group visibility is controlled via `apiConfig.sidebarMenus`.

---

## Key Features

### Authentication
- Login with username/password
- "Remember Me" — uses localStorage (7-day expiry) vs sessionStorage (1-hour expiry)
- Saved username pre-fill on return visits
- Auto-logout on 401 response via axios interceptor

### TADA Approval (`/tada-approval`)
- View manager-approved TADA claims pending accounts review
- Filter by status (Manager Approved, Accounts Approved, Accounts Rejected, Paid)
- Date range filtering with apply/clear
- **Approve**: Select bank account → preview journal entry (editable dates) → post to SAP
- **Reject**: Reject with reason
- **Payment**: Enter UTR number + select bank → preview (editable date) → create SAP vendor payment
- Bulk approve and bulk payment operations
- Export selected rows to Excel
- View attached bill images/PDFs

### TADA Lifecycle (`/tada-lifecycle`)
- Full lifecycle view across all statuses (Waiting, Draft, Manager Approved/Rejected, Accounts Approved/Rejected, Paid)

### TADA Manager Approval (`/tada-manager`)
- Manager-level approval view for TADA claims

### Technician GL Codes (`/tada-gl-codes`)
- Map technicians to SAP GL codes
- Validate GL codes against SAP Chart of Accounts
- Sync technician data from SAP
- Replicate GL code mappings across databases

### Visit Conflicts (`/tada-conflicts`)
- Detect and resolve conflicting visit schedules

### Pending Closures (`/pending-closures`)
- Track and resolve pending service call closures

### Production Expenses (`/expenses-production`)
- Production expense claims with category filtering (Water Tanker, Canteen, Electricity, etc.)
- Status filtering (Waiting, Pending, Completed, Rejected)
- View attached bills
- Approve expenses
- SAP PO creation and invoice posting with preview modals
- Payment processing

### Global Expenses (`/global-expenses`)
- Cross-department expense overview and management

### Categories (`/categories`)
- Expense category master data management (CRUD)
- GL code validation against SAP
- Sync categories from SAP

### Vendors (`/vendors`)
- Vendor master data management (CRUD)
- Sync vendors from SAP

### Employee GL Code Map (`/admin-employee-glcode`)
- Map employees to GL codes
- Bulk creation and engineer sync

### PI Raised Intimations (`/pi-raised-intimations`)
- View payment intimation requests
- Approve, reject, mark as paid, or delete intimations
- Publicly accessible (no auth required)

### System Health (`/system-health`)
- GL code mapping health checks
- Engineer-to-SAP mapping validation

### Dashboard Home (`/home`)
- Summary stat cards (total claims, approved, pending, paid amount)
- Monthly trend chart (Recharts)
- Recent activity table

### Responsive Design
- All pages fully responsive across desktop, tablet, and mobile
- Sidebar: collapsible with backdrop overlay on mobile, pinnable on desktop
- Header: responsive logo, avatar-only profile on mobile, search dropdown
- Tables: full table on desktop (>768px), card layout on mobile (<=768px)
- Skeleton loading: matches the layout — table skeleton on desktop, card skeleton on mobile
- Touch-optimized: disabled hover transforms, larger touch targets

---

## API Configuration

All API endpoints are defined in `src/config/apiConfig.js`. The route prefix is `/finance`. Key endpoint groups:

| Group | Examples |
|---|---|
| TADA Claims | `/tada-claims`, `/tada-claims/approve`, `/tada-claims/reject`, `/tada-claims/bulk-approve` |
| Journal Entries | `/journal-entries` |
| Payments | `/payments/status`, `/vendor-payments`, `/outgoing-payments` |
| Technician GL Codes | `/technician-gl-codes`, `/technician-gl-codes/sync`, `/technician-gl-codes/validate-gl` |
| Bank Management | `/bank-management`, `/bank-accounts`, `/bank-management/sync` |
| Production Expenses | `/production-expenses`, `/production-expenses/post-invoice`, `/production-expenses/payment` |
| Categories | `/categories`, `/categories/validate-gl`, `/categories/sync-sap` |
| Vendors | `/vendors`, `/vendors/sync-sap` |
| Employee GL Map | `/employee-glcode-map`, `/employee-glcode-map/bulk`, `/employee-glcode-map/sync-engineers` |
| Visit Conflicts | `/visit-conflicts`, `/resolve-visit-conflict` |
| Closures | `/pending-closures`, `/resolve-closure` |
| PI Intimations | `/payment_intimations`, `/payment_intimation` |
| System Health | `/system-health` |

See [API.md](./API.md) for the complete list of API endpoints, methods, and usage.

---

## Environment Variables

| Variable | Values | Description |
|---|---|---|
| `VITE_APP_ENV` | `dev` / `prod` | Switches API base URL and database |

---

## Deployment

The frontend is deployed as **static files only** — no `node_modules` or source code on the server. A separate `deploy` branch holds only the built output (~2-5 MB).

### Prerequisites

- **Git Bash** installed on local machine (comes with Git for Windows)
- **GitHub Personal Access Token (classic)** with `repo` scope
  - Generate at: GitHub → Profile → Settings → Developer settings → Personal access tokens → Tokens (classic)
- **SSH access** to server via MobaXterm

### Server Details

| Project | Server Path | GitHub Repo |
|---|---|---|
| Expenses Dashboard | `/var/www/html/finance` | `chesadentalcare/expenses_dashboard` |

> **To add another project** (e.g., service_dashboard, technician_dashboard), follow the same steps below — just change the server path, repo URL, and folder name.

---

### First-Time Setup — Local Machine (one time)

```bash
cd expenses_dashboard
npm install
npm run build
bash deploy.sh
```

This creates the `deploy` branch on GitHub with only the built static files.

### First-Time Setup — Server/MobaXterm (one time)

```bash
# 1. Go to the web directory
cd /var/www/html/finance

# 2. Backup .htaccess (NEVER delete this file)
cp .htaccess /tmp/.htaccess-finance.bak

# 3. Initialize git
git init

# 4. Add remote with your GitHub token embedded (so it doesn't ask for password)
#    Replace YOUR_USERNAME and YOUR_TOKEN with actual values
git remote add origin https://YOUR_USERNAME:YOUR_TOKEN@github.com/chesadentalcare/expenses_dashboard.git

# 5. Fetch and apply the deploy branch
git fetch origin deploy
git reset --hard origin/deploy

# 6. Restore .htaccess
cp /tmp/.htaccess-finance.bak .htaccess

# 7. Verify everything is there
ls -a
# Should show: .git .htaccess assets index.html vite.svg etc.
```

---

### Every Deploy (Repeat)

#### Step 1 — Local Machine (PowerShell)

```bash
cd expenses_dashboard
npm run build
```

#### Step 2 — Local Machine (Git Bash)

```bash
cd /e/CHESA/expenses_dashboard
bash deploy.sh
```

#### Step 3 — Server (MobaXterm)

```bash
cd /var/www/html/finance
git fetch origin deploy && git reset --hard origin/deploy
```

Done. Site is updated.

---

### How It Works

```
Local Machine                              Server (MobaXterm)
─────────────                              ──────
1. npm run build    → creates dist/
2. bash deploy.sh   → pushes dist/ to      3. git fetch origin deploy && git reset --hard origin/deploy
                      GitHub deploy branch      └─ pulls only static files
                                                    (index.html, assets/, etc.)

What goes to server:                       What NEVER goes to server:
  index.html, assets/, images/               node_modules/ (500 MB)
  vite.svg, chesa.png (~5 MB total)          src/, .env, package.json
```

---

### Setting Up for Another Project (e.g., service_dashboard)

#### 1. Copy `deploy.sh` to the new project

Copy `deploy.sh` from expenses_dashboard to the new project root. No changes needed — it reads the git remote automatically.

#### 2. Local: Build and deploy

```bash
cd service_dashboard
npm run build
bash deploy.sh
```

#### 3. Server: One-time setup

```bash
cd /var/www/html/SERVICE_FOLDER_NAME
cp .htaccess /tmp/.htaccess-service.bak
git init
git remote add origin https://YOUR_USERNAME:YOUR_TOKEN@github.com/chesadentalcare/REPO_NAME.git
git fetch origin deploy
git reset --hard origin/deploy
cp /tmp/.htaccess-service.bak .htaccess
```

#### 4. Server: Every deploy

```bash
cd /var/www/html/SERVICE_FOLDER_NAME
git fetch origin deploy && git reset --hard origin/deploy
```

---

### Important Notes

- **NEVER delete `.htaccess`** — always backup before setup, restore after
- **Regenerate your GitHub token** if it gets exposed (paste in chat, email, etc.)
- Token is stored in the git remote URL on the server — run `git remote -v` to verify
- `deploy.sh` force-pushes to the deploy branch — the branch only ever has one commit (latest build)

### Troubleshooting

| Issue | Fix |
|---|---|
| `npm run build` fails in Git Bash | Run `npm run build` in PowerShell instead, then `bash deploy.sh` in Git Bash |
| `bash deploy.sh` — dist/ not found | Run `npm run build` first in PowerShell |
| `.htaccess` got deleted | Restore: `cp /tmp/.htaccess-finance.bak .htaccess` |
| Server shows old version | Run `git fetch origin deploy && git reset --hard origin/deploy` on the server |
| `git pull` asks for password | Re-run: `git remote set-url origin https://USER:TOKEN@github.com/chesadentalcare/REPO.git` |
| Permission denied on server | Use `sudo git fetch origin deploy && git reset --hard origin/deploy` or fix folder ownership |
