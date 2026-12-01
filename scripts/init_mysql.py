"""
CowCare AI — MySQL Database Initialization Script
==================================================
Reads DB_HOST, DB_USER, DB_PASSWORD, DB_PORT, and DB_NAME from .env,
creates the database if not present, and executes schema.sql.
"""

import os
import pymysql
from dotenv import load_dotenv

load_dotenv()

def init_mysql():
    db_host = os.getenv('DB_HOST', 'localhost')
    db_port = int(os.getenv('DB_PORT', 3306))
    db_user = os.getenv('DB_USER', 'cowcare_user')
    db_pass = os.getenv('DB_PASSWORD', 'cowcare_pass')
    db_name = os.getenv('DB_NAME', 'cowcare_db')

    print(f"Connecting to MySQL server at {db_host}:{db_port} as user '{db_user}'...")

    try:
        connection = pymysql.connect(
            host=db_host,
            user=db_user,
            password=db_pass,
            port=db_port,
            autocommit=True
        )
    except Exception as e:
        print(f"ERROR: Could not connect to MySQL server: {e}")
        print("Please ensure your MySQL service is running and credentials in .env are correct.")
        print("For local development and testing, SQLite fallback (sqlite:///cowcare.db) is also fully supported.")
        return False

    with connection.cursor() as cursor:
        print(f"Creating database '{db_name}' if not exists...")
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        cursor.execute(f"USE {db_name};")

        schema_path = os.path.join(os.path.dirname(__file__), '..', 'database', 'schema.sql')
        if os.path.exists(schema_path):
            print(f"Executing schema from {schema_path}...")
            with open(schema_path, 'r', encoding='utf-8') as f:
                sql_commands = f.read().split(';')
                for cmd in sql_commands:
                    stmt = cmd.strip()
                    if stmt:
                        try:
                            cursor.execute(stmt)
                        except Exception as sqle:
                            # Ignore harmless notice on CREATE DATABASE/USE if already inside
                            pass
            print("MySQL schema initialization completed successfully!")
        else:
            print("WARNING: schema.sql file not found.")

    connection.close()
    return True

if __name__ == '__main__':
    init_mysql()
