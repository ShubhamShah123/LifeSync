from datetime import datetime, timezone, date

from fastapi import Depends, FastAPI, status, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_connection, get_db, FIREBASE_CONFIG
from app.schemas import SignupRequest, LoginRequest

import hashlib
import secrets
import uuid
import pyrebase
import calendar as cal
import os, json

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]

SERVICE_ACCOUNT_INFO_RAW = os.getenv("GOOGLE_SERVICE_ACCOUNT_JSON")
SPREADSHEET_ID = os.getenv("GOOGLE_SPREADSHEET_ID")

if not SERVICE_ACCOUNT_INFO_RAW:
    raise RuntimeError("GOOGLE_SERVICE_ACCOUNT_JSON environment variable is missing")

if not SPREADSHEET_ID:
    raise RuntimeError("GOOGLE_SPREADSHEET_ID environment variable is missing")

try:
    SERVICE_ACCOUNT_INFO = json.loads(SERVICE_ACCOUNT_INFO_RAW)
except json.JSONDecodeError as e:
    raise RuntimeError(f"Invalid Google service account JSON: {e}")

credentials = service_account.Credentials.from_service_account_info(
    SERVICE_ACCOUNT_INFO,
    scopes=SCOPES
)


service = build('sheets', 'v4', credentials=credentials)
sheet = service.spreadsheets()


class Row(BaseModel):
	values: list


class Rows(BaseModel):
	rows: list[list]


class Expense(BaseModel):
	category: str
	date: str
	amount: float
	where: Optional[str] = None
	payment_method: Optional[str] = None
	how: Optional[str] = None
	from_location: Optional[str] = None
	to_location: Optional[str] = None
	details: Optional[str] = None


CATEGORY_CONFIG = {
	"Travel": {
		"date_column": "A",
		"range_columns": "A:F"
	},
	"Groceries": {
		"date_column": "G",
		"range_columns": "G:J"
	},
	"Food Out / Drinks": {
		"date_column": "K",
		"range_columns": "K:N"
	},
	"Rent": {
		"date_column": "O",
		"range_columns": "O:Q"
	},
	"Misc": {
		"date_column": "R",
		"range_columns": "R:U"
	}
}

CATEGORY_CONFIG_v2 = {
    "Travel": {
        "start": 0,
        "fields": [
            "date",
            "amount",
            "how",
            "from_location",
            "to_location",
            "payment_method"
        ]
    },

    "Groceries": {
        "start": 6,
        "fields": [
            "date",
            "amount",
            "where",
            "payment_method"
        ]
    },

    "Food Out / Drinks": {
        "start": 10,
        "fields": [
            "date",
            "amount",
            "where",
            "payment_method"
        ]
    },

    "Rent": {
        "start": 14,
        "fields": [
            "date",
            "amount",
            "payment_method"
        ]
    },

    "Misc": {
        "start": 17,
        "fields": [
            "date",
            "amount",
            "details",
            "payment_method"
        ]
    }
}

app = FastAPI(
	title="LifeSync",
	description="Backend API for the app",
	version="1.0.0"
)

firebase = pyrebase.initialize_app(FIREBASE_CONFIG)
db = firebase.database()

###################################################
# Helper functions
###################################################
def hash_password(password: str) -> str:
	salt = secrets.token_bytes(16)
	hashed_pwd = hashlib.pbkdf2_hmac(
		"sha256",
		password.encode("utf-8"),
		salt,
		600_000
	)
	return f"{salt.hex()}:{hashed_pwd.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
	salt_hex, hash_hex = stored_hash.split(":")

	salt = bytes.fromhex(salt_hex)

	password_hash = hashlib.pbkdf2_hmac(
		"sha256",
		password.encode("utf-8"),
		salt,
		600_000
	)

	return secrets.compare_digest(
		password_hash.hex(),
		hash_hex
	)


def get_next_row(date_column: str, month_name: str):
	result = sheet.values().get(
		spreadsheetId=SPREADSHEET_ID,
		range=f"Expense-{month_name}!{date_column}:{date_column}"
	).execute()

	values = result.get("values", [])
	return len(values) + 1


