from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, EmailStr


# Customer schemas
class CustomerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr


class CustomerResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


# Account schemas
class AccountCreate(BaseModel):
    customer_id: int
    account_type: Literal["Savings", "Current"]
    opening_balance: Decimal = Field(default=Decimal("0.00"), ge=0)


class AccountResponse(BaseModel):
    id: int
    account_number: str
    account_type: str
    balance: Decimal
    customer_id: int

    class Config:
        from_attributes = True


# Transaction request schema
class TransactionCreate(BaseModel):
    account_id: int
    amount: Decimal = Field(gt=0)


# Transaction response schema
class TransactionResponse(BaseModel):
    id: int
    transaction_type: str
    amount: Decimal
    account_id: int

    class Config:
        from_attributes = True
