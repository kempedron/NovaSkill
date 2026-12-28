/**
 * Задача №2 — Telegram-бот @iloyou### -> Google Таблица (лист «Задача 2»)
 *
 * Serverless-реализация на Google Apps Script: работает 24/7 бесплатно,
 * привязана напрямую к вашей Google Таблице с Заданием №1 (сервер не нужен).
 *
 * БЫСТРАЯ НАСТРОЙКА (2 минуты):
 * 1. Откройте вашу Google Таблицу с Заданием №1.
 * 2. Меню: Расширения -> Apps Script.
 * 3. Вставьте весь этот файл в редактор (Code.gs).
 * 4. Вставьте токен бота от @BotFather в константу BOT_TOKEN ниже (или в Script Properties).
 * 5. Нажмите «Начать развертывание» -> «Новое развертывание» -> тип «Веб-приложение»:
 *    - Запуск от имени: «От моего имени»
 *    - У кого есть доступ: «Все» (Anyone)
 *    Скопируйте выданный URL веб-приложения и вставьте его в WEBAPP_URL ниже.
 * 6. Сохраните и запустите функцию setWebhook() в редакторе Apps Script (дайте запрошенные права).
 * 7. Готово! Отправьте боту любой email — он сразу появится на листе «Задача 2».
 */

const CONFIG = {
  // Вставьте токен от @BotFather (или сохраните в Свойствах скрипта с ключом BOT_TOKEN)
  BOT_TOKEN: 'PASTE_YOUR_TELEGRAM_BOT_TOKEN_HERE',
  // Вставьте URL развёрнутого веб-приложения (https://script.google.com/macros/s/.../exec)
  WEBAPP_URL: 'PASTE_YOUR_WEBAPP_URL_HERE',
  // Название листа из ТЗ (точное совпадение)
  SHEET_NAME: 'Задача 2',
  TIMEZONE: 'Europe/Moscow',
};

const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

function getBotToken_() {
  const prop = PropertiesService.getScriptProperties().getProperty('BOT_TOKEN');
  return (prop && prop.trim()) || CONFIG.BOT_TOKEN;
}

function getWebAppUrl_() {
  const prop = PropertiesService.getScriptProperties().getProperty('WEBAPP_URL');
  return (prop && prop.trim()) || CONFIG.WEBAPP_URL;
}

/**
 * Извлекает уникальные валидные email-адреса из произвольного текста.
 */
function extractEmails_(text) {
  if (!text) return [];
  const matches = String(text).match(EMAIL_REGEX) || [];
  const seen = {};
  const result = [];
  for (let i = 0; i < matches.length; i++) {
    const clean = matches[i].toLowerCase().replace(/\.+$/, '');
    if (!seen[clean]) {
      seen[clean] = true;
      result.push(clean);
    }
  }
  return result;
}

/**
 * Возвращает лист «Задача 2» (создаёт с заголовками, если его ещё нет).
 */
function getOrCreateTargetSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Дата и время (МСК)',
      'Email',
      'Telegram Username',
      'Имя',
      'User ID',
      'Исходное сообщение',
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#e2e8f0');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Отправляет ответное сообщение в Telegram.
 */
function sendTelegramMessage_(chatId, text) {
  const token = getBotToken_();
  const url = 'https://api.telegram.org/bot' + token + '/sendMessage';
  const payload = {
    chat_id: chatId,
    text: text,
  };
  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
}

/**
 * Healthcheck для GET-запросов.
 */
function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'NovaSkill Telegram Bot', sheet: CONFIG.SHEET_NAME })
  ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Webhook-обработчик входящих обновлений от Telegram.
 * ВАЖНО: ничего не возвращаем (без ContentService), чтобы Apps Script
 * отдавал Telegram прямой HTTP 200 OK, а не 302 Redirect (который вызывает цикл повторов).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return;
    }

    const update = JSON.parse(e.postData.contents);

    // Дедупликация по update_id: защита от повторной обработки одного сообщения
    if (update.update_id) {
      const cache = CacheService.getScriptCache();
      const cacheKey = 'tg_upd_' + update.update_id;
      if (cache.get(cacheKey)) {
        return;
      }
      cache.put(cacheKey, '1', 21600);
    }

    const message = update.message || update.edited_message;
    if (!message || !message.chat) {
      return;
    }

    const chatId = message.chat.id;
    const text = (message.text || message.caption || '').trim();
    const from = message.from || {};
    const username = from.username ? '@' + from.username : '—';
    const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ') || '—';
    const userId = from.id || '';

    if (text === '/start' || text === '/help') {
      sendTelegramMessage_(
        chatId,
        'Привет! Отправьте мне любой email (например, test@example.com), и я сразу сохраню его в Google Таблицу на лист «Задача 2».'
      );
      return;
    }

    const emails = extractEmails_(text);
    if (emails.length === 0) {
      sendTelegramMessage_(
        chatId,
        'Не удалось распознать email в сообщении. Пожалуйста, отправьте адрес в формате name@domain.com.'
      );
      return;
    }

    const sheet = getOrCreateTargetSheet_();
    const timestamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

    emails.forEach(function (email) {
      sheet.appendRow([timestamp, email, username, fullName, userId, text]);
    });

    const listText = emails.join(', ');
    sendTelegramMessage_(
      chatId,
      'Готово! Email сохранён в Google Таблицу (лист «' + CONFIG.SHEET_NAME + '»):\n' + listText
    );
  } catch (err) {
    Logger.log('doPost error: ' + err);
  }
}

/**
 * Запустите 1 раз после деплоя Web App, чтобы привязать Telegram-бота к Google Apps Script.
 * drop_pending_updates: true сбрасывает зависшие старые обновления из очереди Telegram.
 */
function setWebhook() {
  const token = getBotToken_();
  const webAppUrl = getWebAppUrl_();
  if (!token || token.indexOf('PASTE_') === 0) {
    throw new Error('Укажите BOT_TOKEN в CONFIG или в Свойствах скрипта.');
  }
  if (!webAppUrl || webAppUrl.indexOf('PASTE_') === 0) {
    throw new Error('Укажите WEBAPP_URL после развертывания веб-приложения.');
  }
  const url = 'https://api.telegram.org/bot' + token + '/setWebhook';
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      url: webAppUrl,
      drop_pending_updates: true,
    }),
    muteHttpExceptions: true,
  });
  Logger.log('setWebhook response: ' + res.getContentText());
}

/**
 * Проверка текущего статуса webhook.
 */
function checkWebhook() {
  const token = getBotToken_();
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getWebhookInfo', {
    muteHttpExceptions: true,
  });
  Logger.log('getWebhookInfo response: ' + res.getContentText());
}

/**
 * Отключение webhook (если захотите перейти на Python polling-версию).
 */
function deleteWebhook() {
  const token = getBotToken_();
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/deleteWebhook', {
    muteHttpExceptions: true,
  });
  Logger.log('deleteWebhook response: ' + res.getContentText());
}
