import secrets
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from decimal import Decimal
from database import Base, engine, get_db
from models import (
    Customer as CustomerModel,
    Account as AccountModel,
    Transaction as TransactionModel
)
from schemas import (
    CustomerCreate,
    CustomerResponse,
    AccountCreate,
    AccountResponse,
    TransactionCreate,
    TransactionResponse
)

# Create database tables
Base.metadata.create_all(bind=engine)


# Create FastAPI application
app = FastAPI(
    title="Banking Management System",
    description="Backend API for banking operations",
    version="1.0.0"
)


# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Home API
@app.get("/")
def home():
    return {
        "message": "Welcome to Banking Management System"
    }


# Health check API
@app.get("/api/health")
def health_check():
    return {
        "status": "success",
        "message": "Banking API is running"
    }


# Register customer API - POST
@app.post("/api/customers", status_code=201)
def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):

    # Check whether email already exists
    existing_customer = db.query(CustomerModel).filter(
        CustomerModel.email == customer.email
    ).first()

    if existing_customer:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    # Create new customer object
    new_customer = CustomerModel(
        name=customer.name,
        email=customer.email
    )

    try:

        # Save customer into database
        db.add(new_customer)

        db.commit()

        # Get generated customer ID
        db.refresh(new_customer)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    return {
        "message": "Customer registered successfully",
        "customer": {
            "id": new_customer.id,
            "name": new_customer.name,
            "email": new_customer.email
        }
    }


# Get all customers API - GET
@app.get("/api/customers", response_model=list[CustomerResponse])
def get_customers(db: Session = Depends(get_db)):

    customers = db.query(CustomerModel).all()

    return customers


# Update customer API - PUT
@app.put("/api/customers/{customer_id}")
def update_customer(
    customer_id: int,
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):
    # Find customer using ID
    existing_customer = db.query(CustomerModel).filter(
        CustomerModel.id == customer_id
    ).first()

    # Check whether customer exists
    if not existing_customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Check whether another customer already uses this email
    duplicate_email = db.query(CustomerModel).filter(
        CustomerModel.email == customer.email,
        CustomerModel.id != customer_id
    ).first()

    if duplicate_email:
        raise HTTPException(status_code=409, detail="Email already registered")

    # Update customer details
    existing_customer.name = customer.name
    existing_customer.email = customer.email

    # Save changes to PostgreSQL
    db.commit()
    db.refresh(existing_customer)

    return {
        "message": "Customer updated successfully",
        "customer": existing_customer
    }


# Delete customer API - DELETE
@app.delete("/api/customers/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db)
):
    # Find customer using ID
    customer = db.query(CustomerModel).filter(
        CustomerModel.id == customer_id
    ).first()

    # Check whether customer exists
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Delete customer
    db.delete(customer)

    # Save changes to PostgreSQL
    db.commit()

    return {
        "message": "Customer deleted successfully"
    }


# Create Bank Account API - POST    
@app.post("/api/accounts", response_model=AccountResponse, status_code=201)

def create_account(
    account: AccountCreate, 
    db: Session = Depends(get_db)):

    # Check whether customer exists
    customer = db.query(CustomerModel).filter(CustomerModel.id == account.customer_id).first()

    if not customer:
        raise HTTPException(status_code = 404, detail = "Customer not found")
    
     # Generate a 12-digit account number
    account_number = str(
        secrets.randbelow(900000000000) + 100000000000
    )

    # Create new account
    new_account = AccountModel(
        account_number=account_number,
        account_type=account.account_type,
        balance=account.opening_balance,
        customer_id=account.customer_id
    )

    try:
        db.add(new_account)
        db.commit()
        db.refresh(new_account)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Account number conflict. Please try again."
        )

    return new_account


# Get All Bank Accounts API - GET
@app.get("/api/accounts", response_model=list[AccountResponse])
def get_accounts(db: Session = Depends(get_db)):
    accounts = db.query(AccountModel).all()
    return accounts


@app.post("/api/transactions/deposit", response_model=TransactionResponse, status_code=201)
def deposit_money(
    transaction: TransactionCreate,
    db: Session = Depends(get_db)
):
    account = db.query(AccountModel).filter(
        AccountModel.id == transaction.account_id
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    account.balance += transaction.amount

    new_transaction = TransactionModel(
        transaction_type="Deposit",
        amount=transaction.amount,
        account_id=transaction.account_id
    )

    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Deposit failed")

    return new_transaction


# Withdrawal API
@app.post("/api/transactions/withdraw", response_model=TransactionResponse, status_code=201)
def withdraw_money(
    transaction: TransactionCreate,
    db: Session = Depends(get_db)
):
    account = db.query(AccountModel).filter(
        AccountModel.id == transaction.account_id
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    if account.balance < transaction.amount:
        raise HTTPException(
            status_code=400,
            detail="Insufficient account balance"
        )

    account.balance -= transaction.amount

    new_transaction = TransactionModel(
        transaction_type="Withdrawal",
        amount=transaction.amount,
        account_id=transaction.account_id
    )

    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Withdrawal failed")

    return new_transaction


# Transaction history API
@app.get(
    "/api/transactions/{account_id}",
    response_model=list[TransactionResponse]
)
def get_transactions(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(AccountModel).filter(
        AccountModel.id == account_id
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    transactions = db.query(TransactionModel).filter(
        TransactionModel.account_id == account_id
    ).all()

    return transactions