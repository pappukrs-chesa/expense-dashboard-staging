import React, { useEffect, useState } from "react";
import styled from "styled-components";

const FooterContainer = styled.footer.withConfig({
  shouldForwardProp: (prop) => !["isVisible", "isPinned"].includes(prop),
})`
  background-color: ${({ theme }) => theme.headerBgColor};
  color: ${({ theme }) => theme.textColor};
  padding: 15px 30px;
  text-align: center;
  position: relative;
  bottom: 0;
  left: 0;
  margin-left: ${({ isPinned }) => (isPinned ? "120px" : "28px")};
  width: 100%;
  box-shadow: 0px -2px 10px rgba(0, 0, 0, 0.1);
  visibility: ${({ isVisible }) => (isVisible ? "visible" : "hidden")};
  transition: visibility 0.3s ease-in-out, margin-left 0.25s ease;

  @media (max-width: 992px) {
    margin-left: 0;
    padding: 12px 16px;
  }
`;

const Footer = ({ theme, isPinned }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollableHeight = document.documentElement.scrollHeight;
      const viewportHeight = window.innerHeight;
      const scrolledToBottom =
        window.scrollY + viewportHeight >= scrollableHeight;
      setIsVisible(scrolledToBottom);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <FooterContainer
      theme={theme}
      isVisible={isVisible}
      isPinned={isPinned}
    >
      <p>
        &copy; {new Date().getFullYear()} Chesa Dental Care Ltd. All rights
        reserved.
      </p>
    </FooterContainer>
  );
};

export default Footer;
