# CC_application

A credit card application system for a sample bank. A new customer applies for a card, receives a credit score and a decision, and replaces the first-time PIN with their own.

> **Status:** plan agreed for build, code in progress.

## Flows

1. **Apply:** the customer submits personal, employment and identity details.
2. **Score:** the system returns the customer's stored credit score, or calculates one.
3. **Decide:** the score leads to an approved card, a request for documents, or a rejection. Approved customers get a card number and a first-time PIN.
4. **Change PIN:** the customer proves the card, first-time PIN and identity document, then sets a new PIN. An audit entry is recorded.

Out of scope: physical delivery of the card or PIN, and anything after additional documents are requested.

## Architecture

```
React app  ->  Spring Boot app  ->  one database
                 application   Flow 1
                 rating        Flow 2
                 card          Flows 3 and 4
                 common        errors and shared types
```

This is one Spring Boot application with clear modules, not a set of microservices. Applying, scoring and issuing a card happen in one database transaction, so a customer never ends up half-approved. Each module exposes a service that the others call, and no module uses another module's repository. If one part later needs to scale on its own, it can be extracted at that boundary.

| Part | Technology |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Data JPA, Maven |
| Frontend | React, TypeScript, Vite, Bootstrap 5, React Hook Form, Zod |
| Database | H2, saved to a local file, so nothing needs installing |
| Tests | JUnit 5, Mockito, MockMvc, Vitest, React Testing Library |

## Folder layout and ownership

```
backend/src/main/java/com/squad/creditcard/
  common/        Person 2
  application/   Person 2
  rating/        Person 2
  card/          Person 3
frontend/        Person 1
```

| Person | Responsibility | Branch |
|---|---|---|
| Person 1 | All screens: application form, result, PIN change | `person-1-screens` |
| Person 2 | Project skeleton, application and score | `person-2-apply-score` |
| Person 3 | Card decision, card creation, PIN change, audit | `person-3-card-pin` |

## Build order

1. Person 2 merges the backend skeleton, which holds the shared types and a temporary stand-in for the card module. Person 1 can start at the same time, using mock data.
2. All three then work in parallel, each in their own folders.
3. Person 3 replaces the stand-in with the real card module.
4. Person 1 switches the screens from mock data to the real API.

Each person merges to `main` after every finished step, so `main` always runs.

## API

A change here needs all three people to agree.

### Endpoints

| Call | Request body | Success |
|---|---|---|
| `POST /api/applications` | `fullName, dateOfBirth, email, phone, employmentType, employerName, annualSalaryUsd, existingCardCount, documentType, documentNumber` | `201` with `applicationId, status, score, cardType, creditLimitUsd, cardNumber, firstTimePin` |
| `POST /api/cards/pin` | `cardNumber, firstTimePin, documentNumber, newPin, confirmPin` | `204`, empty body |

- `status` is `APPROVED`, `DOCUMENTS_REQUIRED` or `REJECTED`. The last four response fields are `null` unless it is `APPROVED`.
- `cardType` is `PLATINUM`, `GOLD` or `VISA`.
- `applicationId` is a UUID. Dates are `YYYY-MM-DD`. Card numbers and PINs are strings.

### Field rules

| Field | Rule |
|---|---|
| `fullName` | Required, 2 to 100 characters |
| `dateOfBirth` | Required, at least 18 years old today |
| `email` | Required, valid email |
| `phone` | Required, 10 to 15 digits, optional leading `+` |
| `employmentType` | `SALARIED` or `SELF_EMPLOYED` |
| `employerName` | Required, 2 to 100 characters (business name if self-employed) |
| `annualSalaryUsd` | Required, 0 to 10,000,000, at most 2 decimals |
| `existingCardCount` | Required, whole number from 0 to 20 |
| `documentType` | `PASSPORT` or `PAN` |
| `documentNumber` | Passport: 1 letter and 7 digits. PAN: 5 letters, 4 digits, 1 letter. Trimmed and upper-cased before checking |
| `cardNumber` | 16 digits |
| `firstTimePin`, `newPin`, `confirmPin` | 4 digits each |

### Errors

Every error has the same body: `{"status", "code", "message", "fieldErrors": [{"field", "message"}]}`

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | A field breaks a rule above. `fieldErrors` names the field |
| 400 | `MALFORMED_REQUEST` | The JSON cannot be read, or an enum value is unknown |
| 409 | `DUPLICATE_APPLICATION` | This document already has an approved application |
| 422 | `CARD_DETAILS_MISMATCH` | Card, PIN or document does not match, or the first-time PIN was already used. One message for all, so it does not reveal which was wrong |
| 423 | `CARD_LOCKED` | PIN change is locked after 3 failed attempts |
| 500 | `INTERNAL_ERROR` | Anything unexpected. No technical detail in the message |

## Business rules

### Credit score

Checked in this order. The first match wins.

1. A stored score exists for this document: return it unchanged. The exception is 50: it only means more documents are needed, so applying again calculates a new score.
2. 2 or more existing cards: 300.
3. Salary above 200,000 USD: 500.
4. Salary from 50,000 to 200,000 USD, both ends included: 150.
5. Salary below 50,000 USD: 50.

### Decision

| Score | Status | Card | Limit (USD) |
|---|---|---|---|
| 500 and above | `APPROVED` | Platinum | 40,000 |
| 300 to 499 | `APPROVED` | Gold | 20,000 |
| 150 to 299 | `APPROVED` | Visa | 10,000 |
| 50 to 149 | `DOCUMENTS_REQUIRED` | none | none |
| Below 50 | `REJECTED` | none | none |

The original requirement names only the exact scores 500, 300, 150 and 50. The ranges, and rejecting below 50, are our decisions, because a stored score can be any number.

### Card and PIN

- The card number is 16 digits, unique, and passes the Luhn check. All numbers are fake test data.
- The first-time PIN is 4 random digits, shown once and stored only as a BCrypt hash.
- The new PIN must match its confirmation and differ from the first-time PIN.
- The first-time PIN works once. Three failed attempts lock the PIN change.
- PINs never appear in logs, the audit table or browser storage. Card numbers are never logged in full.

### Known limits

- Salary and card count are typed by the customer and not verified.
- Card numbers are stored in plain text because they are fake. A real system would encrypt or tokenise them.

## Run it

Needs JDK 17 or later, Maven 3.9, and Node 22.12 or later. These commands work once the skeleton and frontend are merged.

```bash
# Terminal 1
cd backend
mvn spring-boot:run        # http://localhost:8080

# Terminal 2
cd frontend
npm install
npm run dev                # http://localhost:5173
```

- **See the database:** open http://localhost:8080/h2-console with JDBC URL `jdbc:h2:file:./data/creditcard`, user `sa`, no password. The console is for local demos only.
- **Start with empty data:** stop the backend and delete `backend/data/`.
- **Run the tests:** `mvn test` in `backend`, and `npm test` in `frontend`.
