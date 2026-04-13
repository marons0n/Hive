# Hive Marketplace - Backend API Routes

## API Overview

**Base URL**: `https://hive.lehigh.edu/api/v1` or `http://lehigh-server:8080/api/v1`

**Authentication**: Session-based (HTTP sessions with cookies)

**Request Headers**:
```
Content-Type: application/json
Cookie: JSESSIONID=<session_id>
```

**Response Format**: JSON

**Standard HTTP Status Codes**:
- 200: Success
- 201: Created
- 204: No Content
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

---

## 1. Authentication **(ALL COMPLETE)**

### 1.1 Register New User **(COMPLETE)**
**POST** `/auth/register`

**Request Body**:
```json
{
  "email": "student@lehigh.edu",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "university": "Lehigh University",
  "graduationYear": 2026,
  "phoneNumber": "+1234567890"
}
```

**Response** (200):
```json
{
  "message": "Verification email sent"
}
```

### 1.2 Verify Email **(COMPLETE)**
**POST** `/auth/verify-email`

**Request Body**:
```json
{
  "email": "student@lehigh.edu",
  "verificationCode": "123456"
}
```

**Response** (201):
```json
{
  "message": "Email verified and registration successful",
  "userId": 123
}
```

### 1.3 Check Email **(COMPLETE)**
**POST** `/auth/check-email`

**Request Body**:
```json
{
  "email": "student@lehigh.edu"
}
```

**Response** (200):
```json
{
  "message": "Email is available"
}
```

### 1.4 Forgot Password Request **(COMPLETE)**
**POST** `/auth/forgot-password`

**Request Body**:
```json
{
  "email": "student@lehigh.edu"
}
```

**Response** (200):
```json
{
  "message": "Password reset code sent to email"
}
```

### 1.5 Login **(COMPLETE)**
**POST** `/auth/login` 

**Request Body**:
```json
{
  "email": "student@lehigh.edu",
  "password": "SecurePass123!"
}
```

**Response** (200):
```json
{
  "sessionId": "abc123...",
  "user": {
    "id": 123,
    "email": "student@lehigh.edu",
    "firstName": "John",
    "lastName": "Doe",
    "profilePicture": "/uploads/profiles/123.jpg"
  }
}
```

### 1.6 Logout **(COMPLETE)**
**POST** `/auth/logout`

**Response** (204): No content

### 1.7 Reset Password **(COMPLETE)**
**POST** `/auth/reset-password`

**Request Body**:
```json
{
  "email": "student@lehigh.edu",
  "verificationCode": "123456",
  "newPassword": "NewSecurePass123!"
}
```

**Response** (200):
```json
{
  "message": "Password has been safely reset"
}
```

---

## 2. User Management

### 2.1 Get Current User Profile **(COMPLETE)**
**GET** `/users/me` 

**Response** (200):
```json
{
  "id": 123,
  "email": "student@lehigh.edu",
  "firstName": "John",
  "lastName": "Doe",
  "university": "Lehigh University",
  "graduationYear": 2026,
  "phoneNumber": "+1234567890",
  "profilePicture": "/uploads/profiles/123.jpg",
  "bio": "Computer Science major, selling dorm essentials",
  "rating": 4.8,
  "totalReviews": 12,
  "createdAt": "2025-01-15T10:30:00Z"
}
```

### 2.2 Update User Profile **(COMPLETE)**
**PUT** `/users/me` 

