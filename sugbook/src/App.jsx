import React, { useState } from 'react';
import axios from 'axios'; // Import axios
import { GoogleGenerativeAI } from '@google/generative-ai';
import BookCard from './components/BookCard.jsx';
import Loader from './components/Loader.jsx';
import './App.css';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

const fetchBookSuggestions = async (content) => {
  console.log("Fetching suggestions from Gemini API...");
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  const prompt = `
    Based on the following text, suggest three books. 
    Your entire response must be ONLY a single, valid JSON array of objects, with no other text, explanations, or markdown formatting. 
    Each object in the array should have these exact properties: "title", "author", and "description".

    User's text:
    ---
    ${content}
    ---
  `;

  const geminiResult = await model.generateContent(prompt);
  const responseText = geminiResult.response.text();
  const jsonStartIndex = responseText.indexOf('[');
  const jsonEndIndex = responseText.lastIndexOf(']');
  if (jsonStartIndex === -1 || jsonEndIndex === -1) {
    throw new Error("Valid JSON array not found in the AI response.");
  }
  const jsonString = responseText.substring(jsonStartIndex, jsonEndIndex + 1);
  const suggestions = JSON.parse(jsonString);

  console.log("Fetching book covers from Google Books API...");
  const enrichedSuggestions = await Promise.all(
    suggestions.map(async (book, index) => {
      const query = encodeURIComponent(`intitle:${book.title}+inauthor:${book.author}`);
      const booksApiUrl = `https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=1`;
      let coverUrl = "https://via.placeholder.com/200x300.png?text=No+Cover"; // Default image

      try {
        const bookResponse = await axios.get(booksApiUrl);
        const bookData = bookResponse.data.items?.[0]?.volumeInfo;
        if (bookData?.imageLinks?.thumbnail) {
          coverUrl = bookData.imageLinks.thumbnail.replace("http://", "https://");
        }
      } catch (error) {
        console.warn(`Could not find cover for "${book.title}".`);
      }
      
      return { ...book, id: index + 1, coverUrl };
    })
  );

  return enrichedSuggestions;
};

function App() {
  const [userInput, setUserInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!userInput.trim()) {
      setError("Please enter some text to get suggestions.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setSuggestions([]);
    setHasSearched(true);
    try {
      const results = await fetchBookSuggestions(userInput);
      setSuggestions(results);
    } catch (err) {
      setError(err.message || "Sorry, something went wrong. Please try again later.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="App">
      <header>
        <h1>SugBook </h1>
        <p>Your AI-Powered Book Suggester</p>
      </header>
      <main className="container">
        <section className="input-section">
          <form onSubmit={handleSubmit}>
            <h2>Paste your content here</h2>
            <textarea
              id="user-content"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="Paste an article, a chapter of your favorite book, or just write about what you like..."
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading}>
              {isLoading ? 'Thinking...' : 'Suggest Books'}
            </button>
          </form>
        </section>
        <section className="results-section">
          {isLoading && <Loader />}
          {error && <p className="error-message">{error}</p>}
          {!isLoading && !error && hasSearched && suggestions.length === 0 && (
            <p className="placeholder">No suggestions found for your text.</p>
          )}
          {!isLoading && suggestions.length > 0 && (
            <div className="results-grid">
              {suggestions.map((book) => (
                <BookCard
                  key={book.id}
                  title={book.title}
                  author={book.author}
                  description={book.description}
                  coverUrl={book.coverUrl}
                />
              ))}
            </div>
          )}
          {!isLoading && !hasSearched && (
            <p className="placeholder">Your book suggestions will appear here...</p>
          )}
        </section>
      </main>
      <footer>
        <p>&copy; {new Date().getFullYear()} Book Suggester. All Rights Reserved.</p>
      </footer>
    </div>
  );
}

export default App;