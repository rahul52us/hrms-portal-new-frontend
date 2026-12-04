"use client"; // Add this for client-side component in Next.js

import { Flex, IconButton, Tooltip, useColorMode, useColorModeValue, useMediaQuery, useTheme } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { usePathname, useRouter } from "next/navigation";
import { FaBars, FaPalette } from "react-icons/fa";
import HeaderNotification from "./HeaderNotification/HeaderNotification";
import HeaderProfile from "./HeaderProfile/HeaderProfile";
import HeaderThemeSwitch from "./HeaderThemeSwitch/HeaderThemeSwitch";
// import HeaderChatMessage from "./HeaderChatMessage/HeaderChatMessage";
// import CartContainer from "./CartContainer/CartContainer";
import stores from "../../../../../store/stores";

const HeaderNavbar = observer(() => {
  const {
    layout: { setOpenMobileSideDrawer },
  } = stores;
  const router = useRouter();
  const pathname = usePathname();
  const { colorMode } = useColorMode();
  const theme = useTheme();
  const isDark = colorMode === "dark";
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const brandColor = brandScale[500] || "#6366f1";
  const isThemePage = pathname === "/dashboard/profile";
  const [isLargerThan1020] = useMediaQuery("(min-width: 1280px)");
  const menuBtnBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const menuBtnColor = useColorModeValue("gray.700", "gray.100");
  const menuBtnBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const menuBtnHoverColor = useColorModeValue("brand.500", "brand.200");
  const menuBtnHoverBg = useColorModeValue("brand.50", "gray.700");
  const menuBtnActiveBg = useColorModeValue("brand.100", "gray.800");
  const themeBtnBg = isThemePage
    ? isDark
      ? `${brandColor}33`
      : `${brandColor}1A`
    : isDark
      ? "rgba(255, 255, 255, 0.08)"
      : "#F1F5F9";
  const themeBtnBorder = isThemePage
    ? brandColor
    : isDark
      ? "rgba(255, 255, 255, 0.14)"
      : "#E2E8F0";

  const themeCustomizerButton = (
    <Tooltip label="Theme Customization" placement="bottom" hasArrow>
      <IconButton
        icon={<FaPalette />}
        onClick={() => router.push("/dashboard/profile")}
        aria-label="Open theme customization"
        fontSize={{ base: "sm", sm: "md" }}
        w={{ base: "34px", sm: "38px" }}
        h={{ base: "34px", sm: "38px" }}
        minW={{ base: "34px", sm: "38px" }}
        borderRadius="full"
        bg={themeBtnBg}
        color={isThemePage ? brandColor : isDark ? "gray.100" : brandColor}
        border="1px solid"
        borderColor={themeBtnBorder}
        _hover={{
          bg: isDark ? "rgba(255, 255, 255, 0.16)" : `${brandColor}1A`,
          transform: "scale(1.04)",
        }}
        _active={{
          bg: isDark ? "rgba(255, 255, 255, 0.2)" : `${brandColor}33`,
          transform: "scale(0.97)",
        }}
        transition="all 0.2s ease"
      />
    </Tooltip>
  );

  return (
    <Flex
      display="flex"
      justifyContent="flex-end"
      alignItems="center"
      width="auto"
      gap={{ base: 1.5, sm: 2, md: 3 }}
      flexShrink={0}
    >
      {isLargerThan1020 ? (
        <>
          {themeCustomizerButton}
          <HeaderThemeSwitch />
          <HeaderNotification />
          <HeaderProfile />
        </>
      ) : (
        <>
          {themeCustomizerButton}
          <HeaderThemeSwitch />
          <HeaderNotification />
          <IconButton
            aria-label="Open navigation"
            fontSize={{ base: "md", sm: "lg" }}
            size="sm"
            w={{ base: "34px", sm: "38px" }}
            h={{ base: "34px", sm: "38px" }}
            minW={{ base: "34px", sm: "38px" }}
            bg={menuBtnBg}
            color={menuBtnColor}
            border="1px solid"
            borderColor={menuBtnBorder}
            _hover={{ color: menuBtnHoverColor, bg: menuBtnHoverBg }}
            _active={{ bg: menuBtnActiveBg }}
            onClick={() => setOpenMobileSideDrawer(true)}
            borderRadius="full"
            icon={<FaBars />}
          />
        </>
      )}
    </Flex>
  );
});

export default HeaderNavbar;
