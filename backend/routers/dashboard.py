from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
import io
import pandas as pd
from database import database
from services.dashboard_service import get_dashboard_stats
from services.auth_service import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"], dependencies=[Depends(get_current_user)])


@router.get("/stats")
async def dashboard_stats():
    employees = [dict(r) for r in await database.fetch_all("SELECT * FROM employees")]
    schedules = [dict(r) for r in await database.fetch_all("SELECT * FROM schedules")]
    alerts = [dict(r) for r in await database.fetch_all("SELECT * FROM alerts")]
    return get_dashboard_stats(employees, schedules, alerts)


@router.post("/analyze")
async def analyze_dataset(file: UploadFile = File(...)):
    """Upload CSV or Excel (.xlsx/.xls) and return basic statistical analysis + rows for charting."""
    filename = (file.filename or "").lower()
    contents = await file.read()

    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload CSV or Excel (.xlsx, .xls).")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {exc}")

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded dataset is empty.")

    numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()
    categorical_cols = [c for c in df.columns if c not in numeric_cols]

    column_stats = []
    for col in df.columns:
        missing = int(df[col].isna().sum())
        unique = int(df[col].nunique(dropna=True))
        if col in numeric_cols:
            series = df[col].dropna()
            column_stats.append({
                "name": str(col),
                "type": "numeric",
                "missing": missing,
                "unique": unique,
                "min": round(float(series.min()), 2) if not series.empty else None,
                "max": round(float(series.max()), 2) if not series.empty else None,
                "mean": round(float(series.mean()), 2) if not series.empty else None,
                "median": round(float(series.median()), 2) if not series.empty else None,
                "std": round(float(series.std()), 2) if len(series) > 1 else 0.0,
            })
        else:
            top_val = df[col].mode().iloc[0] if not df[col].dropna().empty else None
            column_stats.append({
                "name": str(col),
                "type": "categorical",
                "missing": missing,
                "unique": unique,
                "top": str(top_val) if top_val is not None else "—",
            })

    # Convert records safely for JSON serialization
    preview_df = df.head(500).where(pd.notnull(df.head(500)), None)
    records = preview_df.to_dict(orient="records")

    return {
        "filename": file.filename,
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "missing_total": int(df.isna().sum().sum()),
        "numeric_columns": [str(c) for c in numeric_cols],
        "categorical_columns": [str(c) for c in categorical_cols],
        "all_columns": [str(c) for c in df.columns],
        "column_stats": column_stats,
        "records": records,
    }
