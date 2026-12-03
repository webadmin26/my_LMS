from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, delete
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError # an error PostgreSQL raises (e.g. another table still uses the row)

from app.database import get_db
from app.models.book_management import books_table, book_copies_table, isbn_table
from app.schemas.deletion import CopiesDelete, BooksDelete, CopiesDeleted, BooksDeleted

# Same /books prefix as book_management.py, only the delete endpoints live here
router = APIRouter(prefix="/books", tags=["Book Deletion"])

# Statuses that block a delete: someone has the copy or is waiting for it
# Free to delete: available, lost, damaged
BLOCKED_STATUSES = {"borrowed", "reserved"}


# ===== HELPERS (used by the endpoints below, not called by React) =====

# Stop with 409 if any of these copies is borrowed / reserved (nothing is deleted)
def check_not_blocked(copies):
    blocked = [copy.barcode for copy in copies if (copy.status or "").lower() in BLOCKED_STATUSES]
    if blocked:
        raise HTTPException(
            status_code=409,
            detail=f"Can't delete: {', '.join(blocked)} {'is' if len(blocked) == 1 else 'are'} borrowed or reserved. Nothing was deleted.",
        )


# Delete books with their ISBN rows and ALL their copies (children first, then the book)
def remove_books(db: Session, book_ids: list[int]):
    db.execute(delete(book_copies_table).where(book_copies_table.book_id.in_(book_ids)))
    db.execute(delete(isbn_table).where(isbn_table.book_id.in_(book_ids)))
    db.execute(delete(books_table).where(books_table.id.in_(book_ids)))


# Delete the given copies; a book left with 0 copies is removed too (no "ghost" book whose ISBN blocks re-adding)
# Returns how many books were removed
def remove_copies(db: Session, copies) -> int:
    affected_book_ids = {copy.book_id for copy in copies}

    db.execute(delete(book_copies_table).where(book_copies_table.id.in_([copy.id for copy in copies])))
    db.flush() # send the delete to PostgreSQL (not saved yet) so the count below sees it

    # Which of those books have no copies left?
    books_with_copies = set(
        db.execute(
            select(book_copies_table.book_id).where(book_copies_table.book_id.in_(affected_book_ids))
        ).scalars().all()
    )
    empty_book_ids = list(affected_book_ids - books_with_copies)

    if empty_book_ids:
        remove_books(db, empty_book_ids)
    return len(empty_book_ids)


# Save everything at once, or nothing if PostgreSQL refuses
def commit_or_409(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Other records still use these books, so they can't be deleted.")


# ===== ENDPOINTS =====

# REMOVE button → "Remove selected copies only"
# FLOW: React = POST > /books/copies/delete {"barcodes": [...]} > find copies > check status > delete > empty books removed > commit once
@router.post("/copies/delete", response_model=CopiesDeleted)
def delete_copies(request: CopiesDelete, db: Session = Depends(get_db)):

    # STEP 1: Find the copies (same barcode twice = once)
    barcodes = list(dict.fromkeys(request.barcodes))
    copies = db.execute(select(book_copies_table).where(book_copies_table.barcode.in_(barcodes))).scalars().all()

    # STEP 2: Every barcode must exist
    found = {copy.barcode for copy in copies}
    missing = [code for code in barcodes if code not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Book copy not found: {', '.join(missing)}")

    # STEP 3: None may be borrowed / reserved (all or nothing)
    check_not_blocked(copies)

    # STEP 4: Delete + remove books left with 0 copies, then save once
    books_removed = remove_copies(db, copies)
    commit_or_409(db)

    return {"deleted_barcodes": barcodes, "books_removed": books_removed}


# REMOVE button → "Remove books from library"
# FLOW: React = POST > /books/delete {"book_ids": [...]} > find books > check EVERY copy > delete copies + ISBN + books > commit once
@router.post("/delete", response_model=BooksDeleted)
def delete_books(request: BooksDelete, db: Session = Depends(get_db)):

    # STEP 1: Find the books (same id twice = once)
    book_ids = list(dict.fromkeys(request.book_ids))
    found = set(db.execute(select(books_table.id).where(books_table.id.in_(book_ids))).scalars().all())
    missing = [str(book_id) for book_id in book_ids if book_id not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Book not found: {', '.join(missing)}")

    # STEP 2: Every copy of every book must be free
    copies = db.execute(select(book_copies_table).where(book_copies_table.book_id.in_(book_ids))).scalars().all()
    check_not_blocked(copies)

    # STEP 3: Delete copies + ISBN + books, then save once
    remove_books(db, book_ids)
    commit_or_409(db)

    return {"books_removed": len(book_ids), "copies_removed": len(copies)}


# Row "Delete" → "Delete this copy only"
@router.delete("/copies/{barcode}", response_model=CopiesDeleted)
def delete_copy(barcode: str, db: Session = Depends(get_db)):
    return delete_copies(CopiesDelete(barcodes=[barcode]), db)


# Row "Delete" → "Remove book from library"
@router.delete("/{book_id}", response_model=BooksDeleted)
def delete_book(book_id: int, db: Session = Depends(get_db)):
    return delete_books(BooksDelete(book_ids=[book_id]), db)
