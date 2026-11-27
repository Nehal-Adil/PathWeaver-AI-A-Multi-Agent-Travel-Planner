import os
from pathlib import Path
import traceback
import uuid
import uvicorn

from fastapi import FastAPI, Request, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend import run_travel_agent
import sniffio
# This is to allow nested event loops for async calls in FastAPI
import nest_asyncio
nest_asyncio.apply()

sniffio.current_async_library_cvar.set("asyncio")

# Import shared DB connection, checkpointer and auth dependencies
from db import _conn, checkpointer
from auth import router as auth_router, get_current_user

app = FastAPI(
    title="PathWeaver AI",
    description="LangGraph Multi-Agent Travel Planner with FastAPI and Frontend",
    version="1.0.0"
)

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_credentials=True, # Crucial: allows browser to send/receive HttpOnly cookies
    allow_methods=["*"],
    allow_headers=["*"] 
)

# Register Auth Routes (/api/auth/google, /signup, /login, /me, /logout)
app.include_router(auth_router)


class TravelRequest(BaseModel):
    message: str
    thread_id: str | None = None

class TravelResponse(BaseModel):
    success: bool
    thread_id: str
    answer: str
    assumptions: list[str] = []
    warnings: list[str] = []
    trip: dict = {}


@app.post("/api/travel", response_model=TravelResponse)
def travel_planner(
    request_data: TravelRequest, 
    current_user: dict = Depends(get_current_user)
):
    try:
        user_id = current_user["id"]
        user_message = request_data.message.strip()
        thread_id = request_data.thread_id

        with _conn.cursor() as cur:
            if thread_id:
                # Verify the thread belongs to the user
                cur.execute(
                    "SELECT user_id::text FROM user_threads WHERE thread_id = %s",
                    (thread_id,)
                )
                existing = cur.fetchone()

                if existing and existing["user_id"] != user_id:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Unauthorized to access this thread"
                    )

                if not existing:                           
                    thread_id = None   

            if not thread_id:
                # Create a brand-new thread and bind it to this user in Postgres
                thread_id = str(uuid.uuid4())
                title = user_message[:100] if user_message else "New Travel Thread"
                cur.execute(
                    """
                    INSERT INTO user_threads (thread_id, user_id, title)
                    VALUES (%s, %s, %s)
                    """,
                    (thread_id, user_id, title),
                )

        result = run_travel_agent(
            user_input=user_message,
            thread_id=request_data.thread_id
        )

        return JSONResponse(
            content={
                "success": True,
                "thread_id": thread_id,
                "answer": result["answer"],
                "assumptions": result.get("assumptions", []),
                "warnings": result.get("warnings", []),
                "trip": result.get("trip", []),
                "flight_results": result["flight_results"],
                "hotel_results": result["hotel_results"],
                "itinerary": result["itinerary"],
                "llm_calls": result["llm_calls"],
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        print("ERROR:", e)
        traceback.print_exc()

        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error": str(e)
            }
        )

@app.get("/api/threads")
def list_user_threads(current_user: dict = Depends(get_current_user)):
    with _conn.cursor() as cur:
        cur.execute(
            """
            SELECT thread_id, title, created_at
            FROM user_threads
            WHERE user_id = %s
            ORDER BY created_at DESC
            """,
            (current_user["id"],),
        )
        return {"threads": cur.fetchall()}



@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "message": "AI Travel Planner API is running"
    }


@app.get("/favicon.ico")
async def favicon():
    return JSONResponse(content={})


# Production: serve the built frontend. This must be the LAST line, after all /api routes.
DIST = Path(__file__).parent.parent / "frontend" / "dist"
if DIST.exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="frontend")


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )