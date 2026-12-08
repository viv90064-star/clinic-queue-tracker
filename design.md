# Clinic Queue Tracker — Design

## Problem and audience
Outpatient patients need to know their token position, approximate waiting time and when to proceed to consultation. Receptionists need an operational queue view.

## Design principles
Responsive, readable layouts, strong status hierarchy, role-specific navigation, estimated rather than guaranteed wait times, and light/dark themes. The V2 Editorial Care interface uses responsive CSS, cards, sidebar navigation and a live queue timeline.

## User flows
Patient: sign in → track token → read queue position and wait → check turn status. Optional: book an appointment, view history, cancel an eligible appointment, manage profile.
Receptionist: sign in → review live queue → filter/search → advance or update patient status → monitor operational metrics.
Terminal statuses (completed, cancelled, no-show) must not show misleading waiting or room instructions.

## Implementation
HTML5, CSS3, vanilla JS; Firebase Hosting, Authentication and Cloud Firestore, with demo fallback. See `js/queue-service.js` for queue-state logic, `js/unified-portal.js` for the primary portal, `js/queue-status.js` for the standalone view, and `js/i18n.js` for translations.

## Accessibility and limitations
Use meaningful labels, keyboard-accessible controls, responsive layout and appropriate contrast. Confirm usability and authorization in browser tests. Queue operations metrics are not equivalent to website traffic analytics. Deployment and Round 2 validation must be confirmed separately.
