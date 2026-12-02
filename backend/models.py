from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any, Union
from datetime import date

class EmployeeCreate(BaseModel):
    name: str
    role: str
    department: str
    email: Optional[str] = ""
    phone: Optional[str] = None
    shift_preference: str = "morning"
    max_hours_per_week: int = 40
    skills: List[str] = []
    availability: Union[Dict[str, bool], List[str]] = {}

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    shift_preference: Optional[str] = None
    max_hours_per_week: Optional[int] = None
    skills: Optional[List[str]] = None
    availability: Optional[Union[Dict[str, bool], List[str]]] = None

class RosterRequest(BaseModel):
    week_start: str
    min_shift_hours: int = 8
    max_shift_hours: int = 10
    employees_per_day: int = 3
    employee_ids: Optional[List[int]] = None

class AlertCreate(BaseModel):
    title: str
    message: str
    type: str = "info"
    priority: str = "medium"
    target_roles: List[str] = []
    meeting_time: Optional[str] = None
    created_by: str = "Manager"

class ChatMessage(BaseModel):
    session_id: str
    message: str

class ChatSessionCreate(BaseModel):
    session_id: str


class AuthRegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str
    employee_id: str
    role: str = "employee"


class AuthLoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    employee_id: Optional[str] = None


class RoleUpdateRequest(BaseModel):
    role: str
