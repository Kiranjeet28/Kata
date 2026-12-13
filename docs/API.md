# Event Ticket Booking System API

Base URL: `/api`

Protected endpoints require `Authorization: Bearer <accessToken>`.
Unless otherwise stated, errors use:

```json
{ "error": "<error message>" }
```

## Authentication

### Register User

`POST /api/auth/register`

Request:

```json
{
  "email": "person@example.com",
  "password": "a-valid-password"
}
```

Password must contain at least 8 characters.

Success: `201 Created`

```json
{
  "user": {
    "id": "user-id",
    "email": "person@example.com",
    "role": "USER"
  }
}
```

Client-supplied roles are not accepted.

### Login

`POST /api/auth/login`

Request:

```json
{
  "email": "person@example.com",
  "password": "a-valid-password"
}
```

Success: `200 OK`

```json
{
  "accessToken": "signed-access-token",
  "user": {
    "id": "user-id",
    "email": "person@example.com",
    "role": "USER"
  }
}
```

### Get Current User

`GET /api/auth/user`

Authentication: required

Success: `200 OK`

```json
{
  "user": {
    "id": "user-id",
    "email": "person@example.com",
    "role": "USER"
  }
}
```

### Get Admin User

`GET /api/auth/admin`

Authentication: required

Role: `ADMIN`

Success: `200 OK`