def get_amount(row):
	if not row or len(row) < 2:
		return 0

	return float(
		row[1]
		.replace("$", "")
		.replace(",", "")
	)


def get_percentage(row):
	if not row or len(row) < 3:
		return 0

	return float(
		row[2]
		.replace("%", "")
	)

def parse_expenses(values):
    expenses = {}

    for category, config in CATEGORY_CONFIG_v2.items():
        start = config.get("start")
        fields = config.get("fields")

        category_key = category.lower()

        # Initialize category
        expenses[category_key] = []

        for row in values[3:]:
            data = row[start:start + len(fields)]

            # No expense
            if not data or not data[0]:
                continue

            expense = dict(zip(fields, data))

            # Convert amount to float
            expense["amount"] = float(
                expense["amount"]
                .replace("$", "")
                .replace(",", "")
            )

            expenses[category_key].append(expense)

    return expenses

######################################################

@app.get("/")
def root():
	print("---- Root API ----")
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Success"}
	)

@app.get("/health")
def health_check():
	print("---- Health Check ----")
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Healthy"}
	)

@app.get('/health/database')
def health_check_database():
	print("---- Health Check Database----")
	try:
		with get_connection() as connection:
			with connection.cursor() as cursor:
				cursor.execute('SELECT 1')
				result = cursor.fetchone()
		return JSONResponse(
			status_code=status.HTTP_200_OK,
			content={
				"status": "DB Healthy",
				"database": result[0]
			}
		)
	except Exception:
		return JSONResponse(
			status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
			content={"status": "DB Not Healthy"}
		)

@app.get('/health/database/sqlalchemy')
def health_check_db_sqlalchemy(
		db: Session = Depends(get_db)
):
	try:
		result = db.execute(text('SELECT 1'))
		value = result.scalar()

		return JSONResponse(
			status_code=status.HTTP_200_OK,
			content={
				"status": "DB Healthy",
				"database": value
			}
		)
	except Exception as e:
		print(f"[-] Database error: {e}")
		return JSONResponse(
			status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
			content={"status": "DB Not Healthy"}
		)

# ----------- AUTH ----------------
@app.post('/auth/signup')
def signup(data: SignupRequest):
	try:
		with get_connection() as connection:
			with connection.cursor() as cursor:
				cursor.execute(
					"SELECT id FROM users WHERE email = %s",
					(data.email,)
				)
				existing_user = cursor.fetchone()
				if existing_user:
					return JSONResponse(
						status_code=status.HTTP_400_BAD_REQUEST,
						content={
							"status": "Email already registered. Please Signin."
						}
					)
				password_hash = hash_password(data.password)
				user_id = uuid.uuid4()
				now = datetime.now(timezone.utc)
				cursor.execute(
					"""
					INSERT INTO users (
						id,
						email,
						password_hash,
						is_active,
						is_verified,
						created_at,
						updated_at
					)
					VALUES (%s, %s, %s, %s, %s, %s, %s)
					RETURNING id, email
					""",
					(
						user_id,
						data.email,
						password_hash,
						True,
						False,
						now,
						now
					)
				)

				user = cursor.fetchone()
				connection.commit()
		return JSONResponse(
			status_code=status.HTTP_201_CREATED,
			content={
				"status": "User created successfully",
				"user": {
					"id": str(user[0]),
					"email": user[1]
				}
			}
		)
	except Exception as e:
		print("[-] Signup Error: ", e)
		return JSONResponse(
			status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
			content={
				"status": "Something went wrong."
			}
		)

