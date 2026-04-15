# Railway Start Services Checklist (Laptop)

## 1) Open Railway Dashboard
- Open railway.app
- Open your project

## 2) Start MySQL
- Click MySQL service
- Click "Deploy database"

## 3) Connect MySQL in Workbench
- Use MYSQLHOST, MYSQLPORT, MYSQLUSER, MYSQLPASSWORD
- If DB was removed, import backup:
  C:\Users\ACER\Documents\dumps\smart_accident_reporting_backup.sql

## 4) Start Backend
From project folder:
  cmd /c railway up

## 5) Quick Test
- Open app or browser
- Login and verify reports
