from pydantic import BaseModel, Field

# ===== REQUESTS (what React sends) =====

# REMOVE button, "Remove selected copies only": the checked Book IDs
class CopiesDelete(BaseModel):
    barcodes: list[str] = Field(min_length=1) # at least 1 barcode


# REMOVE button, "Remove books from library": the ids of the books to remove
class BooksDelete(BaseModel):
    book_ids: list[int] = Field(min_length=1) # at least 1 book id


# ===== REPLIES (what the backend sends back) =====

# After deleting copies (single Delete or REMOVE)
class CopiesDeleted(BaseModel):
    deleted_barcodes: list[str]  # the copies that were deleted
    books_removed: int           # books that lost ALL their copies, so they were removed too


# After deleting whole books
class BooksDeleted(BaseModel):
    books_removed: int   # number of books deleted
    copies_removed: int  # number of copies deleted with them