"""
Email: axelrod00712@gmail.com
Pass: axelrod00712
"""
@app.post('/auth/login')
def login(data: LoginRequest):
	print("---- Login API ----")
	print(data)
	try:
		with get_connection() as connection:
			with connection.cursor() as cursor:

				cursor.execute(
					"""
					SELECT id, email, password_hash, is_active
					FROM users
					WHERE email = %s
					""",
					(data.email,)
				)

				user = cursor.fetchone()

		# User doesn't exist
		if not user:
			return JSONResponse(
				status_code=status.HTTP_401_UNAUTHORIZED,
				content={
					"message": "Invalid email or password",
					"status_code": 401,
				}
			)

		user_id, email, password_hash, is_active = user

		# User is disabled
		if not is_active:
			return JSONResponse(
				status_code=status.HTTP_401_UNAUTHORIZED,
				content={
					"message": "Invalid email or password",
					"status_code": 401,
				}
			)

		# Check password
		if not verify_password(data.password, password_hash):
			return JSONResponse(
				status_code=status.HTTP_401_UNAUTHORIZED,
				content={
					"message": "Invalid email or password",
					"status_code": 401,
				}
			)

		return JSONResponse(
			status_code=status.HTTP_200_OK,
			content={
				"message": "Login successful",
				"status_code": 200,
				"user": {
					"id": str(user_id),
					"email": email
				}
			}
		)

	except Exception as e:
		print("[-] Login Error:", e)

		return JSONResponse(
			status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
			content={
				"message": "Something went wrong"
			}
		)

# ----------- NUTRITION ----------------
@app.get('/nutrition-schedule')
def nutrition_schedule():
	nutrition_data = db.child('dataset').child(
		'meals').child('profile1').get().val()
	if not nutrition_data:
		return JSONResponse(
			status_code=status.HTTP_404_NOT_FOUND,
			content={"status": "No data found", "status_code": 404, "data": []}
		)

	to_send_list = []
	for meal_id, meal in enumerate(nutrition_data[1:]):
		meal['details'][:] = [d for d in meal['details'] if d is not None]
		to_send_dict = {
			'id': meal_id+1,
			'day': meal['day'],
			'type': meal['type'],
			'num_meals': len(meal['details'])
		}
		to_send_list.append(to_send_dict)
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Got the data",
				 "status_code": 200, "data": to_send_list}
	)


@app.get('/nutrition-details/{day}')
def nutrition_details(day: str):
	meal_details = db.child('dataset').child(
		'meals').child('profile1').child(day).get().val()
	if not meal_details:
		return JSONResponse(
			status_code=status.HTTP_404_NOT_FOUND,
			content={"status": "No data found", "status_code": 404, "data": []}
		)
	meal_details['details'][:] = [
		d for d in meal_details['details'] if d is not None]
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Got the data",
				 "status_code": 200, "data": meal_details}
	)

# ----------- WORKOUT ----------------
@app.get('/workout-schedule')
def workout_schedule(req: Request):
	week = req.query_params.get("week")
	print(f"[+] Week from the client: {week}")
	workout_data = db.child('dataset').child(
		'schedule').child('profile1').get().val()
	if not workout_data:
		return JSONResponse(
			status_code=status.HTTP_404_NOT_FOUND,
			content={"status": "No data found", "status_code": 404, "data": []}
		)
	# print(workout_data)
	workout_sch = {}
	for key, val in workout_data.items():
		newKey = int(key.replace('week', ''))
		print(f"----- WEEK {newKey} -----\n{val}")
		workout_sch[newKey] = val
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Got the data",
				 "status_code": 200, "data": workout_sch}
	)


@app.get('/workout-session')
def workout_session(req: Request):
	exercise_key = req.query_params.get('exercise_key')
	print("[+] Exercise Key from the client: ", exercise_key)
	exercise_data = db.child('dataset').child(
		'exercise').child(exercise_key).get().val()
	print(exercise_data)
	for k, v in exercise_data.items():
		print(k)
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Got the data",
				 "status_code": 200, "data": exercise_data}
	)


@app.get('/workout-history')
def history():
	h_data = db.child('history').get().val()
	if not h_data:
		return JSONResponse(
			status_code=status.HTTP_204_NO_CONTENT,
			content={"status": "No data found.", "status_code": 204}
		)
	to_send_list = []
	for k, v in h_data.items():
		h_dict = {
			'h_date': v.get('date', ''),
			'h_key': k
		}
		to_send_list.append(h_dict)
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "Still Working",
				 "status_code": 200, "data": to_send_list}
	)


