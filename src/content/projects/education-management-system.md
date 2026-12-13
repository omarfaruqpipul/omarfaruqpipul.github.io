---
title: Education Management System
description: A team-built Java Swing desktop application for university administration, attendance, and academic results, with MySQL-backed records, Access timetable lookup, a scientific calculator, and eight conversion categories.
category: Java desktop application
year: '2021'
tags: [Java, Java Swing, JDBC, MySQL, Microsoft Access, UCanAccess, NetBeans, Apache Ant]
featured: false
sample: false
draft: false
order: 3
visual: none
role: Team member
status: Academic project
team: Team Aunirban — six members
contributions: []
outcomes: []
details:
  - label: Report date
    value: October 29, 2021
  - label: Collaborators
    value: |-
      Tajwar Elahi Chowdhury
      Piyank Deb Nath Pujan
      Dewan Abir Mahmud
      Prokash Paul Pollob
      Md. Istiaque Khalique
  - label: Institution
    value: Leading University, Department of Computer Science and Engineering, Sylhet, Bangladesh
  - label: Course
    value: CSE-2214 — Object Oriented Programming Sessional
  - label: Supervisor
    value: Md. Saidur Rahman Kohinoor, Lecturer, Department of CSE
links: []
resume:
  enabled: false
  selected: false
---

## Project overview

Education Management System is a Java desktop application developed by the six-member Team Aunirban for Leading University's CSE-2214 — Object Oriented Programming Sessional course. I, Md Omar Faruq Pipul, participated as a team member alongside the five collaborators credited in the project information. The project was supervised by Md. Saidur Rahman Kohinoor, Lecturer, Department of CSE.

The application combines university administration, teacher workflows, student academic information, and calculation utilities. Java Swing provides the interfaces, MySQL stores academic and account records through JDBC, and a separate Microsoft Access database supports timetable lookup. The project report is dated October 29, 2021; the available materials do not establish a precise development period or public release date.

This case study describes the team's work collectively. The documented features are supported by source code and the project report, but a fresh build and end-to-end application walkthrough have not been verified.

## Motivation and objectives

The project grew from the team's experience of remote university education during the COVID-19 pandemic. The report describes difficulties coordinating course information, teaching activities, and access to academic results. The team explored a desktop application that could bring these processes into a shared set of interfaces.

The objectives were to support student applications and admission, organize faculty and course assignments, help teachers record attendance and marks, and give students access to academic information. A calculator and converter added tools that could be used without logging in. Easier access and reduced administrative effort were intended benefits, rather than measured outcomes.

## Users and features

| User                        | Supported functionality                                                                       | Important boundary                                                             |
| --------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Public visitor or applicant | Application form, scientific calculator, unit converter                                       | These tools are available from the login interface                             |
| Administrator               | Application review, admission, faculty registration, course allocation, credit initialization | General-purpose student-profile editing is not established                     |
| Teacher                     | Attendance, assessment marks, course-plan URLs, result submission, timetable lookup           | Academic calculations have correctness limitations                             |
| Student                     | Academic profile, assigned courses, course marks, course-plan access, timetable lookup        | Self-service enrollment, fee handling, and profile editing are not established |

The login interface checks credentials against the account table using the selected profession, then opens the corresponding administrator, teacher, or student interface. A password-change dialog also exists. These account workflows need stronger handling before use with real records.

### Administrator workspace

Administrators can list pending applications, inspect submitted details, delete a selected application, or proceed to admission. Admission assigns an academic ID, batch, and section, then writes personal and academic records and creates account credentials. Faculty registration similarly stores teacher identifiers and creates an account.

Course allocation associates courses with teachers and student batches using four course slots per assignment record. The administration interface can also initialize a predefined course-credit list and open the timetable database in an external application for editing.

### Teacher and student workspaces

Teachers select an assigned course, initialize student attendance and marks records, record attendance through individual confirmation dialogs, and enter assignment, tutorial, midterm, and final-examination marks. They can save a course-plan URL and submit results that update student academic totals.

Students see their name, ID, department, batch, section, accumulated credits, and cumulative academic results. They can select an assigned course to inspect assessment components and grade points, open a teacher-provided course plan in the system browser, or look up a batch timetable by day.

## Connected workflows

### Application to admission

An applicant submits program, personal, family, birth-date, and contact information. The application is stored for review. An administrator then assigns academic identifiers and cohort information. Admission code writes the student records, removes the pending application, and creates login credentials. Course allocation prepares the academic information that the student dashboard will subsequently retrieve.

This flow spans multiple SQL operations. It is not wrapped in a single database transaction, so partial failures could leave records inconsistent.

### Course allocation to results

An administrator assigns courses to a teacher and a batch. The teacher initializes the corresponding attendance and marks records, then records participation and assessments. Result submission calculates course grade points and updates cumulative data. Students read the stored results through their own dashboard.

