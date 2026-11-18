from pydantic import BaseModel

"""
Sample Login Info:
{
  "email": "axelrod00712@gmail.com",
  "password": "axelrod00712"
}
"""


class SignupRequest(BaseModel):
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str