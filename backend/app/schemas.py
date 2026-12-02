from typing import Any, Dict, Literal, Optional
from pydantic import BaseModel, EmailStr, Field

RoleType = Literal["Administrador", "Operador"]
UserStatusType = Literal["activo", "inactivo"]
ThemePreferenceType = Literal["light", "dark", "auto"]


class LoginRequest(BaseModel):
    correo: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserProfile(BaseModel):
    id_usuario: int
    nombre: str
    correo: EmailStr
    rol: RoleType
    estado: UserStatusType
    fecha_creacion: Optional[str] = None
    fecha_actualizacion: Optional[str] = None


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_seconds: int
    user: UserProfile
    message: str


class CreateUserRequest(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=120)
    correo: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    rol: RoleType = "Operador"
    estado: UserStatusType = "activo"


class UpdateUserRequest(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=120)
    correo: EmailStr
    rol: RoleType
    estado: UserStatusType
    password: Optional[str] = Field(default=None, min_length=8, max_length=128)


class UpdateUserRoleRequest(BaseModel):
    rol: RoleType


class UpdateUserStatusRequest(BaseModel):
    estado: UserStatusType


class MessageResponse(BaseModel):
    message: str


class UserPreferencesUpdate(BaseModel):
    tema: ThemePreferenceType = "light"
    zona_preferida_id: Optional[str] = Field(default=None, max_length=64)
    preferencias_visualizacion: Optional[Dict[str, Any]] = None


class UserPreferencesResponse(BaseModel):
    tema: ThemePreferenceType = "light"
    zona_preferida_id: Optional[str] = None
    preferencias_visualizacion: Dict[str, Any] = Field(default_factory=dict)
    fecha_actualizacion: Optional[str] = None
