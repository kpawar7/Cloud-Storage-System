from pydantic import BaseModel


class UsageOut(BaseModel):
    used: int
    quota: int
    max_file_size: int
    file_count: int
    folder_count: int
