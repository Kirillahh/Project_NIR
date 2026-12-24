# Веб-приложение для опросов и тестирования

Создание опросов и тестов с автоматической проверкой ответов, прохождение по ссылке без регистрации и статистика для автора.

## Возможности

- Регистрация и вход (пароли хэшируются Argon2, доступ по JWT)
- Конструктор с drag-and-drop: один вариант, несколько вариантов, текстовый ответ
- Веса вопросов и частичные баллы, проверка на сервере
- Публикация и прохождение по ссылке
- Статистика, графики, выгрузка в CSV

## Стек

Python, FastAPI, SQLAlchemy, PostgreSQL или SQLite; HTML, CSS, JavaScript, SortableJS, Chart.js.

## Запуск (Windows)

```
cd Backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python create_tables.py
uvicorn main:app --reload
```

Без файла `.env` используется SQLite. Для PostgreSQL создайте базу `survey` и файл `Backend/.env` по образцу `.env.example`.

Затем откройте `Frontend/index.html` через Live Server (порт 5500). Документация API: http://127.0.0.1:8000/docs

## API

### Авторизация
| Метод | Адрес | Что делает |
|-------|-------|------------|
| POST | /auth/register | регистрация |
| POST | /auth/login | вход, возвращает токен |
| GET | /auth/me | данные текущего пользователя |

### Опросы (для автора, нужен вход)
| Метод | Адрес | Что делает |
|-------|-------|------------|
| GET | /surveys | список моих опросов (кабинет) |
| POST | /surveys | создать опрос |
| GET | /surveys/{id} | получить опрос целиком, с вопросами |
| PUT | /surveys/{id} | изменить название, настройки |
| DELETE | /surveys/{id} | удалить опрос |

### Вопросы (для автора, нужен вход)
| Метод | Адрес | Что делает |
|-------|-------|------------|
| DELETE | /questions/{id} | удалить вопрос |
| PUT | /surveys/{id}/content | заменить вопросы (пока нет прохождений) |
| PUT | /surveys/{id}/questions/order | сохранить новый порядок (drag-and-drop) |

### Прохождение (публичное, вход не нужен)
| Метод | Адрес | Что делает |
|-------|-------|------------|
| GET | /public/surveys/{id} | получить опрос для прохождения |
| POST | /public/surveys/{id}/submissions | отправить ответы, получить результат |

### Результаты (для автора, нужен вход)
| Метод | Адрес | Что делает |
|-------|-------|------------|
| GET | /surveys/{id}/submissions | список всех прохождений |
| GET | /surveys/{id}/stats | статистика по вопросам |

## Схема базы данных

```mermaid
erDiagram
    USERS ||--o{ SURVEYS : creates
    SURVEYS ||--o{ QUESTIONS : contains
    QUESTIONS ||--o{ OPTIONS : has
    SURVEYS ||--o{ SUBMISSIONS : receives
    SUBMISSIONS ||--o{ ANSWERS : includes
    QUESTIONS ||--o{ ANSWERS : answered_in
    ANSWERS ||--o{ ANSWER_OPTIONS : selects
    OPTIONS ||--o{ ANSWER_OPTIONS : chosen_in

    USERS {
        int id PK
        string email UK
        string password_hash
        datetime created_at
    }
    SURVEYS {
        int id PK
        int owner_id FK
        string title
        string description
        bool is_test
        bool is_published
        datetime created_at
    }
    QUESTIONS {
        int id PK
        int survey_id FK
        string text
        string type
        float weight
        bool is_required
        string correct_text
        int position
    }
    OPTIONS {
        int id PK
        int question_id FK
        string text
        bool is_correct
        int position
    }
    SUBMISSIONS {
        int id PK
        int survey_id FK
        string respondent_name
        float score
        float max_score
        datetime submitted_at
    }
    ANSWERS {
        int id PK
        int submission_id FK
        int question_id FK
        string text_answer
        float points
    }
    ANSWER_OPTIONS {
        int answer_id FK
        int option_id FK
    }
```

