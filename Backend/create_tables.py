import models  # noqa: F401  (нужен, чтобы модели зарегистрировались)
from database import Base, engine

Base.metadata.create_all(engine)
print("Таблицы созданы")