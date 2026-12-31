---
title: MedBuddy
description: An academic Android healthcare prototype with individual and hospital registration interfaces, donor-related form fields, and a navigation drawer with home and profile screens.
category: Android healthcare app
year: '2023'
tags: [Java, Android SDK, XML, AndroidX, Material Components, Firebase Firestore, Gradle]
featured: true
sample: false
draft: false
order: 2
visual: none
role: Team project
status: Early prototype
team: Academic team project
period: February 28, 2023 – October 8, 2023
contributions: []
outcomes: []
details:
  - label: Contributors
    value: |-
      Md Istiaque Khalique (Istiaque-here)
      Prokash Paul Pollob (paulpollob)
  - label: Institution
    value: Leading University, Department of Computer Science and Engineering
  - label: Supervisor
    value: Rumel Mohammed Saifur Rahman Pir, Assistant Professor, CSE
links: []
resume:
  enabled: true
  selected: true
  summary: Academic Android healthcare prototype with individual and hospital onboarding interfaces, donor-related inputs, and an initial Firebase Firestore experiment.
  # Omit details to include all project technologies from tags.
  highlights: []
---

## Project overview

MedBuddy is an academic Android project exploring healthcare service discovery and blood donor information. Developed from February 28, 2023 to October 8, 2023, it is associated with Leading University, Department of Computer Science and Engineering, under the supervision of Rumel Mohammed Saifur Rahman Pir, Assistant Professor, CSE.

The interface brings individual registration, hospital onboarding, and healthcare service categories into one mobile application concept. Its strongest implemented foundations are the native screen layouts, registration-routing logic, dashboard navigation, and an initial cloud database experiment. The supplied Android source remains an early prototype, with important account and service workflows still unfinished.

## Purpose and intended audience

The screens suggest a healthcare companion that could help people discover services and provide information relevant to blood donation. This purpose is inferred from the interface and source code; the available project materials do not establish user research or measured healthcare outcomes.

- **Individual users:** people creating a personal account to access the proposed services.
- **Potential blood donors:** users supplying a blood group and last-donation date as part of their profile.
- **Hospital authorities:** organizations entering institutional details, contact information, and a public or private classification.

Separate onboarding paths recognize that individuals and hospitals need different forms. The home interface extends that concept through four visual categories: doctors, blood access, ambulances, and hospitals. These categories communicate the intended direction; they do not yet provide working search, matching, booking, or dispatch services.

## Features and implementation status

The following distinctions describe what is present in the source. Interface or event-handler code does not imply that a complete workflow has been verified on a device.

| Area                    | Present in the source                                             | Remaining work                                                     |
| ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| Login                   | Email/password interface and a Join Now navigation action         | Activate login handling and connect authentication                 |
| Account selection       | Buttons route users to individual or hospital registration        | Connect successful registration to an account and dashboard        |
| Individual registration | Personal and donor-related inputs, date pickers, and terms dialog | Fix initialization, complete validation, and save submitted values |
| Hospital registration   | Institutional form and terms-dialog interactions                  | Implement submission and account creation                          |
| Dashboard               | Toolbar, drawer, and Home/Profile fragment switching              | Provide an entry route from onboarding and replace placeholders    |
| Healthcare categories   | Four image-based home cards                                       | Implement their service workflows                                  |
| Firestore               | Isolated sample document write with success/failure callbacks     | Connect persistence to real application inputs                     |
| Additional controls     | Social-login icons, Theme menu, and logout navigation             | Implement provider login, theme switching, and session termination |

## Registration experience

### Individual registration

The individual form includes first and last name, birth date, photo URL, email, password, gender, phone number, and username. Blood group and last-donation date introduce the donor-related part of the concept. The dropdown defines eight blood groups alongside an initial prompt.

Date-picker dialogs are used for birth and donation dates. A terms-and-conditions dialog offers Agree and Disagree actions that update the checkbox and registration-button state. These native controls provide the building blocks for structured input, although the overall submission and validation flow is incomplete.

### Hospital registration

The hospital form collects an institution name, district, division, website address, contact number, email, username, public/private classification, and photo URL. It also includes a terms checkbox and dialog. The Register button has a listener attached, but the activity does not implement a registration-submission action.