### Timetable lookup

Student lookup queries the Access timetable by batch and day and displays populated time slots. Teacher lookup searches timetable text using day, time, and an identifier. Editing is delegated to an external Access-compatible application; automatic timetable generation is not part of the implementation.

## Scientific calculator and unit converter

The scientific calculator contains handlers for arithmetic, remainder, powers, roots, factorial, reciprocal, logarithms, exponentials, trigonometric and hyperbolic functions, angle conversion, and integer conversion to binary, octal, and hexadecimal. It also includes clear, backspace, and on/off controls.

The converter provides eight dedicated categories:

- **Energy:** conversion between supported energy units.
- **Frequency:** hertz, kilohertz, megahertz, and gigahertz.
- **Fuel economy:** supported fuel-efficiency representations.
- **Mass:** kilograms, grams, milligrams, pounds, and ounces.
- **Pressure:** conversion between supported pressure units.
- **Speed:** conversion between supported speed units.
- **Temperature:** conversion between supported temperature scales.
- **Time:** nanoseconds, microseconds, seconds, and minutes.

Each conversion screen accepts a numeric value and source/destination units. These modules demonstrate mathematical operations, parsing, event handling, and UI state. The report acknowledges factorial and string-conversion limitations, and comprehensive numerical accuracy has not been independently established.

## Technology and architecture

The project targets Java 16 and uses Swing/AWT windows, forms, dialogs, tables, and event listeners. NetBeans GUI Builder pairs Java classes with `.form` files. Apache Ant provides the build configuration. The supplied source inventory contains 32 Java files and 27 form files.

JDBC connects academic and account workflows to a local MySQL database named `institute`, using MySQL Connector/J. Timetable queries use UCanAccess to read `routine.accdb`, a separate Microsoft Access database. Calculator and converter operations run locally without a database connection.

The architecture centers on screens and shared database helpers. Some persistence operations are extracted into utility classes; others remain alongside SQL and business logic in UI handlers. Static fields also carry user identifiers and screen references between parts of the application. This provides partial separation of responsibilities rather than a strictly layered MVC design.

## Data model and academic calculations

Source queries identify account, pending-application, student, teacher, course-assignment, and course-credit tables. Student IDs, batch numbers, teacher short names, and course strings connect the records logically. A fully enforced foreign-key model is not established by the available materials.

Attendance and marks are stored in separate tables for each course. Combined with four fixed assignment slots, this simplifies some queries but duplicates structures and limits extensibility. No complete schema export or migration set was supplied.

Attendance marks are calculated from the fraction of classes attended multiplied by a teacher-entered allocation. Total marks combine attendance, assignment, two tutorials, midterm, and final-examination components. Rounded totals map to grade points, from 4.00 at 80 or above to 0.00 below 40. Cumulative processing intends to divide accumulated grade-point × credit by total credits.

These formulas describe intended code behavior, not a validated academic policy. Repeated result submission adds to existing totals; zero-class attendance is not explicitly guarded; and one grading branch changes a shared credit variable in a way that may affect subsequent students. Table creation and later queries also disagree on the column name used for cumulative results.

## Engineering challenges and verification limits

The report identifies database integration, Swing interface construction, numeric conversion, and collaboration during remote learning as major challenges. The team connected independently developed modules and worked together on styling, debugging, integration, diagrams, documentation, and demonstration material.

The project demonstrates practical foundations in Java programming, event-driven interfaces, relational data access, and translating academic processes into software. Its strongest portfolio story is the breadth of integrated workflows in an early team project.

Reproducibility remains limited. Several dependency references use absolute Windows paths, the distribution lacks required Access-driver dependencies, and the configured entry point differs from the class containing the inspected `main` method. A packaged JAR exists, but successful startup and synchronized source/build artifacts have not been established.

Additional concerns include string-concatenated SQL, plaintext password handling, embedded connection settings, uneven error reporting, and inconsistent database initialization. Some timetable and attendance operations also need review. No automated application test suite was found, and no fresh GUI walkthrough, live database validation, performance benchmark, or production deployment was verified for this case study.

## Future development

The original report proposes library management, semester-wise progress reports, interface improvements, and converter categories for length, volume, data transfer rate, and digital storage.

A practical continuation would first correct startup and dependency packaging and provide a verified schema with fictional sample data. Next steps would normalize enrollment and assessment records, add transactions and constraints, and make result submission safe to repeat. Account handling would benefit from password hashing, parameterized queries, explicit authorization, and external connection configuration.

Separating database operations and calculations from UI handlers would make focused tests easier. Useful scenarios include grading thresholds, zero denominators, attendance cancellation, invalid numeric input, factorial limits, and conversion round trips. Background database work and consistent validation would also improve interface responsiveness and feedback. These remain proposed improvements rather than delivered capabilities.
