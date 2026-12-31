# LoanPath — Loan Management System

![LoanPath logo](logo.svg)

A static, local-only educational reference for exploring fixed-rate loan amortization and simulated repayment records. It uses sample loan examples and Indian rupees (INR) (two decimal places), not real accounts. This is not a lender, loan calculator for decision-making, credit application, financial or legal advisor, or payment service.

## Ten operational workflows

| Workflow | Implemented action |
|---|---|
| Dashboard | View draft, active, completed, overdue and outstanding metrics |
| Loan register | Browse or filter by current reference-date status |
| Draft management | Create, edit, delete and activate a sample draft |
| Repayment schedule | Inspect amortized installments and month-end-clamped due dates |
| Simulated repayments | Record the next full installment and undo the most recent one |
| Due and overdue | Find active scheduled installments unpaid on/before the reference date |
| Payoff and balance | View principal paid, remaining installments and outstanding principal |
| Rate and term scenarios | Compare two hypothetical schedules using the same principal |
| CSV reports | Download selected or all synthetic schedule rows |
| Activity history | Review local draft/simulation/repayment events |

Secondary workflows: validate inputs, set an arbitrary reference date, restore browser-persisted records, and reset synthetic state.

## Calculation conventions

A loan's inputs are principal (₹1–₹10,00,000, up to two decimal places), illustrative nominal annual percentage rate (0–40%), monthly term (1–360), and an explicit first installment due date between 2000 and 2100. Values are example bounds, not lending criteria. No taxes, fees, penalties, insurance, changing rates or compounding outside this monthly model are included.

For principal P in paise, monthly rate r = annual percentage / 1200, and n months:

- For r > 0, the exact theoretical payment is P × r / [1 − (1+r)^(-n)].
- At zero rate, it is P/n.
- Each regular installment is rounded to the nearest paisa, with monthly interest rounded separately from the opening integer-paise balance. Principal = payment − interest. The final installment adjusts to clear the remaining balance exactly.
- For unusually small principals or very low terms/rounded principal increments, payments are constrained to reduce principal by at least one paisa and may finish before the maximum term. The resulting actual schedule is displayed.
- Monthly due dates anchor to the first due day and clamp to month end when a month is shorter (e.g., January 31 → February 28 → March 31).
- A simulated repayment records only the entire next scheduled installment, not a partial amount. It may be dated earlier or later than its scheduled due date, but no extra interest or fees accrue by actual date. Dates cannot predate the previous simulated installment or exceed the selected reference date.
- Principal balance and unpaid/overdue rows reflect recorded payments on or before the reference date. The schedule's final column shows the *scheduled* remaining principal after each hypothetical installment, independent of actual simulated receipt timing.
- The scenario comparator calculates both schedules from the original principal, with no saved-state change. Payoff progress is a principal reduction ratio, not a real settlement quote.

These deliberately simplified conventions cannot represent actual lender calculations or contractual obligations.

## Guided walkthrough

A first-visit tour explains the implemented workflows. Skip it, navigate back/next, close with Escape, or reopen using **Help / Tour**. Read [the project-specific workspace guide](GUIDE.md) for a complete practice sequence.

## Run locally

From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000/. No dependencies or build step. Example flow: select LN-001, inspect overdue installments and record the next installment using the reference date. Confirm the displayed principal falls. Try comparing an alternative rate and term, export CSV, or reset. Use an example draft to inspect calculation input validation. Browser storage may be unavailable in some contexts; then changes persist only in the current page.

## Architecture

```mermaid
flowchart LR
  A["Static dashboard and forms"] --> B["UI controller"]
  B --> C["Pure amortization and state model"]
  C --> B
  B --> D[("Browser local storage")]
```

The root entry point is `index.html`; `styles.css` is the visual layer, `app.js` handles rendering and storage, and `model.js` contains validation and calculations. `tests.test.js` checks formula reconciliation, zero rate, month-end dates, input validity, draft CRUD, simulated payment progression, as-of snapshots, CSV and persistence.

## Develop and deploy

Use Node.js 20+:

```sh
node --test tests.test.js guide.test.cjs
node --check model.js
node --check app.js
```

