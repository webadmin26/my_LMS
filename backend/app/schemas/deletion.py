from pydantic import BaseModel, Field

# ===== REACT REQUEST ======

# Remove Selected Copies Only
class CopiesDelete(BaseModel):
    barcodes: list[str] = Field(min_length=1)

# Remove books and its copies from library 
class BooksDelete(BaseModel):
    book_ids: list[int] = Field(min_length=1)


# ===== BACKEND REPLY =====

# After deleting copies
class CopiesDeleted(BaseModel):
    deleted_barcodes: list[str]  # The books ids that were removed
    books_removed: int      # no. of books that lost All copies and were removed too
    
# After deleting whole books
class BooksDeleted(BaseModel):
    books_removed: int     # no. of books removed
    copies_removed: int     # no. of copies removed