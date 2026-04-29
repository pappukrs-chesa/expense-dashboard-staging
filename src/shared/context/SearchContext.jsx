import React, { createContext, useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export const SearchContext = createContext();

export const SearchProvider = ({ children }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const location = useLocation();
    const isFirstNavRef = useRef(true);

    // Clear search on every route change EXCEPT the first one
    // (first one is the command palette navigation that sets the search)
    useEffect(() => {
        if (isFirstNavRef.current) {
            isFirstNavRef.current = false;
            return;
        }
        setSearchTerm('');
    }, [location.pathname]);

    // When setSearchTerm is called with a value (from command palette),
    // mark next navigation as "first" so it doesn't immediately clear
    const setSearchTermWithFlag = (term) => {
        if (term) {
            isFirstNavRef.current = true;
        }
        setSearchTerm(term);
    };

    return (
        <SearchContext.Provider value={{ searchTerm, setSearchTerm: setSearchTermWithFlag }}>
            {children}
        </SearchContext.Provider>
    );
};