For GitHub Pages, set source to default branch root; files have relative URLs. GitHub Actions runs the model tests in the CI workflow.

## Limitations and contributions

LoanPath uses only sample examples. It does not implement real applications, payment processing, account connections, underwriting, authentication, server storage, legal terms or advice. Local storage is not encrypted and should contain only synthetic records. Activity history is an editable local snapshot, not an authoritative ledger. No international rate conventions or lender-specific rounding is claimed.

Suggest features or share feedback through GitHub Discussions, and report actual bugs via Issues. Potential future educational enhancements include chart accessibility, tests covering browser interaction and additional scenario visualization; these are not implemented. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

MIT © 2026 Vikram Pagadala — see [LICENSE](LICENSE).

## Public workspace access and review planner

Open the project homepage, then click **Fill account details** to populate the shared sample account **admin@loanpath.com** / **Admin#9999**. Select **Open sample workspace →** to enter (filling does not sign in). This sign-in screen is a browser-only interface, not authorization or private storage. Do not enter real credentials, financial records, or personal information. Use Sign out to return to the homepage.

On the dashboard, open **Review appointments & map** to plan a local review. Choose a topic, date, a half-hour time and online review or an illustrative desk; the workspace rejects a duplicate scheduled slot. Complete or cancel a review, inspect counts and restore example reviews. No real appointment or invitation is created. The map is schematic, not an operating branch or location service.

## Communication drafts / WhatsApp

Choose **WhatsApp drafts** near the top of the local workspace. The page suggests a generic message purpose based on the current workflow. Select a template, review, then choose **Open WhatsApp** to open the unedited template in WhatsApp and select a recipient yourself. Edit and copy a draft locally; edited drafts never enter the WhatsApp URL. No recipient is preset. Messages are not sent automatically, no API or webhook is used, and no record is accessed by the draft feature. Never enter personal, medical, employee, student, financial, account, or other sensitive information. The chosen fixed template is handed to WhatsApp only on your explicit click.

## Staff & payroll

Open the sample workspace and choose **Staff & payroll** near the top of the workspace.

1. **Employees:** add or edit sample staff labels, roles, and hourly rates (integer paise).
2. **Leave:** request inclusive dates, then approve or decline. Resolve conflicting shifts before approval.
3. **Shifts:** select an employee, date and same-day start/end; overlapping shifts and approved leave are rejected.
4. **Payroll:** choose a date range and calculate illustrative gross pay from scheduled minutes and the current sample hourly rate, rounded per employee. This is not attendance verification, statutory payroll, a payslip, a shared HR database, or an actual payment.

The workforce area is browser-local and separate from other record models, including existing staff or payroll records. Use fictional labels and amounts; do not enter real employee information. Reset only workforce sample records from the staff workspace. For a dedicated payroll workflow, explore [PayLedger](https://vikram-pagadala.github.io/payroll-management-system/). Send feature ideas through this project's GitHub Discussions.


## Interaction and accessibility

Short press feedback, disclosure transitions and success/error feedback use one motion language in light and dark mode. Successful record changes use a small check reveal; informational and failed actions remain distinct. Reduced-motion preferences disable these effects. Native scrolling and keyboard workflows are preserved. No new library or backend is required.


All sample monetary amounts use Indian rupees (INR, ₹) and paise. Existing synthetic numeric values are retained; this is a presentation change, not an exchange-rate conversion. Legacy internal keys ending in `cents` or `Cents` store integer paise and remain compatible. CSV's legacy demo-unit headers retain compatibility; the Currency column explicitly identifies INR.


### Filter and export reports

In Reports & exports choose All schedules or Selected schedule, and choose From date and/or To date to filter by installment due date, inclusively. The reference date still determines each installment status. The preview displays the matching record count and totals. **Download filtered CSV** exports only those rows, retaining INR and paise metadata where applicable. Choose **Print / Save as PDF** to open your browser's print dialog for the report title, range, totals and matching rows; select Save as PDF yourself if available. No data leaves this browser. Empty date filters are open-ended; reversed or invalid dates prevent exports until corrected. On phones and tablets the date inputs wrap and report tables scroll inside their report panel.
