# ЛР3 · Альпинистский клуб

Вариант 15. Python 3.12, Django 5.2.19, PostgreSQL, DRF и Djoser. Инструкция для локальной работы в Windows и PyCharm. В архиве открывай папку `laboratory_work_3`, где лежит `manage.py`. Если работаешь в своём клоне, сначала сохрани локальные правки. Свою базу и существующий `.env` оставь у себя.

## 1. Окружение

Установи Python 3.12 и PostgreSQL с клиентом psql или pgAdmin. Служба PostgreSQL должна работать. Проверено на PostgreSQL 16.2. Для PowerShell в папке проекта выполни команды по очереди.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -c "import secrets; print(secrets.token_hex(40))"
```

Сохрани полученную строку для DJANGO_SECRET_KEY. Если активация в PowerShell недоступна, вызывай `.\.venv\Scripts\python.exe` вместо `python`. В PyCharm выбери этот же интерпретатор. В Linux/macOS для создания окружения используй `python3.12 -m venv .venv`, затем `source .venv/bin/activate`.

## 2. Создание БД один раз

Войди через `psql -U postgres -h 127.0.0.1 -d postgres` или открой Query Tool базы postgres в pgAdmin. Подставь собственный пароль вместо маркера. Выполни каждый SQL-оператор отдельно с автоподтверждением. Право CREATEDB требуется стандартному запуску тестов для временной базы. Для работы сайта оно не нужно.

```sql
CREATE ROLE club_user LOGIN PASSWORD 'ЗАМЕНИ_НА_СВОЙ_ПАРОЛЬ';
CREATE DATABASE club_db OWNER club_user;
ALTER ROLE club_user CREATEDB;
```

В psql вернись в терминал через `\q`. Не создавай повторно уже существующие объекты. Если у тебя есть подходящая база и роль, укажи их реальные значения ниже.

## 3. Локальные настройки

Если `.env` ещё нет, скопируй шаблон в PowerShell.

```powershell
Copy-Item .env.example .env
```

Открой `.env` в редакторе и заполни оба пустых поля. Пример структуры с маркерами для замены:

```ini
DJANGO_SECRET_KEY=СТРОКА_ИЗ_ШАГА_1
DJANGO_DEBUG=True
POSTGRES_DB=club_db
POSTGRES_USER=club_user
POSTGRES_PASSWORD='ПАРОЛЬ_ИЗ_ШАГА_2'
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432
```

В Git добавляется только шаблон. Локальный файл исключён через `.gitignore`. Если меняешь порт в pgAdmin, укажи порт самого сервера. Системные переменные и настройки запуска PyCharm с теми же именами имеют приоритет.

## 4. Первый запуск

```powershell
python manage.py check
python manage.py migrate
python manage.py shell -c "from django.db import connection; c=connection.cursor(); c.execute('SELECT current_database(), current_user, version()'); print(c.fetchone())"
python manage.py createsuperuser
python manage.py loaddata demo
python manage.py practice31
python manage.py test
python manage.py runserver
```

Проверка соединения должна вывести имя базы, роль и версию PostgreSQL. Для сайта создай отдельное имя и пароль. Ввод пароля в терминале обычно не отображается. Загружай demo в свежую базу один раз. Фикстура задаёт конкретные ID и при повторной загрузке может перезаписать изменения. Команда practice31 независима от фикстуры. Она нужна для практики с автомобилями.

Открой [API](http://127.0.0.1:8000/api/) и войди через Log in. На корневом адресе `/` страница не определена. Остановка сервера — Ctrl+C. При следующих запусках обычно достаточно активировать окружение и выполнить `python manage.py runserver`. Во втором терминале с тем же окружением запусти документацию командой `python -m mkdocs serve -a 127.0.0.1:8001` и открой [MkDocs](http://127.0.0.1:8001/).

## Если в прежней SQLite есть личные данные

Миграции создают таблицы. Они не копируют содержимое старой базы. Сохрани резервную копию db.sqlite3. Для переноса учебных объектов **до замены настроек** в старом проекте выполни `python manage.py dumpdata club practice --indent 2 -o lab-data.json`. В новом проекте после migrate загрузи `python manage.py loaddata lab-data.json` вместо demo и practice31. Если файл лежит в другом каталоге, укажи путь. Это перенос только двух приложений. Аккаунты, сессии и токены не входят. Создай администратора отдельно. Не публикуй выгрузку с личными данными.

## Частые затруднения

| Сообщение | Что проверить |
|---|---|
| ImproperlyConfigured | Файл называется .env, лежит рядом с manage.py, обязательные поля заполнены |
| No module named | Интерпретатор PyCharm и терминала совпадает, зависимости установлены |
| connection refused | Запущена служба PostgreSQL, правильно указаны адрес и порт |
| password authentication failed | Имя и пароль роли PostgreSQL, настройки окружения PyCharm |
| permission denied to create database | Право CREATEDB для роли, запускающей тесты |
| relation does not exist | Выполнен migrate в той же базе |
| Нет оформления DRF | Для локальной разработки DJANGO_DEBUG=True, сервер перезапущен |
| 401 или 403 | Проверь вход и статус staff. Подробности в разделе API |

