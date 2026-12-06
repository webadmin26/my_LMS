from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, delete
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.book_management import books_table, book_copies_table, isbn_table
from app.schemas.deletion import CopiesDelete, BooksDelete, CopiesDeleted, BooksDeleted

router = APIRouter(prefix="/books", tags=["Deletion"])

# Copies w/ these statuses can't be deleted
BLOCKED_STATUSES = {"borrowed", "reserved"}

# ===== HELPER =====

# Stops the deletion (409) if one of the copies is "borrowed" or "reserved"
def check_not_blocked(copies):
    blocked = [copy.barcode for copy in copies if copy.status.lower() in BLOCKED_STATUSES]
    if blocked:
        raise HTTPException(
            status_code=409,
            detail=f"Can't delete borrowed or reserved copies {', '.join(blocked)}",
        )
        
# Removes whole books: copies first > ISBN > book (child rows before the parent)
def remove_books(db: Session, book_ids):
    db.execute(delete(book_copies_table).where(book_copies_table.book_id.in_(book_ids)))
    db.execute(delete(isbn_table).where(isbn_table.book_id.in_(book_ids)))
    db.execute(delete(books_table).where(books_table.id.in_(book_ids)))

# Saves everything at once, or nothing if the db refuses (row still used somewhere else)
def commit_or_409(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This book is still used by other records, so it can't be deleted.",
        )
        
# ===== REMOVE SELECTED COPIES ONLY =====
@router.post("/copies/delete", response_model=CopiesDeleted)
def delete_copies(payload: CopiesDelete, db: Session = Depends(get_db)): 
    barcodes = list(set(payload.barcodes)) # removes duplicate Book IDs
    
    # Loads the copies (with_for_update = locks them so no one borrows them while deleting)
    copies = db.execute(
        select(book_copies_table)
        .where(book_copies_table.barcode.in_(barcodes))
        .with_for_update()
    ).scalars().all()
    
    # 404 if a Book ID doesn't exist
    found = {copy.barcode for copy in copies}
    missing = [barcode for barcode in barcodes if barcode not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Book ID not found: {', '.join(missing)}")
    
    # 409 if one is borrowed/reserved (the backend checks again, React hiding a button is not security)
    check_not_blocked(copies)
    
    # Delete the copies
    book_ids = {copy.book_id for copy in copies}
    db.execute(delete(book_copies_table).where(book_copies_table.barcode.in_(barcodes)))
    
    # Check the books for left copies, books with copies will kept
    still_have_copies = set(
        db.execute(
            select(book_copies_table.book_id).where(book_copies_table.book_id.in_(book_ids))
        ).scalars().all()
    )
    
    # Check the books that has no copies and kept them in a list for deletion
    empty_books = [book_id for book_id in book_ids if book_id not in still_have_copies]
    if empty_books:
        remove_books(db, empty_books)
        
    # Return value for the deleted books (use for the pop up form)    
    commit_or_409(db)
    return {"deleted_barcodes": barcodes, "books_removed": len(empty_books)}

# ===== REMOVE BOOKS FROM LIBRARY =====
@router.post("/delete", response_model=BooksDeleted)
def delete_books(payload: BooksDelete, db: Session = Depends(get_db)):
    book_ids = list(set(payload.book_ids))  # removes duplicate book ids
    
    # 404 if a book doesn't exist
    found = set(db.execute(select(books_table.id).where(books_table.id.in_(book_ids))).scalars().all())
    missing = [str(book_id) for book_id in book_ids if book_id not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Book not found: {', '.join(missing)}")
    
    # Loads All copies of those books (locked while deleting)
    copies = db.execute(
        select(book_copies_table)
        .where(book_copies_table.book_id.in_(book_ids))
        .with_for_update()
    ).scalars().all()
    
    
    # 409 if one copy is borrowed/reserved
    check_not_blocked(copies)
    
    remove_books(db, book_ids)
    commit_or_409(db)
    return {"books_removed": len(book_ids), "copies_removed": len(copies)}

# ===== SINGLE DELETE (book_deletion.jsx) =====
# Reuses the bulk endpoints w/ a list of 1

# Delete this copy only
@router.delete("/copies/{barcode}", response_model=CopiesDeleted)
def delete_one_copy(barcode: str, db: Session = Depends(get_db)):
    return delete_copies(CopiesDelete(barcodes=[barcode]), db)

# Remove the book from library
@router.delete("/{book_id}", response_model=BooksDeleted)
def delete_one_book(book_id: int, db: Session = Depends(get_db)):
    return delete_books(BooksDelete(book_ids=[book_id]), db)