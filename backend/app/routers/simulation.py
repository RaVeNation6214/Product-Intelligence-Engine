from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import User
from app.schemas.schemas import SimulationInput, SimulationResult
from app.services.auth_service import get_current_user
from app.services.simulation_engine import simulation_engine

router = APIRouter()


@router.post("/run", response_model=SimulationResult)
def run_simulation(
    data: SimulationInput,
    current_user: User = Depends(get_current_user),
):
    """Run a single simulation with provided parameters."""
    result = simulation_engine.run_simulation(
        conversion_rate=data.current_conversion_rate,
        retention_rate=data.current_retention_rate,
        active_users=data.active_users,
        feature_adoption_percent=data.feature_adoption_percent,
        avg_revenue_per_user=data.avg_revenue_per_user,
    )
    return result


@router.post("/sensitivity")
def run_sensitivity_analysis(
    data: SimulationInput,
    current_user: User = Depends(get_current_user),
):
    """Run sensitivity analysis across adoption % range (for chart data)."""
    results = simulation_engine.sensitivity_analysis(
        conversion_rate=data.current_conversion_rate,
        retention_rate=data.current_retention_rate,
        active_users=data.active_users,
        avg_revenue_per_user=data.avg_revenue_per_user,
    )
    return {"data_points": results}
