---
# EDIT HERE: this filename sets /projects/bd-bus/. Change the fields below to
# update Home, Projects and Résumé together. Keep sample/draft false to publish.
title: BD BUS
description: A full-stack bus ticket booking application with seat selection, mobile verification, payments, and dashboards for customers, operators, and administrators.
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
period: August 2023 – March 2024
contributions:
  - Implemented bus search, seat selection, mobile verification, Stripe payments, and email ticket confirmations.
  - Built customer, bus operator, and administrator dashboards for bookings, travel history, buses, and operators.
outcomes:
  - Completed and submitted the undergraduate project on 6 March 2024.
details:
  - label: Institution
    value: Leading University, Department of Computer Science and Engineering
  - label: Supervisor
    value: Prithwiraj Bhattacharjee, Lecturer, CSE
  - label: Project period
    value: 25 August 2023 – 6 March 2024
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
  details: ['React · Node.js · Express.js · MongoDB']
  highlights: []
---

## Project overview

BD BUS is my undergraduate Computer Science and Engineering project at Leading University, developed between August 2023 and March 2024 under the supervision of Prithwiraj Bhattacharjee. It brings the ticket-booking workflow and the tools needed by bus operators into one web application.

## Booking workflow

Customers can search for buses, choose seats, verify their mobile number, and pay through Stripe. The application sends email ticket confirmations and provides booking and travel history through a customer dashboard. A booking supports up to four tickets.

## Three dashboard roles

- **Customers:** manage their profile, review bookings and travel history, and access tickets.
- **Bus operators:** manage bus availability and review bookings through their dashboard.
- **Administrators:** manage buses and operators across the application.

## Implementation

The frontend uses React with Vite, React Router, Tailwind CSS, and daisyUI. Node.js and Express provide the backend, with MongoDB for application data and Firebase for authentication. The booking flow integrates mobile verification, Stripe payments, and email ticket delivery.

I worked across the frontend and backend, connecting the booking process with the dashboards and implementing the features described in my project report. The project was submitted on 6 March 2024.

## Limitations and future work

The submitted version does not support ticket cancellation or refunds. It supports single-deck buses and one boarding and drop-off point per trip. Bus additions also need a stronger verification process.

Potential next steps documented in the report include local payment gateways, double-decker bus layouts, cancellation and refund handling, and operator withdrawal workflows. These are proposed improvements rather than completed features.
