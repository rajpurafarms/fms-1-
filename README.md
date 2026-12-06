# Farm Manager

This first workflow links crop scheduling, the manager's in-app task reminders, input inventory, and Admin crop costing. The manager's account can view and update assigned tasks and select the inputs used. Purchase prices, labor rates, crop allocations, and itemized costs are returned only to the Admin account.

## Try it locally

Use Node.js 24. Run the following from the project directory and open http://localhost:3000.

```sh
FARM_ADMIN_PASSWORD='example-admin-password' \
FARM_MANAGER_PASSWORD='example-manager-password' \
FARM_SESSION_SECRET='example-dev-secret-at-least-32-characters' \
npm start
```

These example credentials are for local testing only. Local records persist in `.farm-state.json`. For a fresh test, set `FARM_STATE_FILE` to a new file path.

## Deploy to Vercel

1. Import this directory as a Vercel project using the Other framework preset.
2. Connect a hosted PostgreSQL database and add its server-side connection string as `DATABASE_URL`. The database role needs permission to create and update the `farm_state` table.
3. Set `FARM_ADMIN_PASSWORD` and `FARM_MANAGER_PASSWORD` to different long, randomly generated passwords. Set `FARM_SESSION_SECRET` to an independent random secret of at least 32 characters. For example, generate credentials with `openssl rand -hex 32`. Configure each setting for the intended deployment environment and deploy.
4. Sign in as Admin. Keep the Admin password private and give the manager only the manager password.

## First end-to-end workflow

1. In **Crop setup**, add a field and schedule templates for a single variety. Use negative offsets for pre-planting tasks and zero or positive offsets for planting and subsequent tasks.
2. Plan the crop cycle. Set the first crop split effective on or before the earliest actual work date. Set a labor rate for that period in **Crop costs**.
3. Add inputs and dated purchase batches in **Inventory**. Record actual planting when it happens to create the remaining task windows.
4. Sign in as Farm Manager on the shared device. Open **Tasks**, choose **Log work**, enter the actual date and hours, add any inputs used in their displayed stock units, and save.
5. Sign in as Admin to review remaining stock and the crop cost log.

The server saves task status, stock deductions, and crop costing in one transaction. Cost entries snapshot the hourly rate and crop split effective on the activity date. FIFO allocates from the oldest eligible purchase batch with available stock when the entry is processed. A backdated entry never recosts an already saved entry and cannot consume a batch purchased after its activity date. In-app reminders are due and overdue indicators on the task screen. The app uses India dates.

## Scope of this build

This version covers scheduled tasks, prerequisites, purchase-batch FIFO, and activity-based crop costs with one effective hourly labor rate for the farm. Full Phase 1 also requires ad-hoc work, Admin corrections, per-worker rates, attendance and payroll, advances and petty cash, harvest and sales, profit reports, stock audits, unit conversions, and lead-time reorder alerts.