**Request Body**:
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phoneNumber": "+1234567890",
  "bio": "Updated bio",
  "graduationYear": 2027
}
```

**Response** (200): Updated user object

### 2.3 Delete Current User **(COMPLETE)**
**DELETE** `/users/me`

**Response** (204): No content

### 2.4 Get User By ID **(COMPLETE)**
**GET** `/users/{userId}` 

**Response** (200):
```json
{
  "id": 456,
  "firstName": "Jane",
  "lastName": "Smith",
  "university": "Lehigh University",
  "profilePicture": "https://cdn.hive.app/profiles/456.jpg",
  "bio": "Selling furniture before graduation",
  "rating": 4.9,
  "totalReviews": 25,
  "memberSince": "2024-08-20T10:30:00Z",
  "activeListingsCount": 8
}
```

### 2.5 Get User's Active Listings **(COMPLETE)**
**GET** `/users/{userId}/listings?status=ACTIVE`

**Query Parameters**:
- `status` (optional): ACTIVE, SOLD, INACTIVE
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200):
```json
{
  "content": [
    {
      "id": 789,
      "title": "Queen Bed Frame - white",
      "price": 100.00,
      "condition": "GOOD",
      "images": ["https://cdn.hive.app/listings/789_1.jpg"],
      "status": "ACTIVE",
      "createdAt": "2026-01-20T10:00:00Z"
    }
  ],
  "totalElements": 8,
  "totalPages": 1,
  "currentPage": 0
}
```

### 2.6 Get User Reviews ***TODO!!!***
**GET** `/users/{userId}/reviews`

**Query Parameters**:
- `page` (optional, default: 0)
- `size` (optional, default: 10)

**Response** (200):
```json
{
  "content": [
    {
      "id": 1,
      "reviewerId": 789,
      "reviewerName": "Mike Johnson",
      "rating": 5,
      "comment": "Great seller, item as described!",
      "createdAt": "2026-01-15T14:30:00Z"
    }
  ],
  "averageRating": 4.8,
  "totalReviews": 12
}
```

---

## 3. Listings Management

### 3.1 Create Listing **(COMPLETE)**
**POST** `/listings`

**Request Body**:
```json
{
  "title": "Queen Bed Frame - white",
  "description": "Gently used bed frame, perfect for dorm rooms",
  "price": 100.00,
  "categoryIds": [1, 5],
  "condition": "GOOD",
  "listingType": "ITEM",
  "location": "Campus Area",
  "latitude": 40.6065,
  "longitude": -75.3782,
  "isTradeable": true
}
```

**Note:** `categoryIds` is an array with 1-3 category IDs.

**Response** (201):
```json
{
  "id": 789,
  "userId": 123,
  "title": "Queen Bed Frame - white",
  "description": "Gently used bed frame, perfect for dorm rooms",
  "price": 100.00,
  "categories": [
    {"id": 1, "name": "Furniture"},
    {"id": 5, "name": "Dorm Essentials"}
  ],
  "condition": "GOOD",
  "status": "ACTIVE",
  "createdAt": "2026-01-20T10:00:00Z"
}
```

### 3.2 Upload Listing Images **(COMPLETE)**
**POST** `/listings/{listingId}/images`

**Request**: Multipart form-data
- `files`: array of image files (max 5)

**Response** (200):
```json
{
  "images": [
    {
      "id": 1,
      "imageUrl": "https://cdn.hive.app/listings/789_1.jpg",
      "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg",
      "displayOrder": 0
    },
    {
      "id": 2,
      "imageUrl": "https://cdn.hive.app/listings/789_2.jpg",
      "thumbnailUrl": "https://cdn.hive.app/listings/789_2_thumb.jpg",
      "displayOrder": 1
    }
  ]
}
```

### 3.3 Get All Listings (Marketplace Feed) **(COMPLETE)**
**GET** `/listings`

**Query Parameters**:
- `search` (optional): keyword search
- `categoryIds` (optional): comma-separated category IDs (e.g., "1,5,7")
- `minPrice` (optional): minimum price
- `maxPrice` (optional): maximum price
- `condition` (optional): NEW, LIKE_NEW, GOOD, FAIR, POOR
- `listingType` (optional): ITEM, SERVICE
- `latitude` (optional): user location latitude
- `longitude` (optional): user location longitude
- `radius` (optional, default: 10): search radius in miles
- `sortBy` (optional, default: createdAt): createdAt, price, views
- `sortOrder` (optional, default: DESC): ASC, DESC
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200):
```json
{
  "content": [
    {
      "id": 789,
      "userId": 123,
      "userName": "John Doe",
      "userProfilePicture": "/uploads/profiles/123.jpg",
      "title": "Queen Bed Frame - white",
      "description": "Gently used bed frame...",
      "price": 100.00,
      "status": "ACTIVE",
      "condition": "GOOD",
      "categories": [
        {"id": 1, "name": "Furniture"},
        {"id": 5, "name": "Dorm Essentials"}
      ],
      "images": [
        {
          "thumbnailUrl": "/uploads/listings/789_1_thumb.jpg"
        }
      ],
      "location": "Campus Area",
      "distance": 1.2,
      "isTradeable": true,
      "viewsCount": 45,
      "isFavorited": false,
      "createdAt": "2026-01-20T10:00:00Z"
    }
  ],
  "totalElements": 150,
  "totalPages": 8,
  "currentPage": 0
}
```

### 3.4 Get Listing Details **(COMPLETE)**
**GET** `/listings/{listingId}`

**Response** (200):
```json
{
  "id": 789,
  "userId": 123,
  "userName": "John Doe",
  "userProfilePicture": "/uploads/profiles/123.jpg",
  "userRating": 4.8,
  "title": "Queen Bed Frame - white",
  "description": "Gently used bed frame, perfect for dorm rooms. Bought last year, moving out.",
  "price": 100.00,
  "condition": "GOOD",
  "categories": [
    {"id": 1, "name": "Furniture"},
    {"id": 5, "name": "Dorm Essentials"}
  ],
  "listingType": "ITEM",
  "images": [
    {
      "id": 1,
      "imageUrl": "/uploads/listings/789_1.jpg",
      "displayOrder": 0
    }
  ],
  "location": "Campus Area",
  "latitude": 40.6065,
  "longitude": -75.3782,
  "distance": 1.2,
  "isTradeable": true,
  "status": "ACTIVE",
  "viewsCount": 46,
  "isFavorited": false,
  "createdAt": "2026-01-20T10:00:00Z",
  "updatedAt": "2026-01-20T10:00:00Z"
}
```

### 3.5 Update Listing **(COMPLETE)**
**PUT** `/listings/{listingId}`

**Auth**: Required (must be the listing owner)

**Request Body**:
```json
{
  "title": "Queen Bed Frame - white (Price Reduced!)",
  "description": "Updated description",
  "price": "80",
  "listingType": "ITEM",
  "isTradeable": true,
  "status": "ACTIVE",
  "categoryIds": [1, 5]
}
```

**Notes**:
- `categoryIds` (if provided) replaces all existing categories.
- `status` must be one of `ACTIVE`, `SOLD`, `INACTIVE`.

**Response** (200): Updated listing object

### 3.6 Change Listing Status ***TODO!!!***
**PATCH** `/listings/{listingId}/status`

**Request Body**:
```json
{
  "status": "SOLD"
}
```

**Response** (200):
```json
{
  "id": 789,
  "status": "SOLD",
  "soldAt": "2026-01-25T15:30:00Z"
}
```

### 3.7 Delete Listing **(COMPLETE)**
**DELETE** `/listings/{listingId}`

**Auth**: Required (must be the listing owner)

**Behavior**: Soft-delete (sets listing `status` to `INACTIVE`) so it disappears from the default feed.

**Response** (204): No content

### 3.8 Get Recently Viewed Listings **(COMPLETE)**
**GET** `/listings/recently-viewed`

**Response** (200):
```json
{
  "listings": [
    {
      "id": 789,
      "title": "Queen Bed Frame - white",
      "price": 100.00,
      "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg",
      "viewedAt": "2026-02-01T10:00:00Z"
    }
  ]
}
```

### 3.9 Get Recommended Listings ***TODO!!!***
**GET** `/listings/recommended`

**Query Parameters**:
- `page` (optional, default: 0)
- `size` (optional, default: 10)

**Response** (200): Similar structure to Get All Listings

---

## 4. Categories

### 4.1 Get All Categories **(COMPLETE)**
**GET** `/categories`

**Response** (200):
```json
{
  "categories": [
    {
      "id": 1,
      "name": "Furniture",
      "description": "Beds, desks, chairs, storage",
      "iconUrl": "/icons/furniture.svg",
      "listingCount": 45
    },
    {
      "id": 2,
      "name": "Electronics",
      "description": "Phones, laptops, tablets",
      "iconUrl": "/icons/electronics.svg",
      "listingCount": 32
    }
  ]
}
```

---

## 5. Favorites (Saved Listings)

### 5.1 Add to Favorites **(COMPLETE)**
**POST** `/favorites`  
**Alias:** **POST** `/users/{userId}/favorites`

**Request Body**:
```json
{
  "listingId": 789
}
```

**Response** (201):
```json
{
  "id": 1,
  "listingId": 789,
  "createdAt": "2026-02-01T10:00:00Z"
}
```

### 5.2 Get User's Favorites **(COMPLETE)**
**GET** `/favorites`  
**Alias:** **GET** `/users/{userId}/favorites`

**Query Parameters**:
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200):
```json
{
  "content": [
    {
      "id": 1,
      "listing": {
        "id": 789,
        "title": "Queen Bed Frame - white",
        "price": 100.00,
        "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg",
        "status": "ACTIVE"
      },
      "createdAt": "2026-02-01T10:00:00Z"
    }
  ],
  "totalElements": 5,
  "totalPages": 1
}
```

### 5.3 Remove from Favorites **(COMPLETE)**
**DELETE** `/favorites/{listingId}`  
**Alias:** **DELETE** `/users/{userId}/favorites/{listingId}`

**Response** (204): No content

---

## 6. Messaging

### 6.1 Create/Get Conversation  **(COMPLETE)**
**POST** `/conversations`

**Request Body**:
```json
{
  "otherUserId": 123
}
```

**Response** (201):
```json
{
  "id": 1,
  "otherUser": {
    "id": 123,
    "name": "John Doe",
    "profilePicture": "/uploads/profiles/123.jpg"
  },
  "lastMessage": null,
  "lastMessageAt": null,
  "unreadCount": 0,
  "createdAt": "2026-02-01T10:00:00Z"
}
```

### 6.2 Get All Conversations **(COMPLETE)**
**GET** `/conversations`

**Query Parameters**:
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200):
```json
{
  "content": [
    {
      "id": 1,
      "otherUser": {
        "id": 123,
        "name": "John Doe",
        "profilePicture": "/uploads/profiles/123.jpg"
      },
      "lastMessage": "Is this still available?",
      "lastMessageAt": "2026-02-01T10:30:00Z",
      "unreadCount": 2,
      "createdAt": "2026-02-01T10:00:00Z"
    }
  ],
  "totalElements": 3,
  "totalUnreadCount": 5
}
```

### 6.3 Get Conversation Messages **(COMPLETE)**
**GET** `/conversations/{conversationId}/messages`

**Query Parameters**:
- `page` (optional, default: 0)
- `size` (optional, default: 50)

**Response** (200):
```json
{
  "content": [
    {
      "id": 1,
      "conversationId": 1,
      "senderId": 456,
      "senderName": "Jane Smith",
      "content": "Is this still available?",
      "isRead": true,
      "createdAt": "2026-02-01T10:30:00Z"
    },
    {
      "id": 2,
      "conversationId": 1,
      "senderId": 123,
      "senderName": "John Doe",
      "content": "Yes, still available!",
      "isRead": true,
      "createdAt": "2026-02-01T10:32:00Z"
    }
  ],
  "totalElements": 2
}
```

### 6.4 Send Message **(COMPLETE)**
**POST** `/conversations/{conversationId}/messages`

**Request Body**:
```json
{
  "content": "When can I pick it up?"
}
```

**Response** (201):
```json
{
  "id": 3,
  "conversationId": 1,
  "senderId": 456,
  "content": "When can I pick it up?",
  "isRead": false,
  "createdAt": "2026-02-01T10:35:00Z"
}
```

### 6.5 Mark Messages as Read **(COMPLETE)**
**PATCH** `/conversations/{conversationId}/mark-read`

**Response** (200):
```json
{
  "markedCount": 3
}
```

### 6.6 Get Unread Message Count **(COMPLETE)**
**GET** `/messages/unread-count`

**Response** (200):
```json
{
  "unreadCount": 5
}
```

---

## 7. Trade Offers

### 7.1 Create Trade Offer ***TODO!!!***
**POST** `/trades`

**Request Body**:
```json
{
  "offeredListingId": 101,
  "requestedListingId": 789,
  "message": "I'd like to trade my desk for your bed frame"
}
```

**Response** (201):
```json
{
  "id": 1,
  "proposerId": 456,
  "receiverId": 123,
  "offeredListing": {
    "id": 101,
    "title": "Study Desk - wooden",
    "price": 80.00,
    "thumbnailUrl": "https://cdn.hive.app/listings/101_1_thumb.jpg"
  },
  "requestedListing": {
    "id": 789,
    "title": "Queen Bed Frame - white",
    "price": 100.00,
    "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg"
  },
  "message": "I'd like to trade my desk for your bed frame",
  "status": "PENDING",
  "createdAt": "2026-02-01T11:00:00Z"
}
```

### 7.2 Get Received Trade Offers ***TODO!!!***
**GET** `/trades/received`

**Query Parameters**:
- `status` (optional): PENDING, ACCEPTED, REJECTED
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200):
```json
{
  "content": [
    {
      "id": 1,
      "proposer": {
        "id": 456,
        "name": "Jane Smith",
        "profilePicture": "https://cdn.hive.app/profiles/456.jpg"
      },
      "offeredListing": {
        "id": 101,
        "title": "Study Desk - wooden",
        "price": 80.00,
        "thumbnailUrl": "https://cdn.hive.app/listings/101_1_thumb.jpg"
      },
      "requestedListing": {
        "id": 789,
        "title": "Queen Bed Frame - white",
        "price": 100.00,
        "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg"
      },
      "message": "I'd like to trade my desk for your bed frame",
      "status": "PENDING",
      "createdAt": "2026-02-01T11:00:00Z"
    }
  ],
  "totalElements": 1
}
```

### 7.3 Get Sent Trade Offers ***TODO!!!***
**GET** `/trades/sent`

**Response** (200): Similar structure to received trades

### 7.4 Respond to Trade Offer
**PATCH** `/trades/{tradeId}`

**Request Body**:
```json
{
  "status": "ACCEPTED"
}
```

**Response** (200):
```json
{
  "id": 1,
  "status": "ACCEPTED",
  "respondedAt": "2026-02-01T12:00:00Z"
}
```

### 7.5 Cancel Trade Offer ***TODO!!!***
**DELETE** `/trades/{tradeId}`

**Response** (204): No content

---

## 8. Reviews

### 8.1 Create Review ***TODO!!!***
**POST** `/reviews`

**Request Body**:
```json
{
  "revieweeId": 123,
  "listingId": 789,
  "rating": 5,
  "comment": "Great seller, smooth transaction!"
}
```

**Response** (201):
```json
{
  "id": 1,
  "reviewerId": 456,
  "revieweeId": 123,
  "listingId": 789,
  "rating": 5,
  "comment": "Great seller, smooth transaction!",
  "createdAt": "2026-02-01T15:00:00Z"
}
```

---

## 9. Home Feed

### 9.1 Get Home Feed **(COMPLETE)**
**GET** `/home`

**Query Parameters**:
- `forYouSize` (optional, default: 10, max: 50): Number of "For You" items to retrieve

**Response** (200):
```json
{
  "categories": [
    {
      "id": 1,
      "name": "Furniture",
      "description": "Beds, desks, chairs, storage",
      "listingCount": 45
    }
  ],
  "recentlyViewed": [
    {
      "id": 789,
      "title": "Queen Bed Frame - white",
      "price": 100.00,
      "thumbnailUrl": "https://cdn.hive.app/listings/789_1_thumb.jpg",
      "viewedAt": "2026-02-01T10:00:00Z"
    }
  ],
  "forYou": [
    {
      "id": 789,
      "userId": 123,
      "userName": "John Doe",
      "userProfilePicture": "/uploads/profiles/123.jpg",
      "title": "Queen Bed Frame - white",
      "description": "Gently used bed frame...",
      "price": 100.00,
      "condition": "GOOD",
      "categories": [
        {"id": 1, "name": "Furniture"}
      ],
      "images": [
        {"thumbnailUrl": "/uploads/listings/789_1_thumb.jpg"}
      ],
      "location": "TBD",
      "isTradeable": true,
      "viewsCount": 45,
      "isFavorited": false,
      "createdAt": "2026-01-20T10:00:00Z"
    }
  ]
}
```

---

## 10. Search

### 10.1 Search Listings 
**GET** `/search`

**Query Parameters**:
- `q` (required): search query
- `categoryIds` (optional): comma-separated category IDs
- `minPrice` (optional)
- `maxPrice` (optional)
- `condition` (optional)
- `page` (optional, default: 0)
- `size` (optional, default: 20)

**Response** (200): Similar structure to Get All Listings

### 10.2 Get Search Suggestions
**GET** `/search/suggestions?q=bed`

**Response** (200):
```json
{
  "suggestions": [
    "bed frame",
    "bedding",
    "bedroom furniture"
  ]
}
```

---

## Error Response Format

All error responses follow this structure:

```json
{
  "timestamp": "2026-02-01T10:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": [
    {
      "field": "price",
      "message": "Price must be greater than 0"
    }
  ],
  "path": "/api/v1/listings"
}
```

---

## Rate Limiting (Basic)

- **Authentication endpoints**: 10 requests per minute per IP
- **General API calls**: 100 requests per minute per session
- **Image uploads**: 5 requests per minute per user

---

## API Versioning

Current version: `v1`

Breaking changes will result in a new version (v2, v3, etc.)
Non-breaking changes will be added to existing version.
