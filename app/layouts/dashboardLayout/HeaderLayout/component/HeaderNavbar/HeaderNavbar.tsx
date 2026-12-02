"use client"; // Add this for client-side component in Next.js

import { Flex, IconButton, useColorModeValue, useMediaQuery } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FaBars } from "react-icons/fa";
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
  const [isLargerThan1020] = useMediaQuery("(min-width: 1280px)");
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
      gap={{ base: 2, md: 3 }}
      flexShrink={0}
    >
      {isLargerThan1020 ? (
        <>
          <HeaderThemeSwitch />
          <HeaderNotification />
          <HeaderProfile />
        </>
      ) : (
        <>
          <HeaderThemeSwitch />
          <HeaderNotification />
          <IconButton
            aria-label="Open navigation"
            fontSize="lg"
            size="sm"
            w="38px"
            h="38px"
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
