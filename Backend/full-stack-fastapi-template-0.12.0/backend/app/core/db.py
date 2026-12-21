from contextlib import contextmanager
import pymssql

from app.core.config import settings


@contextmanager
def transaction():

    if settings.SQL_DATABASE != "TOEIC_2386400019":
        raise RuntimeError(
            "Refusing to access a non-TOEIC database."
        )

    conn = pymssql.connect(
        server=settings.SQL_HOST,
        port=str(settings.SQL_PORT),
        user=settings.SQL_USER,
        password=settings.SQL_PASSWORD.get_secret_value(),
        database=settings.SQL_DATABASE,
        charset="UTF-8",
        login_timeout=10,
        timeout=60,
        autocommit=False,
        as_dict=True
    )

    try:
        with conn.cursor() as cursor:

            cursor.execute("""
                SET XACT_ABORT ON;
                SET ANSI_NULLS ON;
                SET ANSI_PADDING ON;
                SET ANSI_WARNINGS ON;
                SET ARITHABORT ON;
                SET CONCAT_NULL_YIELDS_NULL ON;
                SET QUOTED_IDENTIFIER ON;
                SET NUMERIC_ROUNDABORT OFF;
            """)

            yield cursor

        conn.commit()

    except BaseException:
        try:
            conn.rollback()
        except pymssql.Error:
            pass

        raise

    finally:
        conn.close()