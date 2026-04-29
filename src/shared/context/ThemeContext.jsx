import React, { createContext, useState, useContext } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  return useContext(ThemeContext);
};

export const ThemeProvider = ({ children }) => {
  const lightTheme = {
    backgroundColor: '#fff7f7',
    cardBackground: '#ffffff',
    textColor: '#333333',
    buttonBgColor: '#28A745',
    buttonHoverBgColor: '#218838',
    iconBgColor: '#E0E0E0',
    iconColor: '#28A745',
    iconHoverColor: '#218838',
    headerBgColor: '#F1F1F1',
    footerBgColor: '#E0E0E0',
  };

  const darkTheme = {
    backgroundColor: '#2C2C2C', // Darker background
  cardBackground: '#424242', // Darker card background
  textColor: '#4CAF50', // Light text for better contrast
  buttonBgColor: '#4CAF50', // Darker shade of the button color
  buttonHoverBgColor: '#388E3C', // Darker hover color
  iconBgColor: '#333333', // Darker icon background
  iconColor: '#4CAF50', // Same button color for icons
  iconHoverColor: '#388E3C', // Darker hover color for icons
  headerBgColor: '#3A3A3A', // Darker header background
  footerBgColor: '#4B4B4B', // Darker footer background
  };

  const [theme, setTheme] = useState(lightTheme);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === lightTheme ? darkTheme : lightTheme));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
