# Clinic Queue Tracker — Features and demo guide

Product: https://clinic-queue-tracker-a3b1b.web.app/

## Routes
| Route | Purpose |
| --- | --- |
| / or /index.html | Unified sign-in, patient tracking, appointments, history/profile and role-based staff desk |
| /queue-status.html | Standalone patient queue status and turn alert |
| /reception.html | Receptionist dashboard / staff queue management |

## Demo accounts
These are the publicly documented demo credentials displayed on the sign-in page, not personal credentials. Use only sample data.
- Patient: patient@clinic.com / patient123 (or token025 as identifier).
- Receptionist: reception@clinic.com / clinic123.
- Sample tokens: 021–025. Availability and login depend on deployed demo state.

## Features
- Patient token lookup, queue position, estimated wait and live updates.
- Status-specific turn alerts and consultation-room guidance.
- Patient/receptionist authentication and role-based interface.
- Appointment booking and eligible cancellation; appointment history and profile.
- Responsive layout, light/dark theme, multilingual selector supporting 11 languages.
- Staff queue controls, search and status filters, doctor availability, registrations, completions, cancellations and average wait metrics.

## Dashboard
Use the receptionist demo account at https://clinic-queue-tracker-a3b1b.web.app/ or /reception.html. Operational dashboard reports clinic activity; unique visitors and website page views are not verified as implemented.

## Release and testing
ISS-01 and ISS-03 fixes were merged in PR #1. See https://github.com/viv90064-star/clinic-queue-tracker/pull/1. The merged code is not proof of a live Hosting deployment. Run browser regression checks and conduct two consented Round 2 sessions before reporting actual task completion rates.
