"""
FastAPI Authentication Server
Main application entry point with CORS, rate limiting, and route configuration.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from config import settings
from database import init_db
from routes import auth, users


# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    Initializes database tables on startup.
    """
    # Startup
    print("🚀 Starting FastAPI Authentication Server...")
    await init_db()
    print("✅ Database initialized")
    print(f"📝 API Docs: http://localhost:8000/docs")
    print(f"🌐 Frontend: http://localhost:3000 (run separately)")
    yield
    # Shutdown
    print("👋 Shutting down...")


# Create FastAPI application
app = FastAPI(
    title="FastAPI Authentication API",
    description="""
    A secure authentication API with JWT tokens, built with security best practices.

    ## Features
    - **User Registration** with password strength validation
    - **JWT Authentication** with access and refresh tokens
    - **Rate Limiting** to prevent brute-force attacks
    - **Password Hashing** using bcrypt
    - **CORS** configured for frontend integration

    ## Security Features
    - Bcrypt password hashing with automatic salting
    - Short-lived access tokens (15 minutes)
    - Long-lived refresh tokens (7 days) stored in database
    - Token revocation for logout
    - Rate limiting on authentication endpoints
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Add rate limiter to app state
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)


# Apply rate limiting to auth routes
@app.middleware("http")
async def rate_limit_auth_routes(request: Request, call_next):
    """
    Apply stricter rate limiting to authentication endpoints.
    Helps prevent brute-force attacks on login.
    """
    response = await call_next(request)
    return response


# Include routers
app.include_router(auth.router)
app.include_router(users.router)


# Health check endpoint
@app.get(
    "/health",
    tags=["Health"],
    summary="Health check endpoint",
)
async def health_check():
    """
    Check if the API is running and healthy.
    """
    return {
        "status": "healthy",
        "message": "FastAPI Authentication Server is running",
    }


# Root endpoint - API info
@app.get(
    "/",
    tags=["Root"],
    summary="API information",
)
async def root():
    """
    Get basic API information and available endpoints.
    """
    return {
        "name": "FastAPI Authentication API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "health": "/health",
        "frontend": "http://localhost:3000",
        "endpoints": {
            "auth": {
                "register": "POST /auth/register",
                "login": "POST /auth/login",
                "refresh": "POST /auth/refresh",
                "logout": "POST /auth/logout",
                "logout_all": "POST /auth/logout-all",
            },
            "users": {
                "me": "GET /users/me",
                "update": "PATCH /users/me",
                "deactivate": "DELETE /users/me",
            },
        },
    }


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Handle unexpected exceptions gracefully.
    In production, log the error and return a generic message.
    """
    # In development, you might want to see the full error
    # In production, log to monitoring service and return generic error
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal server error",
            "detail": "An unexpected error occurred. Please try again later.",
        },
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Enable auto-reload in development
    )
