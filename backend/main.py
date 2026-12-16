"""
FastAPI application entry point for Shop Ledger System (Udhaar Khata).
Configures CORS for the React frontend and registers API routers.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, customers, dashboard, entries, predict, reminders, reports

app = FastAPI(title="Shop Ledger System (Udhaar Khata)")

# Allow the Vite React frontend on ports 5173 and 5174
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(customers.router)
app.include_router(entries.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(reminders.router)
app.include_router(predict.router)


@app.get("/")
def health_check():
    """Health-check endpoint to verify the API server is running."""
    return {"status": "ok"}
