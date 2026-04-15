# Railway Restore Checklist (when restarting)

## 1) Create Database
- Add a new MySQL service in Railway.
- Copy the new credentials (host, user, password, port).

## 2) Restore Backup
- Open MySQL Workbench.
- Server → Data Import.
- Import from Self-Contained File:
  C:\Users\ACER\Documents\dumps\smart_accident_reporting_backup.sql
- Start Import.

## 3) Set Backend Variables
In Railway → secure-nourishment → Variables:
- DB_HOST = <MYSQLHOST>
- DB_NAME = smart_accident_reporting
- DB_USER = <MYSQLUSER>
- DB_PASSWORD = <MYSQLPASSWORD>
- JWT_SECRET = (your value)
- OSRM_BASE_URL = https://router.project-osrm.org
- PORT = 3000

## 4) Deploy Backend
From project folder:
  cmd /c railway up

## 5) Quick Test
- Open app or browser.
- Login with test responder.
- Check reports and map.
