import httpx
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import Job, Part
from ..schemas import ChatRequest, ChatResponse

router = APIRouter(prefix="/api", tags=["AI Chatbot"])

WORKSHOP_CONTEXT = (
    "Patil Auto Care is a two-wheeler service centre on Gangapur Road, Nashik. "
    "Open 9:30 AM to 7:30 PM, Tuesday to Sunday (closed Mondays). "
    "Services: General Service, Oil Change, Brake & Clutch, Engine & Electrical. "
    "Customers can book online at /book, track their bike via their private link, and earn 1 loyalty point per Rs.100 spent (1 point = Rs.1 discount)."
)


@router.post("/chat", response_model=ChatResponse)
def chat_assistant(payload: ChatRequest, db: Session = Depends(get_db)):
    msg = payload.message.strip()
    lower = msg.lower()
    settings = get_settings()

    # Check if customer passed their private public_token
    job_context = ""
    if payload.public_token:
        job = db.query(Job).filter(Job.public_token == payload.public_token).first()
        if job:
            job_context = (
                f"Customer's bike: {job.vehicle.model} ({job.vehicle.registration_number}), "
                f"Job {job.job_number}, Status: {job.status.replace('_', ' ')}, "
                f"Waiting approval: {job.waiting_for_approval}, Waiting part: {job.waiting_for_part}, "
                f"Estimated cost: Rs.{job.estimated_cost}."
            )

    # Optional external LLM call when LLM_API_KEY is configured
    if settings.llm_api_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={settings.llm_api_key}"
            prompt = f"{WORKSHOP_CONTEXT}\n{job_context}\nUser question: {msg}\nReply concisely in 2-3 sentences."
            r = httpx.post(url, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=8.0)
            if r.status_code == 200:
                data = r.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return ChatResponse(reply=text, source="llm")
        except Exception:
            pass

    # Built-in smart workshop assistant fallback
    if job_context and any(k in lower for k in ("status", "ready", "bike", "when", "cost", "price", "extra")):
        return ChatResponse(reply=job_context, source="workshop_assistant")

    if any(k in lower for k in ("hour", "time", "open", "close", "monday", "sunday", "location", "address", "where")):
        return ChatResponse(
            reply="Patil Auto Care is on Gangapur Road, Nashik. We are open 9:30 AM – 7:30 PM, Tuesday to Sunday (closed on Mondays).",
            source="workshop_assistant",
        )

    if any(k in lower for k in ("book", "appointment", "slot")):
        return ChatResponse(
            reply="You can book a service slot online anytime on our Online Booking page (/book) for Tuesday–Sunday between 9:30 AM and 7:30 PM.",
            source="workshop_assistant",
        )

    if any(k in lower for k in ("loyalty", "point", "discount", "reward")):
        return ChatResponse(
            reply="You earn 1 Loyalty Point for every ₹100 paid via UPI or Cash. Each point equals ₹1 discount on future servicing!",
            source="workshop_assistant",
        )

    if any(k in lower for k in ("stock", "part", "low")):
        low = db.query(Part).filter(Part.quantity <= Part.low_stock_threshold).count()
        return ChatResponse(
            reply=f"Currently there are {low} parts at or below their low-stock threshold in inventory.",
            source="workshop_assistant",
        )

    return ChatResponse(
        reply=(
            "Welcome to Patil Auto Care (Gangapur Road, Nashik)! I can help with workshop hours (Tue–Sun, 9:30 AM–7:30 PM), "
            "online booking (/book), loyalty points (1 pt per ₹100), or your bike's live status."
        ),
        source="workshop_assistant",
    )
