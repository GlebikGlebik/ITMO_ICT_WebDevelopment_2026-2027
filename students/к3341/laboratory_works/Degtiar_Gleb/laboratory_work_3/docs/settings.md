# Как Django читает settings.py

## От команды до ответа

`config/settings.py` — обычный модуль Python, в котором проект централизованно задаёт конфигурацию. Такой подход отделяет параметры запуска от логики приложения. Правило подсчёта посетителей Эльбруса находится в `club/analytics.py`, а выбор сервера PostgreSQL — в настройках. Один и тот же код можно запускать на двух компьютерах с разными именами баз и паролями.

1. В `manage.py` вызов `os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")` выбирает модуль, если он ещё не задан. Точка соответствует импорту `config/settings.py`. Параметр `--settings` позволяет выбрать другой модуль. В `config/wsgi.py` и `config/asgi.py` тот же выбор происходит при запуске веб-приложения.
2. Команда передаёт управление Django. При первом обращении к ленивому объекту `django.conf.settings` Django берёт стандартные настройки из `django.conf.global_settings`, импортирует модуль проекта и применяет его имена в верхнем регистре. Списки вроде `MIDDLEWARE` задаются целиком. Функция `required` остаётся вспомогательной функцией Python.
3. При импорте Python выполняет строки сверху вниз. `load_dotenv` загружает локальные значения до чтения пароля. Системные переменные имеют приоритет. Сам Django файл `.env` автоматически не читает. После изменения файла перезапусти сервер.
4. `django.setup()` настраивает приложения, в том числе загружает их модели. Подключение к БД обычно открывается при первом обращении к данным. Один импорт настроек таблицы не создаёт. Схему применяет `migrate`.
5. Например, для `GET /api/clubs/1/` запрос проходит middleware. Маршрут из `config/urls.py` ведёт к `ClubViewSet`. DRF определяет пользователя и проверяет `is_staff`. ORM через драйвер Psycopg читает клуб и его альпинистов из PostgreSQL. `ClubSerializer` формирует вложенное представление. DRF отдаёт HTML или JSON в зависимости от запроса.

В коде приложения настройки читают через общий объект. Так сохраняется поддержка другого модуля настроек и тестовых переопределений.

```python
from django.conf import settings

print(settings.TIME_ZONE)
print(settings.DATABASES["default"]["ENGINE"])
```

## Построчное чтение

Нумерация соответствует файлу из архива. В таблице приведены все непустые строки. Отступы определяют тело функции и условия. Пустые строки визуально разделяют блоки.