@app.get('/workout-report')
def report(req: Request):
	h_key = req.query_params.get('h_key')
	h_data = db.child('history').child(h_key).get().val()
	if not h_data:
		return JSONResponse(
			status_code=status.HTTP_204_NO_CONTENT,
			content={"status": "No data found.", "status_code": 204}
		)
	# print("History data: \n",h_data)
	s_key = h_data.get('sessionId', '')
	s_data = db.child('session').child(s_key).get().val()
	# print("Session Data: \n", s_data)
	to_send_dict = {
		'name': s_data.get('workoutName', ''),
		'day_of_week': s_data.get('day_of_week', ''),
		'date': h_data.get('date', ''),  # Get date from history object
		'total_time_taken': s_data.get('totalTimeTaken', ''),
		'weight': h_data.get('weight', ''),
		'details': {
			'workout_status': h_data.get('workout', ''),
			'workout': s_data.get('exercise', {}),
			'nutrition': {
				'preworkout': h_data.get('preWorkout', ''),
				'breakfast': h_data.get('breakfast', ''),
				'lunch': h_data.get('lunch', ''),
				'snack': h_data.get('snack', ''),
				'dinner': h_data.get('dinner', '')
			}
		}
	}
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={"status": "GOt the detailed report.",
				 "status_code": 200, "data": to_send_dict}
	)

@app.get('/get-week-day')
def get_week_day(req: Request):
	print("---- get week day ----")
	weekNum = req.query_params.get('weekNum')
	exerciseId = req.query_params.get('exerciseId')
	print(weekNum, exerciseId)
	exerciseData = db.child('dataset').child('schedule').child('profile1').child(f'week{weekNum}').get().val()
	print(exerciseData)
	REQD_KEY = ''
	for key, value in exerciseData.items():
		if value.get('id') == exerciseId:
			REQD_KEY = key
			break
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={
			"status": "Success in getting the data.",
			"status_code": 200,
			"data": [{
				'day': REQD_KEY,
				'day_of_week': REQD_KEY.capitalize()
			}]
		}
	)
# ---- FINANCE TRACKING ----
@app.post("/add-row")
def add_single_row(row: Row):
	result = sheet.values().append(
		spreadsheetId=SPREADSHEET_ID,
		range="Sheet6!A1",
		valueInputOption="USER_ENTERED",
		insertDataOption="INSERT_ROWS",
		body={"values": [row.values]}
	).execute()
	return {"updatedRows": result.get("updates").get("updatedRows")}

@app.post("/add-expense")
def add_expense(expense: Expense):
	print("Data from client: ", expense)
	month = expense.date.split('-')[1]
	# print("Month: ", month)
	m_name = cal.month_name[int(month)]
	# print("mName: ",m_name)
	# return JSONResponse(
	# 	status_code=status.HTTP_501_NOT_IMPLEMENTED, 
	# 	content={
	# 		"status": "Still Working",
	# 		"status_code": 501,
	# 		"month": m_name
	# 		# "updatedCells": result.get("updatedCells")
	# 	}
	# )
	category = expense.category
	if category not in CATEGORY_CONFIG:
		raise JSONResponse(
			status_code=status.HTTP_400_BAD_REQUEST,
			content={"status": "Invalid Category", "status_code": 400}
		)

	config = CATEGORY_CONFIG[category]

	# Find the next row for this category
	next_row = get_next_row(config["date_column"], m_name)

	# Create the values based on category
	if category == "Travel":

		values = [[
			expense.date,
			expense.amount,
			expense.how,
			expense.from_location,
			expense.to_location,
			expense.payment_method
		]]

	elif category == "Groceries":

		values = [[
			expense.date,
			expense.amount,
			expense.where,
			expense.payment_method
		]]

	elif category == "Food Out / Drinks":

		values = [[
			expense.date,
			expense.amount,
			expense.where,
			expense.payment_method
		]]

	elif category == "Rent":

		values = [[
			expense.date,
			expense.amount,
			expense.payment_method
		]]

	elif category == "Misc":

		values = [[
			expense.date,
			expense.amount,
			expense.details,
			expense.payment_method
		]]

	# Write directly to the next available row
	result = sheet.values().update(
		spreadsheetId=SPREADSHEET_ID,
		range=f"Expense-{m_name}!{config['date_column']}{next_row}",
		valueInputOption="USER_ENTERED",
		body={
			"values": values
		}
	).execute()

	return JSONResponse(
		status_code=status.HTTP_201_CREATED,
		content={
			"status": "Successfully added",
			"status_code": 201,
			"updatedCells": result.get("updatedCells")
		}
	)