These fields describe intended inputs rather than an established database schema. The source does not define a complete relationship between authenticated accounts, hospital records, or searchable donor information.

## Technology and architecture

MedBuddy uses Java and Android XML layouts with the traditional Android View system. AndroidX AppCompat and Fragments support the screen structure, while Material Components provide text inputs, navigation UI, and shaped images. Gradle declares the application configuration and dependencies.

The configuration specifies Java 8 source and target compatibility, minimum SDK 30, and compile/target SDK 33. Firebase Firestore and Firebase Authentication are declared dependencies. JUnit, AndroidX Test, and Espresso are also included for testing support, although application-specific coverage is not established.

The architecture is Activity-centric: screen classes initialize views, attach listeners, handle user interactions, and initiate navigation. Six Activity classes and three Fragment classes are present. There is no separate ViewModel or repository layer in the inspected implementation.

### Screen flow

`LoginActivity` is the launcher. Its active Join Now action opens `JoinNowActivity`, where the selected account type opens either `UserRegActivity` or `MedRegActivity` through an explicit Intent. Login and registration do not currently navigate to the dashboard.

The dashboard class, named `User`, is an Activity rather than a user-data model. It creates a toolbar and navigation drawer, initially loads `DefaultFragment`, and replaces its content with `HomeFragment` or `ProfileFragment` when selected. Drawer closing and back-button handling are also present. Although navigation-library dependencies are declared, this flow uses explicit Intents and manual fragment transactions.

## Firebase integration experiment

`SecondActivity` contains the database experiment. During activity creation, it constructs a map with hardcoded first-name, last-name, and address values, then attempts to add a document to the Firestore `users` collection. Success and failure listeners display toast feedback.

This demonstrates the structure of an asynchronous cloud write and its callbacks. It is separate from the registration forms, and the inspected source does not establish a successful live-backend operation. Because insertion occurs during activity creation, recreating that activity would attempt another write rather than update a stable account record.

Firebase Authentication is declared, but no account-creation, sign-in, or sign-out calls were found. The logout menu currently opens the login screen without terminating an authenticated session. The integration therefore represents an initial experiment, with account management and form persistence still to be completed.

## Engineering foundations and limitations

The project demonstrates native interface composition, reusable resources, separate onboarding paths, event listeners, date pickers, dialogs, and fragment-based navigation. It also provides an example of asynchronous database feedback. These are concrete implementation foundations for continuing the application.

Source inspection also identified several registration defects. The blood-group selection is read before its adapter is attached, and the radio group is used without initialization. Both introduce null-reference risks. Form values are captured during screen creation rather than submission, the password is read from the email field, and date-picker month values are displayed without converting their zero-based numbering.

Much of the validation is commented out. Login handling is disabled, the profile contains static placeholder content, and the Theme menu reaches a fallback fragment. The long registration forms and home layout use fixed dimensions without scroll containers; some spacing uses pixels, and service images lack content descriptions. Device-size and accessibility checks would be needed before presenting these screens as a reliable user experience.

### Build and verification status

The supplied Android folder includes wrapper scripts but lacks the Gradle wrapper JAR and properties file. Its settings reference an empty `app` module while application configuration and sources sit at the root. These packaging issues need resolution before a reproducible build can be claimed.

Existing tests are template checks for arithmetic and the application package name. They do not verify registration, authentication, navigation, or database behavior. This case study is based on source inspection; it does not claim a successful Android build, device run, deployment, or measured adoption.

## Future development

The next steps would turn the existing interface foundations into a connected application:

1. **Restore the build:** establish a consistent module layout, restore wrapper files, and resolve plugin configuration.
2. **Stabilize registration:** initialize controls correctly, capture values on submission, fix displayed dates, and complete required-field validation.
3. **Complete account workflows:** connect authentication, persist appropriate profile data, and implement session-aware login and logout.
4. **Connect the experience:** route successful onboarding into the dashboard and replace placeholder profile content with account information.
5. **Deliver one service workflow:** choose a healthcare category, define its data source and interactions, and complete it end to end.
6. **Verify the application:** test navigation, consent changes, date boundaries, invalid inputs, network failures, persistence, and layouts across device sizes.

These are proposed improvements. The current project remains an academic prototype whose portfolio value is its native Android interface work, onboarding structure, navigation foundations, and documented implementation path.