| № | Строка | Что происходит |
|---:|---|---|
| 1 | `import os` | Доступ к переменным окружения процесса. |
| 2 | `from pathlib import Path` | Path строит пути с учётом операционной системы. |
| 4 | `from django.core.exceptions import ImproperlyConfigured` | Исключение Django для ошибок конфигурации. |
| 5 | `from dotenv import load_dotenv` | Импорт функции из установленного пакета python-dotenv. |
| 7 | `BASE_DIR = Path(__file__).resolve().parent.parent` | __file__ указывает на этот файл. resolve() получает абсолютный путь. Первый parent ведёт в config, второй — в папку с manage.py. |
| 8 | `load_dotenv(BASE_DIR / ".env")` | Читает .env именно из корня ЛР3, независимо от текущей папки терминала. |
| 11 | `def required(name):` | Функция для обязательной переменной. name — её имя. |
| 12 | `value = os.getenv(name)` | Читает строку, при отсутствии получает None. |
| 13 | `if not value:` | Проверяет отсутствие или пустую строку. |
| 14 | `raise ImproperlyConfigured(f"Задайте {name} в .env или окружении.")` | Прерывает запуск и показывает имя недостающей переменной без её значения. |
| 15 | `return value` | Возвращает полученную строку. |
| 18 | `SECRET_KEY = required("DJANGO_SECRET_KEY")` | Ключ подписи Django. Должен быть постоянным между запусками и отдельным от пароля БД. |
| 19 | `DEBUG = os.getenv("DJANGO_DEBUG", "False").lower() == "true"` | Только строка true без учёта регистра включает отладку. По умолчанию она выключена. В локальном примере включена для разработки. |
| 20 | `ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]"]` | Допустимые имена хоста запроса. Для локального запуска разрешены localhost и оба адреса обратной петли. Это не адрес БД. |
| 22 | `INSTALLED_APPS = [` | Список Django-приложений, доступных проекту. |
| 23 | `"django.contrib.admin",` | Интерфейс администратора /admin/. |
| 24 | `"django.contrib.auth",` | Пользователи, группы, права и аутентификация. |
| 25 | `"django.contrib.contenttypes",` | Описания зарегистрированных типов моделей для системы прав и других приложений. |
| 26 | `"django.contrib.sessions",` | Хранение сессий, по умолчанию в таблице django_session. |
| 27 | `"django.contrib.messages",` | Одноразовые сообщения, например после сохранения в админке. |
| 28 | `"django.contrib.staticfiles",` | Поиск CSS, JavaScript и других статических файлов. |
| 29 | `"rest_framework",` | Django REST Framework и его HTML-интерфейс. |
| 30 | `"rest_framework.authtoken",` | Модель Token и миграции для токенов DRF. |
| 31 | `"djoser",` | Djoser предоставляет операции с аккаунтами. Адреса подключены отдельно в config/urls.py. |
| 32 | `"club",` | Приложение с моделями альпинистского клуба. |
| 33 | `"practice",` | Модели практик и команда practice31. |
| 34 | `]` | Завершает список. |
| 36 | `MIDDLEWARE = [` | Упорядоченная цепочка обработчиков. Запрос идёт сверху вниз, ответ проходит её в обратном порядке. |
| 37 | `"django.middleware.security.SecurityMiddleware",` | Применяет настройки HTTP-заголовков безопасности. |
| 38 | `"django.contrib.sessions.middleware.SessionMiddleware",` | Делает сессию доступной через request.session. |
| 39 | `"django.middleware.common.CommonMiddleware",` | Общая обработка адресов, включая добавление завершающего слеша при подходящем маршруте. В запросах сразу указывай слеш. |
| 40 | `"django.middleware.csrf.CsrfViewMiddleware",` | Проверка CSRF для форм. При сессионном входе DRF также проверяет CSRF для изменяющих запросов. |
| 41 | `"django.contrib.auth.middleware.AuthenticationMiddleware",` | На основе сессии определяет request.user. Поэтому расположен после SessionMiddleware. |
| 42 | `"django.contrib.messages.middleware.MessageMiddleware",` | Подключает хранилище сообщений к запросу. |
| 43 | `"django.middleware.clickjacking.XFrameOptionsMiddleware",` | Задаёт заголовок X-Frame-Options. |
| 44 | `]` | Завершает список. |
| 46 | `ROOT_URLCONF = "config.urls"` | Корневой модуль маршрутов, где подключены роутер, аналитика, admin и auth. |
| 48 | `TEMPLATES = [` | Список движков шаблонов. |
| 49 | `{` | Начало конфигурации первого движка. |
| 50 | `"BACKEND": "django.template.backends.django.DjangoTemplates",` | Встроенный шаблонизатор Django для админки и страниц DRF. |
| 51 | `"DIRS": [],` | Дополнительных общих каталогов шаблонов нет. |
| 52 | `"APP_DIRS": True,` | Разрешает искать templates внутри приложений, включая DRF. |
| 53 | `"OPTIONS": {` | Дополнительные параметры движка. |
| 54 | `"context_processors": [` | Функции, добавляющие данные в контекст шаблона. |
| 55 | `"django.template.context_processors.request",` | Доступ к текущему запросу в шаблоне. |
| 56 | `"django.contrib.auth.context_processors.auth",` | Добавляет пользователя и его права. |
| 57 | `"django.contrib.messages.context_processors.messages",` | Добавляет сообщения интерфейса. |
| 58 | `],` | Завершает вложенный список. |
| 59 | `},` | Завершает вложенный словарь. |
| 60 | `},` | Завершает вложенный словарь. |
| 61 | `]` | Завершает список. |
| 63 | `WSGI_APPLICATION = "config.wsgi.application"` | Путь к WSGI-приложению в config/wsgi.py. ASGI имеет отдельную точку входа. |
| 65 | `DATABASES = {` | Словарь подключений к базам данных. |
| 66 | `"default": {` | Псевдоним подключения, которое по умолчанию использует ORM. |
| 67 | `"ENGINE": "django.db.backends.postgresql",` | Выбор серверного адаптера PostgreSQL. Пакет psycopg обеспечивает связь с сервером. |
| 68 | `"NAME": required("POSTGRES_DB"),` | Имя существующей базы, например club_db. |
| 69 | `"USER": required("POSTGRES_USER"),` | Роль PostgreSQL, например club_user. Отдельна от пользователя сайта. |
| 70 | `"PASSWORD": required("POSTGRES_PASSWORD"),` | Пароль этой роли из окружения. |
| 71 | `"HOST": os.getenv("POSTGRES_HOST", "127.0.0.1"),` | Адрес сервера БД. Если переменной нет, подключение идёт к локальному компьютеру. |
| 72 | `"PORT": os.getenv("POSTGRES_PORT", "5432"),` | Порт PostgreSQL по умолчанию 5432. Порт сайта 8000 на него не влияет. |
| 73 | `}` | Закрывает словарь. |
| 74 | `}` | Закрывает словарь. |
| 76 | `AUTH_PASSWORD_VALIDATORS = [` | Валидаторы пароля учётной записи Django. Действуют при вызове проверки пароля, например при регистрации через Djoser. |
| 77 | `{` | Открывает описание очередного валидатора. |
| 78 | `"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",` | Сравнивает пароль с атрибутами пользователя. |
| 79 | `},` | Завершает вложенный словарь. |
| 80 | `{` | Открывает описание очередного валидатора. |
| 81 | `"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",` | Проверяет минимальную длину, стандартно 8 символов. |
| 82 | `},` | Завершает вложенный словарь. |
| 83 | `{` | Открывает описание очередного валидатора. |
| 84 | `"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",` | Отклоняет распространённые пароли. |
| 85 | `},` | Завершает вложенный словарь. |
| 86 | `{` | Открывает описание очередного валидатора. |
| 87 | `"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",` | Отклоняет пароль, состоящий только из цифр. |
| 88 | `},` | Завершает вложенный словарь. |
| 89 | `]` | Завершает список. |
| 91 | `LANGUAGE_CODE = "en-us"` | Английский язык стандартного интерфейса. Русские строки проекта сохраняются. |
| 92 | `TIME_ZONE = "UTC"` | Базовый часовой пояс UTC. Аналитика извлекает даты в текущем часовом поясе. |
| 93 | `USE_I18N = True` | Включает поддержку переводов. |
| 94 | `USE_TZ = True` | Django использует дату и время с часовым поясом. Z в JSON обозначает UTC. |
| 95 | `STATIC_URL = "static/"` | Префикс URL для статики. Локальный runserver в режиме DEBUG обслуживает CSS и JS приложений. |
| 96 | `DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"` | Автоматический первичный ключ нового объекта — большое целое число, если свой ключ не задан. |
| 98 | `REST_FRAMEWORK = {` | Словарь параметров, который читает DRF. |
| 99 | `"DEFAULT_AUTHENTICATION_CLASSES": [` | Порядок способов определения пользователя. |
| 100 | `"rest_framework.authentication.TokenAuthentication",` | Сначала проверяется заголовок Authorization с префиксом Token. |
| 101 | `"rest_framework.authentication.SessionAuthentication",` | Если токен не предъявлен, возможен вход по сессии браузера. |
| 102 | `],` | Завершает вложенный список. |
| 103 | `"DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAdminUser"],` | По умолчанию доступ к данным требует is_staff=True. Отдельные представления Djoser задают собственные правила, поэтому регистрация доступна гостю. |
| 104 | `}` | Закрывает словарь. |

Подробнее в [документации Django о настройках](https://docs.djangoproject.com/en/5.2/topics/settings/) и [разделе PostgreSQL](https://docs.djangoproject.com/en/5.2/ref/databases/#postgresql-notes).
