---
# EDIT HERE: this filename sets /projects/bd-bus/. Change the fields below to
# update Home, Projects and Résumé together. Keep sample/draft false to publish.
title: BD BUS
description: A full-stack bus booking application with verified seat booking, Stripe payments, ticket downloads and verification, and dashboards for customers, bus operators, and super administrators.
category: Full-stack web application
year: '2023–2024'
tags: [React, Node.js, Express.js, MongoDB, Tailwind CSS]
featured: true
sample: false
draft: false
order: 1
# No fabricated screenshot: add cover and coverAlt when an actual image is available.
visual: none
role: Full-stack developer
status: Completed undergraduate project
team: Individual undergraduate project
period: 25 August 2023 – 6 March 2024
contributions:
  - Built bus search and booking for up to four seats with mobile verification and Stripe payments.
  - Connected email confirmations with ticket downloads, transaction-number verification, printing, and travel history.
  - Developed operator tools for buses, availability, customer searches, and account-history filtering, plus super-admin operator management.
outcomes:
  - Completed and submitted the undergraduate project on 6 March 2024.
details:
  - label: Institution
    value: Leading University, Department of Computer Science and Engineering
  - label: Supervisor
    value: Prithwiraj Bhattacharjee, Lecturer, CSE
  - label: Course
    value: CSE 4801 — Undergraduate project
  - label: Submission date
    value: 6 March 2024
# The deployment URL comes from the CV. Add repository only when its URL is known.
demo: https://bd-bus-ee697.web.app
# Add public resources as { label, url, icon }. The source report is kept private.
links: []
# Short wording for printing; full features and limitations remain on this page.
# Use details: [] or highlights: [] to remove those groups from the résumé.
resume:
  enabled: true
  selected: true
  summary: Built a bus booking application with seat selection, mobile verification, Stripe payments, email tickets, and customer/operator/admin dashboards.
  # Omit details to include all project technologies from tags.
  highlights: []
---

## Project overview

BD BUS is an online bus ticket booking application that connects passengers with bus operators. I developed it as an individual undergraduate project for CSE 4801 at Leading University's Department of Computer Science and Engineering, under the supervision of Prithwiraj Bhattacharjee, Lecturer, CSE. The project was submitted on 6 March 2024 in partial fulfillment of my Bachelor of Science degree requirements.

My work covered the frontend and backend, from bus search and seat selection to payments, ticket access, and dashboards for three user roles. This case study describes the submitted application using my project report; it does not represent a fresh audit of the live deployment.

## Motivation and objectives

The project grew from the difficulty of arranging bus travel in Bangladesh, particularly around busy religious holidays. I wanted to make the booking steps easier to follow while giving operators a practical way to maintain their buses and review customer bookings.

I reviewed existing booking services to understand their workflows and used that research to plan the application. The scope centered on bus travel: searching for available buses, completing a verified booking, retrieving a ticket, and keeping travel and account information accessible. Simpler booking and easier administration were design goals; the report does not provide measured usability improvements or adoption figures.

## Booking workflow

1. **Search for a bus:** visitors can search without signing in and review the available bus information.
2. **Register and verify:** customers must be registered and verified before booking. Mobile verification is part of the booking process before payment.
3. **Choose seats:** customers select available seats, with a maximum of four seats per booking.
4. **Complete payment:** Stripe processes the online payment using the required customer information.
5. **Receive confirmation:** a confirmed booking triggers an email containing ticket-access links, and the customer can review their travel history through the dashboard.

## Ticket access and verification

Ticket access continues beyond checkout. The confirmation email includes a Google Drive link from which the customer can download the ticket, along with a website link for accessing and printing ticket information using the transaction number.

The customer dashboard includes ticket verification and travel history. These features let customers return to their booking information after payment, alongside tools for updating their profile and password.

## Three dashboard roles

### Customers

Customers can search for buses, book seats, access and verify tickets, and review travel history. Registered customers can also update their profile information and password. Public bus search remains available before login, while booking and dashboard features require a verified account.

### Bus operators

Each operator has an administrator dashboard for adding buses, maintaining bus information, and changing availability. Operators can review customer booking information, search for a particular customer or date, and filter account history by day or bus. Profile and password updates are also available to operator administrators.

### Super administrators

The super-admin role manages operators across the application. It can add or modify operators and assign an existing user an operator-admin role. This separates platform-level operator management from the day-to-day bus and customer tools used by each operator.

## Implementation

### Frontend and backend

The client uses React with Vite, React Router for navigation, and Tailwind CSS with daisyUI for interface components. The report also lists Axios, React Hook Form, CAPTCHA packages, notification components, and printing utilities among the frontend dependencies.

Node.js provides the server runtime, and Express supports the REST API. The server setup includes CORS for client-server requests. MongoDB stores application records, while imgBB stores images. Firebase is also included in the report's platform list.

### Data flow and integrations

The report's data-flow diagrams organize the application around user information, bus information, and bookings. Registration and profile updates write user records; bus searches read bus information; bookings connect selected buses with customers and their travel history. Operator tools read booking records for customer and account-history views and update bus information when availability changes.

Stripe supports payment, and the documented ticket workflow uses email delivery and Google Drive downloads. The backend dependency list includes Vonage, Elastic Email, Google APIs, Puppeteer, and JSON Web Token tooling. These identify supporting services and libraries used in development; the report does not establish detailed API contracts, token policies, or the exact ticket-generation pipeline.

## Development process

I began by reviewing similar applications and learning the requirements behind their booking and verification steps. I planned interfaces around daisyUI components and custom layouts, then initialized the React application, navigation, and server-side API setup.

Development proceeded feature by feature, with testing alongside interface and functionality changes. The report documents data-flow diagrams, a workflow diagram, a use-case diagram, and interface examples for registration, search results, seat selection, ticket verification, travel history, and operator account history.

The report describes this incremental testing process but does not supply an automated test suite, coverage results, load tests, or a security assessment. I therefore present the documented application features without claiming production-scale validation.

## Outcomes and learning

I completed and submitted the project on 6 March 2024. The resulting application connected the customer booking journey with operator administration, bringing together frontend interfaces, API-backed records, third-party payment, and ticket access.

The work gave me practical experience translating a travel workflow into connected screens and data flows, distinguishing responsibilities across user roles, and integrating external services into a full-stack application. Completion and the documented feature set are the outcomes supported by the report; it does not establish commercial usage, revenue, or quantified performance gains.

## Limitations and future work

The submitted version has four documented limitations:

- **Cancellation and refunds:** customers cannot cancel a completed booking; a cancellation policy and refund system remain future work.
- **Bus verification:** operator administrators can add buses without a separate bus-verification step.
- **Seat layouts:** only single-deck buses are supported.
- **Travel points:** customers have only one boarding point and one drop-off point available.

The report proposes cancellation and refunds, double-decker layouts and seat customization, improved booking interfaces, local payment gateways, and an operator payment-withdrawal workflow. These are proposed improvements rather than completed features. Stronger bus verification would also address the documented gap in operator administration.
