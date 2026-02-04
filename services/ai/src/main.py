"""
AI Service - FastAPI application for insights and correlations
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .api import insights, correlations, recommendations


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("AI Service starting up...")
    yield
    # Shutdown
    print("AI Service shutting down...")


app = FastAPI(
    title="Asset Tracker AI Service",
    description="AI-powered insights and correlations for asset tracking",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(insights.router, prefix="/api/v1/insights", tags=["insights"])
app.include_router(correlations.router, prefix="/api/v1/correlations", tags=["correlations"])
app.include_router(recommendations.router, prefix="/api/v1/recommendations", tags=["recommendations"])


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ai-service"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