```json
{
  "user": {
    "id": "admin-id",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

## Events

Event fields:

```json
{
  "id": "event-id",
  "eventCode": "EVT-00000000000000000000000000000001",
  "name": "Summer Jazz Festival",
  "venue": "Riverside Hall",
  "category": "concert",
  "date": "2099-07-14T19:00:00.000Z",
  "price": 45,
  "availableSeats": 120
}
```

Supported categories are `concert`, `conference`, `sports`, and `theatre`.

### List Upcoming Events

`GET /api/events`

Optional query parameters:

| Parameter | Type | Description |
|---|---|---|
| `name` | string | Partial event-name search |
| `venue` | string | Exact venue filter |
| `category` | string | Exact category filter |
| `date` | `YYYY-MM-DD` | Exact UTC date filter |
| `startDate` | `YYYY-MM-DD` | First UTC date in the range, inclusive |
| `endDate` | `YYYY-MM-DD` | Last UTC date in the range, inclusive |
| `minPrice` | number | Minimum price |
| `maxPrice` | number | Maximum price |
| `page` | positive integer | Page number |
| `limit` | positive integer, maximum 100 | Items per page |
| `sortBy` | `date`, `name`, `price` | Sort field |
| `sortOrder` | `asc`, `desc` | Sort direction |

Success: `200 OK`

Without pagination:

```json
{
  "events": []
}
```

### Search Events

`GET /api/events/search`

Authentication: required

Supports the same `name`, `venue`, `category`, `date`, `startDate`, `endDate`, `minPrice`, `maxPrice`,
`page`, `limit`, `sortBy`, and `sortOrder` query parameters as event listing.

Example:

```http
GET /api/events/search?name=Summer&category=concert&minPrice=20&maxPrice=60
```

With pagination:

```json
{
  "events": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

### Create Event

`POST /api/events`

Authentication: required

Role: `ADMIN`

Request:

```json
{
  "name": "Summer Jazz Festival",
  "venue": "Riverside Hall",
  "category": "concert",
  "date": "2099-07-14T19:00:00.000Z",
  "price": 45,
  "availableSeats": 120
}
```

The database generates a unique `eventCode` for each new event. Requests that include `eventCode` or `event_code` return `400 Bad Request` because event codes cannot be supplied or changed. A generated-code collision returns `409 Conflict`.

Success: `201 Created`

```json
{
  "event": {
    "id": "event-id",
    "eventCode": "EVT-00000000000000000000000000000001",
    "name": "Summer Jazz Festival",
    "venue": "Riverside Hall",
    "category": "concert",
    "date": "2099-07-14T19:00:00.000Z",
    "price": 45,
    "availableSeats": 120
  }
}
```

### Update Event

`PUT /api/events/:id`

Authentication: required

Role: `ADMIN`

Request fields are optional:

```json
{
  "name": "Updated Festival Name",
  "venue": "Updated Hall",
  "category": "concert",
  "date": "2099-07-14T19:00:00.000Z",
  "price": 50
}
```

Updating an event preserves its original `eventCode`. Requests that include `eventCode` or `event_code` return `400 Bad Request`.

Success: `200 OK`

```json
{
  "event": {
    "id": "event-id",
    "eventCode": "EVT-00000000000000000000000000000001",
    "name": "Updated Festival Name",
    "venue": "Updated Hall",
    "category": "concert",
    "date": "2099-07-14T19:00:00.000Z",
    "price": 50,
    "availableSeats": 120
  }
}
```

### Delete Event

`DELETE /api/events/:id`

Authentication: required

Role: `ADMIN`

Success: `204 No Content`

An event with related bookings or ticket holds returns `409 Conflict`.

### Add Seats

`POST /api/events/:id/add-seats`

Authentication: required

Role: `ADMIN`

Request:

```json
{
  "seats": 50
}
```

Success: `200 OK`

### Book Event Tickets

`POST /api/events/:id/book`

Authentication: required

Request:

```json
{
  "tickets": 2
}
```

Success: `201 Created`

## Bookings

Booking fields:

```json
{
  "id": "booking-id",
  "user_id": "user-id",
  "event_id": "event-id",
  "quantity": 2,
  "total_price": 90,
  "booking_date": "2026-12-12T07:00:00.000Z",
  "status": "confirmed"
}
```

The server derives `total_price` from the event price and never trusts a client-supplied price.

Responses also include `userId`, `eventId`, `tickets`, `unitPrice`, `totalPrice`, and `bookedAt`.
New bookings snapshot `userName` (the profile name, or email when no name is set), `eventCode`,
`eventName`, `venue`, `category`, and `eventDateTime`. The `event` object contains the event
details used for display. Booking history includes `currentEventDateTime` for cancellation eligibility
and uses the current event details when a legacy booking has no snapshot.

### Create Booking

`POST /api/bookings`

Authentication: required

Request:

```json
{
  "eventId": "event-id",
  "quantity": 2
}
```

Optional header:

```http
Idempotency-Key: unique-retry-key
```

The quantity must be a positive whole number. Retrying with the same idempotency key returns the existing booking without changing seats again.

Success: `201 Created`

```json
{
  "booking": {
    "id": "booking-id",
    "user_id": "user-id",
    "event_id": "event-id",
    "quantity": 2,
    "total_price": 90,
    "booking_date": "2026-12-12T07:00:00.000Z",
    "status": "confirmed"
  }
}
```

Possible `400` responses include invalid quantity, insufficient seats, past event, invalid idempotency key, or insufficient quantity.

### Create Temporary Ticket Hold

`POST /api/bookings/holds`

Authentication: required

Request:

```json
{
  "eventId": "event-id",
  "quantity": 3
}
```

Success: `201 Created`

```json
{
  "hold": {
    "id": "hold-id",
    "user_id": "user-id",
    "event_id": "event-id",
    "quantity": 3,
    "expires_at": "2026-12-12T07:10:00.000Z",
    "status": "held"
  }
}
```

The hold is valid for 10 minutes.

### Confirm Ticket Hold

`POST /api/bookings/holds/:holdId/confirm`

Authentication: required

Success: `201 Created`

```json
{
  "booking": {
    "id": "booking-id",
    "user_id": "user-id",
    "event_id": "event-id",
    "quantity": 3,
    "total_price": 135,
    "booking_date": "2026-12-12T07:00:00.000Z",
    "status": "confirmed"
  }
}
```

Expired, missing, already confirmed, or no-longer-active holds return `400`.

### Cancel Ticket Hold

`DELETE /api/bookings/holds/:holdId`

Authentication: required

Success: `204 No Content`

Missing or already inactive holds return `400`.

### View My Bookings

`GET /api/bookings/me`

Authentication: required

Success: `200 OK`

```json
{
  "bookings": []
}
```

### Cancel Booking

`POST /api/bookings/:id/cancel`

Authentication: required

Only the user who made the booking may cancel it.

Success: `200 OK`

```json
{
  "booking": {
    "id": "booking-id",
    "user_id": "user-id",
    "event_id": "event-id",
    "quantity": 2,
    "total_price": 90,
    "booking_date": "2026-12-12T07:00:00.000Z",
    "status": "cancelled"
  }
}
```
