import React from 'react';

const BookCard = ({ title, author, description, coverUrl }) => {
  return (
    <div className="book-card">
      <img src={coverUrl} alt={`Cover for ${title}`} className="book-cover" />
      <div className="book-card-content">
        <h3>{title}</h3>
        <p className="author">by {author}</p>
        <p className="description">{description}</p>
      </div>
    </div>
  );
};

export default BookCard;