@app.get('/get-transactions')
def get_expense(req: Request):
    print("[+] Get Transaction API")

    month = req.query_params.get('month')

    try:
        result = sheet.values().get(
            spreadsheetId=SPREADSHEET_ID,
            range=f"Expense-{month}!A:U"
        ).execute()

    except HttpError as e:
        if e.resp.status == 400:
            return JSONResponse(
                status_code=status.HTTP_200_OK,
                content={
                    "status": "No expenses found for this month.",
                    "status_code": 404,
                    "data": []
                }
            )

        raise  # Let FastAPI handle unexpected errors

    values = result.get("values", [])
    expenses = parse_expenses(values)

    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "status": "Got the expenses.",
            "status_code": 200,
            "data": expenses
        }
    )

@app.get("/expense-summary")
def get_expense_summary(req: Request):
	print("---- Expense Summary API ----")
	month = req.query_params.get('month')
	print("Month: ",month)
	try:
		result = sheet.values().get(
			spreadsheetId=SPREADSHEET_ID,
			range=f"Expense-{month}!W:Y"
		).execute()
	except HttpError as e:
		if e.resp.status == 400:
			return JSONResponse(
				status_code=status.HTTP_200_OK,
				content={
					"status": "No summary found for this month.",
					"status_code": 404,
					"data": []
				}
			)

		raise  # Let FastAPI handle unexpected errors
		
	# end try

	values = result.get("values", [])

	rows = {}
	print("Values: \n",values)

	for row in values:
		if row:
			rows[row[0]] = row

	categories = [
		{
			"category": "Travel",
			"amount": get_amount(rows.get("Travel Total")),
			"percentage": get_percentage(rows.get("Travel Total"))
		},
		{
			"category": "Groceries",
			"amount": get_amount(rows.get("Grocery Total")),
			"percentage": get_percentage(rows.get("Grocery Total"))
		},
		{
			"category": "Food Out / Drinks",
			"amount": get_amount(rows.get("Food Total")),
			"percentage": get_percentage(rows.get("Food Total"))
		},
		{
			"category": "Rent",
			"amount": get_amount(rows.get("Rent Total")),
			"percentage": get_percentage(rows.get("Rent Total"))
		},
		{
			"category": "Misc",
			"amount": get_amount(rows.get("Misc Total")),
			"percentage": get_percentage(rows.get("Misc Total"))
		}
	]

	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={
			"status": "Got the data.",
			"status_code": 200,
			"data": {
				"total": get_amount(rows.get("Total Expense")),

				"categories": categories,

				"payment_methods": [
					{
						"method": "Cash",
						"amount": get_amount(rows.get("Cash Total"))
					},
					{
						"method": "Card",
						"amount": get_amount(rows.get("Card Total"))
					}
				]
			}
		}
	)

# ---- SESSION ----
@app.get('/get-session-progress')
def get_session_progress(req: Request):
	print("[+] Getting session progress...")
	date = req.query_params.get('query_date')
	print("Date from client: ", date)
	return JSONResponse(
		status_code=status.HTTP_501_NOT_IMPLEMENTED,
		content={
			"status": "Still working",
			"status_code": 501,
			"data": []
		}
	)

@app.post('/upload-session')
async def upload_session(req: Request):
	print("---- Upload Session ----")
	data = await req.json()
	print(data)
	sessData = db.child('session').push(data)
	formatted_date = datetime.strptime(data['date'], "%Y-%m-%d").strftime("%b %d, %Y")
	print(formatted_date)
	if sessData:
		hist_data = db.child('history').order_by_child('date').equal_to(formatted_date).get()
		hKey = None
		for hItem in hist_data.each():
			hKey = hItem.key()
		hUpdateResult = db.child('history').child(hKey).update({'sessionId': sessData['name']})
		if hUpdateResult:
			count = db.child('streak').get().val()
			db.update({'streak': count + 1})
			db.update({'last_streak_update': date.today().isoformat()})
			new_count = db.child('streak').get().val()
			return JSONResponse(
				status_code=status.HTTP_201_CREATED,
				content={
					"status": "Successfully added the session data and updated in the history.",
					"status_code": 201,
					"data": sessData['name'],
					"streak": new_count
				}
			)
		else:
			return JSONResponse(
				status_code=status.HTTP_400_BAD_REQUEST,
				content={
					"status": "Failed.",
					"status_code": 400,
					"data": []
				}
			)
	else:
		return JSONResponse(
			status_code=status.HTTP_400_BAD_REQUEST,
			content={
				"status": "Failed.",
				"status_code": 400,
				"data": []
			}
		)

