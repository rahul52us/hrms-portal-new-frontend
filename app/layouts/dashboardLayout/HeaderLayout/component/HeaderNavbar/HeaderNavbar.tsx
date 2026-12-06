"use client";

import { Box, Flex, IconButton, useColorModeValue } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FaBars } from "react-icons/fa";
import HeaderNotification from "./HeaderNotification/HeaderNotification";
import HeaderProfile from "./HeaderProfile/HeaderProfile";
import HeaderThemeSwitch from "./HeaderThemeSwitch/HeaderThemeSwitch";
import stores from "../../../../../store/stores";

const HeaderNavbar = observer(() => {
  const {
    layout: { setOpenMobileSideDrawer },
  } = stores;
  const menuBtnBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const menuBtnColor = useColorModeValue("gray.700", "gray.100");
  const menuBtnBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const menuBtnHoverColor = useColorModeValue("brand.500", "brand.200");
  const menuBtnHoverBg = useColorModeValue("brand.50", "gray.700");
  const menuBtnActiveBg = useColorModeValue("brand.100", "gray.800");

  return (
    <Flex
      display="flex"
      justifyContent="flex-end"
      alignItems="center"
      width="auto"
      gap={{ base: 1.5, sm: 2, md: 3 }}
      flexShrink={0}
    >
      <HeaderThemeSwitch />
      <HeaderNotification />
      <HeaderProfile />
      <IconButton
        display={{ base: "inline-flex", xl: "none" }}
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
    </Flex>
  );
});

export default HeaderNavbar;
