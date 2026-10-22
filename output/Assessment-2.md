# PipeLens
### System Architecture Document
**Project:** CI/CD Pipeline Visualizer

**Course:** CSET456 – Special Topics in DevOps

**Version:** 1.0

---

## 1. Project Overview

PipeLens is a web-based application that visualizes CI/CD pipelines running on GitHub Actions.

It allows developers to enter a GitHub repository, view its workflow executions, and understand which pipeline stages have succeeded, failed, or are currently running.

The goal is to make CI/CD pipelines easier to monitor, understand, and debug.

## 2. Problem Statement

CI/CD pipelines automate software building, testing, and deployment. However, understanding pipeline execution, tracking individual stages, and identifying failures can be difficult, particularly for beginners.

PipeLens addresses this problem by presenting pipeline execution information through a simple, interactive visual interface.

## 3. Project Objectives

- Fetch real CI/CD execution data from GitHub Actions.
- Visualize pipeline stages and their execution status.
- Display execution duration and failure information.
- Allow users to inspect previous pipeline executions.
- Provide a simple dashboard for understanding CI/CD workflows.

## 4. System Architecture

PipeLens follows a simple three-layer architecture:

**1. Presentation Layer — Frontend**

Built using Next.js, React, and React Flow.

Responsible for displaying pipeline information, visualizing stages, and handling user interactions.

**2. Application Layer — Backend**

Implemented using Next.js API routes.

Responsible for communicating with GitHub, retrieving workflow information, processing API responses, and preparing visualization data.

**3. Data Layer — External Data Source**

GitHub Actions REST API provides workflow runs, job statuses, timestamps, and execution details.

For the initial version, data is fetched directly from GitHub. A separate database is not required.

### Architecture Data Flow

GitHub Repository → GitHub Actions → GitHub REST API → Next.js Backend → Data Processing → React Flow Dashboard

The frontend communicates with the backend rather than directly accessing GitHub using sensitive credentials.

## 5. Major System Components

| Component | Responsibility |
|---|---|
| Dashboard UI | Display repositories, workflow runs, and pipeline information |
| Pipeline Visualizer | Render jobs as interactive nodes with status indicators |
| API Integration | Retrieve workflow execution data from GitHub |
| Data Processor | Convert GitHub responses into visualization-friendly data |
| Job Details Panel | Display job statuses, durations, steps, and failure details |

## 6. Core Features — First Deliverable

The initial deliverable will focus on four features:

1. **Repository Input:** Users enter a public GitHub repository.
2. **Workflow Selection:** Users can select an available workflow execution.
3. **Pipeline Visualization:** The application displays jobs with their status, including success, failure, running, and skipped.
4. **Job Details:** Selecting a job displays its steps, execution duration, and a link to its GitHub logs.

The first implementation will support a simple, sequential GitHub Actions workflow.

Advanced analytics, multi-provider integrations, and user authentication are outside the initial scope.

## 7. Technology Stack

| Category | Technology |
|---|---|
| Language | TypeScript |
| Frontend | Next.js + React |
| UI Components | shadcn/ui + Tailwind CSS |
| Graph Visualization | React Flow |
| Backend | Next.js Route Handlers |
| Data Source | GitHub REST API |
| Testing | Vitest |
| Version Control | Git + GitHub |
| CI/CD | GitHub Actions |
| Containerization | Docker |

A database may be introduced later if historical data storage becomes necessary.

## 8. Component Interfaces

**Repository Input → Backend**

Accepts a GitHub repository identifier and requests available workflow executions.

**Backend → GitHub API**

Sends HTTP requests to retrieve workflow runs, jobs, and execution details.

**Backend → Data Processor**

Passes API responses for validation, status mapping, and duration calculation.

**Data Processor → Visualizer**

Returns structured nodes and connections to display the selected pipeline.

## 9. Testing Strategy

The application will be tested using Vitest, focusing on:

- Correct processing of successful and failed jobs.
- Accurate calculation of execution durations.
- Handling invalid repository names.
- Handling GitHub API errors and unavailable data.
- Correct rendering of pipeline information.

GitHub Actions will run the project's automated tests when code is pushed.

## 10. Assumptions and Limitations

- The initial version supports GitHub Actions only.
- Users initially work with public repositories.
- The first visualizer supports simple sequential workflows.
- Pipeline execution is managed by GitHub Actions, not PipeLens.
- Real-time updates may initially use periodic API requests.
- No permanent data storage is required for the first deliverable.

## 11. Expected Outcome

The completed project will demonstrate a working web application that retrieves actual GitHub Actions workflow information and presents its execution stages visually.

Users will be able to inspect pipeline status, identify failed jobs, and understand the CI/CD execution process through an interactive dashboard.
