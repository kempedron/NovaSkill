"""
Задача №2 — Telegram-бот @iloyou### -> Google Таблица (лист «Задача 2»).

Альтернативная Python-версия (long polling) с записью в Google Sheets через gspread.
Для простого запуска без сервера используйте google-apps-script/Code.gs.
"""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone, timedelta

import gspread
from dotenv import load_dotenv
from google.oauth2.service_account import Credentials
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

from email_parser import extract_emails

load_dotenv()

logging.basicConfig(
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    level=logging.INFO,
)
logger = logging.getLogger("novaskill-bot")

MSK_TZ = timezone(timedelta(hours=3))
SHEET_HEADERS = [
    "Дата и время (МСК)",
    "Email",
    "Telegram Username",
    "Имя",
    "User ID",
    "Исходное сообщение",
]


class SheetsEmailRepository:
    """Appends incoming emails to the target worksheet inside Google Sheets."""

    def __init__(self, spreadsheet_id: str, sheet_name: str, credentials_file: str) -> None:
        scopes = ["https://www.googleapis.com/auth/spreadsheets"]
        creds = Credentials.from_service_account_file(credentials_file, scopes=scopes)
        client = gspread.authorize(creds)
        self._spreadsheet = client.open_by_key(spreadsheet_id)
        self._sheet_name = sheet_name
        self._worksheet = self._get_or_create_worksheet()

    def _get_or_create_worksheet(self) -> gspread.Worksheet:
        try:
            ws = self._spreadsheet.worksheet(self._sheet_name)
        except gspread.WorksheetNotFound:
            ws = self._spreadsheet.add_worksheet(title=self._sheet_name, rows=1000, cols=6)

        if ws.row_count == 0 or not ws.row_values(1):
            ws.append_row(SHEET_HEADERS, value_input_option="USER_ENTERED")
        return ws

    def append_emails(
        self,
        emails: list[str],
        username: str,
        full_name: str,
        user_id: int | str,
        raw_text: str,
    ) -> None:
        timestamp = datetime.now(MSK_TZ).strftime("%Y-%m-%d %H:%M:%S")
        rows = [
            [timestamp, email, username, full_name, str(user_id), raw_text]
            for email in emails
        ]
        self._worksheet.append_rows(rows, value_input_option="USER_ENTERED")


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not update.message:
        return
    await update.message.reply_text(
        "Привет! Отправьте мне любой email (например, test@example.com), "
        "и я сразу сохраню его в Google Таблицу на лист «Задача 2»."
    )


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not update.message:
        return

    text = (update.message.text or update.message.caption or "").strip()
    emails = extract_emails(text)
    if not emails:
        await update.message.reply_text(
            "Не удалось найти email в сообщении. "
            "Отправьте адрес в формате name@domain.com."
        )
        return

    user = update.effective_user
    username = f"@{user.username}" if user and user.username else "—"
    full_name = user.full_name if user else "—"
    user_id = user.id if user else ""

    repo: SheetsEmailRepository = context.application.bot_data["repo"]
    try:
        repo.append_emails(
            emails=emails,
            username=username,
            full_name=full_name,
            user_id=user_id,
            raw_text=text,
        )
    except Exception:
        logger.exception("Failed to append email(s) to Google Sheets")
        await update.message.reply_text(
            "Произошла ошибка при записи в Google Таблицу. Проверьте доступ сервисного аккаунта."
        )
        return

    sheet_name = os.getenv("GOOGLE_SHEET_NAME", "Задача 2")
    await update.message.reply_text(
        f"Готово! Email сохранён в Google Таблицу (лист «{sheet_name}»):\n"
        + ", ".join(emails)
    )


def main() -> None:
    bot_token = os.environ["TELEGRAM_BOT_TOKEN"]
    spreadsheet_id = os.environ["GOOGLE_SPREADSHEET_ID"]
    sheet_name = os.getenv("GOOGLE_SHEET_NAME", "Задача 2")
    credentials_file = os.getenv("GOOGLE_CREDENTIALS_FILE", "service_account.json")

    repo = SheetsEmailRepository(
        spreadsheet_id=spreadsheet_id,
        sheet_name=sheet_name,
        credentials_file=credentials_file,
    )

    app = Application.builder().token(bot_token).build()
    app.bot_data["repo"] = repo
    app.add_handler(CommandHandler(["start", "help"], start_command))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    logger.info("Starting NovaSkill email collector bot...")
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()
