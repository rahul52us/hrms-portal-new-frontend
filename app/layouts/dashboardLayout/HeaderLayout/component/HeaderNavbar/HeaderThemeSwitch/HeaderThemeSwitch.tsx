"use client";

import { useEffect, useState } from "react";
import { IconButton, useColorMode, useTheme } from "@chakra-ui/react";
import { BiMoon, BiSun } from "react-icons/bi";

const HeaderThemeSwitch = () => {
  const { colorMode, toggleColorMode } = useColorMode();
  const theme = useTheme();
  const [isDarkMode, setIsDarkMode] = useState<boolean>(
    typeof window !== "undefined" ? colorMode === "dark" : false
  );
  const [isMounted, setIsMounted] = useState(false);
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const lightIconColor = brandScale[500] || "#6366f1";
  const lightBg = `${lightIconColor}1A`;
  const lightHoverBg = `${lightIconColor}33`;
  const lightActiveBg = `${lightIconColor}4D`;

  useEffect(() => {
    setIsMounted(true);
    setIsDarkMode(colorMode === "dark");
  }, [colorMode]);

  const toggleMode = () => {
    toggleColorMode();
    setIsDarkMode(!isDarkMode);
  };

  const isDark = colorMode === "dark";
  const btnBg = isDark ? "rgba(255, 255, 255, 0.08)" : "#F1F5F9";
  const btnBorder = isDark ? "rgba(255, 255, 255, 0.14)" : "#E2E8F0";
  const btnHoverBg = isDark ? "rgba(255, 255, 255, 0.16)" : lightBg;
  const btnColor = isDark ? "#fbbf24" : lightIconColor;

  if (!isMounted) {
    return (
      <IconButton
        icon={<BiMoon />}
        onClick={toggleMode}
        aria-label="Toggle theme"
        fontSize={{ base: "lg", sm: "xl" }}
        color={btnColor}
        bg={btnBg}
        border="1px solid"
        borderColor={btnBorder}
        borderRadius="full"
        w={{ base: "34px", sm: "38px" }}
        h={{ base: "34px", sm: "38px" }}
        minW={{ base: "34px", sm: "38px" }}
        _hover={{ 
          bg: btnHoverBg, 
          transform: "scale(1.04)" 
        }}
        _active={{ 
          bg: lightActiveBg, 
          transform: "scale(0.97)" 
        }}
        transition="all 0.2s ease"
      />
    );
  }

  return (
    <IconButton
      icon={isDarkMode ? <BiSun /> : <BiMoon />}
      onClick={toggleMode}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
      fontSize={{ base: "lg", sm: "xl" }}
      color={btnColor}
      bg={btnBg}
      border="1px solid"
      borderColor={btnBorder}
      borderRadius="full"
      w={{ base: "34px", sm: "38px" }}
      h={{ base: "34px", sm: "38px" }}
      minW={{ base: "34px", sm: "38px" }}
      _hover={{ 
        bg: btnHoverBg, 
        transform: "scale(1.04)" 
      }}
      _active={{ 
        bg: isDarkMode ? "rgba(255, 255, 255, 0.2)" : lightActiveBg, 
        transform: "scale(0.97)" 
      }}
      transition="all 0.2s ease"
    />
  );
};

export default HeaderThemeSwitch;
