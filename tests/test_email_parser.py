import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "task2-telegram-bot" / "python"))

from email_parser import extract_emails


class TestEmailParser(unittest.TestCase):
    def test_single_email(self) -> None:
        self.assertEqual(extract_emails("test@example.com"), ["test@example.com"])

    def test_embedded_in_russian_sentence(self) -> None:
        text = "Привет, запиши пожалуйста мой адрес: Director.Sales+1@NovaSkill.RU."
        self.assertEqual(extract_emails(text), ["director.sales+1@novaskill.ru"])

    def test_multiple_and_deduplicated(self) -> None:
        text = "a@b.co, TEST@domain.io и ещё раз test@domain.io!"
        self.assertEqual(extract_emails(text), ["a@b.co", "test@domain.io"])

    def test_invalid_or_empty(self) -> None:
        self.assertEqual(extract_emails(""), [])
        self.assertEqual(extract_emails(None), [])
        self.assertEqual(extract_emails("просто текст без почты @invalid"), [])


if __name__ == "__main__":
    unittest.main()
