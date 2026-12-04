# InternSpace – Production-Ready Full-Stack Internship Portal

## Project Overview

InternSpace is a full-stack internship management platform designed to help students discover internship opportunities, submit applications, track their progress, and access internship-related documents and tasks.

The platform provides a structured experience for students and administrators through a responsive frontend, RESTful backend APIs, and a PostgreSQL database.

## Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** Supabase PostgreSQL
- **Authentication:** JWT
- **Deployment:** Vercel and Render
- **Version Control:** Git and GitHub

## 1. User Journey and Mobile Experience

The complete student and administrator workflows were reviewed and polished to provide a consistent user experience.

### Student Experience
- Implemented student registration and login.
- Developed a personalized student dashboard.
- Added internship browsing and domain-based filtering.
- Implemented internship details and application workflows.
- Enabled students to track their application status.
- Integrated access to offer letters and assigned internship tasks.

### Admin Experience
- Developed an administrative dashboard.
- Integrated internship and application management workflows.
- Organized administrative operations for easier management.

### Responsive Design
- Improved layouts for desktop, tablet and mobile screens.
- Reviewed navigation, buttons, forms and page layouts.
- Improved readability and usability across different screen sizes.

## 2. Backend Logging, Health Checks and Documentation

### Backend Logging
Implemented and reviewed backend logging to help monitor application activities and identify errors.

Important events include:
- API request and response errors.
- Authentication failures.
- Application-related operations.
- Database and server errors.

Sensitive information such as passwords and authentication tokens should not be included in logs.

### Health Checks
Implemented and reviewed backend health monitoring to verify application availability and database connectivity.

The health endpoint helps identify whether the backend service and its database connection are functioning correctly.

### Project Documentation
Prepared project documentation describing:
- Project purpose and features.
- Technology stack and architecture.
- Major application modules.
- API functionality.
- Project structure.
- Deployment architecture.
- Testing and quality assurance.

## 3. Quality Assurance and Testing

The application was reviewed across four important quality areas.

### Accessibility Testing
Reviewed:
- Form labels and input accessibility.
- Keyboard navigation.
- Image alternative text.
- Text readability and colour contrast.
- Consistency of user interface elements.

### Performance Testing
Reviewed:
- Page loading performance.
- Image optimization.
- Frontend resource usage.
- Overall website responsiveness.

### Security Testing
Reviewed:
- Authentication and authorization.
- Protected API routes.
- Input validation.
- Error handling.
- Secure handling of application credentials.
- Protection of sensitive user information.

### Regression Testing
Reviewed existing functionality to ensure that improvements did not break previously implemented features.

Important workflows checked:
- Student registration and login.
- Dashboard functionality.
- Internship browsing and filtering.
- Application submission.
- Offer letter access.
- Internship task workflows.
- Administrative operations.

## 4. Deployment Architecture

The application uses separate cloud services for frontend, backend and database management.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |
| Source Code | GitHub |

This separation makes the application easier to maintain, update and deploy.

## 5. Engineering Decisions

The following engineering decisions were used while developing and improving InternSpace:

1. **Separation of frontend and backend:** Kept the user interface and server-side operations separate for better maintainability.
2. **RESTful API architecture:** Organized backend functionality into structured API endpoints.
3. **Relational database:** Used PostgreSQL to manage student, internship and application data.
4. **Authentication and authorization:** Used protected routes to control access to student and administrative features.
5. **Responsive interface:** Focused on usability across desktop, tablet and mobile devices.
6. **Cloud deployment:** Used Vercel and Render to deploy the frontend and backend independently.
7. **Quality assurance:** Reviewed functionality, accessibility, performance and security to improve application reliability.

## 6. Project Deliverables

- Live full-stack internship portal.
- GitHub source code repository.
- Responsive student and admin interfaces.
- Backend REST APIs.
- Supabase database integration.
- Project documentation.
- Testing and quality assurance evidence.
- Project walkthrough video.

## Project Links

- **Live Application:** https://internspace-frontend.vercel.app/
- **GitHub Repository:**https://github.com/LakshithaLaks/Internspace.git
- **Backend:** https://internspace-pf2l.onrender.com

## Conclusion

InternSpace brings together internship discovery, application management and administrative workflows in one full-stack platform.

The Production-Ready Capstone focuses on improving the complete user experience, backend reliability, documentation, security and software quality. The project demonstrates the practical application of full-stack development and deployment concepts.

**InternSpace – Explore Internships. Apply. Grow.**