# ---- PROGRESS ----
@app.get('/get-daily-check-in')
def get_daily_check_in(req: Request):
	print("---- get daily check in ----")
	query_date = req.query_params.get('query_date')
	print(query_date)
	history_data = db.child('history').order_by_child('date').equal_to(query_date).get()
	sVal = None
	sKey = None
	for sItem in history_data.each():
		sVal = sItem.val()
		sKey = sItem.key()


	to_send_data = {
		'sKey': sKey,
		'sVal': sVal
	}
	# DAILY_KEY = None
	# for key, val in daily_data.items():
	# 	print(key, val)
	return JSONResponse(
		status_code=status.HTTP_200_OK,
		content={
			"status": "Got the data.",
			"status_code": 200,
			"data": [to_send_data]
		}
	)

@app.put('/upload-daily-check-in')
async def upload_daily_check_in(req: Request):
	print("---- Upload Daily Check In ----")
	data = await req.json()
	print("Data from client: \n", data)
	query_date = data['date']
	hist_data = db.child('history').order_by_child('date').equal_to(query_date).get()
	if hist_data.val():
		print("[+] Yes Data:")
		print(hist_data.val())
		hKey = None
		for hItem in hist_data.each():
			hKey = hItem.key()
			data['sessionId'] = hItem.val()['sessionId']
		print("Hist data key: ", hKey)
		hUpdateResult = db.child('history').child(hKey).update(data)
		if hUpdateResult:
			return JSONResponse(
			status_code=status.HTTP_200_OK ,
			content={
					"status": "Successfully Updated.",
					"status_code": 200,
					"data": []
				}
			)
		else:
			return JSONResponse(
			status_code=status.HTTP_400_BAD_REQUEST  ,
			content={
					"status": "Updating Failed.",
					"status_code": 400,
					"data": []
				}
			)
	else: 
		hist_data_obj = db.child('history').push(data)
		if hist_data_obj:
			return JSONResponse(
				status_code=status.HTTP_201_CREATED,
				content={
					"status": "Successfully added data.",
					"status_code": 201,
					"data": hist_data_obj['name']
				}
			)
		else:
			return JSONResponse(
				status_code=status.HTTP_417_EXPECTATION_FAILED  ,
				content={
					"status": "Failed adding the data.",
					"status_code": 417,
					"data": []
				}
			)

@app.get('/user-profile')
def get_user_profile(req: Request):	
	print("--- get user profile ----")
	userId = req.query_params.get('userId')
	print("[+] user id: ", userId)
	try:
		with get_connection() as connection:
			with connection.cursor() as cursor:

				cursor.execute(
					"""
					SELECT email, is_active, is_verified
					FROM users
					WHERE id = %s
					""",
					(userId,)
				)

				user = cursor.fetchone()

		# User doesn't exist
		if not user:
			return JSONResponse(
				status_code=status.HTTP_401_UNAUTHORIZED,
				content={
					"message": "Invalid email or password",
					"status_code": 401,
				}
			)
		else:
			return JSONResponse(
				status_code=status.HTTP_200_OK,
				content={
					"message": "Got the user profile!",
					"status_code": 200,
					"data": [
						{
							"email": user[0],
							"is_active": user[1],
							"is_verified": user[2],
						}
					]
				}
			)	

	except Exception as e:
		print("[-] Error:", e)

		return JSONResponse(
			status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
			content={
				"message": "Something went wrong"
			}
		)

@app.get('/streak-data')
def get_streak_data():
	print("streak data")
	count = db.child('streak').get().val()
	print(count, type(count))
	db.update({'streak': count + 1})
	return JSONResponse(
			status_code=status.HTTP_200_OK,
			content={
				"message": "Something went wrong"
			}
		)
	
